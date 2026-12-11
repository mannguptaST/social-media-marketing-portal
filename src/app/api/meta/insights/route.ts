import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { graphGet, loadInstagram } from "@/lib/meta";

type Profile = { username?: string; followers_count?: number; follows_count?: number; media_count?: number };
type Insights = { data: { name: string; values: { value: number; end_time: string }[] }[] };

// Live numbers for the dashboard, read from the connected Instagram account.
export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const ig = await loadInstagram(g.db);
  if (!ig) return NextResponse.json({ connected: false });

  try {
    const profile = await graphGet<Profile>(`/${ig.igId}`, { fields: "username,followers_count,follows_count,media_count", access_token: ig.token });
    // Reach per day for the last 7 days. Instagram may refuse this for very new or tiny accounts.
    let reach: { day: string; value: number }[] = [];
    try {
      const until = Math.floor(Date.now() / 1000);
      const ins = await graphGet<Insights>(`/${ig.igId}/insights`, { metric: "reach", period: "day", since: String(until - 7 * 86400), until: String(until), access_token: ig.token });
      reach = (ins.data[0]?.values ?? []).map((v) => ({ day: v.end_time.slice(0, 10), value: v.value }));
    } catch {
      // leave empty
    }
    return NextResponse.json({
      connected: true,
      username: profile.username ?? ig.username,
      followers: profile.followers_count ?? 0,
      following: profile.follows_count ?? 0,
      posts: profile.media_count ?? 0,
      reach,
    });
  } catch {
    return NextResponse.json({ connected: true, error: "Instagram did not return data" });
  }
}
