import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { googleConfig, googleGet, googleRedirectUri, type GoogleTokenResponse } from "@/lib/google";

type UserInfo = { email?: string };
type Channels = { items?: { snippet?: { title?: string } }[] };

// Step 2: Google sends the user back with a one-time code. We swap it for tokens and keep
// them on the server only.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (flag: string) => NextResponse.redirect(new URL(`/integrations?google=${flag}`, url.origin));

  const g = await guard();
  if (g.error) return g.error;
  const cfg = googleConfig();
  if (!cfg) return back("not_configured");
  if (url.searchParams.get("error")) return back("denied");

  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const cookieState = req.headers.get("cookie")?.match(/(?:^|; )google_oauth_state=([^;]+)/)?.[1];
  if (!code || !state || !cookieState || state !== cookieState) return back("bad_state");

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: cfg.clientId,
        client_secret: cfg.secret,
        redirect_uri: googleRedirectUri(url.origin),
        grant_type: "authorization_code",
      }),
      cache: "no-store",
    });
    if (!tokenRes.ok) return back("failed");
    const tokens = (await tokenRes.json()) as GoogleTokenResponse;

    const info = await googleGet<UserInfo>("https://www.googleapis.com/oauth2/v3/userinfo", tokens.access_token);
    // The channel lookup is best effort: a Google account without a YouTube channel still connects.
    const channels = await googleGet<Channels>("https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true", tokens.access_token).catch(() => ({}) as Channels);

    const { error } = await g.db.from("integration_tokens").upsert({
      platform: "google",
      access_token: tokens.access_token,
      refresh_token: tokens.refresh_token ?? null,
      expires_at: new Date(Date.now() + tokens.expires_in * 1000).toISOString(),
      data: {
        email: info.email ?? null,
        channel: channels.items?.[0]?.snippet?.title ?? null,
        scopes: tokens.scope.split(" "),
        connected_at: new Date().toISOString(),
      },
    });
    if (error) return back("save_failed");
  } catch {
    return back("failed");
  }

  const res = back("connected");
  res.cookies.delete({ name: "google_oauth_state", path: "/api/google" });
  return res;
}
