// Builds the monthly report from the database and the connected Instagram account. Server-only.
import type { SupabaseClient } from "@supabase/supabase-js";
import { graphGet, loadInstagram } from "./meta";
import { OUTREACH_KINDS, toOutreach, toPost, toReply, toTask } from "./mappers";

export const isMonth = (v: unknown): v is string => typeof v === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(v);

export function currentMonthIST() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);
}

// Month boundaries in India time.
export function monthRange(month: string) {
  const [y, m] = month.split("-").map(Number);
  const next = m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, "0")}`;
  return {
    start: new Date(`${month}-01T00:00:00+05:30`),
    end: new Date(`${next}-01T00:00:00+05:30`),
    firstDay: `${month}-01`,
    nextFirstDay: `${next}-01`,
    label: new Date(`${month}-15T00:00:00Z`).toLocaleDateString("en-IN", { month: "long", year: "numeric", timeZone: "UTC" }),
  };
}

type IgMedia = { id: string; caption?: string; media_type?: string; permalink?: string; timestamp?: string; like_count?: number; comments_count?: number };

const IG_METRICS: [string, string][] = [
  ["reach", "Accounts reached"],
  ["views", "Views"],
  ["accounts_engaged", "Accounts engaged"],
  ["total_interactions", "Interactions"],
  ["likes", "Likes"],
  ["comments", "Comments"],
  ["saves", "Saves"],
  ["shares", "Shares"],
  ["profile_views", "Profile visits"],
];

async function instagramPart(db: SupabaseClient, start: Date, end: Date) {
  const ig = await loadInstagram(db);
  if (!ig) return null;
  const base = { access_token: ig.token };
  const now = new Date();
  const until = Math.floor(Math.min(end.getTime(), now.getTime()) / 1000);
  // Instagram allows at most 30 days per request; a 31-day month loses its first day.
  const since = Math.max(Math.floor(start.getTime() / 1000), until - 30 * 86400);

  const [profile, media, ...totals] = await Promise.allSettled([
    graphGet<{ username?: string; followers_count?: number; follows_count?: number; media_count?: number }>(`/${ig.igId}`, { fields: "username,followers_count,follows_count,media_count", ...base }),
    graphGet<{ data: IgMedia[] }>(`/${ig.igId}/media`, { fields: "id,caption,media_type,permalink,timestamp,like_count,comments_count", limit: "100", ...base }),
    ...(since < until
      ? IG_METRICS.map(([m]) =>
          graphGet<{ data: { total_value?: { value: number } }[] }>(`/${ig.igId}/insights`, { metric: m, metric_type: "total_value", period: "day", since: String(since), until: String(until), ...base }),
        )
      : []),
  ]);

  const metrics: { label: string; value: number | string }[] = IG_METRICS.map(([, label], i) => {
    const t = totals[i];
    return { label, value: t && t.status === "fulfilled" ? (t.value.data[0]?.total_value?.value ?? 0) : "not available" };
  });

  const posts = media.status === "fulfilled"
    ? media.value.data.filter((p) => p.timestamp && new Date(p.timestamp) >= start && new Date(p.timestamp) < end)
    : [];

  return {
    username: profile.status === "fulfilled" ? (profile.value.username ?? ig.username) : ig.username,
    followers: profile.status === "fulfilled" ? (profile.value.followers_count ?? 0) : null,
    following: profile.status === "fulfilled" ? (profile.value.follows_count ?? 0) : null,
    totalPosts: profile.status === "fulfilled" ? (profile.value.media_count ?? 0) : null,
    metrics,
    posts,
  };
}

export async function buildReport(db: SupabaseClient, month: string) {
  const r = monthRange(month);
  const [posts, outreach, tasks, replies, instagram] = await Promise.all([
    db.from("posts").select("*").gte("scheduled_at", r.start.toISOString()).lt("scheduled_at", r.end.toISOString()).order("scheduled_at"),
    db.from("outreach").select("*").order("first_messaged_on", { ascending: true, nullsFirst: false }),
    db.from("tasks").select("*").gte("due", r.firstDay).lt("due", r.nextFirstDay).order("due"),
    db.from("comment_replies").select("*").order("id"),
    instagramPart(db, r.start, r.end).catch(() => null),
  ]);
  if (posts.error || outreach.error || tasks.error || replies.error) throw new Error("Database error");

  const postList = (posts.data ?? []).map(toPost);
  const outreachAll = (outreach.data ?? []).map(toOutreach);
  const outreachMonth = outreachAll.filter((o) => o.firstMessagedOn >= r.firstDay && o.firstMessagedOn < r.nextFirstDay);
  const taskList = (tasks.data ?? []).map(toTask);
  const replyList = (replies.data ?? []).map(toReply);

  const dates = [...new Set(outreachMonth.map((o) => o.firstMessagedOn))].sort();
  const outreachByDate = dates.map((d) => {
    const day = outreachMonth.filter((o) => o.firstMessagedOn === d);
    const rewards = day.filter((o) => o.kind === OUTREACH_KINDS[0]).length;
    const creators = day.filter((o) => o.kind === OUTREACH_KINDS[1]).length;
    return { date: d, rewards, creators, total: rewards + creators };
  });

  const count = <T,>(xs: T[], f: (x: T) => boolean) => xs.filter(f).length;
  const summary = {
    month,
    label: r.label,
    instagram: instagram && { username: instagram.username, followers: instagram.followers, following: instagram.following, totalPosts: instagram.totalPosts, metrics: instagram.metrics, postedThisMonth: instagram.posts.length },
    content: {
      planned: postList.length,
      published: count(postList, (p) => p.status === "Published"),
      approved: count(postList, (p) => p.status === "Approved"),
      pending: count(postList, (p) => p.status === "Pending approval"),
    },
    outreach: OUTREACH_KINDS.map((k) => ({
      kind: k,
      firstMessages: count(outreachMonth, (o) => o.kind === k),
      replied: count(outreachMonth, (o) => o.kind === k && o.stage === "Replied"),
    })),
    replies: { sent: count(replyList, (c) => c.status === "Sent"), waiting: count(replyList, (c) => c.status === "Needs approval" || c.status === "Approved") },
    tasks: { total: taskList.length, done: count(taskList, (t) => t.status === "Done") },
  };

  return { summary, posts: postList, igPosts: instagram?.posts ?? [], outreachByDate, outreachMonth, tasks: taskList, replies: replyList };
}

export type Report = Awaited<ReturnType<typeof buildReport>>;
export type ReportSummary = Report["summary"];
