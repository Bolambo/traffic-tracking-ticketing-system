create type public.payment_method as enum (
  'bank_transfer',
  'pos',
  'cash',
  'other'
);

create sequence public.payment_reference_sequence as bigint start with 1 increment by 1 no minvalue no maxvalue no cycle;
create sequence public.receipt_reference_sequence as bigint start with 1 increment by 1 no minvalue no maxvalue no cycle;
revoke all on sequence public.payment_reference_sequence, public.receipt_reference_sequence
  from public, anon, authenticated, service_role;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  payment_reference text not null unique,
  receipt_reference text not null unique,
  ticket_id uuid not null unique references public.tickets (id) on delete restrict,
  amount numeric(12, 2) not null check (amount > 0),
  method public.payment_method not null,
  transaction_reference text,
  recorded_by uuid not null references auth.users (id) on delete restrict,
  paid_at timestamptz not null,
  created_at timestamptz not null,
  constraint payments_reference_format check (
    payment_reference ~ '^OSCAR-PAY-[0-9]{8}-[1-9][0-9]*$'
    and receipt_reference ~ '^OSCAR-REC-[0-9]{8}-[1-9][0-9]*$'
  ),
  constraint payments_transaction_reference_valid check (
    transaction_reference is null or (
      transaction_reference = btrim(transaction_reference, E' \t\n\r\f\013')
      and length(transaction_reference) between 1 and 120
      and transaction_reference !~ '[[:cntrl:]]'
    )
  )
);

comment on table public.payments is
  'Immutable manual full-payment records. One payment per ticket; the payment transaction also changes the ticket from Unpaid to Paid.';
comment on column public.payments.amount is
  'Exact numeric NGN amount equal to the ticket fine snapshot at payment time.';

create index payments_paid_at_index on public.payments (paid_at desc, id desc);
create index payments_recorder_paid_at_index on public.payments (recorded_by, paid_at desc, id desc);

create function public.prevent_payment_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'Payment and receipt records are immutable.' using errcode = '42501';
end;
$$;

create trigger payments_prevent_mutation
before update or delete on public.payments
for each row execute function public.prevent_payment_mutation();
revoke all on function public.prevent_payment_mutation() from public, anon, authenticated, service_role;

create or replace function public.protect_ticket_integrity()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception 'Issued tickets cannot be deleted.' using errcode = '42501';
  end if;

  if new.id is distinct from old.id
    or new.ticket_reference is distinct from old.ticket_reference
    or new.offender_id is distinct from old.offender_id
    or new.vehicle_id is distinct from old.vehicle_id
    or new.violation_type_id is distinct from old.violation_type_id
    or new.violation_name_snapshot is distinct from old.violation_name_snapshot
    or new.fine_amount_snapshot is distinct from old.fine_amount_snapshot
    or new.road_id is distinct from old.road_id
    or new.occurred_at is distinct from old.occurred_at
    or new.description is distinct from old.description
    or new.issuing_officer_id is distinct from old.issuing_officer_id
    or new.issued_at is distinct from old.issued_at
    or new.created_by is distinct from old.created_by
    or new.created_at is distinct from old.created_at then
    raise exception 'Issued ticket details and snapshots are immutable.' using errcode = '42501';
  end if;

  if new.status is distinct from old.status then
    if old.status in ('unpaid', 'paid') and new.status = 'cancelled' then
      if not (select public.is_active_administrator()) then
        raise exception 'Only an active Administrator can cancel a ticket.' using errcode = '42501';
      end if;
    elsif old.status = 'unpaid' and new.status = 'paid' then
      if not exists (
        select 1
        from public.payments as payment
        join public.profiles as profile on profile.id = payment.recorded_by
        where payment.ticket_id = old.id
          and payment.recorded_by = (select auth.uid())
          and profile.is_active
          and profile.role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)
      ) then
        raise exception 'A matching authorized payment record is required to mark a ticket Paid.' using errcode = '42501';
      end if;
    else
      raise exception 'This ticket status transition is not available.' using errcode = '42501';
    end if;
  end if;

  if new.status = 'cancelled' then
    if nullif(btrim(new.cancellation_reason, E' \t\n\r\f\013'), '') is null
      or length(btrim(new.cancellation_reason, E' \t\n\r\f\013')) > 2000
      or new.cancelled_by is distinct from (select auth.uid())
      or new.cancelled_at is null
      or not (select public.is_active_administrator()) then
      raise exception 'Ticket cancellation requires an active Administrator, a reason, and server-set identity and time.'
        using errcode = '42501';
    end if;
    new.cancellation_reason := btrim(new.cancellation_reason, E' \t\n\r\f\013');
  elsif new.cancellation_reason is not null or new.cancelled_by is not null or new.cancelled_at is not null then
    raise exception 'Cancellation details are valid only for a cancelled ticket.' using errcode = '23514';
  end if;

  if old.status = 'cancelled'
    and (new.cancellation_reason is distinct from old.cancellation_reason
      or new.cancelled_by is distinct from old.cancelled_by
      or new.cancelled_at is distinct from old.cancelled_at) then
    raise exception 'Ticket cancellation history is immutable.' using errcode = '42501';
  end if;

  new.updated_by := (select auth.uid());
  new.updated_at := clock_timestamp();
  return new;
