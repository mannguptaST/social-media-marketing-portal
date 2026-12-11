// Sample data. Phase 2 replaces these with Supabase + Meta / YouTube / LinkedIn APIs.

import { APP_NAME } from "./brand";
const brand = (s: string) => s.replaceAll("FitApp", APP_NAME);

export type Platform = "Instagram" | "YouTube" | "LinkedIn" | "Facebook";
export type PostStatus = "Draft" | "Pending approval" | "Approved" | "Scheduled" | "Publishing" | "Published";

export type OutreachItem = {
  id: string;
  brand: string;
  kind: string;
  channel: string;
  category: string;
  contact: string;
  stage: string;
  draft: string;
  next: string;
  firstMessagedOn: string; // YYYY-MM-DD, empty until the first message goes out
};

export type Post = {
  id: string;
  title: string;
  caption: string;
  platform: Platform;
  format: "Reel" | "Post" | "Carousel" | "Story" | "Video";
  date: string; // ISO date
  time: string;
  status: PostStatus;
  mediaUrl?: string;
  permalink?: string;
};

const rawPosts: Post[] = [
  { id: "p1", title: "Meet the FitApp mascot", caption: "Every step counts. Say hi to the FitApp mascot! 👟💚 #FitApp #WalkMore", platform: "Instagram", format: "Reel", date: "2026-12-14", time: "18:00", status: "Pending approval" },
  { id: "p2", title: "5 reasons to walk 8,000 steps", caption: "Small steps, big change. Swipe for 5 reasons to start today.", platform: "Instagram", format: "Carousel", date: "2026-12-15", time: "12:00", status: "Pending approval" },
  { id: "p3", title: "How FitApp rewards work", caption: "Walk. Earn. Redeem. Here is how brand deals unlock in FitApp.", platform: "YouTube", format: "Video", date: "2026-12-16", time: "17:00", status: "Draft" },
  { id: "p4", title: "Why we are building FitApp", caption: "A founder note on turning daily walks into real rewards.", platform: "LinkedIn", format: "Post", date: "2026-12-17", time: "09:30", status: "Approved" },
  { id: "p5", title: "Weekend walk challenge", caption: "10K steps this Sunday. Tag a friend who needs the push!", platform: "Instagram", format: "Story", date: "2026-12-13", time: "08:00", status: "Scheduled" },
  { id: "p6", title: "Launch teaser", caption: "Something is coming. Keep walking. 👀", platform: "Instagram", format: "Reel", date: "2026-12-10", time: "19:00", status: "Published" },
];

export const kpis = [
  { label: "Followers (Instagram)", value: "1,248", delta: "+6.2%", up: true },
  { label: "Reach (7 days)", value: "18.4K", delta: "+12.9%", up: true },
  { label: "Engagement rate", value: "4.7%", delta: "-0.3%", up: false },
  { label: "Profile link clicks", value: "212", delta: "+18%", up: true },
];

export const weekly = [
  { d: "Mon", reach: 1800, eng: 120 },
  { d: "Tue", reach: 2400, eng: 190 },
  { d: "Wed", reach: 2100, eng: 150 },
  { d: "Thu", reach: 3200, eng: 260 },
  { d: "Fri", reach: 2900, eng: 230 },
  { d: "Sat", reach: 3600, eng: 310 },
  { d: "Sun", reach: 2400, eng: 200 },
];

const rawComments: Reply[] = [
  { id: "c1", user: "@rahul.fit", text: "Where can I download the app?", suggested: "Hi Rahul! FitApp is coming soon. Follow us to get the launch link first 💚", status: "Needs approval" },
  { id: "c2", user: "@priya_walks", text: "Love the mascot 😍", suggested: "Thank you Priya! He loves walking with you 👟", status: "Needs approval" },
  { id: "c3", user: "@gym_buddy", text: "Do rewards work with any brand?", suggested: "We are partnering with fitness and wellness brands. More soon!", status: "Auto-replied" },
];

