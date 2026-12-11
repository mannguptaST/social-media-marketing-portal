# Social Media Marketing Portal

A mobile-friendly marketing dashboard for a health and fitness app. It plans content, queues posts for approval, tracks analytics and competitors, manages brand outreach and meetings, and prepares monthly reports.

Built with Next.js, TypeScript, Tailwind CSS and Supabase, deployed on Vercel. It installs as an app on Android and iOS (PWA).

> This repo runs on **sample data**. No real accounts, keys or client data are included.

## Features

- **Dashboard:** key numbers, weekly reach, pending approvals, meetings, tasks
- **Content calendar:** planned posts across Instagram, YouTube and LinkedIn
- **Approval queue:** nothing publishes until a human approves it, including suggested replies to comments
- **Analytics and competitors:** layouts ready for Meta Insights, YouTube Analytics and public competitor data
- **Brand outreach board:** To contact, Draft ready, Sent, Replied
- **Meetings and tasks:** reminders and a weekly team plan
- **Monthly report:** Excel export is planned
- **Login:** invite-only Supabase email login. Every page is protected, and a deployed site with no auth configured stays closed.

## Design rules

- Human approval before anything is published or sent
- Replies only on our own posts. No auto-commenting on other accounts and no cold DMs, which platform APIs don't allow
- Tokens stay on the server, never in the browser

## Run locally

```bash
npm install
cp .env.example .env.local   # optional: add Supabase keys to turn on login
npm run dev
```

Open http://localhost:3000. Without Supabase keys the dev server skips login.

## Set up login

1. Create a project at supabase.com
2. Run `supabase/schema.sql` in the SQL editor
3. Add a user under Authentication, then Users
4. Put the project URL and anon key into `.env.local`, and into the Vercel environment variables

## Roadmap

- [x] Portal UI with sample data
- [x] Supabase login and route protection
- [ ] Save posts, approvals and tasks to the database
- [ ] Meta Graph API (Instagram and Facebook), YouTube Data API v3, LinkedIn
- [ ] Gmail outreach and Google Calendar reminders
- [ ] Excel export of reports
