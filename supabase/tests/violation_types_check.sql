-- Run only after the six existing migrations and 20261215000100_create_violation_types.sql.
-- Execute this complete file as one transaction in Supabase SQL Editor. Do not select individual statements.
-- All Auth/profile/category fixtures are rolled back at the end.
begin;

do $$
begin
  if exists (
    select 1
    from auth.users
    where id in (
      '71000000-0000-4000-8000-000000000001',
      '71000000-0000-4000-8000-000000000002',
      '71000000-0000-4000-8000-000000000003',
      '71000000-0000-4000-8000-000000000004',
      '71000000-0000-4000-8000-000000000005'
    )
    or lower(email) in (
      'phase7-violation-admin-one@example.test',
      'phase7-violation-admin-two@example.test',
      'phase7-violation-officer@example.test',
      'phase7-violation-finance@example.test',
      'phase7-violation-inactive-admin@example.test'
    )
  ) or exists (
    select 1
    from public.violation_types
    where lower(name) = 'phase 7 sql test - speeding'
  ) then
    raise exception 'A Phase 7 violation test fixture already exists. Run a read-only residue check before execution.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('71000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase7-violation-admin-one@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Violation Admin One"}', false, false),
  ('71000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase7-violation-admin-two@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Violation Admin Two"}', false, false),
  ('71000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase7-violation-officer@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Violation Officer"}', false, false),
  ('71000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase7-violation-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Violation Finance"}', false, false),
  ('71000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'phase7-violation-inactive-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Violation Inactive Admin"}', false, false);

update public.profiles
set role = case
      when email in ('phase7-violation-admin-one@example.test', 'phase7-violation-admin-two@example.test', 'phase7-violation-inactive-admin@example.test') then 'administrator'::public.app_role
      when email = 'phase7-violation-finance@example.test' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = email <> 'phase7-violation-inactive-admin@example.test'
where email like 'phase7-violation-%@example.test';

do $$
declare
  v_table_oid oid := 'public.violation_types'::regclass;
begin
  if not (select relrowsecurity from pg_class where oid = v_table_oid) then
    raise exception 'RLS is not enabled on public.violation_types';
  end if;

  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'violation_types') <> 3
    or exists (
      select 1 from pg_policies
      where schemaname = 'public' and tablename = 'violation_types'
        and (cmd = 'DELETE' or roles <> array['authenticated']::name[])
    ) then
    raise exception 'Violation configuration policies do not match the administrator-only select/insert/update model';
  end if;

  if not has_table_privilege('authenticated', 'public.violation_types', 'SELECT')
    or has_table_privilege('authenticated', 'public.violation_types', 'DELETE')
    or has_column_privilege('authenticated', 'public.violation_types', 'created_by', 'INSERT')
    or has_column_privilege('authenticated', 'public.violation_types', 'updated_by', 'UPDATE')
    or has_column_privilege('authenticated', 'public.violation_types', 'created_at', 'INSERT')
    or has_column_privilege('authenticated', 'public.violation_types', 'updated_at', 'UPDATE') then
    raise exception 'Authenticated grants include forbidden deletion or audit metadata privileges';
  end if;

  if has_table_privilege('anon', 'public.violation_types', 'SELECT')
    or has_table_privilege('anon', 'public.violation_types', 'INSERT')
    or has_table_privilege('anon', 'public.violation_types', 'UPDATE')
    or has_table_privilege('anon', 'public.violation_types', 'DELETE')
    or has_table_privilege('service_role', 'public.violation_types', 'SELECT')
    or has_table_privilege('service_role', 'public.violation_types', 'INSERT')
    or has_table_privilege('service_role', 'public.violation_types', 'UPDATE')
    or has_table_privilege('service_role', 'public.violation_types', 'DELETE') then
    raise exception 'Anonymous or service_role table privileges exceed the approved access model';
  end if;

  if not exists (
      select 1 from pg_indexes
      where schemaname = 'public' and tablename = 'violation_types'
        and indexname = 'violation_types_name_case_insensitive_unique'
        and indexdef ilike 'create unique index%lower(name)%'
    ) then
    raise exception 'Case-insensitive unique violation-name index is missing';
  end if;

  raise notice 'PASS: violation table RLS, administrator policy set, restricted grants, and case-insensitive unique index are present';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_violation_id uuid;
  v_count integer;
