"use client";

import { useCallback, useEffect, useState } from "react";

export type Source = "loading" | "db" | "sample" | "error";

type Loaded<T> = { items: T[]; source: Source };

async function fetchList<T>(url: string, sample: T[]): Promise<Loaded<T>> {
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (r.status === 503) return { items: sample, source: "sample" }; // database not configured
    if (r.ok) return { items: (await r.json()) as T[], source: "db" };
  } catch {
    // fall through
  }
  return { items: [], source: "error" };
}

// Loads a list from an API route. If the database isn't configured (503) it falls back to the
// sample data, so the portal still works locally and before Supabase is connected.
export function useList<T>(url: string, sample: T[]) {
  const [items, setItems] = useState<T[]>([]);
  const [source, setSource] = useState<Source>("loading");

  useEffect(() => {
    let stale = false;
    fetchList(url, sample).then((r) => {
      if (stale) return;
      setItems(r.items);
      setSource(r.source);
    });
    return () => {
      stale = true;
    };
  }, [url, sample]);

  const reload = useCallback(async () => {
    const r = await fetchList(url, sample);
    setItems(r.items);
    setSource(r.source);
  }, [url, sample]);

  return { items, setItems, source, reload };
}

// Sends a change to the API. Returns the saved row, or null on failure.
export async function send<T>(method: "POST" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<T | null> {
  try {
    const r = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    if (!r.ok) return null;
    return r.status === 204 ? ({} as T) : ((await r.json()) as T);
  } catch {
    return null;
  }
}

export async function seedSampleData() {
  return send<{ added: string[] }>("POST", "/api/seed");
}
