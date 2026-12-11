"use client";

import { useState } from "react";
import DataBanner from "@/components/DataBanner";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { comments as sampleComments, posts as samplePosts, type Post, type Reply } from "@/lib/data";
import { send, useList } from "@/lib/useList";

const samplePending = samplePosts.filter((p) => p.status === "Pending approval");

export default function Approvals() {
  const posts = useList<Post>("/api/posts?status=Pending approval", samplePending);
  const replies = useList<Reply>("/api/comments", sampleComments);
  const [draft, setDraft] = useState({ title: "", caption: "", platform: "Instagram", date: "", time: "12:00" });
  const [error, setError] = useState("");

  const live = posts.source === "db";

  async function decide(id: string, status: Post["status"]) {
    if (live) {
      const saved = await send<Post>("PATCH", `/api/posts/${id}`, { status });
      if (!saved) return setError("Could not save that change. Try again.");
    }
    setError("");
    posts.setItems((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));
  }

  async function decideReply(id: string) {
    if (replies.source === "db") {
      const saved = await send<Reply>("PATCH", `/api/comments/${id}`, { status: "Approved" });
      if (!saved) return setError("Could not save that change. Try again.");
    }
    setError("");
    replies.setItems((rs) => rs.map((r) => (r.id === id ? { ...r, status: "Approved" } : r)));
  }

  async function add() {
    if (!draft.title.trim() || !draft.date) return setError("Add a title and a date.");
    if (live) {
      const saved = await send<Post>("POST", "/api/posts", draft);
      if (!saved) return setError("Could not save the post. Check the fields and try again.");
      posts.setItems((ps) => [saved, ...ps]);
    } else {
      posts.setItems((ps) => [
        { id: "n" + Date.now(), title: draft.title, caption: draft.caption, platform: draft.platform as Post["platform"], format: "Post", date: draft.date, time: draft.time, status: "Pending approval" },
        ...ps,
      ]);
    }
    setError("");
    setDraft({ title: "", caption: "", platform: "Instagram", date: "", time: "12:00" });
  }

  const input = "rounded-lg border border-slate-200 p-2 text-sm";

  return (
    <>
      <PageHeader title="Approvals" sub="Nothing is published or sent until you press Approve" />
      <DataBanner source={posts.source} empty={posts.items.length === 0 && replies.items.length === 0} onSeeded={() => { posts.reload(); replies.reload(); }} />
      {error && <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">{error}</p>}

      <Card className="mb-6">
        <p className="mb-2 font-semibold">New post</p>
        <div className="grid gap-2 md:grid-cols-4">
          <input className={`${input} md:col-span-2`} placeholder="Title" maxLength={200} value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <select className={input} value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
            <option>Instagram</option><option>YouTube</option><option>LinkedIn</option><option>Facebook</option>
          </select>
          <div className="flex gap-2">
            <input type="date" className={`${input} min-w-0 flex-1`} value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
            <input type="time" className={`${input} w-24`} value={draft.time} onChange={(e) => setDraft({ ...draft, time: e.target.value })} />
          </div>
          <textarea className={`${input} md:col-span-3`} rows={2} placeholder="Caption" maxLength={2200} value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} />
          <button onClick={add} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Add to queue</button>
        </div>
      </Card>

      <h2 className="mb-2 font-semibold">Posts</h2>
      <div className="mb-8 space-y-3">
        {posts.items.map((p) => (
          <Card key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-slate-500">{p.platform} · {p.format} · {p.date} {p.time}</p>
              </div>
              <Badge tone={statusTone(p.status)}>{p.status}</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">{p.caption}</p>
            {p.status === "Pending approval" && (
              <div className="mt-3 flex gap-2">
                <button onClick={() => decide(p.id, "Approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">Approve</button>
                <button onClick={() => decide(p.id, "Draft")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">Send back</button>
              </div>
            )}
          </Card>
        ))}
        {posts.items.length === 0 && posts.source !== "loading" && <p className="text-sm text-slate-500">No posts waiting.</p>}
      </div>

      <h2 className="mb-2 font-semibold">Comment replies (our own posts only)</h2>
      <div className="space-y-3">
        {replies.items.map((c) => (
          <Card key={c.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm"><span className="font-medium">{c.user}</span>: {c.text}</p>
              <Badge tone={statusTone(c.status)}>{c.status}</Badge>
            </div>
            <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-sm text-slate-700">Suggested reply: {c.suggested}</p>
            {c.status === "Needs approval" && (
              <button onClick={() => decideReply(c.id)} className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">
                Approve reply
              </button>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
