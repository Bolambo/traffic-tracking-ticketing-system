-- Execute this entire rollback-only file after the seven existing migrations and the Phase 7 ticket migration.
-- Do not select individual statements. All fixture rows roll back; PostgreSQL sequence values do not.
begin;

do $$
begin
  if exists (
    select 1 from auth.users
    where id in (
      '72000000-0000-4000-8000-000000000001', '72000000-0000-4000-8000-000000000002',
      '72000000-0000-4000-8000-000000000003', '72000000-0000-4000-8000-000000000004'
    ) or lower(email) in (
      'phase7-ticket-admin@example.test', 'phase7-ticket-officer@example.test',
      'phase7-ticket-finance@example.test', 'phase7-ticket-inactive-admin@example.test'
    )
  ) or exists (select 1 from public.violation_types where lower(name) = 'phase 7 ticket sql test violation')
    or exists (select 1 from public.offenders where lower(full_name) in (
      'phase 7 ticket sql offender associated', 'phase 7 ticket sql offender selected'
    ))
    or exists (select 1 from public.vehicles where registration_number in ('P7TST001', 'P7TST002'))
    or exists (select 1 from public.roads where road_code = 'P7TKT001') then
    raise exception 'A Phase 7 ticket fixture already exists. Run a read-only residue check before execution.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('72000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase7-ticket-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Ticket Admin"}', false, false),
  ('72000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase7-ticket-officer@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Ticket Officer"}', false, false),
  ('72000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase7-ticket-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Ticket Finance"}', false, false),
  ('72000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase7-ticket-inactive-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 7 Ticket Inactive Admin"}', false, false);

update public.profiles
set role = case
      when id in ('72000000-0000-4000-8000-000000000001', '72000000-0000-4000-8000-000000000004') then 'administrator'::public.app_role
      when id = '72000000-0000-4000-8000-000000000003' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = id <> '72000000-0000-4000-8000-000000000004'
where id in (
  '72000000-0000-4000-8000-000000000001', '72000000-0000-4000-8000-000000000002',
  '72000000-0000-4000-8000-000000000003', '72000000-0000-4000-8000-000000000004'
);

select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
insert into public.violation_types (name, description, fine_amount)
values ('Phase 7 Ticket SQL Test Violation', 'Rollback-only ticket test category', 1000.00);

do $$
declare
  v_associated uuid;
  v_selected uuid;
  v_vehicle_one uuid;
  v_vehicle_two uuid;
  v_road uuid;
  v_violation uuid;
begin
  insert into public.offenders (full_name) values ('Phase 7 Ticket SQL Offender Associated') returning id into v_associated;
  insert into public.offenders (full_name) values ('Phase 7 Ticket SQL Offender Selected') returning id into v_selected;
  insert into public.vehicles (registration_number, vehicle_type, offender_id)
  values ('P7TST001', 'Test vehicle', v_associated) returning id into v_vehicle_one;
  insert into public.vehicles (registration_number, vehicle_type)
  values ('P7TST002', 'Test vehicle') returning id into v_vehicle_two;
  insert into public.roads (road_code, name, area, latitude, longitude)
  values ('P7TKT001', 'Phase 7 ticket SQL test road', 'Test area', 6.500000, 7.500000) returning id into v_road;
  select id into v_violation from public.violation_types where lower(name) = 'phase 7 ticket sql test violation';
  perform set_config('test.ticket_associated_offender_id', v_associated::text, true);
  perform set_config('test.ticket_selected_offender_id', v_selected::text, true);
  perform set_config('test.ticket_vehicle_one_id', v_vehicle_one::text, true);
  perform set_config('test.ticket_vehicle_two_id', v_vehicle_two::text, true);
  perform set_config('test.ticket_road_id', v_road::text, true);
  perform set_config('test.ticket_violation_id', v_violation::text, true);
end;
$$;

do $$
declare
  v_ticket_oid oid := 'public.tickets'::regclass;
  v_logs_oid oid := 'public.activity_logs'::regclass;
