import { NextResponse } from "next/server";
import { bad, guard, readJson } from "@/lib/server";
import { REPLY_PATCH_STATUSES, oneOf, toReply } from "@/lib/mappers";

// "Approved" means approved to send. Sending is a separate button: see ./send.
export async function PATCH(req: Request, ctx: RouteContext<"/api/comments/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");
  const update: Record<string, string> = {};
  if (b.status !== undefined) {
    if (!oneOf(REPLY_PATCH_STATUSES, b.status)) return bad("Invalid status");
    update.status = b.status;
  }
  if (b.suggested !== undefined) {
    if (typeof b.suggested !== "string" || b.suggested.length > 2200) return bad("Invalid reply text");
    update.suggested_reply = b.suggested.trim();
  }
  if (Object.keys(update).length === 0) return bad("Nothing to change");
  // Editing the text of a reply that was already approved sends it back for approval.
  if (update.suggested_reply !== undefined && update.status === undefined) update.status = "Needs approval";
  const { data, error } = await g.db.from("comment_replies").update(update).eq("id", id).not("status", "in", "(Sent,Sending)").select("*").maybeSingle();
  if (error) return bad("Invalid id");
  if (!data) return bad("Reply not found", 404);
  return NextResponse.json(toReply(data));
}
