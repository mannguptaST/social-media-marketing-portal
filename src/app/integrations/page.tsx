import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { integrations } from "@/lib/data";

export default function Integrations() {
  return (
    <>
      <PageHeader title="Integrations" sub="Connect each account once. Tokens are stored on the server, never in the browser." />
      <div className="space-y-3">
        {integrations.map((i) => (
          <Card key={i.name}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{i.name}</p>
                <p className="text-xs text-slate-500">{i.scopes}</p>
                {i.note && <p className="mt-1 text-xs text-amber-700">{i.note}</p>}
              </div>
              <Badge tone={statusTone(i.status)}>{i.status}</Badge>
            </div>
          </Card>
        ))}
      </div>
    </>
  );
}
