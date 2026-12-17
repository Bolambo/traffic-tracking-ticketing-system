-- Run this complete file after 20261217000200_create_payments_and_receipts.sql.
-- It is one rollback-only transaction. Payment, receipt and ticket sequences may advance.
begin;

do $$
begin
  if exists (
    select 1 from auth.users where id in (
      '75000000-0000-4000-8000-000000000001', '75000000-0000-4000-8000-000000000002',
      '75000000-0000-4000-8000-000000000003', '75000000-0000-4000-8000-000000000004'
    ) or lower(email) in (
      'phase8-payment-admin@example.test', 'phase8-payment-finance@example.test',
      'phase8-payment-officer@example.test', 'phase8-payment-inactive@example.test'
    )
  ) or exists (select 1 from public.violation_types where lower(name) = 'phase 8 payment test violation')
    or exists (select 1 from public.offenders where lower(full_name) = 'phase 8 payment test offender' or driver_license_number = 'P8-PAY-DRIVER')
    or exists (select 1 from public.vehicles where registration_number = 'P8PAY001') then
    raise exception 'A Phase 8 fixture already exists. Run a read-only residue check before retrying.';
  end if;
end;
$$;

insert into auth.users (
  id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('75000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase8-payment-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 8 Payment Admin"}', false, false),
  ('75000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase8-payment-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 8 Payment Finance"}', false, false),
  ('75000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase8-payment-officer@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 8 Payment Officer"}', false, false),
  ('75000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase8-payment-inactive@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 8 Payment Inactive"}', false, false);

update public.profiles set
  role = case
    when id = '75000000-0000-4000-8000-000000000001' then 'administrator'::public.app_role
    when id = '75000000-0000-4000-8000-000000000002' then 'finance_officer'::public.app_role
    when id = '75000000-0000-4000-8000-000000000003' then 'traffic_officer'::public.app_role
    else 'finance_officer'::public.app_role
  end,
  is_active = id <> '75000000-0000-4000-8000-000000000004'
where id in (
  '75000000-0000-4000-8000-000000000001', '75000000-0000-4000-8000-000000000002',
  '75000000-0000-4000-8000-000000000003', '75000000-0000-4000-8000-000000000004'
);

select set_config('request.jwt.claims', '{"sub":"75000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
declare
  v_violation uuid;
  v_offender uuid;
  v_vehicle uuid;
  v_finance_ticket uuid;
  v_cancelled_ticket uuid;
  v_admin_ticket uuid;
begin
  insert into public.violation_types (name, description, fine_amount)
  values ('Phase 8 Payment Test Violation', 'Rollback-only full-payment test', 875.50)
  returning id into v_violation;
  insert into public.offenders (full_name, driver_license_number)
  values ('Phase 8 Payment Test Offender', 'P8-PAY-DRIVER') returning id into v_offender;
  insert into public.vehicles (registration_number, vehicle_type)
  values ('P8PAY001', 'Test vehicle') returning id into v_vehicle;

  v_finance_ticket := public.issue_traffic_ticket(v_offender, v_vehicle, v_violation, null, clock_timestamp() - interval '2 hours', 'Finance payment fixture');
  v_cancelled_ticket := public.issue_traffic_ticket(v_offender, v_vehicle, v_violation, null, clock_timestamp() - interval '1 hour', 'Cancelled payment fixture');
  v_admin_ticket := public.issue_traffic_ticket(v_offender, v_vehicle, v_violation, null, clock_timestamp(), 'Administrator payment fixture');

  perform set_config('test.phase8_finance_ticket', v_finance_ticket::text, true);
  perform set_config('test.phase8_cancelled_ticket', v_cancelled_ticket::text, true);
  perform set_config('test.phase8_admin_ticket', v_admin_ticket::text, true);
  perform set_config('test.phase8_violation', v_violation::text, true);
  perform set_config('test.phase8_offender', v_offender::text, true);
  perform set_config('test.phase8_vehicle', v_vehicle::text, true);

  perform public.cancel_traffic_ticket(v_cancelled_ticket, 'Rollback-only cancelled-ticket fixture');
end;
$$;

do $$
begin
  if not has_function_privilege('authenticated', 'public.record_ticket_payment(uuid,numeric,public.payment_method,text)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.search_ticket_payments(text,public.payment_method,uuid,integer,integer)', 'EXECUTE')
    or not has_function_privilege('authenticated', 'public.get_payment_dashboard_total()', 'EXECUTE')
    or has_function_privilege('anon', 'public.record_ticket_payment(uuid,numeric,public.payment_method,text)', 'EXECUTE')
    or has_function_privilege('anon', 'public.search_ticket_payments(text,public.payment_method,uuid,integer,integer)', 'EXECUTE')
    or has_function_privilege('anon', 'public.get_payment_dashboard_total()', 'EXECUTE')
    or has_function_privilege('service_role', 'public.record_ticket_payment(uuid,numeric,public.payment_method,text)', 'EXECUTE')
    or has_function_privilege('service_role', 'public.search_ticket_payments(text,public.payment_method,uuid,integer,integer)', 'EXECUTE')
    or has_function_privilege('service_role', 'public.get_payment_dashboard_total()', 'EXECUTE') then
    raise exception 'Payment function grants do not match the authenticated-only model';
  end if;
  if not has_table_privilege('authenticated', 'public.payments', 'SELECT')
    or has_table_privilege('authenticated', 'public.payments', 'INSERT')
    or has_table_privilege('authenticated', 'public.payments', 'UPDATE')
    or has_table_privilege('authenticated', 'public.payments', 'DELETE')
    or has_table_privilege('anon', 'public.payments', 'SELECT')
    or has_table_privilege('service_role', 'public.payments', 'SELECT')
    or has_table_privilege('authenticated', 'public.tickets', 'UPDATE') then
    raise exception 'Payment table grants permit an unintended direct operation';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"75000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;
do $$
declare
  v_payment_id uuid;
  v_payment public.payments%rowtype;
  v_amount numeric(12, 2);
  v_ticket uuid := current_setting('test.phase8_finance_ticket')::uuid;
  v_cancelled uuid := current_setting('test.phase8_cancelled_ticket')::uuid;
begin
  select fine_amount_snapshot into v_amount from public.tickets where id = v_ticket;
  begin
    perform public.record_ticket_payment(v_ticket, v_amount + 1, 'bank_transfer', 'P8-WRONG-AMOUNT');
    raise exception using errcode = 'P0001', message = 'An incorrect payment amount was accepted';
  exception when invalid_parameter_value then
    raise notice 'PASS: payment amount must match the immutable ticket fine snapshot';
  end;
  if exists (select 1 from public.payments where ticket_id = v_ticket)
    or (select status from public.tickets where id = v_ticket) <> 'unpaid' then
    raise exception 'Rejected payment changed the ticket or left a payment row';
  end if;

  begin
    perform public.record_ticket_payment(v_cancelled, v_amount, 'cash', null);
    raise exception using errcode = 'P0001', message = 'A cancelled ticket accepted payment';
  exception when object_not_in_prerequisite_state then
    raise notice 'PASS: cancelled tickets cannot be paid';
  end;

  v_payment_id := public.record_ticket_payment(v_ticket, v_amount, 'bank_transfer', 'P8-TRANSFER-001');
  perform set_config('test.phase8_finance_payment', v_payment_id::text, true);
  select * into v_payment from public.payments where id = v_payment_id;
  if v_payment.ticket_id <> v_ticket or v_payment.amount <> v_amount
    or v_payment.method <> 'bank_transfer'
    or v_payment.recorded_by <> auth.uid()
    or v_payment.paid_at is null
    or v_payment.payment_reference !~ '^OSCAR-PAY-[0-9]{8}-[1-9][0-9]*$'
    or v_payment.receipt_reference !~ '^OSCAR-REC-[0-9]{8}-[1-9][0-9]*$'
    or (select status from public.tickets where id = v_ticket) <> 'paid' then
    raise exception 'Payment creation omitted trusted identity, references, exact amount, time or atomic Paid status';
  end if;
  raise notice 'PASS: Finance records one full payment and ticket status becomes Paid';

  begin
    perform public.record_ticket_payment(v_ticket, v_amount, 'cash', null);
    raise exception using errcode = 'P0001', message = 'A duplicate payment was accepted';
  exception when object_not_in_prerequisite_state then
    raise notice 'PASS: an already-paid ticket cannot receive a duplicate payment';
  end;

  if (select count(*) from public.payments where ticket_id = v_ticket) <> 1 then
    raise exception 'Duplicate payment attempt changed the one-payment-per-ticket record';
  end if;
  if public.get_payment_dashboard_total() < v_amount then
    raise exception 'Finance payment dashboard total omitted the recorded payment';
  end if;
  if (select count(distinct payment_reference) from public.payments) <> (select count(*) from public.payments)
    or (select count(distinct receipt_reference) from public.payments) <> (select count(*) from public.payments) then
    raise exception 'Payment or receipt references are not unique';
  end if;
  if not exists (
    select 1 from public.search_ticket_payments(p_payment_id => v_payment_id)
    where payment_reference = v_payment.payment_reference
      and receipt_reference = v_payment.receipt_reference
      and ticket_reference like 'OSCAR-%'
      and offender_name = 'Phase 8 Payment Test Offender'
      and vehicle_registration_number = 'P8PAY001'
      and violation_name_snapshot = 'Phase 8 Payment Test Violation'
      and amount = v_amount
      and recorded_by = auth.uid()
      and ticket_status = 'paid'
  ) then
    raise exception 'Payment detail/receipt lookup omitted stored ticket snapshots or payment metadata';
  end if;
  raise notice 'PASS: Finance can search and retrieve its payment and receipt details';

  begin
    insert into public.payments (payment_reference, receipt_reference, ticket_id, amount, method, recorded_by, paid_at, created_at)
    values ('OSCAR-PAY-20990101-1', 'OSCAR-REC-20990101-1', v_cancelled, v_amount, 'cash', auth.uid(), now(), now());
    raise exception using errcode = 'P0001', message = 'Direct payment insert was accepted';
  exception when insufficient_privilege then
    raise notice 'PASS: clients cannot insert payment rows directly';
  end;
  begin
    update public.payments set amount = amount + 1 where id = v_payment_id;
    raise exception using errcode = 'P0001', message = 'Direct payment update was accepted';
  exception when insufficient_privilege then
    raise notice 'PASS: clients cannot alter payment or receipt history';
  end;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"75000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.record_ticket_payment(current_setting('test.phase8_admin_ticket')::uuid, 875.50, 'cash', null);
    raise exception using errcode = 'P0001', message = 'Traffic Officer recorded a payment';
  exception when insufficient_privilege then
    raise notice 'PASS: Traffic Officers cannot record payments';
  end;
  begin
    perform * from public.search_ticket_payments(null, null, null, 1, 20);
    raise exception using errcode = 'P0001', message = 'Traffic Officer viewed payment records';
  exception when insufficient_privilege then
    raise notice 'PASS: Traffic Officers cannot access payment history';
  end;
  if (select count(*) from public.payments) <> 0 then
    raise exception 'Traffic Officer RLS exposed payment rows';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{"sub":"75000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  begin
    perform public.record_ticket_payment(current_setting('test.phase8_admin_ticket')::uuid, 875.50, 'cash', null);
    raise exception using errcode = 'P0001', message = 'An inactive account recorded payment';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive accounts cannot record payments';
  end;
  begin
    perform * from public.search_ticket_payments(null, null, null, 1, 20);
    raise exception using errcode = 'P0001', message = 'An inactive account viewed payment history';
  exception when insufficient_privilege then
    raise notice 'PASS: inactive accounts cannot view payment history';
  end;
  if (select count(*) from public.payments) <> 0 then
    raise exception 'Inactive-account RLS exposed payment rows';
  end if;
end;
$$;

select set_config('request.jwt.claims', '{}', true);
set local role anon;
do $$
begin
  begin
    perform * from public.search_ticket_payments(null, null, null, 1, 20);
    raise exception using errcode = 'P0001', message = 'Anonymous users viewed payment history';
  exception when insufficient_privilege then
    raise notice 'PASS: anonymous users cannot execute payment reads';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"75000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
declare
  v_ticket uuid := current_setting('test.phase8_admin_ticket')::uuid;
  v_amount numeric(12, 2);
  v_total_before_admin_payment numeric;
  v_payment_id uuid;
begin
  if not exists (
    select 1 from public.search_ticket_payments(null, null, null, 1, 20)
    where ticket_id = current_setting('test.phase8_finance_ticket')::uuid
  ) then
    raise exception 'Administrator cannot view Finance payment records';
  end if;
  if (select count(*) from public.payments where ticket_id = current_setting('test.phase8_finance_ticket')::uuid) <> 1 then
    raise exception 'Administrator RLS does not expose Finance payment records';
  end if;
  v_total_before_admin_payment := public.get_payment_dashboard_total();
  select fine_amount_snapshot into v_amount from public.tickets where id = v_ticket;
  v_payment_id := public.record_ticket_payment(v_ticket, v_amount, 'pos', 'P8-ADMIN-POS-001');
  perform set_config('test.phase8_admin_payment', v_payment_id::text, true);
  if (select status from public.tickets where id = v_ticket) <> 'paid' then
    raise exception 'Administrator payment did not update ticket status atomically';
  end if;
  perform public.cancel_traffic_ticket(v_ticket, 'Rollback-only paid-ticket cancellation');
  if (select status from public.tickets where id = v_ticket) <> 'cancelled'
    or not exists (select 1 from public.payments where id = v_payment_id) then
    raise exception 'Administrative cancellation altered or removed the payment record';
  end if;
  if public.get_payment_dashboard_total() <> v_total_before_admin_payment then
    raise exception 'Cancelled tickets were incorrectly included in collected-payment totals';
  end if;
  raise notice 'PASS: Administrator can record/manage payment history; cancellation preserves payment and excluded revenue';
end;
$$;

reset role;
do $$
begin
  if (select count(*) from public.payments where ticket_id in (
        current_setting('test.phase8_finance_ticket')::uuid,
        current_setting('test.phase8_admin_ticket')::uuid
      )) <> 2
    or (select count(*) from public.activity_logs
        where entity_type = 'payment' and action = 'ticket_payment_recorded'
          and entity_id in (
            current_setting('test.phase8_finance_payment')::uuid,
            current_setting('test.phase8_admin_payment')::uuid
          )) <> 2
    or not exists (
      select 1 from public.activity_logs
      where action = 'ticket_payment_recorded'
        and actor_id = '75000000-0000-4000-8000-000000000002'
        and entity_id = current_setting('test.phase8_finance_payment')::uuid
        and details ->> 'ticket_id' = current_setting('test.phase8_finance_ticket')
    ) then
    raise exception 'Payment history or payment audit event is missing';
  end if;
  if (select array_agg(value.enumlabel::text order by value.enumsortorder)
      from pg_enum as value join pg_type as type on type.oid = value.enumtypid
      join pg_namespace as namespace on namespace.oid = type.typnamespace
      where namespace.nspname = 'public' and type.typname = 'payment_method')
    <> array['bank_transfer', 'pos', 'cash', 'other']::text[] then
    raise exception 'Payment method enum does not match the four approved manual methods';
  end if;
  raise notice 'PASS: payment creation stores immutable rows and the actor/ticket audit event';
end;
$$;

rollback;
