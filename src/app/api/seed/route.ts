import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { comments, posts, tasks } from "@/lib/data";
import { toScheduledAt } from "@/lib/mappers";

// Fills EMPTY tables with the sample data so the portal has something to show.
// Tables that already have rows are left alone.
export async function POST() {
  const g = await guard();
  if (g.error) return g.error;
  const db = g.db;
  const empty = async (table: string) => {
    const { count, error } = await db.from(table).select("id", { count: "exact", head: true });
    return !error && count === 0;
  };
  const added: string[] = [];

  if (await empty("posts")) {
    const { error } = await db.from("posts").insert(
      posts.map((p) => ({
        title: p.title, caption: p.caption, platform: p.platform, format: p.format,
        scheduled_at: toScheduledAt(p.date, p.time),
        // Sample posts are never marked published, since nothing was actually published
        status: p.status === "Published" || p.status === "Scheduled" ? "Draft" : p.status,
      })),
    );
    if (error) return dbFail();
    added.push("posts");
  }
  if (await empty("tasks")) {
    const { error } = await db.from("tasks").insert(
      tasks.map((t) => ({ title: t.title, owner: t.owner, due: t.due, status: t.status === "Waiting" ? "Waiting" : t.status })),
    );
    if (error) return dbFail();
    added.push("tasks");
  }
  if (await empty("comment_replies")) {
    const { error } = await db.from("comment_replies").insert(
      comments.map((c) => ({
        platform: "Instagram", comment_id: `sample-${c.id}`, author: c.user, body: c.text,
        suggested_reply: c.suggested, status: "Needs approval",
      })),
    );
    if (error) return dbFail();
    added.push("comment_replies");
  }
  return NextResponse.json({ added });
}