begin
  insert into public.violation_types (name, description, fine_amount)
  values ('  Phase 7 SQL Test - Speeding  ', null, 1250.50)
  returning id into v_violation_id;

  perform set_config('test.phase7_violation_id', v_violation_id::text, true);

  if not exists (
    select 1 from public.violation_types
    where id = v_violation_id
      and name = 'Phase 7 SQL Test - Speeding'
      and description is null
      and fine_amount = 1250.50
      and is_active
      and created_by = auth.uid()
      and updated_by = auth.uid()
      and created_at is not null
      and updated_at is not null
  ) then
    raise exception 'Administrator create, normalization, default status, fine precision, or database audit metadata failed';
  end if;
  raise notice 'PASS: active Administrator creates a category with normalized text, NGN amount, active default, and server-set audit metadata';

  select count(*) into v_count
  from public.violation_types
  where id = v_violation_id;
  if v_count <> 1 then raise exception 'Administrator cannot read the category list'; end if;

  begin
    insert into public.violation_types (name, fine_amount) values ('phase 7 sql test - SPEEDING', 10);
    raise exception using errcode = 'P0001', message = 'Case-insensitive duplicate violation name was accepted';
  exception when unique_violation then
    raise notice 'PASS: database prevents case-insensitive duplicate names';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('   ', 10);
    raise exception using errcode = 'P0001', message = 'Whitespace-only violation name was accepted';
  exception when check_violation then
    raise notice 'PASS: database rejects an empty normalized violation name';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values (repeat('V', 121), 10);
    raise exception using errcode = 'P0001', message = 'Overlong violation name was accepted';
  exception when check_violation then
    raise notice 'PASS: database rejects an overlong violation name';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 invalid control' || chr(10) || 'name', 10);
    raise exception using errcode = 'P0001', message = 'Control character in violation name was accepted';
  exception when check_violation then
    raise notice 'PASS: database rejects control characters in violation names';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 negative fine', -0.01);
    raise exception using errcode = 'P0001', message = 'Negative fine amount was accepted';
  exception when check_violation then
    raise notice 'PASS: database rejects negative fine amounts';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 fine overflow', 10000000000.00);
    raise exception using errcode = 'P0001', message = 'Fine amount exceeded the supported precision';
  exception when numeric_value_out_of_range then
    raise notice 'PASS: database rejects a fine amount outside the configured precision';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 missing fine', null);
    raise exception using errcode = 'P0001', message = 'Null fine amount was accepted';
  exception when not_null_violation then
    raise notice 'PASS: database requires a configured fine amount';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values (null, 10);
    raise exception using errcode = 'P0001', message = 'Null violation name was accepted';
  exception when not_null_violation then
    raise notice 'PASS: database requires a violation name';
  end;

  begin
    insert into public.violation_types (name, description, fine_amount)
    values ('Phase 7 long description', repeat('D', 2001), 10);
    raise exception using errcode = 'P0001', message = 'Overlong description was accepted';
  exception when check_violation then
    raise notice 'PASS: database rejects an overlong optional description';
  end;

  begin
    insert into public.violation_types (name, fine_amount, created_by)
    values ('Phase 7 forged creator', 10, auth.uid());
    raise exception using errcode = 'P0001', message = 'Authenticated user supplied creator metadata';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated user cannot supply creator metadata';
  end;

  begin
    update public.violation_types set updated_by = auth.uid()
    where id = v_violation_id;
    raise exception using errcode = 'P0001', message = 'Authenticated user updated audit metadata directly';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated user cannot update audit metadata directly';
  end;

  begin
    delete from public.violation_types where id = v_violation_id;
    raise exception using errcode = 'P0001', message = 'Administrator deleted a violation category';
  exception when insufficient_privilege then
    raise notice 'PASS: category lifecycle has no direct delete permission';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_id uuid := current_setting('test.phase7_violation_id')::uuid;
begin
  update public.violation_types
  set fine_amount = 1400.25, is_active = false
  where id = v_id;

  if not exists (
    select 1 from public.violation_types
    where id = v_id and fine_amount = 1400.25 and not is_active
      and created_by = '71000000-0000-4000-8000-000000000001'::uuid
      and updated_by = auth.uid()
  ) then
    raise exception 'Administrator update, deactivation, or protected audit metadata failed';
  end if;

  update public.violation_types set is_active = true where id = v_id;
  if not exists (select 1 from public.violation_types where id = v_id and is_active and updated_by = auth.uid()) then
    raise exception 'Administrator could not reactivate a violation category';
  end if;
  raise notice 'PASS: another active Administrator can edit fine configuration and activate/deactivate, with immutable creator and database-set updater';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (
    select 1 from public.violation_types
    where id = current_setting('test.phase7_violation_id')::uuid
  ) then
    raise exception 'Traffic Officer read the test violation configuration';
  end if;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 Officer Must Be Denied', 10);
    raise exception using errcode = 'P0001', message = 'Traffic Officer managed violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: Traffic Officer cannot create violation configuration';
  end;

  update public.violation_types set fine_amount = 1
  where id = current_setting('test.phase7_violation_id')::uuid;
  if found then raise exception 'Traffic Officer updated violation configuration'; end if;
  raise notice 'PASS: Traffic Officer cannot read or update violation configuration';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (
    select 1 from public.violation_types
    where id = current_setting('test.phase7_violation_id')::uuid
  ) then
    raise exception 'Finance Officer read the test violation configuration';
  end if;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 Finance Must Be Denied', 10);
    raise exception using errcode = 'P0001', message = 'Finance Officer managed violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer cannot create violation configuration';
  end;

  update public.violation_types set fine_amount = 1
  where id = current_setting('test.phase7_violation_id')::uuid;
  if found then raise exception 'Finance Officer updated violation configuration'; end if;
  raise notice 'PASS: Finance Officer cannot read or update violation configuration';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"71000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (
    select 1 from public.violation_types
    where id = current_setting('test.phase7_violation_id')::uuid
  ) then
    raise exception 'Inactive Administrator read the test violation configuration';
  end if;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 Inactive Must Be Denied', 10);
    raise exception using errcode = 'P0001', message = 'Inactive Administrator managed violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive Administrator cannot create violation configuration';
  end;

  update public.violation_types set fine_amount = 1
  where id = current_setting('test.phase7_violation_id')::uuid;
  if found then raise exception 'Inactive Administrator updated violation configuration'; end if;
  raise notice 'PASS: inactive Administrator cannot read or update violation configuration';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{}', true);
set local role anon;

do $$
begin
  begin
    perform count(*) from public.violation_types;
    raise exception using errcode = 'P0001', message = 'Anonymous user read violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot read violation configuration';
  end;

  begin
    insert into public.violation_types (name, fine_amount) values ('Phase 7 Anonymous Must Be Denied', 10);
    raise exception using errcode = 'P0001', message = 'Anonymous user created violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot create violation configuration';
  end;

  begin
    update public.violation_types set fine_amount = 1
    where id = current_setting('test.phase7_violation_id')::uuid;
    raise exception using errcode = 'P0001', message = 'Anonymous user updated violation configuration';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot update violation configuration';
  end;
end;
$$;

reset role;
rollback;
