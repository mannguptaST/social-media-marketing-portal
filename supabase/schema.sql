-- Run in the Supabase SQL editor. Row Level Security is on; add policies when login is wired up.

create table posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  caption text,
  platform text not null,
  format text not null,
  scheduled_at timestamptz,
  status text not null default 'Draft',
  external_id text,
  created_at timestamptz default now()
);

create table comment_replies (
  id uuid primary key default gen_random_uuid(),
  platform text not null,
  comment_id text not null,
  author text,
  body text,
  suggested_reply text,
  status text not null default 'Needs approval'
);

create table outreach (
  id uuid primary key default gen_random_uuid(),
  brand text not null,
  category text,
  contact_email text,
  stage text not null default 'To contact',
  draft text,
  next_step text
);

create table meetings (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  starts_at timestamptz not null,
  with_whom text,
  prep text
);

create table tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  owner text,
  due date,
  status text not null default 'To do'
);

create table integration_tokens (
  platform text primary key,
  access_token text,
  refresh_token text,
  expires_at timestamptz,
  data jsonb
);

alter table posts enable row level security;
alter table comment_replies enable row level security;
alter table outreach enable row level security;
alter table meetings enable row level security;
alter table tasks enable row level security;
alter table integration_tokens enable row level security;

-- The portal's server code uses the service role key. Tables are not exposed
-- to the Data API automatically, so grant access explicitly.
grant usage on schema public to service_role;
grant all on all tables in schema public to service_role;

-- Publishing: media for a post, and the link once it is live.
alter table posts add column if not exists media_url text;
alter table posts add column if not exists permalink text;
-- Public bucket for post media (JPEG images, MP4/MOV video, up to 50 MB). Instagram must be able to fetch the file.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/jpeg','video/mp4','video/quicktime'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['image/jpeg','video/mp4','video/quicktime'];

create unique index if not exists comment_replies_platform_comment_key on comment_replies (platform, comment_id);

-- Outreach tracking: which of the two message types, how it was sent, and the date of the FIRST message.
alter table outreach add column if not exists kind text not null default 'Brand collab: rewards';
alter table outreach add column if not exists channel text not null default 'Email';
alter table outreach add column if not exists first_messaged_on date;
alter table outreach add column if not exists created_at timestamptz default now();
