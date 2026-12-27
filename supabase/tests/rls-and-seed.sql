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
end;
$$;
