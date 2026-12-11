import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { getSupabase } from "./supabase";

type Guard = { db: SupabaseClient; error?: undefined } | { db?: undefined; error: NextResponse };

// Every API route calls this first. 503 = database not set up (pages fall back to sample data),
// 401 = not signed in. The service-role client is only handed out after both checks pass.
export async function guard(): Promise<Guard> {
  const db = getSupabase();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!db || !url || !anon) {
    return { error: NextResponse.json({ error: "Database not configured" }, { status: 503 }) };
  }
  const jar = await cookies();
  const auth = createServerClient(url, anon, { cookies: { getAll: () => jar.getAll(), setAll: () => {} } });
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return { error: NextResponse.json({ error: "Not signed in" }, { status: 401 }) };
  return { db };
}

export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const bad = (msg: string, status = 400) => NextResponse.json({ error: msg }, { status });
export const dbFail = () => NextResponse.json({ error: "Database error" }, { status: 500 });
