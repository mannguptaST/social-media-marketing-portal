"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Card, PageHeader } from "@/components/ui";

type Summary = {
  label: string;
  instagram: { username: string | null; followers: number | null; following: number | null; totalPosts: number | null; postedThisMonth: number; metrics: { label: string; value: number | string }[] } | null;
  content: { planned: number; published: number; approved: number; pending: number };
  outreach: { kind: string; firstMessages: number; replied: number }[];
  replies: { sent: number; waiting: number };
  tasks: { total: number; done: number };
  outreachByDate: { date: string; rewards: number; creators: number; total: number }[];
};

const noSubscribe = () => () => {};
const thisMonth = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit" }).format(new Date()).slice(0, 7);

function Stat({ label, value }: { label: string; value: number | string | null }) {
  return (
    <div>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="text-xl font-bold">{value ?? "n/a"}</p>
    </div>
  );
}

export default function Reports() {
  // The current month is only known in the browser (it depends on today's date), so the server renders "".
  const defaultMonth = useSyncExternalStore(noSubscribe, thisMonth, () => "");
  const [picked, setMonth] = useState("");
  const month = picked || defaultMonth;
  const [state, setState] = useState<{ month: string; data: Summary | null; status: number }>({ month: "", data: null, status: 0 });

  useEffect(() => {
    if (!month) return;
    let stale = false;
    fetch(`/api/reports/summary?month=${month}`, { cache: "no-store" })
      .then(async (r) => ({ status: r.status, data: r.ok ? ((await r.json()) as Summary) : null }))
      .catch(() => ({ status: 500, data: null }))
      .then((res) => { if (!stale) setState({ month, ...res }); });
    return () => { stale = true; };
  }, [month]);

  const loading = state.month !== month;
  const s = loading ? null : state.data;
  const noDb = !loading && state.status === 503;

  return (
    <>
      <PageHeader title="Monthly Report" sub={s?.label ?? "Pick a month"}>
        <div className="flex items-center gap-2">
          <input type="month" max={defaultMonth} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="rounded-lg border border-slate-200 p-1.5 text-sm" />
          {noDb || !month ? (
            <button disabled className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-400">Export to Excel</button>
          ) : (
            <a href={`/api/reports/export?month=${month}`} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">Export to Excel</a>
          )}
        </div>
      </PageHeader>

      {loading && <p className="text-sm text-slate-500">Loading...</p>}
      {noDb && <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">The database is not connected, so there is nothing to report yet.</p>}
      {!loading && !noDb && !s && <p className="rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not build the report. Refresh, or sign in again.</p>}

      {s && (
        <div className="grid gap-4 md:grid-cols-2">
          <Card className="md:col-span-2">
            <p className="mb-3 font-semibold">{s.instagram ? `Instagram (@${s.instagram.username})` : "Instagram"}</p>
            {s.instagram ? (
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <Stat label="Followers (today)" value={s.instagram.followers} />
                <Stat label="Posted this month" value={s.instagram.postedThisMonth} />
                {s.instagram.metrics.map((m) => <Stat key={m.label} label={m.label} value={m.value} />)}
              </div>
            ) : (
              <p className="text-sm text-slate-500">Not connected. Connect it on the Integrations page.</p>
            )}
          </Card>

          <Card>
            <p className="mb-3 font-semibold">Brand outreach: first messages</p>
            <div className="grid grid-cols-2 gap-3">
              {s.outreach.map((o) => (
                <div key={o.kind}>
                  <p className="text-xs text-slate-500">{o.kind}</p>
                  <p className="text-xl font-bold">{o.firstMessages}</p>
                  <p className="text-xs text-slate-500">{o.replied} replied</p>
                </div>
              ))}
            </div>
            {s.outreachByDate.length > 0 && (
              <table className="mt-3 w-full text-sm">
                <thead><tr className="text-left text-xs text-slate-500"><th className="font-medium">Date</th><th className="font-medium">Rewards</th><th className="font-medium">Creators</th><th className="font-medium">Total</th></tr></thead>
                <tbody>
                  {s.outreachByDate.map((r) => (
                    <tr key={r.date} className="border-t border-slate-100"><td className="py-1">{r.date}</td><td>{r.rewards}</td><td>{r.creators}</td><td className="font-medium">{r.total}</td></tr>
                  ))}
                </tbody>
              </table>
            )}
          </Card>

          <Card>
            <p className="mb-3 font-semibold">Content and team</p>
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Posts planned" value={s.content.planned} />
              <Stat label="Published" value={s.content.published} />
              <Stat label="Waiting for approval" value={s.content.pending} />
              <Stat label="Approved, not published" value={s.content.approved} />
              <Stat label="Replies sent (all time)" value={s.replies.sent} />
              <Stat label="Tasks done" value={`${s.tasks.done} / ${s.tasks.total}`} />
            </div>
          </Card>
        </div>
      )}
      <p className="mt-4 text-xs text-slate-500">The Excel file has these numbers plus sheets for outreach by date, the outreach list, the content calendar, Instagram posts, tasks and comment replies.</p>
    </>
  );
}
