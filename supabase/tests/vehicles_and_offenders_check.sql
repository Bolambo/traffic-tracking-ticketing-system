-- Run only after the five existing migrations and 20261214000100_create_offenders_and_vehicles.sql.
-- Execute this complete file as one transaction in Supabase SQL Editor. Do not select individual statements.
-- All Auth users, profiles, offenders, and vehicles are rolled back at the end.
-- This one-session transaction does not simulate simultaneous writers. The duplicate insert below verifies the real database unique constraint, which remains authoritative when concurrent inserts race.
begin;

do $$
begin
  if exists (
    select 1
    from auth.users
    where id in (
      '70000000-0000-4000-8000-000000000001',
      '70000000-0000-4000-8000-000000000002',
      '70000000-0000-4000-8000-000000000003',
      '70000000-0000-4000-8000-000000000004',
      '70000000-0000-4000-8000-000000000005'
    )
    or lower(email) in (
      'phase6-registry-admin@example.test',
      'phase6-registry-officer-one@example.test',
      'phase6-registry-officer-two@example.test',
      'phase6-registry-finance@example.test',
      'phase6-registry-inactive@example.test'
    )
  ) or exists (
    select 1 from public.offenders
    where full_name in (
      'Phase 6 Admin Registry Offender',
      'Phase 6 Officer One Registry Offender',
      'Phase 6 Officer Two Registry Offender',
      'Phase 6 Forged Offender Metadata',
      'Phase 6 Finance Must Be Denied',
      'Phase 6 Inactive Must Be Denied',
      'Phase 6 Anonymous Must Be Denied'
    )
    or btrim(full_name, E' \t\n\r\f\013') = ''
  ) or exists (
    select 1 from public.vehicles
    where upper(registration_number) like 'TST%PH6%'
      or registration_number = repeat('X', 33)
      or registration_number = ''
      or btrim(registration_number, E' \t\n\r\f\013') = ''
  ) then
    raise exception 'A Phase 6 registry test fixture already exists. Run a read-only residue check before any test execution.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('70000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase6-registry-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 6 Registry Admin"}', false, false),
  ('70000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase6-registry-officer-one@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 6 Registry Officer One"}', false, false),
  ('70000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase6-registry-officer-two@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 6 Registry Officer Two"}', false, false),
  ('70000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase6-registry-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 6 Registry Finance"}', false, false),
  ('70000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'phase6-registry-inactive@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 6 Registry Inactive"}', false, false);

update public.profiles
set role = case
      when email = 'phase6-registry-admin@example.test' then 'administrator'::public.app_role
      when email = 'phase6-registry-finance@example.test' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = email <> 'phase6-registry-inactive@example.test'
where email like 'phase6-registry-%@example.test';

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'public.vehicles'::regclass
      and conname = 'vehicles_registration_number_unique'
      and contype = 'u'
      and convalidated
  ) then
    raise exception 'Canonical vehicle registration unique constraint is missing or unvalidated';
  end if;
  raise notice 'PASS: vehicle registration uniqueness is database-enforced by a validated unique constraint';

  if has_table_privilege('anon', 'public.offenders', 'DELETE')
    or has_table_privilege('anon', 'public.vehicles', 'DELETE')
    or has_table_privilege('authenticated', 'public.offenders', 'DELETE')
    or has_table_privilege('authenticated', 'public.vehicles', 'DELETE')
    or has_table_privilege('service_role', 'public.offenders', 'SELECT')
    or has_table_privilege('service_role', 'public.offenders', 'INSERT')
    or has_table_privilege('service_role', 'public.offenders', 'UPDATE')
    or has_table_privilege('service_role', 'public.offenders', 'DELETE')
    or has_table_privilege('service_role', 'public.vehicles', 'SELECT')
    or has_table_privilege('service_role', 'public.vehicles', 'INSERT')
    or has_table_privilege('service_role', 'public.vehicles', 'UPDATE')
    or has_table_privilege('service_role', 'public.vehicles', 'DELETE') then
    raise exception 'Registry privileges exceed the approved authenticated-user access model';
  end if;
  raise notice 'PASS: anonymous/authenticated roles cannot delete and service_role has no registry grants';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_offender_id uuid;
  v_vehicle_id uuid;
  v_vehicle_two_id uuid;
  v_optional_vehicle_id uuid;
  v_created_by uuid;
  v_created_at timestamptz;
