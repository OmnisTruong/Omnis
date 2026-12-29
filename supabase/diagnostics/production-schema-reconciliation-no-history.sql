-- Production Schema Reconciliation without CLI history table (READ-ONLY)
-- Run in Supabase Dashboard SQL Editor. Execute the complete file.
-- This variant deliberately does not reference supabase_migrations.schema_migrations.

-- 1) Relation inventory.
with expected(table_name) as (
    values
        ('profiles'), ('life_areas'), ('tasks'), ('request_idempotency_keys'),
        ('notes'), ('events'), ('reminders'), ('projects'), ('notifications'),
        ('device_push_tokens'), ('daily_review_deliveries'), ('notification_deliveries'),
        ('note_task_links'), ('note_project_links')
)
select e.table_name,
       case when c.oid is null then 'missing' else 'present' end as status,
       c.relkind,
       c.reltuples::bigint as estimated_rows,
       case when c.relrowsecurity then 'enabled' else 'disabled' end as rls
from expected e
left join pg_class c on c.relname = e.table_name
left join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
where c.oid is null or n.nspname = 'public'
order by e.table_name;

-- 2) Exact columns and nullability for the expected schema.
select table_name, column_name, ordinal_position, data_type, udt_schema, udt_name,
       is_nullable, column_default
from information_schema.columns
where table_schema = 'public'
  and table_name in (
      'profiles','life_areas','tasks','request_idempotency_keys','notes','events','reminders','projects',
      'notifications','device_push_tokens','daily_review_deliveries','notification_deliveries','note_task_links','note_project_links'
  )
order by table_name, ordinal_position;

-- 3) Enums and values.
select n.nspname as schema_name, t.typname as enum_name, e.enumsortorder, e.enumlabel
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
join pg_enum e on e.enumtypid = t.oid
where n.nspname = 'public'
order by t.typname, e.enumsortorder;

-- 4) Constraints and foreign keys.
select tc.table_name, tc.constraint_name, tc.constraint_type,
       pg_get_constraintdef(pc.oid) as definition
from information_schema.table_constraints tc
join pg_constraint pc on pc.conname = tc.constraint_name
join pg_namespace pn on pn.oid = pc.connamespace and pn.nspname = 'public'
where tc.table_schema = 'public'
  and tc.table_name in (
      'profiles','life_areas','tasks','request_idempotency_keys','notes','events','reminders','projects',
      'notifications','device_push_tokens','daily_review_deliveries','notification_deliveries','note_task_links','note_project_links'
  )
order by tc.table_name, tc.constraint_type, tc.constraint_name;

-- 5) Indexes.
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in (
      'profiles','life_areas','tasks','request_idempotency_keys','notes','events','reminders','projects',
      'notifications','device_push_tokens','daily_review_deliveries','notification_deliveries','note_task_links','note_project_links'
  )
order by tablename, indexname;

-- 6) Triggers.
select event_object_table as table_name, trigger_name, action_statement, action_timing, event_manipulation
from information_schema.triggers
where event_object_schema = 'public'
order by event_object_table, trigger_name;

-- 7) Functions used by the local migrations.
select n.nspname as schema_name, p.proname as function_name,
       pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer, pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('set_updated_at','seed_default_life_areas','handle_new_user_profile','validate_task_completed_at','replace_note_links')
order by p.proname;

-- 8) RLS and policies.
select n.nspname as schema_name, c.relname as table_name,
       c.relrowsecurity as rls_enabled, c.relforcerowsecurity as force_rls
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public'
  and c.relname in (
      'profiles','life_areas','tasks','request_idempotency_keys','notes','events','reminders','projects',
      'notifications','device_push_tokens','daily_review_deliveries','notification_deliveries','note_task_links','note_project_links'
  )
order by c.relname;

select schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
from pg_policies
where schemaname = 'public'
order by tablename, policyname;

-- 9) Optional owner check.
-- Run this separately only after the relation inventory reports public.profiles as present:
-- select id, display_name, timezone, daily_review_enabled
-- from public.profiles
-- where id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c';
