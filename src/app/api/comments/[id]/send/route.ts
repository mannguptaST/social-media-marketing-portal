import { NextResponse } from "next/server";
import { bad, dbFail, guard } from "@/lib/server";
import { graphPost, loadInstagram } from "@/lib/meta";
import { toReply } from "@/lib/mappers";

// Posts ONE approved reply under a comment on our own post. Only runs when someone presses "Send reply".
export async function POST(_req: Request, ctx: RouteContext<"/api/comments/[id]/send">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;

  const { data: row, error: readErr } = await g.db.from("comment_replies").select("*").eq("id", id).maybeSingle();
  if (readErr) return bad("Invalid id");
  if (!row) return bad("Reply not found", 404);
  if (row.status !== "Approved") return bad("Approve the reply before sending it");
  const message = typeof row.suggested_reply === "string" ? row.suggested_reply.trim() : "";
  if (!message) return bad("Write a reply first");
  if (message.length > 2200) return bad("Reply is too long");
  if (row.platform !== "Instagram" || !/^\d+$/.test(String(row.comment_id))) return bad("Only real Instagram comments can be replied to");

  const ig = await loadInstagram(g.db);
  if (!ig) return bad("Instagram is not connected", 409);

  // Claim it so a double click can't post the reply twice.
  const { data: claimed, error: claimErr } = await g.db
    .from("comment_replies").update({ status: "Sending" }).eq("id", id).eq("status", "Approved").select("id").maybeSingle();
  if (claimErr) return dbFail();
  if (!claimed) return bad("This reply is already being sent", 409);

  try {
    await graphPost(`/${row.comment_id}/replies`, { message, access_token: ig.token });
  } catch (e) {
    await g.db.from("comment_replies").update({ status: "Approved" }).eq("id", id).eq("status", "Sending");
    return bad(e instanceof Error ? e.message : "Sending failed", 502);
  }
  const { data: saved, error } = await g.db.from("comment_replies").update({ status: "Sent" }).eq("id", id).select("*").maybeSingle();
  if (error || !saved) return bad("The reply was sent, but saving its status failed", 500);
  return NextResponse.json(toReply(saved));
}
