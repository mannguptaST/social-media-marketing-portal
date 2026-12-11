"use client";

import { useEffect, useState } from "react";
import { Card, PageHeader } from "@/components/ui";
import { kpis, weekly } from "@/lib/data";

type Analytics = {
  connected: boolean;
  error?: string;
  username?: string;
  followers?: number;
  following?: number;
  mediaCount?: number;
  reachDaily?: { day: string; value: number }[];
  week?: Record<string, number>;
  posts?: { id: string; caption?: string; media_type?: string; permalink?: string; timestamp?: string; like_count?: number; comments_count?: number }[];
};

const LABELS: [string, string][] = [
  ["views", "Views"],
  ["accounts_engaged", "Accounts engaged"],
  ["total_interactions", "Interactions"],
  ["likes", "Likes"],
  ["comments", "Comments"],
  ["saves", "Saves"],
  ["shares", "Shares"],
  ["profile_views", "Profile visits"],
];

export default function AnalyticsPage() {
  const [data, setData] = useState<Analytics | null | undefined>(undefined);
  useEffect(() => {
    let stale = false;
    fetch("/api/meta/analytics", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Analytics>) : null))
      .then((j) => { if (!stale) setData(j); })
      .catch(() => { if (!stale) setData(null); });
    return () => { stale = true; };
  }, []);

  const real = Boolean(data?.connected && !data.error);

  if (!real) {
    const max = Math.max(...weekly.map((w) => w.eng));
    return (
      <>
        <PageHeader title="Analytics" sub={data === undefined ? "Loading..." : "Sample data. Connect Instagram on the Integrations page to see real numbers"} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {kpis.map((k) => (
            <Card key={k.label}>
              <p className="text-xs text-slate-500">{k.label} (sample)</p>
              <p className="mt-1 text-2xl font-bold">{k.value}</p>
              <p className={`text-xs font-medium ${k.up ? "text-emerald-600" : "text-rose-600"}`}>{k.delta}</p>
            </Card>
          ))}
        </div>
        <Card className="mt-4">
          <p className="mb-3 font-semibold">Daily engagement (sample)</p>
          <div className="flex h-44 items-end gap-2">
            {weekly.map((w) => (
              <div key={w.d} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs text-slate-500">{w.eng}</span>
                <div className="w-full rounded-t bg-sky-500" style={{ height: `${(w.eng / max) * 100}%` }} />
                <span className="text-xs text-slate-500">{w.d}</span>
              </div>
            ))}
          </div>
        </Card>
      </>
    );
  }

  const days = data?.reachDaily ?? [];
  const max = Math.max(1, ...days.map((d) => d.value));
  const week = data?.week ?? {};
  return (
    <>
      <PageHeader title="Analytics" sub={`Live from @${data?.username}. Weekly figures cover the last 7 days`} />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card><p className="text-xs text-slate-500">Followers</p><p className="mt-1 text-2xl font-bold">{data?.followers}</p></Card>
        <Card><p className="text-xs text-slate-500">Following</p><p className="mt-1 text-2xl font-bold">{data?.following}</p></Card>
        <Card><p className="text-xs text-slate-500">Posts</p><p className="mt-1 text-2xl font-bold">{data?.mediaCount}</p></Card>
        {LABELS.filter(([k]) => k in week).slice(0, 1).map(([k, label]) => (
          <Card key={k}><p className="text-xs text-slate-500">{label} (7 days)</p><p className="mt-1 text-2xl font-bold">{week[k]}</p></Card>
        ))}
      </div>

      <Card className="mt-4">
        <p className="mb-3 font-semibold">Reach per day (last 14 days)</p>
        {days.length === 0 ? (
          <p className="text-sm text-slate-500">Instagram has no reach data for this account yet.</p>
        ) : (
          <div className="flex h-44 items-end gap-1">
            {days.map((d) => (
              <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs text-slate-500">{d.value}</span>
                <div className="w-full rounded-t bg-sky-500" style={{ height: `${(d.value / max) * 100}%` }} />
                <span className="text-[10px] text-slate-500">{d.day.slice(8)}</span>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-4">
        <p className="mb-3 font-semibold">Last 7 days</p>
        {Object.keys(week).length === 0 ? (
          <p className="text-sm text-slate-500">Instagram has not shared these numbers for this account yet. They usually appear once it has posts and a few days of activity.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {LABELS.filter(([k]) => k in week).map(([k, label]) => (
              <div key={k}><p className="text-xs text-slate-500">{label}</p><p className="text-xl font-bold">{week[k]}</p></div>
            ))}
          </div>
        )}
      </Card>

      <Card className="mt-4">
        <p className="mb-3 font-semibold">Recent posts</p>
        {(data?.posts ?? []).length === 0 ? (
          <p className="text-sm text-slate-500">No posts yet.</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {data?.posts?.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2 text-sm">
                <div className="min-w-0">
                  <p className="truncate font-medium">{p.caption?.slice(0, 80) || p.media_type}</p>
                  <p className="text-xs text-slate-500">{p.timestamp?.slice(0, 10)} · {p.media_type}</p>
                </div>
                <div className="shrink-0 text-xs text-slate-600">
                  {p.like_count ?? 0} likes · {p.comments_count ?? 0} comments
                  {p.permalink && <a href={p.permalink} target="_blank" rel="noreferrer" className="ml-2 text-emerald-700">Open</a>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
