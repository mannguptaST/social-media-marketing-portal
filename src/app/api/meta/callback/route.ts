import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { graphGet, metaConfig, redirectUri, type MetaAccount } from "@/lib/meta";

type TokenResponse = { access_token: string; expires_in?: number };
type IgNode = { id: string; username?: string };
type PageNode = { id: string; name: string; access_token: string; instagram_business_account?: IgNode; connected_instagram_account?: IgNode };
type PagesResponse = { data: PageNode[] };
type DebugToken = { data: { granular_scopes?: { scope: string; target_ids?: string[] }[] } };

const PAGE_FIELDS = "id,name,access_token,instagram_business_account{id,username},connected_instagram_account{id,username}";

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
      fields: PAGE_FIELDS,
      access_token: long.access_token,
    });

    const toAccount = (p: PageNode): MetaAccount => {
      const ig = p.instagram_business_account ?? p.connected_instagram_account;
      return { pageId: p.id, pageName: p.name, pageToken: p.access_token, instagramId: ig?.id ?? null, instagramUsername: ig?.username ?? null };
    };
    let accounts: MetaAccount[] = pages.data.map(toAccount);
    let grantedPages = 0;

    // /me/accounts can come back empty for Pages that were granted one by one (or that belong to a
    // business portfolio). Fall back to the exact Page IDs the user approved on Facebook's screen.
    if (accounts.length === 0) {
      try {
        const dbg = await graphGet<DebugToken>("/debug_token", { input_token: long.access_token, access_token: `${cfg.appId}|${cfg.secret}` });
        const ids = new Set<string>();
        for (const s of dbg.data.granular_scopes ?? []) {
          if (s.scope.startsWith("pages_")) s.target_ids?.forEach((id) => ids.add(id));
        }
        grantedPages = ids.size;
        const nodes = await Promise.all(
          [...ids].map((id) =>
            graphGet<PageNode>(`/${id}`, { fields: PAGE_FIELDS, access_token: long.access_token }).catch(() => null),
          ),
        );
        accounts = nodes.filter((n): n is PageNode => n !== null && Boolean(n.access_token)).map(toAccount);
      } catch {
        // keep the empty list; the Integrations page explains what is missing
      }
    }

    const { error } = await g.db.from("integration_tokens").upsert({
      platform: "meta",
      access_token: long.access_token,
      refresh_token: null,
      expires_at: long.expires_in ? new Date(Date.now() + long.expires_in * 1000).toISOString() : null,
      // Counts only, never tokens, to help explain an empty result
      data: { accounts, connected_at: new Date().toISOString(), diagnostics: { fromMe: pages.data.length, grantedPages } },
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
