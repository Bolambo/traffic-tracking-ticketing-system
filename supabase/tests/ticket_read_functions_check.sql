-- Execute this entire rollback-only test after the ticket read-functions migration.
-- It creates isolated fixtures inside one transaction; the ticket reference sequence may advance.
begin;

do $$
begin
  if exists (
    select 1 from auth.users where id in (
      '73000000-0000-4000-8000-000000000001', '73000000-0000-4000-8000-000000000002',
      '73000000-0000-4000-8000-000000000003', '73000000-0000-4000-8000-000000000004'
    ) or lower(email) in (
      'phase7-read-admin@example.test', 'phase7-read-officer@example.test',
      'phase7-read-finance@example.test', 'phase7-read-inactive@example.test'
    )
  ) or exists (select 1 from public.violation_types where lower(name) = 'phase 7 read test violation')
    or exists (select 1 from public.offenders where lower(full_name) = 'phase 7 read test offender')
    or exists (select 1 from public.vehicles where registration_number = 'P7READ001')
    or exists (select 1 from public.roads where road_code = 'P7READ001') then
    raise exception 'A Phase 7 read-function fixture already exists. Run a read-only residue check first.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('73000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase7-read-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Read Admin"}', false, false),
  ('73000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase7-read-officer@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Read Officer"}', false, false),
  ('73000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase7-read-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Read Finance"}', false, false),
  ('73000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase7-read-inactive@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Read Inactive"}', false, false);

update public.profiles set
  role = case
    when id = '73000000-0000-4000-8000-000000000001' then 'administrator'::public.app_role
    when id = '73000000-0000-4000-8000-000000000002' then 'traffic_officer'::public.app_role
    when id = '73000000-0000-4000-8000-000000000003' then 'finance_officer'::public.app_role
    else 'administrator'::public.app_role
  end,
  is_active = id <> '73000000-0000-4000-8000-000000000004'
where id in (
  '73000000-0000-4000-8000-000000000001', '73000000-0000-4000-8000-000000000002',
  '73000000-0000-4000-8000-000000000003', '73000000-0000-4000-8000-000000000004'
);

