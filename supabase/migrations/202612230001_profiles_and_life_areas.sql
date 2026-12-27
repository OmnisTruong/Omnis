-- create extension if not exists "uuid-ossp";

create table public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    display_name text,
    locale text not null default 'en-US',
    timezone text not null default 'UTC',
    week_start_day smallint not null default 1,
    default_reminder_time time not null default '20:00',
    daily_review_enabled boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint profiles_week_start_day_check check (week_start_day between 0 and 6),
    constraint profiles_display_name_length_check check (display_name is null or char_length(display_name) between 1 and 120),
    constraint profiles_locale_length_check check (char_length(locale) between 2 and 20),
    constraint profiles_timezone_length_check check (char_length(timezone) between 1 and 64)
);

create table public.life_areas (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    key text not null,
    name text not null,
    description text,
    position integer not null default 0,
    is_hidden boolean not null default false,
    is_active boolean not null default true,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint life_areas_key_length_check check (char_length(key) between 1 and 64),
    constraint life_areas_name_length_check check (char_length(name) between 1 and 120),
    constraint life_areas_position_check check (position >= 0),
    constraint life_areas_owner_key_unique unique (owner_id, key)
);

create index profiles_timezone_idx on public.profiles (timezone);
create index life_areas_owner_position_idx on public.life_areas (owner_id, position);
create index life_areas_owner_active_idx on public.life_areas (owner_id, is_active);

create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
    new.updated_at = now();
    return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger life_areas_set_updated_at
before update on public.life_areas
for each row execute function public.set_updated_at();

create or replace function public.seed_default_life_areas(profile_id uuid)
returns void
language sql
security invoker
set search_path = public
as $$
    insert into public.life_areas (owner_id, key, name, position)
    values
        (profile_id, 'work', 'Work', 0),
        (profile_id, 'learning', 'Learning', 1),
        (profile_id, 'health', 'Health', 2),
        (profile_id, 'finance', 'Finance', 3),
        (profile_id, 'relationships', 'Relationships', 4),
        (profile_id, 'home', 'Home', 5),
        (profile_id, 'leisure_experiences', 'Leisure & Experiences', 6)
    on conflict (owner_id, key) do nothing;
$$;

create or replace function public.handle_new_user_profile()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
    insert into public.profiles (id)
    values (new.id)
    on conflict (id) do nothing;

    perform public.seed_default_life_areas(new.id);
    return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user_profile();

alter table public.profiles enable row level security;
alter table public.life_areas enable row level security;

create policy profiles_select_own
on public.profiles
for select
using (auth.uid() = id);

create policy profiles_update_own
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

create policy life_areas_select_own
on public.life_areas
for select
using (auth.uid() = owner_id);

create policy life_areas_insert_own
on public.life_areas
for insert
with check (auth.uid() = owner_id);

create policy life_areas_update_own
on public.life_areas
for update
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy life_areas_delete_own
on public.life_areas
for delete
using (auth.uid() = owner_id);
