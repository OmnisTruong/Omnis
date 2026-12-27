create table public.notes (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    title text,
    body_markdown text not null,
    life_area_id uuid,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint notes_content_check check (char_length(coalesce(title, '') || body_markdown) between 1 and 50000),
    constraint notes_life_area_owner_fk foreign key (owner_id, life_area_id) references public.life_areas (owner_id, id)
);

create table public.events (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    title text not null,
    start_at timestamptz not null,
    end_at timestamptz,
    life_area_id uuid,
    source_context jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint events_title_length_check check (char_length(title) between 1 and 240),
    constraint events_end_after_start_check check (end_at is null or end_at > start_at),
    constraint events_life_area_owner_fk foreign key (owner_id, life_area_id) references public.life_areas (owner_id, id)
);

create table public.reminders (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    message text not null,
    remind_at timestamptz not null,
    task_id uuid,
    event_id uuid,
    source_context jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    constraint reminders_message_length_check check (char_length(message) between 1 and 500),
    constraint reminders_single_target_check check (not (task_id is not null and event_id is not null))
);

create trigger notes_set_updated_at before update on public.notes for each row execute function public.set_updated_at();
create trigger events_set_updated_at before update on public.events for each row execute function public.set_updated_at();
create trigger reminders_set_updated_at before update on public.reminders for each row execute function public.set_updated_at();

alter table public.notes enable row level security;
alter table public.events enable row level security;
alter table public.reminders enable row level security;

create policy notes_owner_all on public.notes for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy events_owner_all on public.events for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
create policy reminders_owner_all on public.reminders for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
