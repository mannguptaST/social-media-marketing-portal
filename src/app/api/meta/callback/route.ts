import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { IG_GRAPH, metaConfig, redirectUri, type InstagramAccount } from "@/lib/meta";

type ShortToken = { access_token?: string; user_id?: string | number; data?: { access_token: string; user_id: string | number }[] };
type LongToken = { access_token: string; expires_in: number };
type Profile = { user_id?: string; id?: string; username?: string; account_type?: string };

// Step 2: Instagram sends the user back with a one-time code. We swap it for a 60-day token and
// keep it on the server only.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (flag: string) => NextResponse.redirect(new URL(`/integrations?meta=${flag}`, url.origin));

  const g = await guard();
  if (g.error) return g.error;
  const cfg = metaConfig();
  if (!cfg) return back("not_configured");
  if (url.searchParams.get("error")) return back("denied");

  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code")?.replace(/#_$/, "");
  const cookieState = req.headers.get("cookie")?.match(/(?:^|; )meta_oauth_state=([^;]+)/)?.[1];
  if (!code || !state || !cookieState || state !== cookieState) return back("bad_state");

  try {
    // 1) code -> short-lived token (about 1 hour)
    const shortRes = await fetch("https://api.instagram.com/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: cfg.appId,
        client_secret: cfg.secret,
        grant_type: "authorization_code",
        redirect_uri: redirectUri(url.origin),
        code,
      }),
      cache: "no-store",
    });
    if (!shortRes.ok) return back("failed");
    const shortBody = (await shortRes.json()) as ShortToken;
    const short = shortBody.data?.[0] ?? shortBody;
    if (!short.access_token) return back("failed");

    // 2) short-lived -> long-lived token (60 days)
    const longRes = await fetch(
      `https://graph.instagram.com/access_token?${new URLSearchParams({
        grant_type: "ig_exchange_token",
        client_secret: cfg.secret,
        access_token: short.access_token,
      })}`,
      { cache: "no-store" },
    );
    if (!longRes.ok) return back("failed");
    const long = (await longRes.json()) as LongToken;

    // 3) who connected
    const profileRes = await fetch(`${IG_GRAPH}/me?${new URLSearchParams({ fields: "user_id,username,account_type", access_token: long.access_token })}`, { cache: "no-store" });
    if (!profileRes.ok) return back("failed");
    const profile = (await profileRes.json()) as Profile;
    const account: InstagramAccount = {
      userId: String(profile.user_id ?? profile.id ?? short.user_id ?? ""),
      username: profile.username ?? null,
      accountType: profile.account_type ?? null,
    };

    const { error } = await g.db.from("integration_tokens").upsert({
      platform: "meta",
      access_token: long.access_token,
      refresh_token: null, // Instagram long-lived tokens are refreshed with themselves before they expire
      expires_at: new Date(Date.now() + long.expires_in * 1000).toISOString(),
      data: { instagram: account, connected_at: new Date().toISOString() },
    });
    if (error) return back("save_failed");
  } catch {
    return back("failed");
  }

  const res = back("connected");
  res.cookies.delete({ name: "meta_oauth_state", path: "/api/meta" });
  return res;
}
