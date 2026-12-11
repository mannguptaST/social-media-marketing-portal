"use client";

import { useEffect, useState } from "react";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { integrations } from "@/lib/data";

type MetaStatus = {
  configured: boolean;
  connected: boolean;
  expiresAt: string | null;
  accounts: { pageName: string; instagramUsername: string | null }[];
  diagnostics: { fromMe: number; grantedPages: number } | null;
};

type GoogleStatus = {
  configured: boolean;
  connected: boolean;
  hasRefreshToken: boolean;
  email: string | null;
  channel: string | null;
  features: { youtube: boolean; gmail: boolean; calendar: boolean };
};

type Flags = Record<string, { tone: string; text: string }>;

const flagMessages = (name: string): Flags => ({
  connected: { tone: "bg-emerald-50 text-emerald-800", text: `${name} connected.` },
  denied: { tone: "bg-amber-50 text-amber-800", text: `You cancelled the ${name} permission screen. Nothing was connected.` },
  bad_state: { tone: "bg-rose-50 text-rose-800", text: "The connection check failed. Please click Connect again." },
  not_configured: { tone: "bg-amber-50 text-amber-800", text: `The ${name} app keys are not set up yet.` },
  save_failed: { tone: "bg-rose-50 text-rose-800", text: `${name} connected, but saving it failed. Check the database setup.` },
  failed: { tone: "bg-rose-50 text-rose-800", text: `Could not finish connecting to ${name}. Try again.` },
});

function useStatus<T>(url: string, param: string) {
  const [data, setData] = useState<T | null>(null);
  const [flag, setFlag] = useState("");
  const [unavailable, setUnavailable] = useState(false);
  useEffect(() => {
    fetch(url, { cache: "no-store" })
      .then(async (r) => {
        setFlag(new URLSearchParams(window.location.search).get(param) ?? "");
        if (r.ok) setData(await r.json());
        else setUnavailable(true);
      })
      .catch(() => setUnavailable(true));
  }, [url, param]);
  return { data, flag, unavailable };
}

function ConnectCard(props: {
  title: string;
  sub: string;
  connected: boolean;
  configured: boolean;
  missingNote: string;
  connectHref: string;
  unavailable: boolean;
  lines: string[];
  warning?: string;
}) {
  const status = props.connected ? "Connected" : "Not connected";
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="font-semibold">{props.title}</p>
          <p className="text-xs text-slate-500">{props.sub}</p>
          {props.unavailable && <p className="mt-1 text-xs text-amber-700">Needs the database connected before it can be used.</p>}
          {!props.unavailable && !props.configured && <p className="mt-1 text-xs text-amber-700">{props.missingNote}</p>}
          {props.warning && <p className="mt-1 text-xs text-amber-700">{props.warning}</p>}
          {props.lines.map((l) => (
            <p key={l} className="mt-1 text-sm">{l}</p>
          ))}
        </div>
        <div className="flex flex-col items-end gap-2">
          <Badge tone={statusTone(status)}>{status}</Badge>
          {props.configured && (
            // A plain link on purpose: the browser must leave the app for the permission screen.
            <a href={props.connectHref} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">
              {props.connected ? "Reconnect" : "Connect"}
            </a>
          )}
        </div>
      </div>
    </Card>
  );
}

export default function Integrations() {
  const meta = useStatus<MetaStatus>("/api/meta/status", "meta");
  const google = useStatus<GoogleStatus>("/api/google/status", "google");

  const msg = flagMessages("Meta")[meta.flag] ?? flagMessages("Google")[google.flag];
  const others = integrations.filter((i) => !i.name.startsWith("Meta") && !i.name.startsWith("YouTube") && i.name !== "Gmail" && i.name !== "Google Calendar");

  const m = meta.data;
  const g = google.data;
  const metaLines = m?.accounts.map((a) => `${a.pageName}${a.instagramUsername ? ` · @${a.instagramUsername}` : ""}`) ?? [];
  const metaWarning = !m?.connected
    ? undefined
    : m.accounts.length === 0
      ? `Connected, but no Facebook Page came back (Pages from Meta: ${m.diagnostics?.fromMe ?? 0}, Pages granted: ${m.diagnostics?.grantedPages ?? 0}). Click Reconnect and tick the StepQ Officials Page.`
      : !m.accounts.some((a) => a.instagramUsername)
        ? "Page found, but no Instagram Professional account is linked to it."
        : undefined;

  const googleLines: string[] = [];
  if (g?.email) googleLines.push(g.email);
  if (g?.channel) googleLines.push(`YouTube channel: ${g.channel}`);
  if (g?.connected) {
    googleLines.push(`Can use: ${[g.features.youtube && "YouTube", g.features.gmail && "Gmail", g.features.calendar && "Calendar"].filter(Boolean).join(", ") || "nothing yet"}`);
  }
  const googleWarning = g?.connected && !g.hasRefreshToken ? "Google did not give a long-lived token. Click Reconnect and accept all permissions." : undefined;

  return (
    <>
      <PageHeader title="Integrations" sub="Connect each account once. Tokens are stored on the server, never in the browser." />
      {msg && <p className={`mb-4 rounded-lg p-3 text-sm ${msg.tone}`}>{msg.text}</p>}

      <div className="space-y-3">
        <ConnectCard
          title="Meta (Instagram + Facebook)"
          sub="Publish, comments, insights"
          connected={Boolean(m?.connected)}
          configured={Boolean(m?.configured)}
          missingNote="Waiting for the Meta app ID and secret to be added."
          connectHref="/api/meta/connect"
          unavailable={meta.unavailable}
          lines={metaLines}
          warning={metaWarning}
        />
        <ConnectCard
          title="Google (YouTube, Gmail, Calendar)"
          sub="Upload videos, send approved outreach emails, meeting reminders"
          connected={Boolean(g?.connected)}
          configured={Boolean(g?.configured)}
          missingNote="Waiting for the Google client ID and secret to be added."
          connectHref="/api/google/connect"
          unavailable={google.unavailable}
          lines={googleLines}
          warning={googleWarning}
        />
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
