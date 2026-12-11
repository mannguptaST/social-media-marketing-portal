import { NextResponse } from "next/server";
import { bad, guard } from "@/lib/server";
import { buildReport, currentMonthIST, isMonth } from "@/lib/report";

// The same numbers as the Excel Summary sheet, for the Reports page.
export async function GET(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const month = new URL(req.url).searchParams.get("month") ?? currentMonthIST();
  if (!isMonth(month)) return bad("Use a month like 2026-12");
  try {
    const r = await buildReport(g.db, month);
    return NextResponse.json({ ...r.summary, outreachByDate: r.outreachByDate });
  } catch {
    return bad("Could not build the report", 500);
  }
}
