import { createClient } from "@supabase/supabase-js";

// Server-side client. Returns null until the env vars are set, so the portal still runs on sample data.
export function getSupabase() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}
