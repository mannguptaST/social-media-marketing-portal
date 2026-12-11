import type { Post, Reply, Task } from "./data";

export const PLATFORMS = ["Instagram", "YouTube", "LinkedIn", "Facebook"] as const;
export const FORMATS = ["Reel", "Post", "Carousel", "Story", "Video"] as const;
// The UI may only move a post between these. "Scheduled" and "Published" are set by the
// publishing job once the platform APIs are connected, never by a button click.
export const POST_PATCH_STATUSES = ["Draft", "Pending approval", "Approved"] as const;
export const TASK_STATUSES = ["To do", "In progress", "Waiting", "Done"] as const;
export const TASK_OWNERS = ["Intern", "Founder", "AAGIC"] as const;
export const REPLY_PATCH_STATUSES = ["Needs approval", "Approved", "Skipped"] as const;

export function oneOf<T extends readonly string[]>(list: T, v: unknown): v is T[number] {
  return typeof v === "string" && (list as readonly string[]).includes(v);
}

const IST = "Asia/Kolkata";
const dateFmt = new Intl.DateTimeFormat("en-CA", { timeZone: IST, year: "numeric", month: "2-digit", day: "2-digit" });
const timeFmt = new Intl.DateTimeFormat("en-GB", { timeZone: IST, hour: "2-digit", minute: "2-digit", hour12: false });

type Row = Record<string, string | null>;

export function toPost(r: Row): Post {
  const d = r.scheduled_at ? new Date(r.scheduled_at) : null;
  return {
    id: r.id as string,
    title: r.title as string,
    caption: r.caption ?? "",
    platform: r.platform as Post["platform"],
    format: r.format as Post["format"],
    date: d ? dateFmt.format(d) : "",
    time: d ? timeFmt.format(d) : "",
    status: r.status as Post["status"],
    mediaUrl: r.media_url ?? undefined,
    permalink: r.permalink ?? undefined,
  };
}

export const toScheduledAt = (date: string, time: string) => `${date}T${time}:00+05:30`;

export const toTask = (r: Row): Task => ({
  id: r.id as string,
  title: r.title as string,
  owner: r.owner ?? "",
  due: r.due ?? "",
  status: r.status as string,
});

export const toReply = (r: Row): Reply => ({
  id: r.id as string,
  user: r.author ?? "",
  text: r.body ?? "",
  suggested: r.suggested_reply ?? "",
  status: r.status as string,
});

export const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v));
export const isTime = (v: unknown): v is string => typeof v === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

// Only files uploaded to our own public "media" bucket may be attached to a post.
export function isMediaUrl(v: unknown): v is string {
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
  return typeof v === "string" && Boolean(base) && v.startsWith(`${base}/storage/v1/object/public/media/`) && /\.(jpe?g|mp4|mov)$/i.test(v);
}
