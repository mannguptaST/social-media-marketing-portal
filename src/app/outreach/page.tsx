import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { outreach } from "@/lib/data";

export default function Outreach() {
  const stages = ["To contact", "Draft ready", "Sent", "Replied"];
  return (
    <>
      <PageHeader title="Brand Outreach" sub="Emails are drafted here and only sent after you approve. No cold DMs." />
      <div className="grid gap-4 md:grid-cols-4">
        {stages.map((s) => (
          <div key={s}>
            <div className="mb-2 flex items-center justify-between">
              <p className="text-sm font-semibold">{s}</p>
              <Badge tone={statusTone(s)}>{outreach.filter((o) => o.stage === s).length}</Badge>
            </div>
            <div className="space-y-3">
              {outreach.filter((o) => o.stage === s).map((o) => (
                <Card key={o.id}>
                  <p className="font-medium">{o.brand}</p>
                  <p className="text-xs text-slate-500">{o.category}</p>
                  <p className="mt-1 text-xs text-slate-500">{o.contact}</p>
                  <p className="mt-2 text-sm text-emerald-700">Next: {o.next}</p>
                </Card>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
