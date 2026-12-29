-- Production only grants REFERENCES/TRIGGER/TRUNCATE/MAINTAIN to the API roles,
-- so RLS policies exist but every DML statement fails with 42501.
-- Grant the authenticated role the DML it needs; RLS stays the row-level filter.

grant select, insert, update, delete on all tables in schema public to authenticated;

alter default privileges for role postgres in schema public
    grant select, insert, update, delete on tables to authenticated;

grant usage on schema public to authenticated;

-- The app calls these through the PostgREST rpc endpoint; without EXECUTE the
-- call fails with 42501 even though the function body is security invoker.
grant execute on function public.replace_note_links(uuid, uuid, uuid[], uuid[]) to authenticated;
