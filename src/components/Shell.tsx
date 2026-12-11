"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { getBrowserSupabase } from "@/lib/supabase-browser";
import { APP_NAME, APP_INITIAL } from "@/lib/brand";

const nav = [
  { href: "/", label: "Dashboard", icon: "▦" },
  { href: "/calendar", label: "Calendar", icon: "▤" },
  { href: "/approvals", label: "Approvals", icon: "✔" },
  { href: "/analytics", label: "Analytics", icon: "↗" },
  { href: "/competitors", label: "Competitors", icon: "◎" },
  { href: "/outreach", label: "Outreach", icon: "✉" },
  { href: "/meetings", label: "Meetings", icon: "◷" },
  { href: "/tasks", label: "Tasks", icon: "☰" },
  { href: "/reports", label: "Reports", icon: "▣" },
  { href: "/integrations", label: "Integrations", icon: "⚙" },
];

// The 5 items shown in the mobile bottom bar
const mobileNav = ["/", "/approvals", "/calendar", "/analytics", "/meetings"];

export default function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const active = (href: string) => (href === "/" ? path === "/" : path.startsWith(href));

  async function signOut() {
    await getBrowserSupabase()?.auth.signOut();
    window.location.href = "/login";
  }

  // No sidebar or nav on the login screen
  if (path === "/login") return <main className="p-4">{children}</main>;

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden md:flex md:w-60 md:flex-col md:border-r md:border-emerald-100 md:bg-white md:p-4">
        <div className="mb-6 flex items-center gap-2 px-2">
          <span className="grid h-9 w-9 place-items-center rounded-full bg-emerald-600 text-lg text-white">{APP_INITIAL}</span>
          <div>
            <p className="font-bold leading-none">{APP_NAME}</p>
            <p className="text-xs text-slate-500">Marketing Portal</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium ${
                active(n.href) ? "bg-emerald-600 text-white" : "text-slate-700 hover:bg-emerald-50"
              }`}
            >
              <span className="w-4 text-center">{n.icon}</span>
              {n.label}
            </Link>
          ))}
        </nav>
        <button onClick={signOut} className="mt-auto rounded-lg px-3 py-2 text-left text-sm text-slate-600 hover:bg-emerald-50">Sign out</button>
        <p className="px-3 pt-2 text-xs text-slate-400">Powered by AAGIC</p>
      </aside>

      <div className="flex-1 pb-20 md:pb-0">
        <header className="flex items-center gap-2 border-b border-emerald-100 bg-white px-4 py-3 md:hidden">
          <span className="grid h-8 w-8 place-items-center rounded-full bg-emerald-600 text-white">{APP_INITIAL}</span>
          <p className="font-bold">{APP_NAME} Portal</p>
          <Link href="/integrations" className="ml-auto text-sm text-emerald-700">Settings</Link>
          <button onClick={signOut} className="text-sm text-slate-500">Sign out</button>
        </header>
        <main className="mx-auto max-w-6xl p-4 md:p-8">{children}</main>
      </div>

      <nav className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-5 border-t border-emerald-100 bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        {nav
          .filter((n) => mobileNav.includes(n.href))
          .map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className={`flex flex-col items-center py-2 text-xs ${active(n.href) ? "text-emerald-700 font-semibold" : "text-slate-500"}`}
            >
              <span className="text-lg">{n.icon}</span>
              {n.label}
            </Link>
          ))}
      </nav>
    </div>
  );
}
