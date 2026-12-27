create type public.project_status as enum ('planned', 'active', 'on_hold', 'completed', 'cancelled');

create table public.projects (
    id uuid primary key default uuid_generate_v4(),
    owner_id uuid not null references public.profiles (id) on delete restrict,
    name text not null,
    summary text,
    life_area_id uuid not null,
    status public.project_status not null default 'planned',
    target_date date,
    work_context text,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now(),
    deleted_at timestamptz,
    constraint projects_owner_id_id_unique unique (owner_id, id),
    constraint projects_name_length_check check (char_length(name) between 1 and 240),
    constraint projects_life_area_owner_fk foreign key (owner_id, life_area_id) references public.life_areas (owner_id, id)
);

alter table public.tasks
    add column project_id uuid,
    add constraint tasks_project_owner_fk foreign key (owner_id, project_id) references public.projects (owner_id, id);

create index projects_owner_status_idx on public.projects (owner_id, status) where deleted_at is null;
create index projects_owner_area_idx on public.projects (owner_id, life_area_id) where deleted_at is null;
create index projects_owner_target_idx on public.projects (owner_id, target_date) where deleted_at is null;
create index tasks_owner_project_idx on public.tasks (owner_id, project_id) where deleted_at is null;

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

alter table public.projects enable row level security;

create policy projects_owner_all
on public.projects
for all
using (auth.uid() = owner_id)
with check (auth.uid() = owner_id);
