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
