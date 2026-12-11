import { Card, PageHeader } from "@/components/ui";
import { meetings } from "@/lib/data";

export default function Meetings() {
  return (
    <>
      <PageHeader title="Meetings & Reminders" sub="Reminders will come from Google Calendar plus push notifications" />
      <div className="space-y-3">
        {meetings.map((m) => (
          <Card key={m.id}>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <p className="font-semibold">{m.title}</p>
                <p className="text-sm text-slate-500">{m.date} · {m.time} · with {m.with}</p>
              </div>
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">Reminder 1 hr before</span>
            </div>
            <p className="mt-2 text-sm text-slate-600"><span className="font-medium">Prep:</span> {m.prep}</p>
          </Card>
        ))}
      </div>
    </>
  );
}
