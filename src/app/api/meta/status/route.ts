import { NextResponse } from "next/server";
import { dbFail, guard } from "@/lib/server";
import { metaConfig, type MetaAccount } from "@/lib/meta";

// What the browser may know about the Meta connection. Tokens are never included.
export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const configured = metaConfig() !== null;

  const { data, error } = await g.db.from("integration_tokens").select("expires_at, data").eq("platform", "meta").maybeSingle();
  if (error) return dbFail();

  const stored = data?.data as { accounts?: MetaAccount[]; diagnostics?: { fromMe: number; grantedPages: number } } | null;
  const accounts = (stored?.accounts ?? []).map((a) => ({
    pageName: a.pageName,
    instagramUsername: a.instagramUsername,
  }));
  return NextResponse.json({ configured, connected: Boolean(data), expiresAt: data?.expires_at ?? null, accounts, diagnostics: stored?.diagnostics ?? null });
}
