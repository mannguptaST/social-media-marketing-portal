"use client";

import { useState } from "react";
import DataBanner from "@/components/DataBanner";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { comments as sampleComments, posts as samplePosts, type Post, type Reply } from "@/lib/data";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { send, useList } from "@/lib/useList";

const MAX_MB = 50;
const emptyDraft = { title: "", caption: "", platform: "Instagram", format: "Post", date: "", time: "12:00" };

// Sends the file straight to storage with a one-time link from the server. Returns its public URL.
async function uploadMedia(file: File): Promise<string | null> {
  const sb = getBrowserSupabase();
  if (!sb) return null;
  const signed = await send<{ path: string; token: string; publicUrl: string }>("POST", "/api/media/sign", { contentType: file.type });
  if (!signed) return null;
  const { error } = await sb.storage.from("media").uploadToSignedUrl(signed.path, signed.token, file, { contentType: file.type });
  return error ? null : signed.publicUrl;
}

const sampleQueue = samplePosts.filter((p) => ["Pending approval", "Approved", "Published"].includes(p.status));
const inQueue = (p: Post) => ["Pending approval", "Approved", "Publishing", "Published"].includes(p.status);

export default function Approvals() {
  const posts = useList<Post>("/api/posts", sampleQueue);
  const replies = useList<Reply>("/api/comments", sampleComments);
  const [draft, setDraft] = useState(emptyDraft);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState("");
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

  function checkFile(f: File | undefined | null) {
    if (!f) return null;
    if (!["image/jpeg", "video/mp4", "video/quicktime"].includes(f.type)) { setError("Use a JPEG image or an MP4 / MOV video."); return null; }
    if (f.size > MAX_MB * 1024 * 1024) { setError(`That file is over ${MAX_MB} MB.`); return null; }
    setError("");
    return f;
  }

  async function attach(id: string, f: File | undefined) {
    const ok = checkFile(f);
    if (!ok) return;
    setBusy(id);
    const url = await uploadMedia(ok);
    const saved = url ? await send<Post>("PATCH", `/api/posts/${id}`, { mediaUrl: url }) : null;
    setBusy("");
    if (!saved) return setError("Could not upload that file. Try again.");
    posts.setItems((ps) => ps.map((p) => (p.id === id ? { ...p, mediaUrl: saved.mediaUrl } : p)));
  }

  async function publish(p: Post) {
    if (!window.confirm(`Publish "${p.title}" to Instagram now? It goes live straight away.`)) return;
    setBusy(p.id);
    setError("");
    try {
      const r = await fetch("/api/publish", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: p.id }) });
      const j = (await r.json().catch(() => null)) as (Post & { error?: string }) | null;
      if (!r.ok || !j) setError(j?.error ?? "Publishing failed. Try again.");
      else posts.setItems((ps) => ps.map((x) => (x.id === p.id ? j : x)));
    } catch {
      setError("Publishing failed. Check your connection and try again.");
    }
    setBusy("");
  }

  async function add() {
    if (!draft.title.trim() || !draft.date) return setError("Add a title and a date.");
    if (live) {
      let mediaUrl = "";
      if (file) {
        setBusy("new");
        mediaUrl = (await uploadMedia(file)) ?? "";
        setBusy("");
        if (!mediaUrl) return setError("Could not upload the file. Try again.");
      }
      const saved = await send<Post>("POST", "/api/posts", { ...draft, mediaUrl });
      if (!saved) return setError("Could not save the post. Check the fields and try again.");
      posts.setItems((ps) => [saved, ...ps]);
    } else {
      posts.setItems((ps) => [
        { id: "n" + Date.now(), title: draft.title, caption: draft.caption, platform: draft.platform as Post["platform"], format: draft.format as Post["format"], date: draft.date, time: draft.time, status: "Pending approval" },
        ...ps,
      ]);
    }
    setError("");
    setDraft(emptyDraft);
    setFile(null);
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
          <select className={input} value={draft.format} onChange={(e) => setDraft({ ...draft, format: e.target.value })}>
            <option>Post</option><option>Reel</option><option>Story</option><option>Carousel</option>
          </select>
          <label className={`${input} md:col-span-2 cursor-pointer text-slate-500`}>
            {file ? file.name : "Attach photo (JPEG) or video (MP4/MOV)"}
            <input type="file" accept="image/jpeg,video/mp4,video/quicktime" className="hidden" onChange={(e) => setFile(checkFile(e.target.files?.[0]))} />
          </label>
          <button onClick={add} disabled={busy === "new"} className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">{busy === "new" ? "Uploading..." : "Add to queue"}</button>
        </div>
      </Card>

      <h2 className="mb-2 font-semibold">Posts</h2>
      <div className="mb-8 space-y-3">
        {posts.items.filter(inQueue).map((p) => (
          <Card key={p.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-medium">{p.title}</p>
                <p className="text-xs text-slate-500">{p.platform} · {p.format} · {p.date} {p.time}</p>
              </div>
              <Badge tone={statusTone(p.status)}>{p.status}</Badge>
            </div>
            <p className="mt-2 text-sm text-slate-600">{p.caption}</p>
            {p.mediaUrl && (/\.jpe?g$/i.test(p.mediaUrl)
              ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.mediaUrl} alt="" className="mt-2 max-h-40 rounded-lg" />
              : <p className="mt-2 text-xs text-slate-500">Video attached</p>)}
            {p.permalink && <a href={p.permalink} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-emerald-700">View on Instagram</a>}
            {live && !p.mediaUrl && (p.status === "Pending approval" || p.status === "Approved") && (
              <label className="mt-2 inline-block cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-sm">
                {busy === p.id ? "Uploading..." : "Attach photo or video"}
                <input type="file" accept="image/jpeg,video/mp4,video/quicktime" className="hidden" onChange={(e) => attach(p.id, e.target.files?.[0])} />
              </label>
            )}
            {live && p.status === "Approved" && p.platform === "Instagram" && (
              <div className="mt-3">
                <button onClick={() => publish(p)} disabled={!p.mediaUrl || busy === p.id} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white disabled:opacity-50">
                  {busy === p.id ? "Publishing..." : "Publish now"}
                </button>
                {!p.mediaUrl && <span className="ml-2 text-xs text-slate-500">Attach media first</span>}
              </div>
            )}
            {p.status === "Pending approval" && (
              <div className="mt-3 flex gap-2">
                <button onClick={() => decide(p.id, "Approved")} className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white">Approve</button>
                <button onClick={() => decide(p.id, "Draft")} className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm">Send back</button>
              </div>
            )}
          </Card>
        ))}
        {posts.items.filter(inQueue).length === 0 && posts.source !== "loading" && <p className="text-sm text-slate-500">No posts waiting.</p>}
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