begin
  if not (select relrowsecurity from pg_class where oid = v_ticket_oid)
    or not (select relrowsecurity from pg_class where oid = v_logs_oid) then
    raise exception 'RLS is not enabled on tickets and activity_logs';
  end if;
  if (select count(*) from pg_policies where schemaname = 'public' and tablename = 'tickets') <> 1
    or exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'tickets'
      and (cmd <> 'SELECT' or roles <> array['authenticated']::name[]))
    or exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'activity_logs') then
    raise exception 'Ticket/audit RLS policies exceed the approved access model';
  end if;
  if not has_table_privilege('authenticated', 'public.tickets', 'SELECT')
    or has_table_privilege('authenticated', 'public.tickets', 'INSERT')
    or has_table_privilege('authenticated', 'public.tickets', 'UPDATE')
    or has_table_privilege('authenticated', 'public.tickets', 'DELETE')
    or has_table_privilege('authenticated', 'public.activity_logs', 'SELECT')
    or has_table_privilege('authenticated', 'public.activity_logs', 'INSERT')
    or has_table_privilege('authenticated', 'public.activity_logs', 'UPDATE')
    or has_table_privilege('authenticated', 'public.activity_logs', 'DELETE') then
    raise exception 'Authenticated clients have direct ticket or audit writes';
  end if;
  if has_table_privilege('anon', 'public.tickets', 'SELECT')
    or has_table_privilege('service_role', 'public.tickets', 'SELECT')
    or has_table_privilege('service_role', 'public.tickets', 'INSERT')
    or has_table_privilege('service_role', 'public.tickets', 'UPDATE')
    or has_table_privilege('service_role', 'public.tickets', 'DELETE')
    or has_table_privilege('service_role', 'public.activity_logs', 'SELECT')
    or has_table_privilege('service_role', 'public.activity_logs', 'INSERT') then
    raise exception 'Anonymous or service_role table grants are too broad';
  end if;
  if has_sequence_privilege('authenticated', 'public.ticket_reference_sequence', 'USAGE')
    or has_sequence_privilege('anon', 'public.ticket_reference_sequence', 'USAGE') then
    raise exception 'Application roles can access the private ticket reference sequence';
  end if;
  if not has_function_privilege('authenticated', 'public.issue_traffic_ticket(uuid,uuid,uuid,uuid,timestamptz,text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.cancel_traffic_ticket(uuid,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.issue_traffic_ticket(uuid,uuid,uuid,uuid,timestamptz,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.cancel_traffic_ticket(uuid,text)', 'EXECUTE') then
    raise exception 'Ticket RPC grants do not match the authenticated-only model';
  end if;
  if not exists (select 1 from pg_constraint where conrelid = v_ticket_oid
      and conname = 'tickets_ticket_reference_key' and contype = 'u')
    or not exists (select 1 from pg_trigger where tgrelid = v_ticket_oid
      and tgname = 'tickets_protect_integrity' and not tgisinternal)
    or not exists (select 1 from pg_trigger where tgrelid = v_logs_oid
      and tgname = 'activity_logs_prevent_mutation' and not tgisinternal) then
    raise exception 'Reference uniqueness or append-only triggers are missing';
  end if;
  if not exists (select 1 from pg_constraint where conrelid = v_ticket_oid
      and conname = 'tickets_offender_id_fkey' and confdeltype = 'r' and confrelid = 'public.offenders'::regclass)
    or not exists (select 1 from pg_constraint where conrelid = v_ticket_oid
      and conname = 'tickets_vehicle_id_fkey' and confdeltype = 'r' and confrelid = 'public.vehicles'::regclass)
    or not exists (select 1 from pg_constraint where conrelid = v_ticket_oid
      and conname = 'tickets_violation_type_id_fkey' and confdeltype = 'r' and confrelid = 'public.violation_types'::regclass)
    or not exists (select 1 from pg_constraint where conrelid = v_ticket_oid
      and conname = 'tickets_road_id_fkey' and confdeltype = 'r' and confrelid = 'public.roads'::regclass) then
    raise exception 'Ticket foreign keys do not preserve reference history with ON DELETE RESTRICT';
  end if;
  raise notice 'PASS: ticket/audit RLS, grants, RPC permissions, reference uniqueness, immutability triggers and RESTRICT foreign keys are present';
