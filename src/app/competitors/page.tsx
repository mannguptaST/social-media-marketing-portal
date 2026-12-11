import { Card, PageHeader } from "@/components/ui";
import { competitors } from "@/lib/data";

export default function Competitors() {
  return (
    <>
      <PageHeader title="Competitors" sub="Placeholders. Real accounts come from Instagram Business Discovery and YouTube public data" />
      <div className="grid gap-3 md:grid-cols-3">
        {competitors.map((c) => (
          <Card key={c.handle}>
            <p className="font-semibold">{c.name}</p>
            <p className="text-xs text-slate-500">{c.handle}</p>
            <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
              <div><dt className="text-xs text-slate-500">Followers</dt><dd className="font-bold">{c.followers}</dd></div>
              <div><dt className="text-xs text-slate-500">Posts</dt><dd className="font-bold">{c.posts}</dd></div>
              <div><dt className="text-xs text-slate-500">Avg likes</dt><dd className="font-bold">{c.avgLikes}</dd></div>
            </dl>
            <p className="mt-3 text-sm"><span className="font-medium">Best format:</span> {c.topFormat}</p>
            <p className="mt-1 rounded-lg bg-emerald-50 p-2 text-sm text-slate-700">Learning: {c.note}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
