import { Card, PageHeader } from "@/components/ui";
import { kpis, report } from "@/lib/data";

export default function Reports() {
  return (
    <>
      <PageHeader title="Monthly Report" sub={report.month}>
        <button disabled title="Added after the portal is finished" className="rounded-lg border border-slate-200 px-3 py-1.5 text-sm text-slate-400">
          Export to Excel (coming later)
        </button>
      </PageHeader>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <p className="mb-2 font-semibold">Highlights</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{report.highlights.map((h) => <li key={h}>{h}</li>)}</ul>
        </Card>
        <Card>
          <p className="mb-2 font-semibold">Next month</p>
          <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">{report.next.map((h) => <li key={h}>{h}</li>)}</ul>
        </Card>
        <Card className="md:col-span-2">
          <p className="mb-2 font-semibold">Key numbers</p>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label}>
                <p className="text-xs text-slate-500">{k.label}</p>
                <p className="text-xl font-bold">{k.value}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </>
  );
}
