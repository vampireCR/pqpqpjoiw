-- Apple Book Chronicle feature migration
-- Requires the existing public.profiles table with UUID primary key id.
begin;

create table if not exists public.ab_chronicle_top_friends (
  owner_id uuid not null references public.profiles(id) on delete cascade,
  friend_id uuid not null references public.profiles(id) on delete cascade,
  position smallint not null check (position between 1 and 8),
  created_at timestamptz not null default now(),
  primary key (owner_id, friend_id),
  unique (owner_id, position),
  check (owner_id <> friend_id)
);
create index if not exists ab_chronicle_top_friends_friend_idx
  on public.ab_chronicle_top_friends(friend_id);

create table if not exists public.ab_chronicle_wall_posts (
  id uuid primary key default gen_random_uuid(),
  profile_id uuid not null references public.profiles(id) on delete cascade,
  author_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  moderation_status text not null default 'visible'
    check (moderation_status in ('visible','hidden','removed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ab_chronicle_wall_profile_created_idx
  on public.ab_chronicle_wall_posts(profile_id, created_at desc);
create index if not exists ab_chronicle_wall_author_idx
  on public.ab_chronicle_wall_posts(author_id);

create table if not exists public.ab_chronicle_profile_settings (
  profile_id uuid primary key references public.profiles(id) on delete cascade,
  layout jsonb not null default '{}'::jsonb
    check (jsonb_typeof(layout) = 'object'),
  player_enabled boolean not null default false,
  player_track_title text not null default '' check (char_length(player_track_title) <= 160),
  player_artist text not null default '' check (char_length(player_artist) <= 160),
  player_audio_url text not null default '' check (char_length(player_audio_url) <= 2048),
  player_cover_url text not null default '' check (char_length(player_cover_url) <= 2048),
  custom_css text not null default '' check (octet_length(custom_css) <= 12000),
  updated_at timestamptz not null default now()
);

create table if not exists public.ab_chronicle_bulletins (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  body text not null check (char_length(body) between 1 and 5000),
  visibility text not null default 'public'
    check (visibility in ('public','friends')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ab_chronicle_bulletins_feed_idx
  on public.ab_chronicle_bulletins(created_at desc);
create index if not exists ab_chronicle_bulletins_author_idx
  on public.ab_chronicle_bulletins(author_id, created_at desc);

alter table public.ab_chronicle_top_friends enable row level security;
alter table public.ab_chronicle_wall_posts enable row level security;
alter table public.ab_chronicle_profile_settings enable row level security;
alter table public.ab_chronicle_bulletins enable row level security;

drop policy if exists "top friends are publicly readable" on public.ab_chronicle_top_friends;
create policy "top friends are publicly readable"
  on public.ab_chronicle_top_friends for select to authenticated using (true);
drop policy if exists "users manage their own top friends" on public.ab_chronicle_top_friends;
create policy "users manage their own top friends"
  on public.ab_chronicle_top_friends for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "visible wall posts are readable" on public.ab_chronicle_wall_posts;
create policy "visible wall posts are readable"
  on public.ab_chronicle_wall_posts for select to authenticated
  using (moderation_status = 'visible' or author_id = auth.uid() or profile_id = auth.uid());
drop policy if exists "authenticated users can post on walls" on public.ab_chronicle_wall_posts;
create policy "authenticated users can post on walls"
  on public.ab_chronicle_wall_posts for insert to authenticated
  with check (author_id = auth.uid());
drop policy if exists "authors and profile owners can moderate wall posts" on public.ab_chronicle_wall_posts;
create policy "authors and profile owners can moderate wall posts"
  on public.ab_chronicle_wall_posts for update to authenticated
  using (author_id = auth.uid() or profile_id = auth.uid())
  with check (author_id = auth.uid() or profile_id = auth.uid());
drop policy if exists "authors and profile owners can delete wall posts" on public.ab_chronicle_wall_posts;
create policy "authors and profile owners can delete wall posts"
  on public.ab_chronicle_wall_posts for delete to authenticated
  using (author_id = auth.uid() or profile_id = auth.uid());

drop policy if exists "profile settings are publicly readable" on public.ab_chronicle_profile_settings;
create policy "profile settings are publicly readable"
  on public.ab_chronicle_profile_settings for select to authenticated using (true);
drop policy if exists "users manage their own profile settings" on public.ab_chronicle_profile_settings;
create policy "users manage their own profile settings"
  on public.ab_chronicle_profile_settings for all to authenticated
  using (profile_id = auth.uid()) with check (profile_id = auth.uid());

drop policy if exists "public bulletins are readable" on public.ab_chronicle_bulletins;
create policy "public bulletins are readable"
  on public.ab_chronicle_bulletins for select to authenticated
  using (visibility = 'public' or author_id = auth.uid());
drop policy if exists "authors manage their own bulletins" on public.ab_chronicle_bulletins;
create policy "authors manage their own bulletins"
  on public.ab_chronicle_bulletins for insert to authenticated
  with check (author_id = auth.uid());
drop policy if exists "authors update their own bulletins" on public.ab_chronicle_bulletins;
create policy "authors update their own bulletins"
  on public.ab_chronicle_bulletins for update to authenticated
  using (author_id = auth.uid()) with check (author_id = auth.uid());
drop policy if exists "authors delete their own bulletins" on public.ab_chronicle_bulletins;
create policy "authors delete their own bulletins"
  on public.ab_chronicle_bulletins for delete to authenticated
  using (author_id = auth.uid());

grant select, insert, update, delete on public.ab_chronicle_top_friends to authenticated;
grant select, insert, update, delete on public.ab_chronicle_wall_posts to authenticated;
grant select, insert, update, delete on public.ab_chronicle_profile_settings to authenticated;
grant select, insert, update, delete on public.ab_chronicle_bulletins to authenticated;

commit;
