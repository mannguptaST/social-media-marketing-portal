import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { FORMATS, PLATFORMS, isDate, isMediaUrl, isTime, oneOf, toPost, toScheduledAt } from "@/lib/mappers";

export async function GET(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const status = new URL(req.url).searchParams.get("status");
  let q = g.db.from("posts").select("*").order("scheduled_at", { ascending: true });
  if (status) q = q.eq("status", status);
  const { data, error } = await q;
  if (error) return dbFail();
  return NextResponse.json((data ?? []).map(toPost));
}

export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");
  const title = typeof b.title === "string" ? b.title.trim() : "";
  const caption = typeof b.caption === "string" ? b.caption.trim() : "";
  if (!title || title.length > 200) return bad("Title is required (max 200 characters)");
  if (caption.length > 2200) return bad("Caption is too long (max 2200 characters)");
  if (!oneOf(PLATFORMS, b.platform)) return bad("Unknown platform");
  const format = b.format === undefined ? "Post" : b.format;
  if (!oneOf(FORMATS, format)) return bad("Unknown format");
  if (!isDate(b.date) || !isTime(b.time)) return bad("Date and time are required");

  if (b.mediaUrl !== undefined && b.mediaUrl !== "" && !isMediaUrl(b.mediaUrl)) return bad("Unsupported media file");
  const media_url = b.mediaUrl ? (b.mediaUrl as string) : null;

  // New posts always enter the approval queue. Nothing is published from here.
  const { data, error } = await g.db
    .from("posts")
    .insert({ title, caption, platform: b.platform, format, scheduled_at: toScheduledAt(b.date, b.time), status: "Pending approval", media_url })
    .select("*")
    .single();
  if (error) return dbFail();
  return NextResponse.json(toPost(data), { status: 201 });
}
