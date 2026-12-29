-- Production Schema Reconciliation (READ-ONLY)
-- Run this file in Supabase Dashboard > SQL Editor.
-- It contains SELECT statements only. Do not add db push/reset or write statements.

-- 1) Migration history availability.
-- Supabase-hosted projects may not expose the CLI history table in SQL Editor.
-- A NULL result is expected and does not prove that migrations were not applied.
select
    to_regclass('supabase_migrations.schema_migrations') as migration_history_table,
    case
        when to_regclass('supabase_migrations.schema_migrations') is null
            then 'unavailable in SQL Editor; use Supabase CLI migration list/API metadata'
        else 'available; run the optional query below'
    end as migration_history_status;

-- Optional: run this statement separately only when the previous result is non-NULL.
-- select version, name
-- from supabase_migrations.schema_migrations
-- order by version;

-- 2) Relation inventory: expected tables and whether each exists.
with expected(table_name) as (
    values
        ('profiles'), ('life_areas'), ('tasks'), ('request_idempotency_keys'),
        ('notes'), ('events'), ('reminders'), ('projects'), ('notifications'),
        ('device_push_tokens'), ('daily_review_deliveries'), ('notification_deliveries'),
        ('note_task_links'), ('note_project_links')
)
select
    e.table_name,
    case when c.oid is null then 'missing' else 'present' end as status,
    c.relkind,
    c.reltuples::bigint as estimated_rows,
    case when c.relrowsecurity then 'enabled' else 'disabled' end as rls
from expected e
left join pg_class c on c.relname = e.table_name
left join pg_namespace n on n.oid = c.relnamespace and n.nspname = 'public'
where c.oid is null or n.nspname = 'public'
order by e.table_name;

-- 3) Column inventory. This exposes missing/extra type or nullability differences.
with expected(table_name, column_name, data_type, is_nullable) as (
    values
        ('profiles','id','uuid','NO'), ('profiles','display_name','text','YES'),
        ('profiles','locale','text','NO'), ('profiles','timezone','text','NO'),
        ('profiles','week_start_day','smallint','NO'), ('profiles','default_reminder_time','time without time zone','NO'),
        ('profiles','daily_review_enabled','boolean','NO'),
        ('life_areas','id','uuid','NO'), ('life_areas','owner_id','uuid','NO'), ('life_areas','key','text','NO'),
        ('life_areas','name','text','NO'), ('life_areas','description','text','YES'), ('life_areas','position','integer','NO'),
        ('life_areas','is_hidden','boolean','NO'), ('life_areas','is_active','boolean','NO'),
        ('tasks','id','uuid','NO'), ('tasks','owner_id','uuid','NO'), ('tasks','title','text','NO'),
        ('tasks','description','text','YES'), ('tasks','status','USER-DEFINED','NO'), ('tasks','priority','USER-DEFINED','NO'),
        ('tasks','life_area_id','uuid','YES'), ('tasks','project_id','uuid','YES'), ('tasks','scheduled_at','timestamp with time zone','YES'),
        ('tasks','due_at','timestamp with time zone','YES'), ('tasks','estimated_minutes','integer','YES'),
        ('tasks','completed_at','timestamp with time zone','YES'), ('tasks','source_context','jsonb','YES'),
        ('request_idempotency_keys','id','uuid','NO'), ('request_idempotency_keys','owner_id','uuid','NO'),
        ('request_idempotency_keys','key','text','NO'), ('request_idempotency_keys','request_hash','text','NO'),
        ('request_idempotency_keys','state','text','NO'), ('request_idempotency_keys','response_status','smallint','YES'),
        ('request_idempotency_keys','response_body','jsonb','YES'),
        ('notes','id','uuid','NO'), ('notes','owner_id','uuid','NO'), ('notes','title','text','YES'),
        ('notes','body_markdown','text','NO'), ('notes','life_area_id','uuid','YES'), ('notes','source_context','jsonb','YES'),
        ('events','id','uuid','NO'), ('events','owner_id','uuid','NO'), ('events','title','text','NO'),
        ('events','start_at','timestamp with time zone','NO'), ('events','end_at','timestamp with time zone','NO'),
        ('events','life_area_id','uuid','YES'), ('events','source_context','jsonb','YES'), ('events','location','text','YES'), ('events','description','text','YES'),
        ('reminders','id','uuid','NO'), ('reminders','owner_id','uuid','NO'), ('reminders','message','text','NO'),
        ('reminders','remind_at','timestamp with time zone','NO'), ('reminders','task_id','uuid','YES'), ('reminders','event_id','uuid','YES'),
        ('reminders','source_context','jsonb','YES'), ('reminders','status','USER-DEFINED','NO'),
        ('reminders','completed_at','timestamp with time zone','YES'), ('reminders','dismissed_at','timestamp with time zone','YES'),
        ('projects','id','uuid','NO'), ('projects','owner_id','uuid','NO'), ('projects','name','text','NO'),
        ('projects','summary','text','YES'), ('projects','life_area_id','uuid','NO'), ('projects','status','USER-DEFINED','NO'),
        ('projects','target_date','date','YES'), ('projects','work_context','text','YES'),
        ('notifications','id','uuid','NO'), ('notifications','owner_id','uuid','NO'), ('notifications','reminder_id','uuid','YES'),
        ('notifications','kind','text','NO'), ('notifications','title','text','NO'), ('notifications','body','text','NO'),
        ('notifications','read_at','timestamp with time zone','YES'),
        ('device_push_tokens','id','uuid','NO'), ('device_push_tokens','owner_id','uuid','NO'),
        ('device_push_tokens','expo_push_token','text','NO'), ('device_push_tokens','enabled','boolean','NO'),
        ('daily_review_deliveries','id','uuid','NO'), ('daily_review_deliveries','owner_id','uuid','NO'),
        ('daily_review_deliveries','local_date','date','NO'), ('daily_review_deliveries','scheduled_for','timestamp with time zone','NO'),
        ('daily_review_deliveries','channel','USER-DEFINED','NO'), ('daily_review_deliveries','state','USER-DEFINED','NO'),
        ('notification_deliveries','id','uuid','NO'), ('notification_deliveries','owner_id','uuid','NO'),
        ('notification_deliveries','reminder_id','uuid','NO'), ('notification_deliveries','notification_id','uuid','YES'),
        ('notification_deliveries','channel','USER-DEFINED','NO'), ('notification_deliveries','occurrence_key','text','NO'),
        ('notification_deliveries','state','USER-DEFINED','NO'),
        ('note_task_links','owner_id','uuid','NO'), ('note_task_links','note_id','uuid','NO'), ('note_task_links','task_id','uuid','NO'),
        ('note_project_links','owner_id','uuid','NO'), ('note_project_links','note_id','uuid','NO'), ('note_project_links','project_id','uuid','NO')
), actual as (
    select table_name, column_name, data_type, udt_name, is_nullable
    from information_schema.columns
    where table_schema = 'public'
)
select
    e.table_name,
    e.column_name,
    e.data_type as expected_type,
    a.data_type as actual_type,
    e.is_nullable as expected_nullable,
    a.is_nullable as actual_nullable,
    case
        when a.column_name is null then 'missing'
        when e.data_type = 'USER-DEFINED' and a.udt_name not in ('task_status','task_priority','project_status','reminder_status','notification_channel','delivery_state') then 'different_type'
        when e.data_type <> 'USER-DEFINED' and a.data_type <> e.data_type then 'different_type'
        when a.is_nullable <> e.is_nullable then 'different_nullability'
        else 'match'
    end as status