end;
$$;

create function public.record_ticket_payment(
  p_ticket_id uuid,
  p_amount numeric,
  p_method public.payment_method,
  p_transaction_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_ticket public.tickets%rowtype;
  v_payment_id uuid;
  v_payment_reference text;
  v_receipt_reference text;
  v_transaction_reference text := nullif(btrim(p_transaction_reference, E' \t\n\r\f\013'), '');
  v_paid_at timestamptz;
begin
  if v_actor_id is null then
    raise exception 'An active Administrator or Finance Officer account is required to record payments.' using errcode = '42501';
  end if;
  perform profile.id
  from public.profiles as profile
  where profile.id = v_actor_id
    and profile.is_active
    and profile.role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)
  for share;
  if not found then
    raise exception 'An active Administrator or Finance Officer account is required to record payments.' using errcode = '42501';
  end if;

  if p_ticket_id is null or p_amount is null or p_amount <= 0 or p_method is null
    or length(v_transaction_reference) > 120
    or (v_transaction_reference is not null and v_transaction_reference ~ '[[:cntrl:]]') then
    raise exception 'Enter a valid ticket, positive payment amount, payment method and optional transaction reference.' using errcode = '22023';
  end if;

  select ticket.* into v_ticket
  from public.tickets as ticket
  where ticket.id = p_ticket_id
  for update;
  if not found then
    raise exception 'The selected ticket does not exist.' using errcode = '23503';
  end if;
  if v_ticket.status = 'cancelled' then
    raise exception 'A cancelled ticket cannot be paid.' using errcode = '55000';
  end if;
  if v_ticket.status <> 'unpaid' then
    raise exception 'The selected ticket is already paid.' using errcode = '55000';
  end if;
  if p_amount <> v_ticket.fine_amount_snapshot then
    raise exception 'The payment amount must equal the ticket fine snapshot.' using errcode = '22023';
  end if;

  v_paid_at := clock_timestamp();
  v_payment_reference := 'OSCAR-PAY-'
    || to_char(v_paid_at at time zone 'UTC', 'YYYYMMDD')
    || '-' || nextval('public.payment_reference_sequence'::regclass)::text;
  v_receipt_reference := 'OSCAR-REC-'
    || to_char(v_paid_at at time zone 'UTC', 'YYYYMMDD')
    || '-' || nextval('public.receipt_reference_sequence'::regclass)::text;

  insert into public.payments (
    payment_reference, receipt_reference, ticket_id, amount, method,
    transaction_reference, recorded_by, paid_at, created_at
  ) values (
    v_payment_reference, v_receipt_reference, p_ticket_id, p_amount, p_method,
    v_transaction_reference, v_actor_id, v_paid_at, v_paid_at
  ) returning id into v_payment_id;

  update public.tickets set status = 'paid' where id = p_ticket_id;

  insert into public.activity_logs (actor_id, action, entity_type, entity_id, details, occurred_at)
  values (
    v_actor_id,
    'ticket_payment_recorded',
    'payment',
    v_payment_id,
    jsonb_build_object(
      'payment_reference', v_payment_reference,
      'receipt_reference', v_receipt_reference,
      'ticket_id', p_ticket_id,
      'ticket_reference', v_ticket.ticket_reference,
      'amount', p_amount,
      'method', p_method,
      'transaction_reference', v_transaction_reference
    ),
    v_paid_at
  );

  return v_payment_id;
end;
$$;

