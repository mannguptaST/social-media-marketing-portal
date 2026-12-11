import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { POST_PATCH_STATUSES, oneOf, toPost } from "@/lib/mappers";

export async function PATCH(req: Request, ctx: RouteContext<"/api/posts/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b || !oneOf(POST_PATCH_STATUSES, b.status)) return bad("Invalid status");
  const { data, error } = await g.db.from("posts").update({ status: b.status }).eq("id", id).select("*").maybeSingle();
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
