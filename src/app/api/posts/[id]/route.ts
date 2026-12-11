import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { POST_PATCH_STATUSES, isMediaUrl, oneOf, toPost } from "@/lib/mappers";

export async function PATCH(req: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");
  const update: Record<string, string> = {};
  if (b.status !== undefined) {
    if (!oneOf(POST_PATCH_STATUSES, b.status)) return bad("Invalid status");
    update.status = b.status;
  }
  if (b.mediaUrl !== undefined) {
    if (!isMediaUrl(b.mediaUrl)) return bad("Unsupported media file");
    update.media_url = b.mediaUrl;
  }
  if (Object.keys(update).length === 0) return bad("Nothing to change");
  // A post that is live or being published can't be edited from here.
  const { data, error } = await g.db.from("posts").update(update).eq("id", id).not("status", "in", "(Published,Publishing)").select("*").maybeSingle();
  if (error) return bad("Invalid id");
  if (!data) return bad("Post not found", 404);
  return NextResponse.json(toPost(data));
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const { error } = await g.db.from("posts").delete().eq("id", id).neq("status", "Published");
  if (error) return dbFail();
  return new NextResponse(null, { status: 204 });
}
