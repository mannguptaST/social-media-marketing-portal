import { NextResponse } from "next/server";
import { bad, dbFail, guard, readJson } from "@/lib/server";
import { OUTREACH_CHANNELS, OUTREACH_KINDS, isDate, oneOf, toOutreach } from "@/lib/mappers";

export async function GET() {
  const g = await guard();
  if (g.error) return g.error;
  const { data, error } = await g.db.from("outreach").select("*").order("created_at", { ascending: false });
  if (error) return dbFail();
  return NextResponse.json((data ?? []).map(toOutreach));
}

type Entry = Record<string, unknown>;

// Adds one contact, or a batch ({ items: [...] }, up to 200). Nothing is sent from here:
// this only records who the team has messaged, or plans to.
export async function POST(req: Request) {
  const g = await guard();
  if (g.error) return g.error;
  const b = await readJson(req);
  if (!b) return bad("Invalid JSON");
  const list: Entry[] = Array.isArray(b.items) ? (b.items as Entry[]) : [b];
  if (list.length === 0 || list.length > 200) return bad("Add between 1 and 200 contacts at a time");

  const rows = [];
  for (const e of list) {
    if (!e || typeof e !== "object") return bad("Invalid contact");
    const brand = typeof e.brand === "string" ? e.brand.trim() : "";
    if (!brand || brand.length > 200) return bad("Every contact needs a name (max 200 characters)");
    if (!oneOf(OUTREACH_KINDS, e.kind)) return bad("Choose a message type");
    const channel = e.channel === undefined ? "Email" : e.channel;
    if (!oneOf(OUTREACH_CHANNELS, channel)) return bad("Unknown channel");
    const contact = typeof e.contact === "string" ? e.contact.trim().slice(0, 200) : "";
    const category = typeof e.category === "string" ? e.category.trim().slice(0, 100) : "";
    const draft = typeof e.draft === "string" ? e.draft.slice(0, 4000) : "";
    // A date means the first message already went out on that day.
    const first = e.firstMessagedOn === undefined || e.firstMessagedOn === "" ? null : e.firstMessagedOn;
    if (first !== null && !isDate(first)) return bad("Invalid date");
    rows.push({
      brand, kind: e.kind, channel, contact_email: contact, category, draft,
      stage: first ? "Sent" : draft ? "Draft ready" : "To contact",
      first_messaged_on: first,
    });
  }
  const { data, error } = await g.db.from("outreach").insert(rows).select("*");
  if (error) return dbFail();
  return NextResponse.json((data ?? []).map(toOutreach), { status: 201 });
}
