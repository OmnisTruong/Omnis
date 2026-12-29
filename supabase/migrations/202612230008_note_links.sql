alter table public.notes
    add column if not exists source_context jsonb;

do $$
begin
    if not exists (select 1 from pg_constraint where conname = 'notes_owner_id_id_unique') then
        alter table public.notes add constraint notes_owner_id_id_unique unique (owner_id, id);
    end if;
    if not exists (select 1 from pg_constraint where conname = 'tasks_owner_id_id_unique') then
        alter table public.tasks add constraint tasks_owner_id_id_unique unique (owner_id, id);
    end if;
end;
$$;

create table if not exists public.note_task_links (
    owner_id uuid not null references public.profiles (id) on delete restrict,
    note_id uuid not null,
    task_id uuid not null,
    created_at timestamptz not null default now(),
    constraint note_task_links_unique unique (owner_id, note_id, task_id),
    constraint note_task_links_note_owner_fk foreign key (owner_id, note_id) references public.notes (owner_id, id),
    constraint note_task_links_task_owner_fk foreign key (owner_id, task_id) references public.tasks (owner_id, id)
);

create table if not exists public.note_project_links (
    owner_id uuid not null references public.profiles (id) on delete restrict,
    note_id uuid not null,
    project_id uuid not null,
    created_at timestamptz not null default now(),
    constraint note_project_links_unique unique (owner_id, note_id, project_id),
    constraint note_project_links_note_owner_fk foreign key (owner_id, note_id) references public.notes (owner_id, id),
    constraint note_project_links_project_owner_fk foreign key (owner_id, project_id) references public.projects (owner_id, id)
);

create index if not exists note_task_links_owner_note_idx on public.note_task_links (owner_id, note_id);
create index if not exists note_task_links_owner_task_idx on public.note_task_links (owner_id, task_id);
create index if not exists note_project_links_owner_note_idx on public.note_project_links (owner_id, note_id);
create index if not exists note_project_links_owner_project_idx on public.note_project_links (owner_id, project_id);
create index if not exists notes_owner_updated_idx on public.notes (owner_id, updated_at desc) where deleted_at is null;

create or replace function public.replace_note_links(
    p_owner_id uuid,
    p_note_id uuid,
    p_task_ids uuid[],
    p_project_ids uuid[]
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
    task_count integer;
    project_count integer;
begin
    if not exists (
        select 1 from public.notes
        where id = p_note_id and owner_id = p_owner_id and deleted_at is null
    ) then
        raise exception 'NOTE_NOT_FOUND';
    end if;

    select count(*) into task_count
    from public.tasks
    where owner_id = p_owner_id
        and id = any(coalesce(p_task_ids, '{}'::uuid[]))
        and deleted_at is null;
    select count(*) into project_count
    from public.projects
    where owner_id = p_owner_id
        and id = any(coalesce(p_project_ids, '{}'::uuid[]))
        and deleted_at is null;

    if task_count <> coalesce(array_length(p_task_ids, 1), 0)
        or project_count <> coalesce(array_length(p_project_ids, 1), 0) then
        raise exception 'OWNERSHIP_REFERENCE_INVALID';
    end if;

    delete from public.note_task_links where owner_id = p_owner_id and note_id = p_note_id;
    delete from public.note_project_links where owner_id = p_owner_id and note_id = p_note_id;

    insert into public.note_task_links (owner_id, note_id, task_id)
    select p_owner_id, p_note_id, task_id from unnest(coalesce(p_task_ids, '{}'::uuid[])) as task_id;
    insert into public.note_project_links (owner_id, note_id, project_id)
    select p_owner_id, p_note_id, project_id from unnest(coalesce(p_project_ids, '{}'::uuid[])) as project_id;
end;
$$;

alter table public.note_task_links enable row level security;
alter table public.note_project_links enable row level security;

do $$
begin
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'note_task_links' and policyname = 'note_task_links_owner_all') then
        create policy note_task_links_owner_all on public.note_task_links for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
    end if;
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'note_project_links' and policyname = 'note_project_links_owner_all') then
        create policy note_project_links_owner_all on public.note_project_links for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);
    end if;
end;
$$;
