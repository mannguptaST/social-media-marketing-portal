import { NextResponse } from "next/server";
import { bad, guard, readJson } from "@/lib/server";
import { REPLY_PATCH_STATUSES, oneOf, toReply } from "@/lib/mappers";

// "Approved" means approved to send. Sending itself happens once the Meta API is connected.
export async function PATCH(req: Request, ctx: RouteContext<"/api/comments/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b || !oneOf(REPLY_PATCH_STATUSES, b.status)) return bad("Invalid status");
  const { data, error } = await g.db.from("comment_replies").update({ status: b.status }).eq("id", id).select("*").maybeSingle();
  if (error) return bad("Invalid id");
  if (!data) return bad("Reply not found", 404);
  return NextResponse.json(toReply(data));
}
