"use client";

import { useState } from "react";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { APP_NAME, APP_INITIAL } from "@/lib/brand";

export default function Login() {
  const supabase = getBrowserSupabase();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return;
    setBusy(true);
    setError("");
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) {
      setError("Wrong email or password.");
      setBusy(false);
      return;
    }
    window.location.href = "/"; // full reload so the server sees the new session cookie
  }

  return (
    <div className="mx-auto mt-16 max-w-sm rounded-xl border border-emerald-100 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-lg text-white">{APP_INITIAL}</span>
        <div>
          <p className="font-bold leading-none">{APP_NAME} Portal</p>
          <p className="text-xs text-slate-500">Sign in to continue</p>
        </div>
      </div>

      {!supabase ? (
        <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Login is not set up yet. Add the Supabase URL and anon key to the environment variables, then redeploy.
        </p>
      ) : (
        <form onSubmit={submit} className="space-y-3">
          <input type="email" required autoComplete="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-lg border border-slate-200 p-2 text-sm" />
          <input type="password" required autoComplete="current-password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} className="w-full rounded-lg border border-slate-200 p-2 text-sm" />
          {error && <p className="text-sm text-rose-600">{error}</p>}
          <button disabled={busy} className="w-full rounded-lg bg-emerald-600 py-2 text-sm font-medium text-white disabled:opacity-60">
            {busy ? "Signing in..." : "Sign in"}
          </button>
          <p className="text-xs text-slate-400">Invite only. Ask AAGIC for an account.</p>
        </form>
      )}
    </div>
  );
}
