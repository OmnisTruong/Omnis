begin;

-- Preview first. This script only targets the exact owner and batch marker.
select table_name, seeded_rows from (
    select 'life_areas' as table_name, count(*)::bigint as seeded_rows from public.life_areas where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'projects', count(*) from public.projects where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'tasks', count(*) from public.tasks where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'events', count(*) from public.events where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'notes', count(*) from public.notes where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'note_task_links', count(*) from public.note_task_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'note_project_links', count(*) from public.note_project_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'reminders', count(*) from public.reminders where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    union all select 'notifications', count(*) from public.notifications where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
) counts;

-- Abort before any delete if a non-batch record references a batch-owned parent.
-- This protects data created after the demo seed from FK failures or accidental coupling.
do $$
begin
    if exists (
        select 1
        from public.tasks t
        join public.projects p on p.owner_id = t.owner_id and p.id = t.project_id
        where p.owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c'
          and p.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
          and t.seed_batch_id is distinct from '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: non_batch_tasks_reference_seed_projects';
    end if;

    if exists (
        select 1
        from public.tasks t
        join public.life_areas a on a.owner_id = t.owner_id and a.id = t.life_area_id
        where a.owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c'
          and a.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
          and t.seed_batch_id is distinct from '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: non_batch_tasks_reference_seed_areas';
    end if;

    if exists (
        select 1
        from public.events e
        join public.life_areas a on a.owner_id = e.owner_id and a.id = e.life_area_id
        where a.owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c'
          and a.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
          and e.seed_batch_id is distinct from '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: non_batch_events_reference_seed_areas';
    end if;

    if exists (
        select 1
        from public.notes n
        join public.life_areas a on a.owner_id = n.owner_id and a.id = n.life_area_id
        where a.owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c'
          and a.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
          and n.seed_batch_id is distinct from '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: non_batch_notes_reference_seed_areas';
    end if;

    if exists (
        select 1
        from public.reminders r
        where r.owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c'
          and r.seed_batch_id is distinct from '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
          and (
              exists (select 1 from public.tasks t where t.owner_id = r.owner_id and t.id = r.task_id and t.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1')
              or exists (select 1 from public.events e where e.owner_id = r.owner_id and e.id = r.event_id and e.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1')
          )
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: non_batch_reminders_reference_seed_records';
    end if;

    if exists (
        select 1
        from public.notification_deliveries d
        join public.reminders r on r.owner_id = d.owner_id and r.id = d.reminder_id
        where r.seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1'
    ) then
        raise exception 'STITCH_CLEANUP_BLOCKED: notification_deliveries_reference_seed_reminders';
    end if;
end;
$$;

-- Delete only after reviewing the preview above. Keep this transaction reversible until COMMIT.
delete from public.notifications where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.note_task_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.note_project_links where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.reminders where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.notes where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.tasks where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.projects where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.events where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';
delete from public.life_areas where owner_id = '6b50ab81-51d2-4b7a-98c0-f7ab78c0ec1c' and seed_batch_id = '3f46e7e9-3f2b-4ed8-9b7a-0a6d0f40d9c1';

commit;
