import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { graphGet, graphPost, loadInstagram } from "@/lib/meta";
import { toPost } from "@/lib/mappers";

// Publishing can wait on Instagram to process a video.
export const maxDuration = 60;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Publishes ONE approved Instagram post, right now. Nothing here runs on its own:
// it only fires when someone presses "Publish now" on a post that was already approved.
export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const b = await readJson(req);
  const id = b && typeof b.id === "string" ? b.id : "";
  if (!id) return bad("Missing post id");

  const { data: post, error: readErr } = await g.db.from("posts").select("*").eq("id", id).maybeSingle();
  if (readErr) return bad("Invalid id");
  if (!post) return bad("Post not found", 404);
  if (post.platform !== "Instagram") return bad("Only Instagram posts can be published for now");
  if (post.status !== "Approved") return bad("Approve the post before publishing");
  const mediaUrl = post.media_url as string | null;
  if (!mediaUrl) return bad("Attach a photo or video first");

  const isVideo = /\.(mp4|mov)$/i.test(mediaUrl);
  const params: Record<string, string> = {};
  switch (post.format) {
    case "Post":
      if (isVideo) return bad("A Post needs a JPEG image. Use the Reel format for video");
      params.image_url = mediaUrl;
      break;
    case "Reel":
    case "Video":
      if (!isVideo) return bad("A Reel needs an MP4 or MOV video");
      params.media_type = "REELS";
      params.video_url = mediaUrl;
      break;
    case "Story":
      params.media_type = "STORIES";
      params[isVideo ? "video_url" : "image_url"] = mediaUrl;
      break;
    default:
      return bad("Carousels can't be published yet");
  }
  if (post.format !== "Story" && post.caption) params.caption = post.caption as string;

  const ig = await loadInstagram(g.db);
  if (!ig) return bad("Instagram is not connected. Connect it on the Integrations page", 409);

  // Claim the post so a double click can't publish it twice.
  const { data: claimed, error: claimErr } = await g.db
    .from("posts").update({ status: "Publishing" }).eq("id", id).eq("status", "Approved").select("id").maybeSingle();
  if (claimErr) return dbFail();
  if (!claimed) return bad("This post is already being published", 409);

  const release = () => g.db.from("posts").update({ status: "Approved" }).eq("id", id).eq("status", "Publishing");

  let mediaId: string;
  try {
    const container = await graphPost<{ id: string }>(`/${ig.igId}/media`, { ...params, access_token: ig.token });

    // Instagram downloads and processes the file first. Wait until it says FINISHED.
    let state = "IN_PROGRESS";
    for (let i = 0; i < 16 && state === "IN_PROGRESS"; i++) {
      if (i > 0) await sleep(3000);
      const s = await graphGet<{ status_code?: string }>(`/${container.id}`, { fields: "status_code", access_token: ig.token });
      state = s.status_code ?? "FINISHED";
    }
    if (state === "IN_PROGRESS") throw new Error("Instagram is still processing the file. Wait a minute and press Publish again");
    if (state !== "FINISHED") throw new Error(`Instagram could not process the file (${state.toLowerCase()})`);

    const published = await graphPost<{ id: string }>(`/${ig.igId}/media_publish`, { creation_id: container.id, access_token: ig.token });
    mediaId = published.id;
  } catch (e) {
    await release();
    return bad(e instanceof Error ? e.message : "Publishing failed", 502);
  }

  let permalink: string | null = null;
  try {
    permalink = (await graphGet<{ permalink?: string }>(`/${mediaId}`, { fields: "permalink", access_token: ig.token })).permalink ?? null;
  } catch {
    // the post is live either way
  }

  const { data: saved, error: saveErr } = await g.db
    .from("posts").update({ status: "Published", external_id: mediaId, permalink }).eq("id", id).select("*").maybeSingle();
  if (saveErr || !saved) return bad("The post is live on Instagram, but saving its status failed", 500);
  return NextResponse.json(toPost(saved));
}
