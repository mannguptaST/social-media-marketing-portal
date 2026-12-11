// Turns a monthly report into an Excel workbook. Server-only.
import ExcelJS from "exceljs";
import { APP_NAME } from "./brand";
import type { Report } from "./report";

const GREEN = "FF059669";

type Col = { header: string; key: string; width: number };

function sheet(wb: ExcelJS.Workbook, name: string, cols: Col[], rows: Record<string, unknown>[], empty: string) {
  const ws = wb.addWorksheet(name, { views: [{ state: "frozen", ySplit: 1 }] });
  ws.columns = cols;
  const head = ws.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GREEN } };
  if (rows.length === 0) ws.addRow({ [cols[0].key]: empty }).font = { italic: true, color: { argb: "FF64748B" } };
  else rows.forEach((r) => ws.addRow(r));
  ws.eachRow((row, i) => { if (i > 1) row.alignment = { vertical: "top", wrapText: true }; });
  if (rows.length > 0) ws.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: cols.length } };
  return ws;
}

const link = (url?: string) => (url ? { text: "Open", hyperlink: url } : "");

export async function reportToXlsx(r: Report): Promise<Buffer> {
  const s = r.summary;
  const wb = new ExcelJS.Workbook();
  wb.creator = `${APP_NAME} Marketing Portal`;
  wb.created = new Date();

  // 1. Summary
  const sum = wb.addWorksheet("Summary");
  sum.columns = [{ key: "a", width: 34 }, { key: "b", width: 22 }, { key: "c", width: 22 }];
  sum.addRow([`${APP_NAME} monthly report: ${s.label}`]).font = { bold: true, size: 16 };
  sum.addRow([`Generated ${new Date().toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} (IST)`]).font = { color: { argb: "FF64748B" } };
  const section = (t: string) => {
    sum.addRow([]);
    const row = sum.addRow([t]);
    row.font = { bold: true, color: { argb: "FFFFFFFF" } };
    row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: GREEN } };
  };

  section(s.instagram ? `Instagram (@${s.instagram.username})` : "Instagram");
  if (s.instagram) {
    sum.addRow(["Followers (today)", s.instagram.followers ?? "not available"]);
    sum.addRow(["Following (today)", s.instagram.following ?? "not available"]);
    sum.addRow(["Total posts on the account", s.instagram.totalPosts ?? "not available"]);
    sum.addRow(["Posted this month", s.instagram.postedThisMonth]);
    for (const m of s.instagram.metrics) sum.addRow([`${m.label} (this month)`, m.value]);
  } else {
    sum.addRow(["Not connected", "Connect Instagram on the Integrations page"]);
  }

  section("Content calendar");
  sum.addRow(["Posts planned this month", s.content.planned]);
  sum.addRow(["Published", s.content.published]);
  sum.addRow(["Approved, not yet published", s.content.approved]);
  sum.addRow(["Waiting for approval", s.content.pending]);

  section("Brand outreach (first messages this month)");
  sum.addRow(["Type", "First messages", "Replied"]).font = { bold: true };
  for (const o of s.outreach) sum.addRow([o.kind, o.firstMessages, o.replied]);
  sum.addRow(["Total", s.outreach.reduce((a, o) => a + o.firstMessages, 0), s.outreach.reduce((a, o) => a + o.replied, 0)]).font = { bold: true };

  section("Comments and tasks");
  sum.addRow(["Comment replies sent (all time)", s.replies.sent]);
  sum.addRow(["Comment replies waiting", s.replies.waiting]);
  sum.addRow(["Tasks due this month", s.tasks.total]);
  sum.addRow(["Tasks done", s.tasks.done]);

  // 2. Outreach date wise
  sheet(wb, "Outreach by date", [
    { header: "Date", key: "date", width: 14 },
    { header: "Brand collab: rewards", key: "rewards", width: 22 },
    { header: "Brand collab: creators", key: "creators", width: 22 },
    { header: "Total", key: "total", width: 10 },
  ], r.outreachByDate, "No first messages logged this month");

  // 3. Outreach list
  sheet(wb, "Outreach list", [
    { header: "First message", key: "date", width: 14 },
    { header: "Name", key: "brand", width: 28 },
    { header: "Type", key: "kind", width: 24 },
    { header: "Channel", key: "channel", width: 14 },
    { header: "Contact", key: "contact", width: 30 },
    { header: "Stage", key: "stage", width: 12 },
  ], r.outreachMonth.map((o) => ({ date: o.firstMessagedOn, brand: o.brand, kind: o.kind, channel: o.channel, contact: o.contact, stage: o.stage })), "No first messages logged this month");

  // 4. Content calendar
  sheet(wb, "Content calendar", [
    { header: "Date", key: "date", width: 12 },
    { header: "Time", key: "time", width: 8 },
    { header: "Title", key: "title", width: 34 },
    { header: "Platform", key: "platform", width: 12 },
    { header: "Format", key: "format", width: 10 },
    { header: "Status", key: "status", width: 16 },
    { header: "Caption", key: "caption", width: 60 },
    { header: "Link", key: "link", width: 10 },
  ], r.posts.map((p) => ({ date: p.date, time: p.time, title: p.title, platform: p.platform, format: p.format, status: p.status, caption: p.caption, link: link(p.permalink) })), "No posts planned this month");

  // 5. Instagram posts with engagement
  sheet(wb, "Instagram posts", [
    { header: "Date", key: "date", width: 12 },
    { header: "Type", key: "type", width: 14 },
    { header: "Caption", key: "caption", width: 60 },
    { header: "Likes", key: "likes", width: 8 },
    { header: "Comments", key: "comments", width: 10 },
    { header: "Link", key: "link", width: 10 },
  ], r.igPosts.map((p) => ({ date: p.timestamp?.slice(0, 10), type: p.media_type, caption: p.caption ?? "", likes: p.like_count ?? 0, comments: p.comments_count ?? 0, link: link(p.permalink) })), "Nothing posted on Instagram this month");

  // 6. Tasks
  sheet(wb, "Tasks", [
    { header: "Due", key: "due", width: 12 },
    { header: "Task", key: "title", width: 44 },
    { header: "Owner", key: "owner", width: 12 },
    { header: "Status", key: "status", width: 12 },
  ], r.tasks.map((t) => ({ due: t.due, title: t.title, owner: t.owner, status: t.status })), "No tasks due this month");

  // 7. Comment replies
  sheet(wb, "Comment replies", [
    { header: "From", key: "user", width: 20 },
    { header: "Comment", key: "text", width: 50 },
    { header: "Our reply", key: "reply", width: 50 },
    { header: "Status", key: "status", width: 14 },
  ], r.replies.map((c) => ({ user: c.user, text: c.text, reply: c.suggested, status: c.status })), "No comments yet");

  return Buffer.from(await wb.xlsx.writeBuffer());
}
