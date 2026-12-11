"use client";

import { useEffect, useState } from "react";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { integrations } from "@/lib/data";

type MetaStatus = {
  configured: boolean;
  connected: boolean;
  expiresAt: string | null;
  accounts: { pageName: string; instagramUsername: string | null }[];
};

const messages: Record<string, { tone: string; text: string }> = {
  connected: { tone: "bg-emerald-50 text-emerald-800", text: "Meta connected." },
  denied: { tone: "bg-amber-50 text-amber-800", text: "You cancelled the Meta permission screen. Nothing was connected." },
  bad_state: { tone: "bg-rose-50 text-rose-800", text: "The connection check failed. Please click Connect Meta again." },
  not_configured: { tone: "bg-amber-50 text-amber-800", text: "The Meta app keys are not set up yet." },
  save_failed: { tone: "bg-rose-50 text-rose-800", text: "Meta connected, but saving it failed. Check the database setup." },
  failed: { tone: "bg-rose-50 text-rose-800", text: "Could not finish connecting to Meta. Try again." },
};

export default function Integrations() {
  const [meta, setMeta] = useState<MetaStatus | null>(null);
  const [flag, setFlag] = useState("");
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    fetch("/api/meta/status", { cache: "no-store" })
      .then(async (r) => {
        setFlag(new URLSearchParams(window.location.search).get("meta") ?? "");
        if (r.ok) setMeta(await r.json());
        else setUnavailable(true);
      })
      .catch(() => setUnavailable(true));
  }, []);

  const msg = messages[flag];
  const others = integrations.filter((i) => !i.name.startsWith("Meta"));
  const status = meta?.connected ? "Connected" : "Not connected";
  const hasInstagram = meta?.accounts.some((a) => a.instagramUsername);

  return (
    <>
      <PageHeader title="Integrations" sub="Connect each account once. Tokens are stored on the server, never in the browser." />
      {msg && <p className={`mb-4 rounded-lg p-3 text-sm ${msg.tone}`}>{msg.text}</p>}

      <div className="space-y-3">
        <Card>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-semibold">Meta (Instagram + Facebook)</p>
              <p className="text-xs text-slate-500">Publish, comments, insights</p>
              {unavailable && <p className="mt-1 text-xs text-amber-700">Needs the database connected before it can be used.</p>}
              {meta && !meta.configured && <p className="mt-1 text-xs text-amber-700">Waiting for the Meta app ID and secret to be added.</p>}
              {meta?.connected && !hasInstagram && (
                <p className="mt-1 text-xs text-amber-700">Connected, but no Instagram Professional account is linked to your Facebook Page.</p>
              )}
              {meta?.accounts.map((a) => (
                <p key={a.pageName} className="mt-1 text-sm">
                  {a.pageName}{a.instagramUsername ? ` · @${a.instagramUsername}` : ""}
                </p>
              ))}
              {meta?.expiresAt && <p className="mt-1 text-xs text-slate-400">Renew before {new Date(meta.expiresAt).toLocaleDateString("en-IN")}</p>}
            </div>
            <div className="flex flex-col items-end gap-2">
              <Badge tone={statusTone(status)}>{status}</Badge>
              {meta?.configured && (
                // A plain link on purpose: the browser must leave the app for Meta's permission screen.
                <a href="/api/meta/connect" className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">
                  {meta.connected ? "Reconnect" : "Connect Meta"}
                </a>
              )}
            </div>
          </div>
        </Card>

        {others.map((i) => (
          <Card key={i.name}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{i.name}</p>
                <p className="text-xs text-slate-500">{i.scopes}</p>
                {i.note && <p className="mt-1 text-xs text-amber-700">{i.note}</p>}
              </div>
              <Badge tone={statusTone(i.status)}>{i.status}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