begin
  insert into public.offenders (full_name, phone, address, driver_license_number, notes)
  values (
    E' \tPhase 6 Admin Registry Offender\r\n',
    E' \t\r\n',
    E'\t\r\n',
    E' \t ',
    E' \t\r\n '
  )
  returning id into v_offender_id;

  insert into public.vehicles (
    registration_number, vehicle_type, make, model, colour, offender_id, notes
  )
  values (
    E' tst\t ph6-admin-1 ', E' \tCar\r\n', E'\t\r\n', E' \t ', E'\r\n', v_offender_id, E'\t\r\n'
  )
  returning id, created_by into v_vehicle_id, v_created_by;

  if v_created_by is distinct from auth.uid()
    or (select full_name from public.offenders where id = v_offender_id) is distinct from 'Phase 6 Admin Registry Offender'
    or (select created_by from public.offenders where id = v_offender_id) is distinct from auth.uid()
    or (select updated_by from public.offenders where id = v_offender_id) is distinct from auth.uid()
    or (select created_at from public.offenders where id = v_offender_id) is distinct from transaction_timestamp()
    or (select updated_at from public.offenders where id = v_offender_id) is distinct from transaction_timestamp()
    or (select phone is null and address is null and driver_license_number is null and notes is null from public.offenders where id = v_offender_id) is distinct from true
    or (select registration_number from public.vehicles where id = v_vehicle_id) is distinct from 'TSTPH6-ADMIN-1'
    or (select vehicle_type from public.vehicles where id = v_vehicle_id) is distinct from 'Car'
    or (select make is null and model is null and colour is null and notes is null from public.vehicles where id = v_vehicle_id) is distinct from true
    or (select offender_id from public.vehicles where id = v_vehicle_id) is distinct from v_offender_id
    or (select created_at from public.vehicles where id = v_vehicle_id) is distinct from transaction_timestamp()
    or (select updated_at from public.vehicles where id = v_vehicle_id) is distinct from transaction_timestamp()
    or (select updated_by from public.vehicles where id = v_vehicle_id) is distinct from auth.uid() then
    raise exception 'Database did not normalize fields, preserve the offender link, or stamp actor/time metadata';
  end if;

  insert into public.vehicles (registration_number, vehicle_type)
  values ('tst-ph6-admin-2', 'Van')
  returning id, created_by, created_at into v_vehicle_two_id, v_created_by, v_created_at;

  update public.vehicles
  set registration_number = E' t s t / ph6 . admin - 2 '
  where id = v_vehicle_two_id;

  if (select registration_number from public.vehicles where id = v_vehicle_two_id) is distinct from 'TST/PH6.ADMIN-2'
    or (select updated_by from public.vehicles where id = v_vehicle_two_id) is distinct from auth.uid()
    or (select updated_at from public.vehicles where id = v_vehicle_two_id) is distinct from transaction_timestamp()
    or (select created_by from public.vehicles where id = v_vehicle_two_id) is distinct from v_created_by
    or (select created_at from public.vehicles where id = v_vehicle_two_id) is distinct from v_created_at then
    raise exception 'Registration update was not normalized or audit metadata was not protected';
  end if;

  insert into public.vehicles (registration_number, vehicle_type, offender_id)
  values ('TST-PH6-OPTIONAL-NULL', 'Car', null)
  returning id into v_optional_vehicle_id;

  if (select offender_id from public.vehicles where id = v_optional_vehicle_id) is not null then
    raise exception 'Optional offender association did not accept NULL';
  end if;

  perform set_config('test.phase6_admin_offender_id', v_offender_id::text, true);
  perform set_config('test.phase6_admin_vehicle_id', v_vehicle_id::text, true);
  perform set_config('test.phase6_admin_vehicle_two_id', v_vehicle_two_id::text, true);
  raise notice 'PASS: Administrator can create records; database trims required fields, normalizes registrations, nulls blank optional fields, and supplies audit metadata';

  begin
    insert into public.offenders (full_name) values (null);
    raise exception using errcode = 'P0001', message = 'Database accepted an offender without a full name';
  exception when not_null_violation then
    raise notice 'PASS: database requires offender full name';
  end;

  begin
    insert into public.offenders (full_name) values (E' \t\r\n\013 ');
    raise exception using errcode = 'P0001', message = 'Database accepted a whitespace-only offender name';
  exception when check_violation then
    raise notice 'PASS: database rejects whitespace-only offender names';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST-PH6-INVALID', null);
    raise exception using errcode = 'P0001', message = 'Database accepted a vehicle without a vehicle type';
  exception when not_null_violation then
    raise notice 'PASS: database requires vehicle type';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST-PH6-INVALID', E' \t\r\n\013 ');
    raise exception using errcode = 'P0001', message = 'Database accepted a whitespace-only vehicle type';
  exception when check_violation then
    raise notice 'PASS: database rejects whitespace-only vehicle types';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values (E' \t\r\n\013 ', 'Car');
    raise exception using errcode = 'P0001', message = 'Database accepted an empty normalized registration';
  exception when check_violation then
    raise notice 'PASS: database rejects registrations that normalize to empty';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values (repeat('X', 33), 'Car');
    raise exception using errcode = 'P0001', message = 'Database accepted an overlong normalized registration';
  exception when check_violation then
    raise notice 'PASS: database rejects overlong normalized registrations';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST' || chr(1) || 'PH6', 'Car');
    raise exception using errcode = 'P0001', message = 'Database accepted a registration containing a control character';
  exception when check_violation then
    raise notice 'PASS: database rejects non-whitespace control characters in registrations';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type, offender_id)
    values ('TST-PH6-BAD-FK', 'Car', gen_random_uuid());
    raise exception using errcode = 'P0001', message = 'Database accepted a nonexistent associated offender';
  exception when foreign_key_violation then
    raise notice 'PASS: database rejects a nonexistent associated offender';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type, offender_id)
    values (E' tst ph6 - admin - 1 ', 'Car', v_offender_id);
    raise exception using errcode = 'P0001', message = 'Case/spacing duplicate vehicle registration was accepted';
  exception when unique_violation then
    raise notice 'PASS: PostgreSQL uniqueness rejects registrations differing only by case or whitespace';
  end;

  begin
    insert into public.offenders (full_name, created_by, updated_by, created_at, updated_at)
    values ('Phase 6 Forged Offender Metadata', auth.uid(), auth.uid(), now(), now());
    raise exception using errcode = 'P0001', message = 'Authenticated user supplied protected offender audit metadata';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot supply offender audit metadata';
  end;

  begin
    update public.offenders
    set created_by = auth.uid(), updated_by = auth.uid(), created_at = now(), updated_at = now()
    where id = v_offender_id;
    raise exception using errcode = 'P0001', message = 'Authenticated user changed offender audit metadata';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot update offender audit metadata';
  end;

  begin
    insert into public.vehicles (
      registration_number, vehicle_type, created_by, updated_by, created_at, updated_at
    ) values ('TST-PH6-FORGED-AUDIT', 'Car', auth.uid(), auth.uid(), now(), now());
    raise exception using errcode = 'P0001', message = 'Authenticated user supplied protected vehicle audit metadata';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot supply vehicle audit metadata';
  end;

  begin
    update public.vehicles
    set created_by = auth.uid(), updated_by = auth.uid(), created_at = now(), updated_at = now()
    where id = v_vehicle_id;
    raise exception using errcode = 'P0001', message = 'Authenticated user changed vehicle audit metadata';
  exception when insufficient_privilege then
    raise notice 'PASS: authenticated users cannot update vehicle audit metadata';
  end;

