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
