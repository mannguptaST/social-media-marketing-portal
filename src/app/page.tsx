"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import DataBanner from "@/components/DataBanner";
import { kpis, meetings, posts as samplePosts, tasks as sampleTasks, weekly, type Post, type Task } from "@/lib/data";
import { useList } from "@/lib/useList";

type Live = { connected: boolean; error?: string; username?: string; followers?: number; following?: number; posts?: number; reach?: { day: string; value: number }[] };

export default function Dashboard() {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    let stale = false;
    fetch("/api/meta/insights", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Live>) : null))
      .then((j) => { if (!stale) setLive(j); })
      .catch(() => {});
    return () => { stale = true; };
  }, []);
  const real = Boolean(live?.connected && !live.error);
  const reachDays = live?.reach ?? [];
  const reachTotal = reachDays.reduce((a, d) => a + d.value, 0);
  const cards = real
    ? [
        { label: `Followers (@${live?.username})`, value: String(live?.followers ?? 0) },
        { label: "Following", value: String(live?.following ?? 0) },
        { label: "Posts", value: String(live?.posts ?? 0) },
        { label: "Reach (7 days)", value: reachDays.length ? String(reachTotal) : "n/a" },
      ]
    : kpis.map((k) => ({ label: `${k.label} (sample)`, value: k.value, delta: k.delta, up: k.up }));
  const bars = real
    ? reachDays.map((d) => ({ d: new Date(d.day + "T00:00:00").toLocaleDateString("en-IN", { weekday: "short" }), reach: d.value }))
    : weekly;

  const postList = useList<Post>("/api/posts", samplePosts);
  const taskList = useList<Task>("/api/tasks", sampleTasks);
  const posts = postList.items;
  const tasks = taskList.items;
  const pending = posts.filter((p) => p.status === "Pending approval");
  const max = Math.max(1, ...bars.map((w) => w.reach));
  return (
    <>
      <PageHeader title="Dashboard" sub={real ? "Instagram numbers are live from @" + live?.username + ". Meetings and other cards are still sample data" : "Numbers are sample data until Meta, YouTube and LinkedIn are connected"} />
      <DataBanner source={postList.source} empty={posts.length === 0 && tasks.length === 0} onSeeded={() => { postList.reload(); taskList.reload(); }} />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((k) => (
          <Card key={k.label}>
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-bold">{k.value}</p>
            {"delta" in k && <p className={`text-xs font-medium ${k.up ? "text-emerald-600" : "text-rose-600"}`}>{k.delta} vs last week</p>}
          </Card>
        ))}
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        <Card className="md:col-span-2">
          <p className="mb-3 font-semibold">Reach, last 7 days{real ? "" : " (sample)"}</p>
          {bars.length === 0 && <p className="text-sm text-slate-500">Instagram has no reach data for this account yet.</p>}
          <div className="flex h-40 items-end gap-2">
            {bars.map((w, i) => (
              <div key={w.d + i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                <div className="w-full rounded-t bg-emerald-500" style={{ height: `${(w.reach / max) * 100}%` }} />
                <span className="text-xs text-slate-500">{w.d}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold">Needs your approval</p>
            <Link href="/approvals" className="text-sm text-emerald-700">Open</Link>
          </div>
          {pending.length === 0 && <p className="text-sm text-slate-500">All clear.</p>}
          <ul className="space-y-2">
            {pending.map((p) => (
              <li key={p.id} className="text-sm">
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-slate-500">{p.platform} · {p.date}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold">Upcoming meetings</p>
            <Link href="/meetings" className="text-sm text-emerald-700">All</Link>
          </div>
          <ul className="space-y-2">
            {meetings.map((m) => (
              <li key={m.id} className="text-sm">
                <p className="font-medium">{m.title}</p>
                <p className="text-xs text-slate-500">{m.date} · {m.time}</p>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="md:col-span-2">
          <div className="mb-2 flex items-center justify-between">
            <p className="font-semibold">Team tasks</p>
            <Link href="/tasks" className="text-sm text-emerald-700">All</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {tasks.slice(0, 4).map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                <span>{t.title} <span className="text-xs text-slate-400">· {t.owner}</span></span>
                <Badge tone={statusTone(t.status)}>{t.status}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
