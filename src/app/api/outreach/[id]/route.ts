import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { OUTREACH_STAGES, isDate, oneOf, todayIST, toOutreach } from "@/lib/mappers";

export async function PATCH(req: Request, ctx: RouteContext<"/api/outreach/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");

  const update: Record<string, string | null> = {};
  if (b.stage !== undefined) {
    if (!oneOf(OUTREACH_STAGES, b.stage)) return bad("Invalid stage");
    update.stage = b.stage;
  }
  if (b.draft !== undefined) {
    if (typeof b.draft !== "string" || b.draft.length > 4000) return bad("Invalid draft");
    update.draft = b.draft;
  }
  if (b.next !== undefined) {
    if (typeof b.next !== "string" || b.next.length > 300) return bad("Invalid note");
    update.next_step = b.next;
  }
  if (b.firstMessagedOn !== undefined) {
    if (b.firstMessagedOn === "today") update.first_messaged_on = todayIST();
    else if (isDate(b.firstMessagedOn)) update.first_messaged_on = b.firstMessagedOn;
    else return bad("Invalid date");
  }
  if (Object.keys(update).length === 0) return bad("Nothing to change");

  // The date of the FIRST message is kept: only set it when it's empty, unless a date is given on purpose.
  const { data: current, error: readErr } = await g.db.from("outreach").select("first_messaged_on").eq("id", id).maybeSingle();
  if (readErr) return bad("Invalid id");
  if (!current) return bad("Contact not found", 404);
  if ((update.stage === "Sent" || update.stage === "Replied") && !current.first_messaged_on && !update.first_messaged_on) {
    update.first_messaged_on = todayIST();
  }

  const { data, error } = await g.db.from("outreach").update(update).eq("id", id).select("*").maybeSingle();
  if (error) return dbFail();
  if (!data) return bad("Contact not found", 404);
  return NextResponse.json(toOutreach(data));
}

export async function DELETE(_req: Request, ctx: RouteContext<"/api/outreach/[id]">) {
  const g = await guard();
  if (g.error) return g.error;
  const { id } = await ctx.params;
  const { error } = await g.db.from("outreach").delete().eq("id", id);
  if (error) return bad("Invalid id");
  return new NextResponse(null, { status: 204 });
}
