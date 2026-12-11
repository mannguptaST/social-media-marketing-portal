import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { graphGet, loadInstagram } from "@/lib/meta";

type Total = { data: { name: string; total_value?: { value: number } }[] };
type Daily = { data: { values: { value: number; end_time: string }[] }[] };
type Media = { data: { id: string; caption?: string; media_type?: string; permalink?: string; timestamp?: string; like_count?: number; comments_count?: number }[] };

// Totals for the last 7 days. Each metric is asked for separately: if Instagram refuses one
// (new account, unsupported metric) the others still come back.
const METRICS = ["views", "accounts_engaged", "total_interactions", "likes", "comments", "saves", "shares", "profile_views"];

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const ig = await loadInstagram(g.db);
  if (!ig) return NextResponse.json({ connected: false });

  const until = Math.floor(Date.now() / 1000);
  const since = until - 7 * 86400;
  const base = { access_token: ig.token };

  const [profile, daily, posts, ...totals] = await Promise.allSettled([
    graphGet<{ username?: string; followers_count?: number; follows_count?: number; media_count?: number }>(`/${ig.igId}`, { fields: "username,followers_count,follows_count,media_count", ...base }),
    graphGet<Daily>(`/${ig.igId}/insights`, { metric: "reach", period: "day", since: String(until - 14 * 86400), until: String(until), ...base }),
    graphGet<Media>(`/${ig.igId}/media`, { fields: "id,caption,media_type,permalink,timestamp,like_count,comments_count", limit: "12", ...base }),
    ...METRICS.map((m) => graphGet<Total>(`/${ig.igId}/insights`, { metric: m, metric_type: "total_value", period: "day", since: String(since), until: String(until), ...base })),
  ]);

  if (profile.status !== "fulfilled") return NextResponse.json({ connected: true, error: "Instagram did not return data" });

  const week: Record<string, number> = {};
  totals.forEach((t, i) => {
    if (t.status === "fulfilled") week[METRICS[i]] = t.value.data[0]?.total_value?.value ?? 0;
  });

  return NextResponse.json({
    connected: true,
    username: profile.value.username ?? ig.username,
    followers: profile.value.followers_count ?? 0,
    following: profile.value.follows_count ?? 0,
    mediaCount: profile.value.media_count ?? 0,
    reachDaily: daily.status === "fulfilled" ? (daily.value.data[0]?.values ?? []).map((v) => ({ day: v.end_time.slice(0, 10), value: v.value })) : [],
    week,
    posts: posts.status === "fulfilled" ? posts.value.data : [],
  });
}
