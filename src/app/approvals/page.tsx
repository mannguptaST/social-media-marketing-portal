"use client";

import { useState } from "react";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { comments as seedComments, posts as seedPosts, type Post } from "@/lib/data";

export default function Approvals() {
  const [posts, setPosts] = useState<Post[]>(seedPosts.filter((p) => p.status === "Pending approval"));
  const [comments, setComments] = useState(seedComments);
  const [draft, setDraft] = useState({ title: "", caption: "", platform: "Instagram" });

  // Phase 2: these call /api/approvals which publishes through the platform APIs.
  const decide = (id: string, status: Post["status"]) =>
    setPosts((ps) => ps.map((p) => (p.id === id ? { ...p, status } : p)));

  const add = () => {
    if (!draft.title.trim()) return;
    setPosts((ps) => [
      { id: "n" + Date.now(), title: draft.title, caption: draft.caption, platform: draft.platform as Post["platform"], format: "Post", date: "2026-12-20", time: "12:00", status: "Pending approval" },
      ...ps,
    ]);
    setDraft({ title: "", caption: "", platform: "Instagram" });
  };

  return (
    <>
      <PageHeader title="Approvals" sub="Nothing is published or sent until you press Approve" />

      <Card className="mb-6">
        <p className="mb-2 font-semibold">New post</p>
        <div className="grid gap-2 md:grid-cols-4">
          <input className="rounded-lg border border-slate-200 p-2 text-sm md:col-span-2" placeholder="Title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <select className="rounded-lg border border-slate-200 p-2 text-sm" value={draft.platform} onChange={(e) => setDraft({ ...draft, platform: e.target.value })}>
            <option>Instagram</option><option>YouTube</option><option>LinkedIn</option><option>Facebook</option>
          </select>
          <button onClick={add} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white">Add to queue</button>
          <textarea className="rounded-lg border border-slate-200 p-2 text-sm md:col-span-4" rows={2} placeholder="Caption" value={draft.caption} onChange={(e) => setDraft({ ...draft, caption: e.target.value })} />
        </div>
      </Card>

      <h2 className="mb-2 font-semibold">Posts</h2>
      <div className="mb-8 space-y-3">
        {posts.map((p) => (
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
        {posts.length === 0 && <p className="text-sm text-slate-500">No posts waiting.</p>}
      </div>

      <h2 className="mb-2 font-semibold">Comment replies (our own posts only)</h2>
      <div className="space-y-3">
        {comments.map((c) => (
          <Card key={c.id}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-sm"><span className="font-medium">{c.user}</span>: {c.text}</p>
              <Badge tone={statusTone(c.status)}>{c.status}</Badge>
            </div>
            <p className="mt-2 rounded-lg bg-emerald-50 p-2 text-sm text-slate-700">Suggested reply: {c.suggested}</p>
            {c.status === "Needs approval" && (
              <button
                onClick={() => setComments((cs) => cs.map((x) => (x.id === c.id ? { ...x, status: "Auto-replied" } : x)))}
                className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white"
              >
                Approve reply
              </button>
            )}
          </Card>
        ))}
      </div>
    </>
  );
}