end;
$$;

select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_ticket_id uuid;
  v_before timestamptz := clock_timestamp();
begin
  v_ticket_id := public.issue_traffic_ticket(
    current_setting('test.ticket_selected_offender_id')::uuid,
    current_setting('test.ticket_vehicle_one_id')::uuid,
    current_setting('test.ticket_violation_id')::uuid,
    current_setting('test.ticket_road_id')::uuid,
    clock_timestamp() - interval '1 hour',
    'Administrator test ticket description'
  );
  perform set_config('test.ticket_admin_id', v_ticket_id::text, true);
  if not exists (select 1 from public.tickets as ticket where ticket.id = v_ticket_id
    and ticket.ticket_reference ~ '^OSCAR-[0-9]{8}-[1-9][0-9]*$'
    and ticket.offender_id = current_setting('test.ticket_selected_offender_id')::uuid
    and ticket.vehicle_id = current_setting('test.ticket_vehicle_one_id')::uuid
    and ticket.violation_type_id = current_setting('test.ticket_violation_id')::uuid
    and ticket.violation_name_snapshot = 'Phase 7 Ticket SQL Test Violation'
    and ticket.fine_amount_snapshot = 1000.00
    and ticket.road_id = current_setting('test.ticket_road_id')::uuid
    and ticket.status = 'unpaid' and ticket.issuing_officer_id = auth.uid()
    and ticket.created_by = auth.uid() and ticket.updated_by = auth.uid()
    and ticket.issued_at >= v_before and ticket.issued_at <= clock_timestamp()
    and ticket.created_at = ticket.issued_at and ticket.updated_at = ticket.issued_at) then
    raise exception 'Administrator issuance, explicit offender, snapshot, initial status, or server metadata failed';
  end if;
  if not exists (select 1 from public.vehicles where id = current_setting('test.ticket_vehicle_one_id')::uuid
      and offender_id = current_setting('test.ticket_associated_offender_id')::uuid)
    or (select offender_id from public.tickets where id = v_ticket_id)
      = (select offender_id from public.vehicles where id = current_setting('test.ticket_vehicle_one_id')::uuid) then
    raise exception 'Ticket offender was inferred from the vehicle association';
  end if;

  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_selected_offender_id')::uuid,
      current_setting('test.ticket_vehicle_one_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), '  ');
    raise exception using errcode = 'P0001', message = 'Blank ticket description was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: blank violation descriptions are rejected';
  end;
  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_selected_offender_id')::uuid,
      '72000000-0000-4000-8000-000000000099'::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), 'Missing vehicle');
    raise exception using errcode = 'P0001', message = 'Nonexistent vehicle was accepted';
  exception when foreign_key_violation then
    raise notice 'PASS: nonexistent vehicle relationships are rejected';
  end;
  begin
    perform public.issue_traffic_ticket('72000000-0000-4000-8000-000000000098'::uuid,
      current_setting('test.ticket_vehicle_one_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), 'Missing offender');
    raise exception using errcode = 'P0001', message = 'Nonexistent offender was accepted';
  exception when foreign_key_violation then
    raise notice 'PASS: nonexistent offender relationships are rejected';
  end;

  begin
    update public.tickets set ticket_reference = 'OSCAR-20261216-999999999' where id = v_ticket_id;
    raise exception using errcode = 'P0001', message = 'Ticket reference was mutable';
  exception when insufficient_privilege then
    raise notice 'PASS: application users cannot directly update tickets';
  end;
  begin
    delete from public.tickets where id = v_ticket_id;
    raise exception using errcode = 'P0001', message = 'Ticket was deletable';
  exception when insufficient_privilege then
    raise notice 'PASS: application users cannot delete issued tickets';
  end;
  begin
    update public.activity_logs set details = '{}'::jsonb where entity_type = 'ticket' and entity_id = v_ticket_id;
    raise exception using errcode = 'P0001', message = 'Audit log was mutable';
  exception when insufficient_privilege then
    raise notice 'PASS: application users cannot update ticket audit logs';
  end;
  begin
    delete from public.activity_logs where entity_type = 'ticket' and entity_id = v_ticket_id;
    raise exception using errcode = 'P0001', message = 'Audit log was deletable';
  exception when insufficient_privilege then
    raise notice 'PASS: application users cannot delete ticket audit logs';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
update public.violation_types set name = 'Phase 7 Ticket SQL Test Violation Revised', fine_amount = 1333.37
where id = current_setting('test.ticket_violation_id')::uuid;
do $$
begin
  if not exists (select 1 from public.tickets where id = current_setting('test.ticket_admin_id')::uuid
    and violation_name_snapshot = 'Phase 7 Ticket SQL Test Violation' and fine_amount_snapshot = 1000.00) then
    raise exception 'Editing the category rewrote an issued ticket snapshot';
  end if;
  raise notice 'PASS: violation name and fine edits preserve existing ticket snapshots';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
do $$
declare
  v_ticket_id uuid;
begin
  v_ticket_id := public.issue_traffic_ticket(current_setting('test.ticket_associated_offender_id')::uuid,
    current_setting('test.ticket_vehicle_two_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
    current_setting('test.ticket_road_id')::uuid, clock_timestamp() - interval '30 minutes',
    'Traffic Officer test ticket description');
  perform set_config('test.ticket_officer_id', v_ticket_id::text, true);
  if not exists (select 1 from public.tickets where id = v_ticket_id and status = 'unpaid'
    and issuing_officer_id = auth.uid() and violation_name_snapshot = 'Phase 7 Ticket SQL Test Violation Revised'
    and fine_amount_snapshot = 1333.37) then
    raise exception 'Active Traffic Officer could not issue a correctly snapshotted ticket';
  end if;
  if v_ticket_id = current_setting('test.ticket_admin_id')::uuid
    or (select ticket_reference from public.tickets where id = v_ticket_id)
      = (select ticket_reference from public.tickets where id = current_setting('test.ticket_admin_id')::uuid) then
    raise exception 'Ticket IDs or generated references are not unique';
  end if;
  if not exists (select 1 from public.tickets where id = current_setting('test.ticket_admin_id')::uuid) then
    raise exception 'Active Traffic Officer cannot view tickets';
  end if;
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_admin_id')::uuid, 'Officer cancellation attempt');
    raise exception using errcode = 'P0001', message = 'Traffic Officer cancelled a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: Traffic Officers may issue and view tickets but cannot cancel them';
  end;
  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_associated_offender_id')::uuid,
      current_setting('test.ticket_vehicle_two_id')::uuid, '72000000-0000-4000-8000-000000000099'::uuid,
      null, clock_timestamp(), 'Missing violation');
    raise exception using errcode = 'P0001', message = 'Nonexistent violation category was accepted';
  exception when foreign_key_violation then
    raise notice 'PASS: nonexistent violation relationships are rejected';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.tickets where id in
    (current_setting('test.ticket_admin_id')::uuid, current_setting('test.ticket_officer_id')::uuid)) <> 2 then
    raise exception 'Active Finance Officer cannot view ticket records';
  end if;
  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_selected_offender_id')::uuid,
      current_setting('test.ticket_vehicle_one_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), 'Finance must not issue');
    raise exception using errcode = 'P0001', message = 'Finance Officer issued a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officers can view, but cannot issue tickets';
  end;
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_admin_id')::uuid, 'Finance cancellation attempt');
    raise exception using errcode = 'P0001', message = 'Finance Officer cancelled a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: Finance Officers cannot cancel tickets';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if exists (select 1 from public.tickets where id in
    (current_setting('test.ticket_admin_id')::uuid, current_setting('test.ticket_officer_id')::uuid)) then
    raise exception 'Inactive Administrator read ticket records';
  end if;
  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_selected_offender_id')::uuid,
      current_setting('test.ticket_vehicle_one_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), 'Inactive must not issue');
    raise exception using errcode = 'P0001', message = 'Inactive Administrator issued a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive users cannot view or issue tickets';
  end;
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_admin_id')::uuid, 'Inactive cancellation attempt');
    raise exception using errcode = 'P0001', message = 'Inactive Administrator cancelled a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive users cannot cancel tickets';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{}', true);
set local role anon;
do $$
begin
  begin
    perform count(*) from public.tickets;
    raise exception using errcode = 'P0001', message = 'Unauthenticated user read tickets';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated users cannot read tickets';
  end;
  begin
    perform public.issue_traffic_ticket(current_setting('test.ticket_selected_offender_id')::uuid,
      current_setting('test.ticket_vehicle_one_id')::uuid, current_setting('test.ticket_violation_id')::uuid,
      null, clock_timestamp(), 'Unauthenticated issue attempt');
    raise exception using errcode = 'P0001', message = 'Unauthenticated user issued a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated users cannot issue tickets';
  end;
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_admin_id')::uuid, 'Unauthenticated cancellation attempt');
    raise exception using errcode = 'P0001', message = 'Unauthenticated user cancelled a ticket';
  exception when insufficient_privilege then
    raise notice 'PASS: unauthenticated users cannot cancel tickets';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"72000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_officer_id')::uuid, '   ');
    raise exception using errcode = 'P0001', message = 'Blank cancellation reason was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: cancellation requires a nonblank reason';
  end;
  perform public.cancel_traffic_ticket(current_setting('test.ticket_officer_id')::uuid,
    'Phase 7 SQL test cancellation reason');
  if not exists (select 1 from public.tickets where id = current_setting('test.ticket_officer_id')::uuid
    and status = 'cancelled' and cancellation_reason = 'Phase 7 SQL test cancellation reason'
    and cancelled_by = auth.uid() and cancelled_at between issued_at and clock_timestamp()
    and updated_by = auth.uid()) then
    raise exception 'Administrator cancellation reason, status, identity, or server time failed';
  end if;
  raise notice 'PASS: an active Administrator can cancel an officer-issued ticket with a required reason';
  begin
    perform public.cancel_traffic_ticket(current_setting('test.ticket_officer_id')::uuid, 'Duplicate cancellation');
    raise exception using errcode = 'P0001', message = 'A cancelled ticket was cancelled twice';
  exception when object_not_in_prerequisite_state then
    raise notice 'PASS: a cancelled ticket cannot be cancelled again';
  end;
end;
$$;

reset role;
do $$
begin
  if not exists (select 1 from public.activity_logs as log join public.tickets as ticket on ticket.id = log.entity_id
    where log.entity_type = 'ticket' and log.action = 'ticket_issued'
      and log.actor_id = '72000000-0000-4000-8000-000000000001'::uuid
      and ticket.id = current_setting('test.ticket_admin_id')::uuid
      and log.details ->> 'ticket_reference' = ticket.ticket_reference
      and log.details ->> 'violation_name_snapshot' = 'Phase 7 Ticket SQL Test Violation'
      and (log.details ->> 'fine_amount_snapshot')::numeric = 1000.00 and log.occurred_at = ticket.issued_at) then
    raise exception 'Ticket issuance audit omitted its reference, actor, timestamp, or snapshots';
  end if;
  if not exists (select 1 from public.activity_logs as log join public.tickets as ticket on ticket.id = log.entity_id
    where log.entity_type = 'ticket' and log.action = 'ticket_cancelled'
      and log.actor_id = '72000000-0000-4000-8000-000000000001'::uuid
      and ticket.id = current_setting('test.ticket_officer_id')::uuid
      and log.details ->> 'ticket_reference' = ticket.ticket_reference
      and log.details ->> 'cancellation_reason' = 'Phase 7 SQL test cancellation reason'
      and log.occurred_at = ticket.cancelled_at) then
    raise exception 'Ticket cancellation audit omitted its reference, actor, timestamp, or reason';
  end if;
  if (select count(*) from public.tickets where id in
    (current_setting('test.ticket_admin_id')::uuid, current_setting('test.ticket_officer_id')::uuid)) <> 2 then
    raise exception 'Ticket history was deleted after cancellation';
  end if;
  raise notice 'PASS: ticket audit preserves reference, action, actor, server time, snapshots and cancellation reason';
end;
$$;

rollback;
