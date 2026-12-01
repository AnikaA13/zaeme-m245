begin;
create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;
select no_plan();
select ok(not has_function_privilege(role_name, procedure_name, 'EXECUTE'), role_name || ' ohne Konto-Verwaltung')
from unnest(array['anon','authenticated']) role_name
cross join unnest(array['public.find_account_recovery(text,text)','public.allow_account_request(text)']) procedure_name;
select ok(not has_table_privilege(role_name, table_name, 'SELECT,INSERT,UPDATE,DELETE'), role_name || ' ohne direkten Zugriff auf ' || table_name)
from unnest(array['anon','authenticated']) role_name
cross join unnest(array['private.account_recovery','private.account_request_limits']) table_name;
select ok((select bool_and(relrowsecurity) from pg_class where oid in ('private.account_recovery'::regclass,'private.account_request_limits'::regclass)),'RLS auf beiden Kontotabellen');
select ok(bool_and(public.allow_account_request('test-bucket')), '24 zulässige Anfragen') from generate_series(1,24);
select is(public.allow_account_request('test-bucket'),false,'25. Anfrage begrenzt');
select ok(public.allow_account_request('anderer-bucket'),'Anderer Ursprung hat ein eigenes Limit');
update private.account_request_limits set started_at=now()-interval '16 minutes' where bucket='test-bucket';
select ok(public.allow_account_request('test-bucket'),'Neues Zeitfenster lässt eine Anfrage zu');
select * from finish();
rollback;
