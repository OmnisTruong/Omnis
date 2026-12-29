create table public.account_audit_log (
    id uuid primary key default gen_random_uuid(),
    owner_id uuid not null,
    action text not null,
    created_at timestamptz not null default now(),
    constraint account_audit_action_check check (action in ('export', 'delete'))
);

create index account_audit_owner_created_idx on public.account_audit_log (owner_id, created_at desc);
alter table public.account_audit_log enable row level security;

create policy account_audit_owner_select on public.account_audit_log
for select using (auth.uid() = owner_id);

revoke all on public.account_audit_log from anon, authenticated;
grant select on public.account_audit_log to authenticated;

create or replace function public.record_account_audit(p_owner_id uuid, p_action text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.role() <> 'service_role' and (auth.uid() is null or auth.uid() <> p_owner_id) then
        raise exception 'ACCOUNT_AUDIT_FORBIDDEN';
    end if;

    insert into public.account_audit_log (owner_id, action)
    values (p_owner_id, p_action);
end;
$$;

create or replace function public.delete_account_data(p_owner_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
    if auth.role() <> 'service_role' and (auth.uid() is null or auth.uid() <> p_owner_id) then
        raise exception 'ACCOUNT_DELETE_FORBIDDEN';
    end if;

    insert into public.account_audit_log (owner_id, action)
    values (p_owner_id, 'delete');

    delete from public.request_idempotency_keys where owner_id = p_owner_id;
    delete from public.note_task_links where owner_id = p_owner_id;
    delete from public.note_project_links where owner_id = p_owner_id;
    delete from public.notification_deliveries where owner_id = p_owner_id;
    delete from public.daily_review_deliveries where owner_id = p_owner_id;
    delete from public.device_push_tokens where owner_id = p_owner_id;
    delete from public.notifications where owner_id = p_owner_id;
    delete from public.reminders where owner_id = p_owner_id;
    delete from public.events where owner_id = p_owner_id;
    delete from public.tasks where owner_id = p_owner_id;
    delete from public.notes where owner_id = p_owner_id;
    delete from public.projects where owner_id = p_owner_id;
    delete from public.life_areas where owner_id = p_owner_id;
    delete from public.profiles where id = p_owner_id;
end;
$$;

grant execute on function public.record_account_audit(uuid, text) to authenticated;
grant execute on function public.delete_account_data(uuid) to authenticated;
