import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { GOOGLE_SCOPES, googleConfig, googleRedirectUri } from "@/lib/google";

// Step 1: send the signed-in user to Google's permission screen.
export async function GET(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const cfg = googleConfig();
  if (!cfg) return NextResponse.json({ error: "Google is not configured (GOOGLE_CLIENT_ID / GOOGLE_CLIENT_SECRET)." }, { status: 503 });

  const origin = new URL(req.url).origin;
  const state = randomBytes(24).toString("hex");
  const dialog = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  dialog.searchParams.set("client_id", cfg.clientId);
  dialog.searchParams.set("redirect_uri", googleRedirectUri(origin));
  dialog.searchParams.set("response_type", "code");
  dialog.searchParams.set("scope", GOOGLE_SCOPES.join(" "));
  dialog.searchParams.set("access_type", "offline"); // gives us a refresh token
  dialog.searchParams.set("prompt", "consent"); // makes Google send the refresh token every time
  dialog.searchParams.set("state", state);

  const res = NextResponse.redirect(dialog);
  res.cookies.set("google_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/api/google" });
  return res;
}
