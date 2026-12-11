import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";

const TYPES: Record<string, string> = { "image/jpeg": "jpg", "video/mp4": "mp4", "video/quicktime": "mov" };

// Hands the browser a one-time upload link, so large videos go straight to storage
// instead of through this server (which has a small request-size limit).
export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const b = await readJson(req);
  const ext = b && typeof b.contentType === "string" ? TYPES[b.contentType] : undefined;
  if (!ext) return bad("Only JPEG images and MP4 or MOV videos are supported");

  const path = `${crypto.randomUUID()}.${ext}`;
  const { data, error } = await g.db.storage.from("media").createSignedUploadUrl(path);
  if (error || !data) return dbFail();
  const publicUrl = g.db.storage.from("media").getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ path, token: data.token, publicUrl });
}
