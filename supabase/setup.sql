-- Taskmastr: database setup for Supabase.
-- Paste this whole file into Supabase > SQL Editor > New query, change the crew code
-- on the line marked CHANGE THIS, then press Run. Safe to run once on a new project.

-- 1. Crew code: the secret your friends type to join. Not readable from the app.
create table if not exists public.crew_settings (
  id int primary key default 1 check (id = 1),
  invite_code text not null
);
insert into public.crew_settings (id, invite_code)
values (1, 'pick-a-crew-code-here')          -- CHANGE THIS
on conflict (id) do update set invite_code = excluded.invite_code;
alter table public.crew_settings enable row level security;   -- no policies: hidden from the app

-- 2. Members of the crew.
create table if not exists public.members (
  user_id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 24),
  joined_at timestamptz not null default now()
);
alter table public.members enable row level security;

create or replace function public.is_member() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.members where user_id = auth.uid());
$$;

create or replace function public.join_crew(code text, display_name text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Sign in first'; end if;
  if not exists (select 1 from public.crew_settings where invite_code = code) then
    raise exception 'That crew code is wrong';
  end if;
  insert into public.members (user_id, name)
  values (auth.uid(), left(trim(display_name), 24))
  on conflict (user_id) do update set name = excluded.name;
end $$;
revoke all on function public.join_crew(text, text) from public, anon;
grant execute on function public.join_crew(text, text) to authenticated;

-- 3. Each person's own activities and which weekdays they're due (0 = Sunday ... 6 = Saturday).
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.members (user_id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  details text not null default '' check (char_length(details) <= 300),
  days smallint[] not null check (cardinality(days) between 1 and 7 and days <@ array[0,1,2,3,4,5,6]::smallint[]),
  active boolean not null default true,
  icon text not null default 'star' check (char_length(icon) <= 32),
  created_at timestamptz not null default now()
);
alter table public.activities enable row level security;
alter table public.activities add column if not exists icon text not null default 'star' check (char_length(icon) <= 32);

-- 4. Photo proof: one post per activity per day.
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.members (user_id) on delete cascade,
  activity_id uuid not null references public.activities (id) on delete cascade,
  day date not null,
  photo_path text not null,
  note text not null default '' check (char_length(note) <= 140),
  created_at timestamptz not null default now(),
  unique (activity_id, day)
);
create index if not exists posts_day_idx on public.posts (day desc);
alter table public.posts enable row level security;

-- 5. Approvals: a friend (never the poster) approves a post.
create table if not exists public.approvals (
  post_id uuid not null references public.posts (id) on delete cascade,
  approver_id uuid not null default auth.uid() references public.members (user_id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, approver_id)
);
alter table public.approvals enable row level security;

-- 6. Who can do what: crew members see everything, and change only their own things.
drop policy if exists "crew reads members" on public.members;
create policy "crew reads members" on public.members for select to authenticated using (public.is_member());
drop policy if exists "rename self" on public.members;
create policy "rename self" on public.members for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "crew reads activities" on public.activities;
create policy "crew reads activities" on public.activities for select to authenticated using (public.is_member());
drop policy if exists "own activities" on public.activities;
create policy "own activities" on public.activities for all to authenticated
  using (user_id = auth.uid() and public.is_member())
  with check (user_id = auth.uid() and public.is_member());

drop policy if exists "crew reads posts" on public.posts;
create policy "crew reads posts" on public.posts for select to authenticated using (public.is_member());
drop policy if exists "post own proof" on public.posts;
create policy "post own proof" on public.posts for insert to authenticated with check (
  user_id = auth.uid() and public.is_member()
  and exists (select 1 from public.activities a where a.id = activity_id and a.user_id = auth.uid())
  and day between current_date - 8 and current_date + 1
  and photo_path like auth.uid()::text || '/%'
);
drop policy if exists "delete own proof" on public.posts;
create policy "delete own proof" on public.posts for delete to authenticated using (user_id = auth.uid());

drop policy if exists "crew reads approvals" on public.approvals;
create policy "crew reads approvals" on public.approvals for select to authenticated using (public.is_member());
drop policy if exists "approve others" on public.approvals;
create policy "approve others" on public.approvals for insert to authenticated with check (
  approver_id = auth.uid() and public.is_member()
  and exists (select 1 from public.posts p where p.id = post_id and p.user_id <> auth.uid())
);
drop policy if exists "take back approval" on public.approvals;
create policy "take back approval" on public.approvals for delete to authenticated using (approver_id = auth.uid());

revoke all on public.members, public.activities, public.posts, public.approvals, public.crew_settings from anon;
grant select, update on public.members to authenticated;
grant select, insert, update, delete on public.activities, public.posts to authenticated;
grant select, insert, delete on public.approvals to authenticated;

-- 7. Photo storage: private bucket, crew members can view, each person uploads into their own folder.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('proofs', 'proofs', false, 8388608, array['image/jpeg','image/png','image/webp','image/heic'])
on conflict (id) do nothing;

drop policy if exists "crew views proofs" on storage.objects;
create policy "crew views proofs" on storage.objects for select to authenticated
  using (bucket_id = 'proofs' and public.is_member());
drop policy if exists "upload own proofs" on storage.objects;
create policy "upload own proofs" on storage.objects for insert to authenticated
  with check (bucket_id = 'proofs' and public.is_member() and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "delete own proofs" on storage.objects;
create policy "delete own proofs" on storage.objects for delete to authenticated
  using (bucket_id = 'proofs' and (storage.foldername(name))[1] = auth.uid()::text);
