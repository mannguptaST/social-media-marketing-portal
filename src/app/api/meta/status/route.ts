import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { metaConfig, type InstagramAccount } from "@/lib/meta";

// What the browser may know about the Instagram connection. Tokens are never included.
export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const configured = metaConfig() !== null;

  const { data, error } = await g.db.from("integration_tokens").select("expires_at, data").eq("platform", "meta").maybeSingle();
  if (error) return dbFail();

  const ig = (data?.data as { instagram?: InstagramAccount } | null)?.instagram ?? null;
  return NextResponse.json({
    configured,
    connected: Boolean(data),
    expiresAt: data?.expires_at ?? null,
    instagram: ig ? { username: ig.username, accountType: ig.accountType } : null,
  });
}