select set_config('request.jwt.claims', '{"sub":"73000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
declare
  v_violation uuid;
  v_offender uuid;
  v_vehicle uuid;
  v_road uuid;
  v_ticket uuid;
begin
  insert into public.violation_types (name, description, fine_amount)
  values ('Phase 7 Read Test Violation', 'Rollback-only ticket lookup test', 875.50)
  returning id into v_violation;
  insert into public.offenders (full_name, driver_license_number)
  values ('Phase 7 Read Test Offender', 'P7-READ-DRIVER') returning id into v_offender;
  insert into public.vehicles (registration_number, vehicle_type)
  values ('P7READ001', 'Test vehicle') returning id into v_vehicle;
  insert into public.roads (road_code, name, area, latitude, longitude)
  values ('P7READ001', 'Phase 7 Read Test Road', 'Read Test Area', 6.5, 7.5) returning id into v_road;

  perform set_config('test.ticket_read_offender_id', v_offender::text, true);
  perform set_config('test.ticket_read_vehicle_id', v_vehicle::text, true);
  perform set_config('test.ticket_read_road_id', v_road::text, true);
  select id into v_violation from public.violation_types where lower(name) = 'phase 7 read test violation';
  v_ticket := public.issue_traffic_ticket(
    v_offender,
    v_vehicle,
    v_violation,
    v_road,
    clock_timestamp() - interval '1 hour',
    'Rollback-only read function ticket'
  );
  perform set_config('test.ticket_read_id', v_ticket::text, true);
end;
$$;

do $$
declare
  v_ticket_id uuid := current_setting('test.ticket_read_id')::uuid;
begin
  if not has_function_privilege('authenticated', 'public.get_active_ticket_violations(text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.search_traffic_tickets(text,public.ticket_status,uuid,uuid,uuid,integer,integer)', 'EXECUTE')
    or has_function_privilege('anon', 'public.get_active_ticket_violations(text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.search_traffic_tickets(text,public.ticket_status,uuid,uuid,uuid,integer,integer)', 'EXECUTE')
    or has_function_privilege('service_role', 'public.get_active_ticket_violations(text)', 'EXECUTE')
    or has_function_privilege('service_role', 'public.search_traffic_tickets(text,public.ticket_status,uuid,uuid,uuid,integer,integer)', 'EXECUTE') then
    raise exception 'Ticket read-function grants do not match the authenticated-only model';
  end if;
  if not exists (
    select 1 from public.search_traffic_tickets(p_ticket_id => v_ticket_id) as result
    where result.ticket_reference like 'OSCAR-%'
      and result.offender_name = 'Phase 7 Read Test Offender'
      and result.vehicle_registration_number = 'P7READ001'
      and result.violation_name_snapshot = 'Phase 7 Read Test Violation'
      and result.fine_amount_snapshot = 875.50
      and result.road_name = 'Phase 7 Read Test Road'
      and result.issuing_officer_name = 'Phase 7 Read Admin'
      and result.status = 'unpaid'
  ) then
    raise exception 'Ticket display function omitted linked records or immutable issuance snapshots';
  end if;
  if not exists (
    select 1 from public.get_active_ticket_violations('Read Test') as result
    where result.name = 'Phase 7 Read Test Violation' and result.fine_amount = 875.50
  ) then
    raise exception 'An active Administrator cannot retrieve active violation options';
  end if;
  begin
    perform * from public.get_active_ticket_violations(repeat('x', 121));
    raise exception using errcode = 'P0001', message = 'Oversized violation search was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: violation option search rejects oversized input';
  end;
  begin
    perform * from public.search_traffic_tickets(p_page => 0);
    raise exception using errcode = 'P0001', message = 'Invalid ticket page was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: ticket search rejects invalid page numbers';
  end;
  begin
    perform * from public.search_traffic_tickets(p_page_size => 51);
    raise exception using errcode = 'P0001', message = 'Oversized ticket page was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: ticket search rejects oversized page sizes';
  end;
  raise notice 'PASS: active Administrator can retrieve allowed active violation options and ticket display fields';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"73000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if not exists (select 1 from public.get_active_ticket_violations('Read Test') where name = 'Phase 7 Read Test Violation') then
    raise exception 'An active Traffic Officer cannot retrieve active violation options';
  end if;
  raise notice 'PASS: active Traffic Officer can retrieve active violation options';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"73000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if not exists (select 1 from public.search_traffic_tickets(p_ticket_id => current_setting('test.ticket_read_id')::uuid)
    where offender_name = 'Phase 7 Read Test Offender') then
    raise exception 'An active Finance Officer cannot view permitted ticket details';
  end if;
  begin
    perform * from public.get_active_ticket_violations(null);
    raise exception using errcode = 'P0001', message = 'Finance Officer retrieved issuer-only violation options';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officer can view tickets but cannot access issuance options';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"73000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  begin
    perform * from public.search_traffic_tickets(null, null, null, null, null, 1, 20);
    raise exception using errcode = 'P0001', message = 'Inactive profile retrieved ticket details';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive profiles are denied ticket read functions';
  end;
  begin
    perform * from public.get_active_ticket_violations(null);
    raise exception using errcode = 'P0001', message = 'Inactive profile retrieved violation options';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive profiles are denied violation lookup';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{}', true);
set local role anon;
do $$
begin
  begin
    perform * from public.search_traffic_tickets(null, null, null, null, null, 1, 20);
    raise exception using errcode = 'P0001', message = 'Anonymous user retrieved ticket details';
  exception when insufficient_privilege then
    raise notice 'PASS: anonymous users cannot execute ticket read functions';
  end;
end;
$$;

rollback;
