create table if not exists public.studio_users (
 id uuid primary key references auth.users(id) on delete cascade,
 email text not null default '', github_token text, virtual_key text,
 blocked boolean not null default false, created_at timestamptz not null default now()
);
create table if not exists public.studio_messages (
 id bigint generated always as identity primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 role text not null check(role in ('user','assistant')), content text not null,
 created_at timestamptz not null default now()
);
create index if not exists studio_messages_user_idx on public.studio_messages(user_id,id);
alter table public.studio_users enable row level security;
alter table public.studio_messages enable row level security;
revoke all on public.studio_users,public.studio_messages from anon,authenticated;