end;
$$;

reset role;
do $$
begin
  begin
    delete from public.offenders
    where id = current_setting('test.phase6_admin_offender_id')::uuid;
    raise exception using errcode = 'P0001', message = 'Database allowed deleting an offender linked to a vehicle';
  exception when foreign_key_violation then
    raise notice 'PASS: ON DELETE RESTRICT protects offenders linked to vehicles';
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_offender_id uuid;
  v_vehicle_id uuid;
  v_rows integer;
begin
  if (select count(*) from public.offenders where full_name = 'Phase 6 Admin Registry Offender') <> 1
    or (select count(*) from public.vehicles where registration_number in ('TSTPH6-ADMIN-1', 'TST/PH6.ADMIN-2')) <> 2 then
    raise exception 'Active Traffic Officer cannot view all registry records';
  end if;

  insert into public.offenders (full_name, phone)
  values ('Phase 6 Officer One Registry Offender', '555-0101')
  returning id into v_offender_id;

  insert into public.vehicles (registration_number, vehicle_type, offender_id, notes)
  values (' tst ph6-officer-own ', 'Motorcycle', v_offender_id, 'Officer-owned fixture')
  returning id into v_vehicle_id;

  if (select created_by from public.offenders where id = v_offender_id) is distinct from auth.uid()
    or (select created_by from public.vehicles where id = v_vehicle_id) is distinct from auth.uid()
    or (select updated_by from public.offenders where id = v_offender_id) is distinct from auth.uid()
    or (select updated_by from public.vehicles where id = v_vehicle_id) is distinct from auth.uid()
    or (select registration_number from public.vehicles where id = v_vehicle_id) is distinct from 'TSTPH6-OFFICER-OWN' then
    raise exception 'Traffic Officer records do not contain server-attributed creator or normalized registration';
  end if;

  update public.offenders set notes = 'Updated by creator' where id = v_offender_id;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'Traffic Officer could not update an offender they created'; end if;

  update public.vehicles set notes = 'Updated by creator' where id = v_vehicle_id;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'Traffic Officer could not update a vehicle they created'; end if;

  if (select updated_by from public.offenders where id = v_offender_id) is distinct from auth.uid()
    or (select updated_by from public.vehicles where id = v_vehicle_id) is distinct from auth.uid() then
    raise exception 'Database did not stamp the authenticated updater for Traffic Officer edits';
  end if;

  perform set_config('test.phase6_officer_one_offender_id', v_offender_id::text, true);
  perform set_config('test.phase6_officer_one_vehicle_id', v_vehicle_id::text, true);
  raise notice 'PASS: active Traffic Officer can view all records and create/update their own';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_offender_id uuid;
  v_vehicle_id uuid;
