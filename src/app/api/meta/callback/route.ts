import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { graphGet, metaConfig, redirectUri, type MetaAccount } from "@/lib/meta";

type TokenResponse = { access_token: string; expires_in?: number };
type PagesResponse = {
  data: { id: string; name: string; access_token: string; instagram_business_account?: { id: string; username?: string } }[];
};

// Step 2: Meta sends the user back here with a one-time code. We swap it for a long-lived token
// and keep it on the server only.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const back = (flag: string) => NextResponse.redirect(new URL(`/integrations?meta=${flag}`, url.origin));

  const g = await guard();
  if (g.error) return g.error;
  const cfg = metaConfig();
  if (!cfg) return back("not_configured");

  if (url.searchParams.get("error")) return back("denied");

  const state = url.searchParams.get("state");
  const code = url.searchParams.get("code");
  const cookieState = req.headers.get("cookie")?.match(/(?:^|; )meta_oauth_state=([^;]+)/)?.[1];
  if (!code || !state || !cookieState || state !== cookieState) return back("bad_state");

  try {
    const short = await graphGet<TokenResponse>("/oauth/access_token", {
      client_id: cfg.appId,
      client_secret: cfg.secret,
      redirect_uri: redirectUri(url.origin),
      code,
    });
    const long = await graphGet<TokenResponse>("/oauth/access_token", {
      grant_type: "fb_exchange_token",
      client_id: cfg.appId,
      client_secret: cfg.secret,
      fb_exchange_token: short.access_token,
    });
    const pages = await graphGet<PagesResponse>("/me/accounts", {
      fields: "id,name,access_token,instagram_business_account{id,username}",
      access_token: long.access_token,
    });

    const accounts: MetaAccount[] = pages.data.map((p) => ({
      pageId: p.id,
      pageName: p.name,
      pageToken: p.access_token,
      instagramId: p.instagram_business_account?.id ?? null,
      instagramUsername: p.instagram_business_account?.username ?? null,
    }));

    const { error } = await g.db.from("integration_tokens").upsert({
      platform: "meta",
      access_token: long.access_token,
      refresh_token: null,
      expires_at: long.expires_in ? new Date(Date.now() + long.expires_in * 1000).toISOString() : null,
      data: { accounts, connected_at: new Date().toISOString() },
    });
    if (error) return back("save_failed");
  } catch {
    return back("failed");
  }

  // The Integrations page shows which Pages and Instagram accounts were found.
  const res = back("connected");
  res.cookies.delete({ name: "meta_oauth_state", path: "/api/meta" });
  return res;
}
