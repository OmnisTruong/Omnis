-- Keep lifecycle RPCs callable only through authenticated application sessions.
revoke execute on function public.record_account_audit(uuid, text) from public, anon;
revoke execute on function public.delete_account_data(uuid) from public, anon;
grant execute on function public.record_account_audit(uuid, text) to authenticated;
grant execute on function public.delete_account_data(uuid) to authenticated;
