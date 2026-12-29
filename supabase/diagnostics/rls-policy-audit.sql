-- Read-only Release 1 audit. Run with a read-only database role.
-- Never add write statements, reset commands, or fixture data to this file.

select
    c.relname as table_name,
    c.relrowsecurity as rls_enabled,
    count(p.policyname)::int as policy_count,
    coalesce(string_agg(p.policyname, ', ' order by p.policyname), '') as policies
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
left join pg_policies p on p.schemaname = n.nspname and p.tablename = c.relname
where n.nspname = 'public'
  and c.relkind = 'r'
  and c.relname in (
      'profiles', 'life_areas', 'tasks', 'request_idempotency_keys', 'notes',
      'events', 'reminders', 'projects', 'notifications', 'device_push_tokens',
      'daily_review_deliveries', 'notification_deliveries', 'note_task_links',
      'note_project_links', 'account_audit_log'
  )
group by c.relname, c.relrowsecurity
order by c.relname;

select
    schemaname,
    tablename,
    policyname,
    cmd,
    qual,
    with_check
from pg_policies
where schemaname = 'public'
  and tablename in (
      'profiles', 'life_areas', 'tasks', 'request_idempotency_keys', 'notes',
      'events', 'reminders', 'projects', 'notifications', 'device_push_tokens',
      'daily_review_deliveries', 'notification_deliveries', 'note_task_links',
      'note_project_links', 'account_audit_log'
  )
order by tablename, policyname;

select
    conrelid::regclass as table_name,
    conname as constraint_name,
    confrelid::regclass as referenced_table,
    pg_get_constraintdef(oid) as definition
from pg_constraint
where contype = 'f'
  and connamespace = 'public'::regnamespace
order by conrelid::regclass::text, conname;
