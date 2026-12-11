// Server-only helpers for the Meta (Instagram + Facebook) connection.

export const GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v23.0";
export const GRAPH = `https://graph.facebook.com/${GRAPH_VERSION}`;

// Permissions we ask for. Messaging (instagram_manage_messages) is deliberately left out for now.
export const META_SCOPES = [
  "instagram_basic",
  "instagram_content_publish",
  "instagram_manage_comments",
  "instagram_manage_insights",
  "pages_show_list",
  "pages_read_engagement",
];

export function metaConfig() {
  const appId = process.env.META_APP_ID;
  const secret = process.env.META_APP_SECRET;
  return appId && secret ? { appId, secret } : null;
}

export const redirectUri = (origin: string) => `${origin}/api/meta/callback`;

export type MetaAccount = {
  pageId: string;
  pageName: string;
  pageToken: string; // never sent to the browser
  instagramId: string | null;
  instagramUsername: string | null;
};

export async function graphGet<T>(path: string, params: Record<string, string>): Promise<T> {
  const url = `${GRAPH}${path}?${new URLSearchParams(params).toString()}`;
  const r = await fetch(url, { cache: "no-store" });
  if (!r.ok) throw new Error(`Meta API ${path} failed (${r.status})`);
  return (await r.json()) as T;
}

// POST to the Graph API. Throws Meta's own error message (never the token) so the UI can show it.
export async function graphPost<T>(path: string, params: Record<string, string>): Promise<T> {
  const r = await fetch(`${GRAPH}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(params).toString(),
    cache: "no-store",
  });
  const j = (await r.json().catch(() => null)) as (T & { error?: { message?: string } }) | null;
  if (!r.ok || !j || j.error) throw new Error(j?.error?.message ?? `Meta API ${path} failed (${r.status})`);
  return j;
}

// The connected Instagram account and the Page token that can act for it. Server-only.
export async function loadInstagram(db: import("@supabase/supabase-js").SupabaseClient) {
  const { data } = await db.from("integration_tokens").select("data").eq("platform", "meta").maybeSingle();
  const accounts = ((data?.data as { accounts?: MetaAccount[] } | null)?.accounts ?? []).filter((a) => a.instagramId);
  const a = accounts[0];
  return a ? { igId: a.instagramId as string, username: a.instagramUsername, token: a.pageToken } : null;
}