export const competitors = [
  { name: "Competitor A (step rewards app)", handle: "@competitor_a", followers: "48.2K", posts: 612, avgLikes: 1450, topFormat: "Reels", note: "Daily challenge reels get 3x their average reach." },
  { name: "Competitor B (fitness rewards)", handle: "@competitor_b", followers: "21.9K", posts: 388, avgLikes: 640, topFormat: "Carousels", note: "Partner giveaways drive most of their comments." },
  { name: "Competitor C (wellness app)", handle: "@competitor_c", followers: "9.4K", posts: 205, avgLikes: 230, topFormat: "Stories", note: "Strong founder-led content on LinkedIn." },
];

export const outreach = [
  { id: "o1", brand: "Example Sportswear", category: "Fitness", contact: "partnerships@example.com", stage: "Draft ready", next: "Approve email" },
  { id: "o2", brand: "Example Hydration Co.", category: "Health & Wellness", contact: "hello@example.com", stage: "Sent", next: "Follow up on 2026-12-18" },
  { id: "o3", brand: "Example Audio", category: "Lifestyle", contact: "brand@example.com", stage: "Replied", next: "Schedule call" },
  { id: "o4", brand: "Example Nutrition", category: "Health & Wellness", contact: "team@example.com", stage: "To contact", next: "Write draft" },
];

export const meetings = [
  { id: "m1", title: "Weekly founder review", date: "2026-12-14", time: "11:00", with: "Client Founder", prep: "Last week's numbers, next week's content plan" },
  { id: "m2", title: "Brand call: Example Audio", date: "2026-12-16", time: "15:30", with: "Example Audio", prep: "Pitch deck, rewards pricing, user numbers" },
  { id: "m3", title: "Monthly performance evaluation", date: "2026-12-30", time: "16:00", with: "Client Founder", prep: "December report" },
];

export const tasks: Task[] = [
  { id: "t1", title: "Design 5 carousel slides: 8,000 steps", owner: "Intern", due: "2026-12-13", status: "In progress" },
  { id: "t2", title: "Shoot mascot walk video", owner: "Intern", due: "2026-12-14", status: "To do" },
  { id: "t3", title: "Compile 20 brand targets", owner: "Intern", due: "2026-12-15", status: "To do" },
  { id: "t4", title: "Approve December content plan", owner: "Founder", due: "2026-12-12", status: "Waiting" },
  { id: "t5", title: "Finish Meta app setup", owner: "AAGIC", due: "2026-12-13", status: "In progress" },
];

export const integrations = [
  { name: "Meta (Instagram + Facebook)", scopes: "Publish, comments, DMs, insights", status: "Not connected", note: "Needs Business Verification and app review." },
  { name: "YouTube Data API v3", scopes: "Upload, analytics", status: "Not connected", note: "Uploads stay private until Google audits the API project." },
  { name: "LinkedIn", scopes: "Personal posts, company page stats", status: "Not connected", note: "Company-page posting needs approval." },
  { name: "Gmail", scopes: "Send approved outreach", status: "Not connected", note: "Only sends after you press Approve." },
  { name: "Google Calendar", scopes: "Meeting reminders", status: "Not connected", note: "" },
];

export const report = {
  month: "December 2026",
  highlights: [
    "Content calendar set up for the month, 24 posts planned",
    "Brand target list started: 4 brands in the pipeline",
    "Meta, YouTube and LinkedIn app setup in progress",
  ],
  next: ["Finish API approvals", "Publish 3 reels a week", "Send first 5 partnership emails"],
};

export const posts: Post[] = rawPosts.map((p) => ({ ...p, title: brand(p.title), caption: brand(p.caption) }));
export const comments: Reply[] = rawComments.map((c) => ({ ...c, suggested: brand(c.suggested) }));

export type Task = { id: string; title: string; owner: string; due: string; status: string };
export type Reply = { id: string; user: string; text: string; suggested: string; status: string };
