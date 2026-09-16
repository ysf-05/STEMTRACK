-- Read-only, transaction-scoped staging security smoke. Run with psql -v ON_ERROR_STOP=1.
-- No fixed dataset count: use the separate parity report to reconcile the seed.
begin;
do $$
declare role_name text; relation_name text;
begin
  foreach role_name in array array['anon','authenticated'] loop
    if has_schema_privilege(role_name,'private','USAGE') then raise exception 'Private schema exposed'; end if;
    foreach relation_name in array array['public.opportunities','private.opportunity_reviews'] loop
      if has_table_privilege(role_name,relation_name,'INSERT,UPDATE,DELETE,TRUNCATE') then raise exception 'Visitor write privilege found'; end if;
    end loop;
    if not has_table_privilege(role_name,'public.opportunities','SELECT') then raise exception 'Public read missing'; end if;
  end loop;
  if exists(select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace
    where (n.nspname,c.relname) in (('public','opportunities'),('private','opportunity_reviews')) and not c.relrowsecurity)
  then raise exception 'RLS missing'; end if;
end;
$$;
set local role anon;
select jsonb_array_length(public.stemtrack_public_opportunities()) as anonymous_public_count;
do $$ begin
  begin
    perform * from private.opportunity_reviews;
    raise exception 'Private read was allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
rollback;
