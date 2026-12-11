import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { TASK_OWNERS, isDate, oneOf, toTask } from "@/lib/mappers";

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const { data, error } = await g.db.from("tasks").select("*").order("due", { ascending: true });
  if (error) return dbFail();
  return NextResponse.json((data ?? []).map(toTask));
}

export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");
  const title = typeof b.title === "string" ? b.title.trim() : "";
  if (!title || title.length > 200) return bad("Title is required (max 200 characters)");
  if (!oneOf(TASK_OWNERS, b.owner)) return bad("Unknown owner");
  if (!isDate(b.due)) return bad("Due date is required");
  const { data, error } = await g.db.from("tasks").insert({ title, owner: b.owner, due: b.due, status: "To do" }).select("*").single();
  if (error) return dbFail();
  return NextResponse.json(toTask(data), { status: 201 });
}
