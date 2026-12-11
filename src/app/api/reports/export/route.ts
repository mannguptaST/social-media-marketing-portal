import { bad, guard } from "@/lib/server";
import { buildReport, currentMonthIST, isMonth } from "@/lib/report";
import { reportToXlsx } from "@/lib/reportXlsx";
import { APP_NAME } from "@/lib/brand";

// Downloads the monthly report as an Excel file: /api/reports/export?month=2026-12
export async function GET(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const month = new URL(req.url).searchParams.get("month") ?? currentMonthIST();
  if (!isMonth(month)) return bad("Use a month like 2026-12");

  let file: Buffer;
  try {
    file = await reportToXlsx(await buildReport(g.db, month));
  } catch {
    return bad("Could not build the report", 500);
  }
  const name = `${APP_NAME.replace(/[^\w-]+/g, "")}-report-${month}.xlsx`;
  return new Response(new Uint8Array(file), {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${name}"`,
      "Cache-Control": "no-store",
    },
  });
}
