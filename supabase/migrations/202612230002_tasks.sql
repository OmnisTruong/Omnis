create type public.task_status as enum ('inbox', 'todo', 'in_progress', 'waiting', 'done', 'cancelled');
create type public.task_priority as enum ('low', 'normal', 'high');

alter table public.life_areas
    add constraint life_areas_owner_id_id_unique unique (owner_id, id);

create table public.tasks (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    title text not null,
    description text,
    status public.task_status not null default 'inbox',
    priority public.task_priority not null default 'normal',
    life_area_id uuid,
    scheduled_at timestamptz,
    due_at timestamptz,
    estimated_minutes integer,
    completed_at timestamptz,
    source_context jsonb,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint tasks_title_length_check check (char_length(title) between 1 and 240),
    constraint tasks_estimated_minutes_check check (estimated_minutes is null or estimated_minutes > 0),
    constraint tasks_life_area_owner_fk foreign key (owner_id, life_area_id) references public.life_areas (owner_id, id)
);

create index tasks_owner_status_idx on public.tasks (owner_id, status) where deleted_at is null;
create index tasks_owner_priority_idx on public.tasks (owner_id, priority) where deleted_at is null;
create index tasks_owner_scheduled_idx on public.tasks (owner_id, scheduled_at) where deleted_at is null;
create index tasks_owner_due_idx on public.tasks (owner_id, due_at) where deleted_at is null;
create index tasks_owner_area_idx on public.tasks (owner_id, life_area_id) where deleted_at is null;

create trigger tasks_set_updated_at
before update on public.tasks
for each row execute function public.set_updated_at();

alter table public.tasks enable row level security;

create policy tasks_select_own
on public.tasks
for select
using (auth.uid() = owner_id);

create policy tasks_insert_own
on public.tasks
for insert
with check (auth.uid() = owner_id);

create policy tasks_update_own
on public.tasks
for update
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);

create policy tasks_delete_own
on public.tasks
for delete
using (auth.uid() = owner_id);

create or replace function public.validate_task_completed_at()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
    if new.status = 'done' and new.completed_at is null then
        raise exception 'done tasks require completed_at';
    end if;

    if new.status <> 'done' then
        new.completed_at = null;
    end if;

    return new;
end;
$$;

create trigger tasks_validate_completed_at
before insert or update on public.tasks
for each row execute function public.validate_task_completed_at();