revoke all on function public.record_ticket_payment(uuid, numeric, public.payment_method, text)
  from public, anon, authenticated, service_role;
grant execute on function public.record_ticket_payment(uuid, numeric, public.payment_method, text)
  to authenticated;

create function public.search_ticket_payments(
  p_search text default null,
  p_method public.payment_method default null,
  p_payment_id uuid default null,
  p_page integer default 1,
  p_page_size integer default 20
)
returns table (
  id uuid,
  payment_reference text,
  receipt_reference text,
  ticket_id uuid,
  ticket_reference text,
  offender_name text,
  offender_driver_license_number text,
  vehicle_registration_number text,
  vehicle_type text,
  vehicle_make text,
  vehicle_model text,
  violation_name_snapshot text,
  fine_amount_snapshot numeric(12, 2),
  amount numeric(12, 2),
  method public.payment_method,
  transaction_reference text,
  recorded_by uuid,
  recorder_name text,
  paid_at timestamptz,
  ticket_status public.ticket_status,
  total_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_search text := nullif(btrim(p_search), '');
begin
  if v_actor_id is null or not exists (
    select 1 from public.profiles as profile
    where profile.id = v_actor_id
      and profile.is_active
      and profile.role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)
  ) then
    raise exception 'An active Administrator or Finance Officer account is required to view payment records.' using errcode = '42501';
  end if;
  if length(v_search) > 120 or p_page is null or p_page not between 1 and 100000
    or p_page_size is null or p_page_size not between 1 and 50 then
    raise exception 'The payment search or page request is invalid.' using errcode = '22023';
  end if;

  return query
  select payment.id, payment.payment_reference, payment.receipt_reference,
    ticket.id, ticket.ticket_reference, offender.full_name, offender.driver_license_number,
    vehicle.registration_number, vehicle.vehicle_type, vehicle.make, vehicle.model,
    ticket.violation_name_snapshot, ticket.fine_amount_snapshot, payment.amount, payment.method,
    payment.transaction_reference, payment.recorded_by, coalesce(profile.full_name, 'Unavailable'),
    payment.paid_at, ticket.status, count(*) over ()
  from public.payments as payment
  join public.tickets as ticket on ticket.id = payment.ticket_id
  join public.offenders as offender on offender.id = ticket.offender_id
  join public.vehicles as vehicle on vehicle.id = ticket.vehicle_id
  left join public.profiles as profile on profile.id = payment.recorded_by
  where (p_method is null or payment.method = p_method)
    and (p_payment_id is null or payment.id = p_payment_id)
    and (v_search is null or strpos(lower(
      payment.payment_reference || ' ' || payment.receipt_reference || ' ' || ticket.ticket_reference
      || ' ' || offender.full_name || ' ' || vehicle.registration_number
    ), lower(v_search)) > 0)
  order by payment.paid_at desc, payment.id desc
  limit p_page_size offset ((p_page - 1) * p_page_size);
end;
$$;

revoke all on function public.search_ticket_payments(text, public.payment_method, uuid, integer, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.search_ticket_payments(text, public.payment_method, uuid, integer, integer)
  to authenticated;

create function public.get_payment_dashboard_total()
returns numeric
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_actor_id uuid := (select auth.uid());
  v_total numeric;
begin
  if v_actor_id is null or not exists (
    select 1 from public.profiles as profile
    where profile.id = v_actor_id
      and profile.is_active
      and profile.role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)
  ) then
    raise exception 'An active Administrator or Finance Officer account is required to view payment totals.' using errcode = '42501';
  end if;

  select coalesce(sum(payment.amount), 0)::numeric
  into v_total
  from public.payments as payment
  join public.tickets as ticket on ticket.id = payment.ticket_id
  where ticket.status <> 'cancelled';
  return v_total;
end;
$$;

revoke all on function public.get_payment_dashboard_total() from public, anon, authenticated, service_role;
grant execute on function public.get_payment_dashboard_total() to authenticated;

alter table public.payments enable row level security;
revoke all on table public.payments from public, anon, authenticated, service_role;
grant select on table public.payments to authenticated;

create policy payments_select_active_admin_finance
on public.payments for select to authenticated
using (
  exists (
    select 1 from public.profiles as profile
    where profile.id = (select auth.uid())
      and profile.is_active
      and profile.role in ('administrator'::public.app_role, 'finance_officer'::public.app_role)
  )
);

notify pgrst, 'reload schema';
