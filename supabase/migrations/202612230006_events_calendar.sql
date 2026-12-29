alter table public.events
    add column if not exists location text,
    add column if not exists description text;

-- Compatibilidade: capturas antigas podiam omitir o fim; fecha-as antes do NOT NULL.
update public.events
set end_at = start_at + interval '1 hour'
where end_at is null;

alter table public.events
    alter column end_at set not null;

alter table public.events
    drop constraint if exists events_end_after_start_check,
    add constraint events_end_after_start_check check (end_at > start_at),
    add constraint events_owner_id_id_unique unique (owner_id, id),
    add constraint events_title_length_check check (char_length(title) between 1 and 240),
    add constraint events_location_length_check check (location is null or char_length(location) <= 500),
    add constraint events_description_length_check check (description is null or char_length(description) <= 10000);

create index if not exists events_owner_start_idx on public.events (owner_id, start_at) where deleted_at is null;
create index if not exists events_owner_end_idx on public.events (owner_id, end_at) where deleted_at is null;
