import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { googleConfig } from "@/lib/google";

type GoogleData = { email?: string | null; channel?: string | null; scopes?: string[] };

// What the browser may know about the Google connection. Tokens are never included.
export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const { data, error } = await g.db.from("integration_tokens").select("refresh_token, data").eq("platform", "google").maybeSingle();
  if (error) return dbFail();

  const d = (data?.data ?? {}) as GoogleData;
  const scopes = d.scopes ?? [];
  return NextResponse.json({
    configured: googleConfig() !== null,
    connected: Boolean(data),
    // Without a refresh token the connection stops working after about an hour.
    hasRefreshToken: Boolean(data?.refresh_token),
    email: d.email ?? null,
    channel: d.channel ?? null,
    features: {
      youtube: scopes.some((s) => s.endsWith("/youtube.upload")),
      gmail: scopes.some((s) => s.endsWith("/gmail.send")),
      calendar: scopes.some((s) => s.endsWith("/calendar.events")),
    },
  });
}
