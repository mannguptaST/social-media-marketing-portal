"use client";

import DataBanner from "@/components/DataBanner";
import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { posts as samplePosts, type Post } from "@/lib/data";
import { useList } from "@/lib/useList";

export default function CalendarPage() {
  const { items, source, reload } = useList<Post>("/api/posts", samplePosts);
  const sorted = [...items].sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const days = Array.from(new Set(sorted.map((p) => p.date)));
  return (
    <>
      <PageHeader title="Content Calendar" sub="Every planned post across Instagram, YouTube and LinkedIn" />
      <DataBanner source={source} empty={items.length === 0} onSeeded={reload} />
      <div className="space-y-4">
        {days.map((d) => (
          <div key={d}>
            <p className="mb-2 text-sm font-semibold text-slate-600">
              {d ? new Date(d + "T00:00:00").toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "short" }) : "Unscheduled"}
            </p>
            <div className="grid gap-3 md:grid-cols-2">
              {sorted.filter((p) => p.date === d).map((p) => (
                <Card key={p.id}>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-medium">{p.title}</p>
                      <p className="text-xs text-slate-500">{p.platform} · {p.format} · {p.time}</p>
                    </div>
                    <Badge tone={statusTone(p.status)}>{p.status}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-slate-600">{p.caption}</p>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
