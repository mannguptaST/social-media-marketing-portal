export function PageHeader({ title, sub, children }: { title: string; sub?: string; children?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
        {sub && <p className="text-sm text-slate-500">{sub}</p>}
      </div>
      {children}
    </div>
  );
}

export function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`rounded-xl border border-emerald-100 bg-white p-4 shadow-sm ${className}`}>{children}</div>;
}

const tones: Record<string, string> = {
  green: "bg-emerald-100 text-emerald-800",
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-sky-100 text-sky-800",
  gray: "bg-slate-100 text-slate-700",
  red: "bg-rose-100 text-rose-800",
};

export function Badge({ children, tone = "gray" }: { children: React.ReactNode; tone?: keyof typeof tones }) {
  return <span className={`inline-block rounded-full px-2 py-0.5 text-xs font-medium ${tones[tone]}`}>{children}</span>;
}

export function statusTone(s: string): keyof typeof tones {
  if (["Published", "Replied", "Auto-replied", "Done"].includes(s)) return "green";
  if (["Pending approval", "Needs approval", "Draft ready", "Waiting"].includes(s)) return "amber";
  if (["Approved", "Scheduled", "Sent", "In progress"].includes(s)) return "blue";
  if (["Not connected"].includes(s)) return "red";
  return "gray";
}
