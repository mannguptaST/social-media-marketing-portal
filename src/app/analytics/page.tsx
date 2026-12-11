import { Card, PageHeader } from "@/components/ui";
import { kpis, weekly } from "@/lib/data";

export default function Analytics() {
  const max = Math.max(...weekly.map((w) => w.eng));
  return (
    <>
      <PageHeader title="Analytics" sub="Meta Insights, YouTube Analytics and LinkedIn stats will appear here" />
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <p className="text-xs text-slate-500">{k.label}</p>
            <p className="mt-1 text-2xl font-bold">{k.value}</p>
            <p className={`text-xs font-medium ${k.up ? "text-emerald-600" : "text-rose-600"}`}>{k.delta}</p>
          </Card>
        ))}
      </div>
      <Card className="mt-4">
        <p className="mb-3 font-semibold">Daily engagement</p>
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
