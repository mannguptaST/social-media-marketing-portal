import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { TASK_STATUSES, oneOf, toTask } from "@/lib/mappers";

export async function PATCH(req: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b || !oneOf(TASK_STATUSES, b.status)) return bad("Invalid status");
  const { data, error } = await g.db.from("tasks").update({ status: b.status }).eq("id", id).select("*").maybeSingle();
  if (error) return bad("Invalid id");
  if (!data) return bad("Task not found", 404);
  return NextResponse.json(toTask(data));
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/tasks/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const { error } = await g.db.from("tasks").delete().eq("id", id);
  if (error) return dbFail();
  return new NextResponse(null, { status: 204 });
}
