import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { graphGet, loadInstagram } from "@/lib/meta";

type Media = { data: { id: string; comments?: { data: { id: string; text?: string; username?: string }[] } }[] };

// Pulls comments from our own recent Instagram posts into the approval queue.
// Already-known comments are left untouched, so edits and approvals are never overwritten.
export async function POST() {
  const g = await guard();
  if (g.error) return g.error;
  const ig = await loadInstagram(g.db);
  if (!ig) return NextResponse.json({ error: "Instagram is not connected" }, { status: 409 });

  let media: Media;
  try {
    media = await graphGet<Media>(`/${ig.igId}/media`, { fields: "id,comments.limit(50){id,text,username}", limit: "25", access_token: ig.token });
  } catch {
    return NextResponse.json({ error: "Instagram did not return comments" }, { status: 502 });
  }

  const rows = media.data.flatMap((m) =>
    (m.comments?.data ?? []).map((c) => ({
      platform: "Instagram",
      comment_id: c.id,
      author: c.username ? `@${c.username}` : "",
      body: c.text ?? "",
      suggested_reply: "",
      status: "Needs approval",
    })),
  );
  if (rows.length === 0) return NextResponse.json({ found: 0, added: 0 });

  const { data, error } = await g.db
    .from("comment_replies")
    .upsert(rows, { onConflict: "platform,comment_id", ignoreDuplicates: true })
    .select("id");
  if (error) return dbFail();
  return NextResponse.json({ found: rows.length, added: data?.length ?? 0 });
}
