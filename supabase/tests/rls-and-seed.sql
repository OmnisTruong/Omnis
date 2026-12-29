-- Run against a disposable Supabase database with the migration applied.
-- These assertions intentionally use synthetic users and must never run against production.

do $$
declare
    migration text;
begin
    select pg_get_functiondef('public.seed_default_life_areas(uuid)'::regprocedure)
    into migration;

    if migration not like '%on conflict (owner_id, key) do nothing%' then
        raise exception 'Life Area seed is not idempotent';
    end if;

    if not exists (
        select 1
        from pg_constraint
        where conname = 'life_areas_owner_key_unique'
    ) then
        raise exception 'Life Area owner/key uniqueness is missing';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'public'
            and tablename = 'life_areas'
            and policyname = 'life_areas_select_own'
    ) then
        raise exception 'Life Area owner select policy is missing';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'public'
            and tablename = 'profiles'
            and policyname = 'profiles_update_own'
    ) then
        raise exception 'Profile owner update policy is missing';
    end if;

    if not exists (
        select 1 from pg_proc
        where pronamespace = 'public'::regnamespace
            and proname = 'replace_note_links'
    ) then
        raise exception 'Note link replacement function is missing';
    end if;

    if not exists (
        select 1 from pg_constraint
        where conname = 'note_task_links_task_owner_fk'
    ) then
        raise exception 'Note/Task owner-aware FK is missing';
    end if;

    if not exists (
        select 1
        from pg_policies
        where schemaname = 'public'
            and tablename = 'note_project_links'
            and policyname = 'note_project_links_owner_all'
    ) then
        raise exception 'Note/Project owner link policy is missing';
    end if;

    foreach migration in array array[
        'life_areas', 'projects', 'tasks', 'events', 'notes', 'reminders',
        'notifications', 'note_task_links', 'note_project_links'
    ] loop
        if not exists (
            select 1
            from information_schema.columns
            where table_schema = 'public'
                and table_name = migration
                and column_name = 'seed_batch_id'
                and udt_name = 'uuid'
        ) then
            raise exception 'Seed marker column missing: %', migration;
        end if;
    end loop;

    if not exists (
        select 1
        from pg_indexes
        where schemaname = 'public'
            and indexname = 'tasks_seed_batch_idx'
    ) then
        raise exception 'Seed marker index missing';
    end if;
end;
$$;
