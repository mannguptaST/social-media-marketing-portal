"use client";

import { useMemo, useState } from "react";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import type { OutreachItem } from "@/lib/data";
import { OUTREACH_CHANNELS, OUTREACH_KINDS, OUTREACH_STAGES } from "@/lib/mappers";
import { outreachTemplate } from "@/lib/outreachTemplates";
import { send, useList } from "@/lib/useList";

const none: OutreachItem[] = [];
const todayIST = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
const input = "rounded-lg border border-slate-200 p-2 text-sm";
const short = (k: string) => (k.endsWith("rewards") ? "Rewards" : "Creators");

export default function Outreach() {
  const list = useList<OutreachItem>("/api/outreach", none);
  const items = list.items;
  const live = list.source === "db";
  const [filter, setFilter] = useState<string>("All");
  const [error, setError] = useState("");
  const [form, setForm] = useState({ kind: OUTREACH_KINDS[0] as string, channel: "Email" as string, firstMessagedOn: "", bulk: "" });

  const stats = useMemo(() => {
    const byKind = OUTREACH_KINDS.map((k) => {
      const rows = items.filter((o) => o.kind === k);
      return {
        kind: k,
        total: rows.length,
        messaged: rows.filter((o) => o.firstMessagedOn).length,
        replied: rows.filter((o) => o.stage === "Replied").length,
      };
    });
    const dates = [...new Set(items.map((o) => o.firstMessagedOn).filter(Boolean))].sort().reverse();
    const perDate = dates.map((d) => {
      const day = items.filter((o) => o.firstMessagedOn === d);
      return { d, rewards: day.filter((o) => o.kind === OUTREACH_KINDS[0]).length, creators: day.filter((o) => o.kind === OUTREACH_KINDS[1]).length };
    });
    return { byKind, perDate };
  }, [items]);

  async function add() {
    const lines = form.bulk.split("\n").map((l) => l.trim()).filter(Boolean);
    if (lines.length === 0) return setError("Add at least one name.");
    if (lines.length > 200) return setError("Add up to 200 at a time.");
    // Each line is: name, then optionally an email or handle after a comma.
    const entries = lines.map((l) => {
      const [name, ...rest] = l.split(",");
      return {
        brand: name.trim(),
        contact: rest.join(",").trim(),
        kind: form.kind,
        channel: form.channel,
        firstMessagedOn: form.firstMessagedOn,
        draft: form.firstMessagedOn ? "" : outreachTemplate(form.kind, name.trim()),
      };
    });
    const saved = await send<OutreachItem[]>("POST", "/api/outreach", { items: entries });
    if (!saved) return setError("Could not save. Check the names and try again.");
    list.setItems((os) => [...saved, ...os]);
    setForm({ ...form, bulk: "" });
    setError("");
  }

  async function patch(id: string, body: Record<string, string>) {
    const saved = await send<OutreachItem>("PATCH", `/api/outreach/${id}`, body);
    if (!saved) return setError("Could not save that change. Try again.");
    setError("");
    list.setItems((os) => os.map((o) => (o.id === id ? saved : o)));
  }

  async function remove(id: string, name: string) {
    if (!window.confirm(`Remove ${name} from the list?`)) return;
    const ok = await send("DELETE", `/api/outreach/${id}`);
    if (!ok) return setError("Could not remove it. Try again.");
    list.setItems((os) => os.filter((o) => o.id !== id));
  }

  const shown = items.filter((o) => filter === "All" || o.kind === filter);

  return (
    <>
      <PageHeader title="Brand Outreach" sub="Track who got a first message, by date and type. The portal sends nothing: you log what the team sent" />
      {list.source === "sample" && <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">The database is not connected, so nothing can be saved here.</p>}
      {list.source === "error" && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not load data. Refresh the page, or sign in again.</p>}
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <div className="grid gap-3 md:grid-cols-2">
        {stats.byKind.map((s) => (
          <Card key={s.kind}>
            <p className="font-semibold">{s.kind}</p>
            <div className="mt-2 grid grid-cols-3 gap-2 text-center">
              <div><p className="text-2xl font-bold">{s.messaged}</p><p className="text-xs text-slate-500">First message sent</p></div>
              <div><p className="text-2xl font-bold">{s.total - s.messaged}</p><p className="text-xs text-slate-500">Not messaged yet</p></div>
              <div><p className="text-2xl font-bold">{s.replied}</p><p className="text-xs text-slate-500">Replied</p></div>
            </div>
          </Card>
        ))}
      </div>

      <Card className="mt-4">
        <p className="mb-2 font-semibold">First messages, date wise</p>
        {stats.perDate.length === 0 ? (
          <p className="text-sm text-slate-500">No first messages logged yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500">
                  <th className="py-1 pr-4 font-medium">Date</th>
                  <th className="py-1 pr-4 font-medium">Rewards</th>
                  <th className="py-1 pr-4 font-medium">Creators</th>
                  <th className="py-1 font-medium">Total</th>
                </tr>
              </thead>
              <tbody>
                {stats.perDate.map((r) => (
                  <tr key={r.d} className="border-t border-slate-100">
                    <td className="py-1.5 pr-4">{r.d}</td>
                    <td className="py-1.5 pr-4">{r.rewards}</td>
                    <td className="py-1.5 pr-4">{r.creators}</td>
                    <td className="py-1.5 font-medium">{r.rewards + r.creators}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {live && (
        <Card className="mt-4">
          <p className="mb-2 font-semibold">Add people</p>
          <div className="grid gap-2 md:grid-cols-4">
            <select className={input} value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
              {OUTREACH_KINDS.map((k) => <option key={k}>{k}</option>)}
            </select>
            <select className={input} value={form.channel} onChange={(e) => setForm({ ...form, channel: e.target.value })}>
              {OUTREACH_CHANNELS.map((c) => <option key={c}>{c}</option>)}
            </select>
            <label className="md:col-span-2 flex items-center gap-2 text-sm text-slate-500">
              Already messaged on
              <input type="date" max={todayIST()} className={`${input} min-w-0 flex-1`} value={form.firstMessagedOn} onChange={(e) => setForm({ ...form, firstMessagedOn: e.target.value })} />
            </label>
            <textarea
              className={`${input} md:col-span-3`}
              rows={4}
              placeholder={"One per line: name, email or handle\nExample Sportswear, partnerships@example.com\n@creator_handle"}
              value={form.bulk}
              onChange={(e) => setForm({ ...form, bulk: e.target.value })}
            />
            <button onClick={add} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Add to list</button>
          </div>
          <p className="mt-2 text-xs text-slate-500">Leave the date empty for people you have not messaged yet: each gets a draft to edit. Set a date to log messages that already went out.</p>
        </Card>
      )}

      <div className="mt-6 mb-2 flex flex-wrap items-center gap-2">
        {["All", ...OUTREACH_KINDS].map((k) => (
          <button key={k} onClick={() => setFilter(k)} className={`rounded-full px-3 py-1 text-sm ${filter === k ? "bg-emerald-600 text-white" : "border border-slate-200"}`}>
            {k === "All" ? "All" : short(k)}
          </button>
        ))}
        <span className="text-sm text-slate-500">{shown.length} people</span>
      </div>

      <div className="space-y-3">
        {shown.map((o) => (
          <Card key={o.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{o.brand}</p>
                <p className="text-xs text-slate-500">{short(o.kind)} · {o.channel}{o.contact ? ` · ${o.contact}` : ""}</p>
              </div>
              <Badge tone={statusTone(o.stage)}>{o.stage}</Badge>
            </div>
            {o.firstMessagedOn ? (
              <p className="mt-2 text-sm text-emerald-700">First message: {o.firstMessagedOn}</p>
            ) : (
              o.draft && (
                <details className="mt-2 text-sm">
                  <summary className="cursor-pointer text-slate-600">Draft</summary>
                  <textarea
                    className={`${input} mt-1 w-full`}
                    rows={7}
                    defaultValue={o.draft}
                    onBlur={(e) => { if (e.target.value !== o.draft) patch(o.id, { draft: e.target.value }); }}
                  />
                </details>
              )
            )}
            {live && (
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {!o.firstMessagedOn && (
                  <button onClick={() => patch(o.id, { stage: "Sent", firstMessagedOn: "today" })} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">
                    Mark first message sent today
                  </button>
                )}
                <select className={input} value={o.stage} onChange={(e) => patch(o.id, { stage: e.target.value })}>
                  {OUTREACH_STAGES.map((s) => <option key={s}>{s}</option>)}
                </select>
                <button onClick={() => remove(o.id, o.brand)} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-600">Remove</button>
              </div>
            )}
          </Card>
        ))}
        {shown.length === 0 && list.source === "db" && <p className="text-sm text-slate-500">No one here yet. Add people above.</p>}
      </div>
    </>
  );
}
