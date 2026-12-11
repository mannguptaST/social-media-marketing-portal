import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { guard } from "@/lib/server";
import { META_SCOPES, metaConfig, redirectUri } from "@/lib/meta";

// Step 1: send the signed-in user to Meta's permission screen.
export async function GET(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const cfg = metaConfig();
  if (!cfg) return NextResponse.json({ error: "Meta app is not configured (META_APP_ID / META_APP_SECRET)." }, { status: 503 });

  const origin = new URL(req.url).origin;
  const state = randomBytes(24).toString("hex");
  const dialog = new URL(`https://www.facebook.com/${process.env.META_GRAPH_VERSION || "v23.0"}/dialog/oauth`);
  dialog.searchParams.set("client_id", cfg.appId);
  dialog.searchParams.set("redirect_uri", redirectUri(origin));
  dialog.searchParams.set("state", state);
  // Facebook Login for Business uses a saved "configuration" in place of a scope list.
  const configId = process.env.META_CONFIG_ID;
  if (configId) dialog.searchParams.set("config_id", configId);
  else dialog.searchParams.set("scope", META_SCOPES.join(","));
  dialog.searchParams.set("response_type", "code");

  const res = NextResponse.redirect(dialog);
  // The state is checked again in the callback, so a forged callback can't connect an account.
  res.cookies.set("meta_oauth_state", state, { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax", maxAge: 600, path: "/api/meta" });
  return res;
}
