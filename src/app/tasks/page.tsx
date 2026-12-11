"use client";

import { useState } from "react";
import DataBanner from "@/components/DataBanner";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { tasks as sampleTasks, type Task } from "@/lib/data";
import { send, useList } from "@/lib/useList";

const STATUSES = ["To do", "In progress", "Waiting", "Done"];
const OWNERS = ["Intern", "Founder", "AAGIC"];

export default function Tasks() {
  const { items, setItems, source, reload } = useList<Task>("/api/tasks", sampleTasks);
  const [draft, setDraft] = useState({ title: "", owner: "Intern", due: "" });
  const [error, setError] = useState("");
  const live = source === "db";
  const input = "rounded-lg border border-slate-200 p-2 text-sm";

  async function setStatus(id: string, status: string) {
    if (live && !(await send<Task>("PATCH", `/api/tasks/${id}`, { status }))) return setError("Could not save that change.");
    setError("");
    setItems((ts) => ts.map((t) => (t.id === id ? { ...t, status } : t)));
  }

  async function add() {
    if (!draft.title.trim() || !draft.due) return setError("Add a title and a due date.");
    let task: Task | null;
    if (live) {
      task = await send<Task>("POST", "/api/tasks", draft);
      if (!task) return setError("Could not save the task.");
    } else {
      task = { id: "n" + Date.now(), ...draft, status: "To do" };
    }
    setError("");
    setItems((ts) => [...ts, task]);
    setDraft({ title: "", owner: "Intern", due: "" });
  }

  return (
    <>
      <PageHeader title="Team Tasks" sub="Weekly plan for the intern, the founder and AAGIC" />
      <DataBanner source={source} empty={items.length === 0} onSeeded={reload} />
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <Card className="mb-4">
        <div className="grid gap-2 md:grid-cols-5">
          <input className={`${input} md:col-span-2`} placeholder="New task" maxLength={200} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <select className={input} value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })}>
            {OWNERS.map((o) => <option key={o}>{o}</option>)}
          </select>
          <input type="date" className={input} value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
          <button onClick={add} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Add task</button>
        </div>
      </Card>

      <Card>
        <ul className="divide-y divide-slate-100">
          {items.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-slate-500">{t.owner} · due {t.due}</p>
              </div>
              <div className="flex items-center gap-2">
                <Badge tone={statusTone(t.status)}>{t.status}</Badge>
                <select aria-label="Change status" className="rounded-lg border border-slate-200 p-1 text-xs" value={t.status} onChange={(e) => setStatus(t.id, e.target.value)}>
                  {STATUSES.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </li>
          ))}
        </ul>
        {items.length === 0 && source !== "loading" && <p className="text-sm text-slate-500">No tasks yet.</p>}
      </Card>
    </>
  );
}
