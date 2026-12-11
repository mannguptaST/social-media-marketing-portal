import { Badge, Card, PageHeader, statusTone } from "@/components/ui";
import { tasks } from "@/lib/data";

export default function Tasks() {
  return (
    <>
      <PageHeader title="Team Tasks" sub="Weekly plan for the intern, the founder and AAGIC" />
      <Card>
        <ul className="divide-y divide-slate-100">
          {tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm">
              <div>
                <p className="font-medium">{t.title}</p>
                <p className="text-xs text-slate-500">{t.owner} · due {t.due}</p>
              </div>
              <Badge tone={statusTone(t.status)}>{t.status}</Badge>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