begin
  insert into public.offenders (full_name, notes)
  values ('Phase 6 Officer Two Registry Offender', 'Officer two fixture')
  returning id into v_offender_id;

  insert into public.vehicles (registration_number, vehicle_type, notes)
  values ('tst ph6-officer-other', 'Truck', 'Officer two fixture')
  returning id into v_vehicle_id;

  perform set_config('test.phase6_officer_two_offender_id', v_offender_id::text, true);
  perform set_config('test.phase6_officer_two_vehicle_id', v_vehicle_id::text, true);
  raise notice 'PASS: second active Traffic Officer can create registry records';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_rows integer;
begin
  if not exists (
      select 1 from public.offenders
      where id = current_setting('test.phase6_officer_two_offender_id')::uuid
    ) or not exists (
      select 1 from public.vehicles
      where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid
    ) then
    raise exception 'Traffic Officer cannot read another officer''s records before the ownership update test';
  end if;

  update public.offenders set notes = 'Unauthorized edit'
  where id = current_setting('test.phase6_officer_two_offender_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Traffic Officer updated an offender created by another officer'; end if;

  update public.vehicles set notes = 'Unauthorized edit'
  where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Traffic Officer updated a vehicle created by another officer'; end if;

  if (select notes from public.offenders where id = current_setting('test.phase6_officer_two_offender_id')::uuid) is distinct from 'Officer two fixture'
    or (select notes from public.vehicles where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid) is distinct from 'Officer two fixture' then
    raise exception 'A non-owner Traffic Officer changed another creator''s record';
  end if;
  raise notice 'PASS: Traffic Officer cannot update records created by another officer';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_rows integer;
begin
  if not exists (
      select 1 from public.offenders
      where id = current_setting('test.phase6_officer_two_offender_id')::uuid
    ) or not exists (
      select 1 from public.vehicles
      where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid
    ) then
    raise exception 'Administrator cannot read another user''s registry records';
  end if;

  update public.offenders set notes = 'Updated by Administrator'
  where id = current_setting('test.phase6_officer_two_offender_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'Administrator could not update another user''s offender record'; end if;

  update public.vehicles set notes = 'Updated by Administrator'
  where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 1 then raise exception 'Administrator could not update another user''s vehicle record'; end if;

  if (select updated_by from public.offenders where id = current_setting('test.phase6_officer_two_offender_id')::uuid) is distinct from auth.uid()
    or (select updated_by from public.vehicles where id = current_setting('test.phase6_officer_two_vehicle_id')::uuid) is distinct from auth.uid() then
    raise exception 'Database did not stamp the Administrator as updater';
  end if;
  raise notice 'PASS: Administrator can update records created by any registry user';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_rows integer;
begin
  if exists (select 1 from public.offenders where full_name like 'Phase 6 % Registry Offender')
    or exists (select 1 from public.vehicles where registration_number like 'TST%PH6%') then
    raise exception 'Finance Officer read the vehicle/offender registry';
  end if;

  begin
    insert into public.offenders (full_name) values ('Phase 6 Finance Must Be Denied');
    raise exception using errcode = 'P0001', message = 'Finance Officer created an offender';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer cannot create offender records';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST-PH6-FINANCE', 'Car');
    raise exception using errcode = 'P0001', message = 'Finance Officer created a vehicle';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer cannot create vehicle records';
  end;

  update public.offenders set notes = 'Finance Officer must not update'
  where id = current_setting('test.phase6_admin_offender_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Finance Officer updated an offender'; end if;

  update public.vehicles set notes = 'Finance Officer must not update'
  where id = current_setting('test.phase6_admin_vehicle_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Finance Officer updated a vehicle'; end if;
  raise notice 'PASS: Finance Officer cannot read, create or update registry records';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"70000000-0000-4000-8000-000000000005","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_rows integer;
begin
  if exists (select 1 from public.offenders) or exists (select 1 from public.vehicles) then
    raise exception 'Inactive user read registry records';
  end if;

  begin
    insert into public.offenders (full_name) values ('Phase 6 Inactive Must Be Denied');
    raise exception using errcode = 'P0001', message = 'Inactive user created an offender';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive user cannot create offender records';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST-PH6-INACTIVE', 'Car');
    raise exception using errcode = 'P0001', message = 'Inactive user created a vehicle';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive user cannot create vehicle records';
  end;

  update public.offenders set notes = 'Inactive user must not update'
  where id = current_setting('test.phase6_admin_offender_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Inactive user updated an offender'; end if;

  update public.vehicles set notes = 'Inactive user must not update'
  where id = current_setting('test.phase6_admin_vehicle_id')::uuid;
  get diagnostics v_rows = row_count;
  if v_rows <> 0 then raise exception 'Inactive user updated a vehicle'; end if;
  raise notice 'PASS: inactive user cannot read, create or update registry records';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{}', true);
set local role anon;

do $$
begin
  begin
    perform count(*) from public.offenders;
    raise exception using errcode = 'P0001', message = 'Anonymous user read offender records';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot read the registry';
  end;

  begin
    perform count(*) from public.vehicles;
    raise exception using errcode = 'P0001', message = 'Anonymous user read vehicle records';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot read vehicle records';
  end;

  begin
    insert into public.offenders (full_name) values ('Phase 6 Anonymous Must Be Denied');
    raise exception using errcode = 'P0001', message = 'Anonymous user created an offender';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot create offender records';
  end;

  begin
    insert into public.vehicles (registration_number, vehicle_type) values ('TST-PH6-ANON', 'Car');
    raise exception using errcode = 'P0001', message = 'Anonymous user created a vehicle';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot create vehicle records';
  end;

  begin
    update public.offenders set notes = 'Anonymous update' where id = current_setting('test.phase6_admin_offender_id')::uuid;
    raise exception using errcode = 'P0001', message = 'Anonymous user updated an offender';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot update offender records';
  end;

  begin
    update public.vehicles set notes = 'Anonymous update' where id = current_setting('test.phase6_admin_vehicle_id')::uuid;
    raise exception using errcode = 'P0001', message = 'Anonymous user updated a vehicle';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated user cannot update vehicle records';
  end;
end;
$$;

reset role;
rollback;
