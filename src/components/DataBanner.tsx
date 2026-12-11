"use client";

import { useState } from "react";
import { seedSampleData, type Source } from "@/lib/useList";

// Tells the user where the data on the page comes from, and offers to fill empty tables with samples.
export default function DataBanner({ source, empty, onSeeded }: { source: Source; empty: boolean; onSeeded: () => void }) {
  const [busy, setBusy] = useState(false);

  if (source === "loading") return null;
  if (source === "error") {
    return <p className="mb-4 rounded-lg bg-rose-50 p-3 text-sm text-rose-800">Could not load data. Refresh the page, or sign in again.</p>;
  }
  if (source === "sample") {
    return <p className="mb-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">Showing sample data. Changes are not saved because the database is not connected.</p>;
  }
  if (!empty) return null;
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-900">
      <span>Nothing here yet.</span>
      <button
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          await seedSampleData();
          setBusy(false);
          onSeeded();
        }}
        className="rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white disabled:opacity-60"
      >
        {busy ? "Loading..." : "Load sample data"}
      </button>
    </div>
  );
}