from expected e
left join actual a using (table_name, column_name)
where a.column_name is null
   or e.is_nullable <> a.is_nullable
   or (e.data_type <> 'USER-DEFINED' and e.data_type <> a.data_type)
   or (e.data_type = 'USER-DEFINED' and a.udt_name not in ('task_status','task_priority','project_status','reminder_status','notification_channel','delivery_state'))
order by e.table_name, e.column_name;

-- 4) Enums and values.
select n.nspname as schema_name, t.typname as enum_name, e.enumsortorder, e.enumlabel
from pg_type t
join pg_namespace n on n.oid = t.typnamespace
join pg_enum e on e.enumtypid = t.oid
where n.nspname = 'public'
order by t.typname, e.enumsortorder;

-- 5) Constraints and foreign keys.
select
    tc.table_name,
    tc.constraint_name,
    tc.constraint_type,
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

-- 6) Indexes.
select schemaname, tablename, indexname, indexdef
from pg_indexes
where schemaname = 'public'
  and tablename in (
      'profiles','life_areas','tasks','request_idempotency_keys','notes','events','reminders','projects',
      'notifications','device_push_tokens','daily_review_deliveries','notification_deliveries','note_task_links','note_project_links'
  )
order by tablename, indexname;

-- 7) Triggers and functions used by the eight migrations.
select event_object_table as table_name, trigger_name, action_statement, action_timing, event_manipulation
from information_schema.triggers
where event_object_schema = 'public'
order by event_object_table, trigger_name;

select n.nspname as schema_name, p.proname as function_name, pg_get_function_identity_arguments(p.oid) as arguments,
       p.prosecdef as security_definer, pg_get_functiondef(p.oid) as definition
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('set_updated_at','seed_default_life_areas','handle_new_user_profile','validate_task_completed_at','replace_note_links')
order by p.proname;

-- 8) RLS status and policies.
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
