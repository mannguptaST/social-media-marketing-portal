// Server-only helpers for the Instagram connection ("Instagram API with Instagram Login").
// This route signs in with an Instagram professional account directly. No Facebook Page is needed.

export const IG_GRAPH_VERSION = process.env.META_GRAPH_VERSION || "v23.0";
export const IG_GRAPH = `https://graph.instagram.com/${IG_GRAPH_VERSION}`;

// Permissions we ask for. Messaging (instagram_business_manage_messages) is left out for now.
export const META_SCOPES = [
  "instagram_business_basic",
  "instagram_business_content_publish",
  "instagram_business_manage_comments",
  "instagram_business_manage_insights",
];

// Uses the *Instagram* app ID and secret shown under Use cases -> Instagram -> "API setup with
// Instagram login". They are different from the main Meta App ID and secret.
export function metaConfig() {
  const appId = process.env.INSTAGRAM_APP_ID;
  const secret = process.env.INSTAGRAM_APP_SECRET;
  return appId && secret ? { appId, secret } : null;
}

export const redirectUri = (origin: string) => `${origin}/api/meta/callback`;

export type InstagramAccount = {
  userId: string;
  username: string | null;
  accountType: string | null;
};
