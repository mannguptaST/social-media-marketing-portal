// Server-only helpers for the Google connection (YouTube, Gmail, Calendar).

// Permissions we ask for. Each one maps to a feature:
//  youtube.upload      -> publish videos
//  youtube.readonly    -> read the channel and its stats
//  gmail.send          -> send brand outreach emails (only after approval in the portal)
//  calendar.events     -> meeting reminders
export const GOOGLE_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/youtube.upload",
  "https://www.googleapis.com/auth/youtube.readonly",
  "https://www.googleapis.com/auth/gmail.send",
  "https://www.googleapis.com/auth/calendar.events",
];

export function googleConfig() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const secret = process.env.GOOGLE_CLIENT_SECRET;
  return clientId && secret ? { clientId, secret } : null;
}

export const googleRedirectUri = (origin: string) => `${origin}/api/google/callback`;

export type GoogleTokenResponse = {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  scope: string;
};

export async function googleGet<T>(url: string, accessToken: string): Promise<T> {
  const r = await fetch(url, { headers: { Authorization: `Bearer ${accessToken}` }, cache: "no-store" });
  if (!r.ok) throw new Error(`Google API failed (${r.status})`);
  return (await r.json()) as T;
}
