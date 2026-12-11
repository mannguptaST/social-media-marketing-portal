import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { toReply } from "@/lib/mappers";

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const { data, error } = await g.db.from("comment_replies").select("*").order("id");
  if (error) return dbFail();
  return NextResponse.json((data ?? []).map(toReply));
}
