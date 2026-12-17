-- Run this complete file after 20261218000100_reports_and_audit.sql and
-- 20261218000200_fix_report_search_ambiguous_profile_id.sql.
-- Rollback-only: ticket/payment reference sequences may advance despite the rollback.
begin;

do $$
begin
  if exists (select 1 from auth.users where id in (
      '78000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000002',
      '78000000-0000-4000-8000-000000000003','78000000-0000-4000-8000-000000000004',
      '78000000-0000-4000-8000-000000000005'
    ) or lower(email) in ('phase9-report-admin@example.test','phase9-report-traffic@example.test',
      'phase9-report-finance@example.test','phase9-report-inactive@example.test'))
    or exists(select 1 from public.roads where road_code='P9-REPORT-TEST')
    or exists(select 1 from public.vehicles where registration_number='P9RPT001')
    or exists(select 1 from public.offenders where driver_license_number='P9-REPORT-LIC')
    or exists(select 1 from public.payments where transaction_reference='P9-REPORT-PAYMENT')
    or exists(select 1 from public.violation_types where lower(name)='phase 9 report fixture violation')
    or exists(select 1 from public.activity_logs where entity_id in (
      '78000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000002',
      '78000000-0000-4000-8000-000000000003','78000000-0000-4000-8000-000000000004',
      '78000000-0000-4000-8000-000000000005'
    )) then
    raise exception 'A Phase 9 report fixture already exists. Run a read-only residue check before retrying.';
  end if;
end;
$$;

insert into auth.users(id,aud,role,email,email_confirmed_at,invited_at,raw_app_meta_data,raw_user_meta_data,is_sso_user,is_anonymous) values
 ('78000000-0000-4000-8000-000000000001','authenticated','authenticated','phase9-report-admin@example.test',now(),now(),'{"provider":"email","providers":["email"]}','{"full_name":"Phase 9 Report Admin"}',false,false),
 ('78000000-0000-4000-8000-000000000002','authenticated','authenticated','phase9-report-traffic@example.test',now(),null,'{"provider":"email","providers":["email"]}','{"full_name":"Phase 9 Report Traffic"}',false,false),
 ('78000000-0000-4000-8000-000000000003','authenticated','authenticated','phase9-report-finance@example.test',now(),now(),'{"provider":"email","providers":["email"]}','{"full_name":"Phase 9 Report Finance"}',false,false),
 ('78000000-0000-4000-8000-000000000004','authenticated','authenticated','phase9-report-inactive@example.test',now(),now(),'{"provider":"email","providers":["email"]}','{"full_name":"Phase 9 Report Inactive"}',false,false);

update public.profiles set role=case id when '78000000-0000-4000-8000-000000000001' then 'administrator'::public.app_role
  when '78000000-0000-4000-8000-000000000002' then 'traffic_officer'::public.app_role
  else 'finance_officer'::public.app_role end,
  is_active=true
where id in ('78000000-0000-4000-8000-000000000001','78000000-0000-4000-8000-000000000002',
  '78000000-0000-4000-8000-000000000003','78000000-0000-4000-8000-000000000004');

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare
  v_road uuid; v_violation uuid; v_offender uuid; v_vehicle uuid; v_ticket uuid; v_cancelled uuid;
  v_previous_validity integer; v_test_validity integer; v_created_event_count bigint;
begin
  insert into public.roads(road_code,name,area,latitude,longitude) values('P9-REPORT-TEST','Phase 9 report road','Test area',6.4,7.5) returning id into v_road;
  insert into public.violation_types(name,fine_amount) values('Phase 9 Report Fixture Violation',1000.00) returning id into v_violation;
  insert into public.offenders(full_name,driver_license_number) values('Phase 9 Report Fixture Offender','P9-REPORT-LIC') returning id into v_offender;
  insert into public.vehicles(registration_number,vehicle_type) values('P9RPT001','Test vehicle') returning id into v_vehicle;
  v_ticket := public.issue_traffic_ticket(v_offender,v_vehicle,v_violation,v_road,statement_timestamp(),'Phase 9 report ticket fixture');
  v_cancelled := public.issue_traffic_ticket(v_offender,v_vehicle,v_violation,v_road,statement_timestamp(),'Phase 9 cancelled ticket fixture');
  perform set_config('test.phase9_road',v_road::text,true);
  perform set_config('test.phase9_violation',v_violation::text,true);
  perform set_config('test.phase9_offender',v_offender::text,true);
  perform set_config('test.phase9_vehicle',v_vehicle::text,true);
  perform set_config('test.phase9_ticket',v_ticket::text,true);
  perform set_config('test.phase9_cancelled_ticket',v_cancelled::text,true);
  perform public.cancel_traffic_ticket(v_cancelled,'Rollback-only Phase 9 report fixture');
  select default_validity_minutes into v_previous_validity from public.traffic_settings where setting_id=1;
  v_test_validity := case when v_previous_validity=1440 then 1439 else v_previous_validity+1 end;
  perform public.set_default_traffic_validity(v_test_validity);
  if (select invitation_profile_configured_at from public.profiles
      where id='78000000-0000-4000-8000-000000000003') is not null then
    raise exception 'A newly invited test profile was not marked pending configuration';
  end if;
  perform public.configure_invited_profile(
    '78000000-0000-4000-8000-000000000003',
    'Phase 9 Report Finance',
    'phase9-report-finance@example.test',
    null,
    'finance_officer',
    true
  );
  select count(*) into v_created_event_count
  from public.search_activity_logs(p_action=>'account_created',p_entity_id=>'78000000-0000-4000-8000-000000000003')
  where actor_id=auth.uid() and entity_type='profile';
  if v_created_event_count <> 1 then
    raise exception 'First-time invitation configuration did not create exactly one account event';
  end if;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000003',
      'Phase 9 Report Finance',
      'phase9-report-finance@example.test',
      null,
      'finance_officer',
      true
    );
    raise exception using errcode='P0001',message='An already configured profile was configured again';
  exception when insufficient_privilege then raise notice 'PASS: invitation configuration cannot be repeated'; end;
  if (select count(*) from public.search_activity_logs(p_action=>'account_created',p_entity_id=>'78000000-0000-4000-8000-000000000003')
      where actor_id=auth.uid() and entity_type='profile') <> 1 then
    raise exception 'A repeated invitation configuration created a misleading account event';
  end if;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000002',
      'Phase 9 Report Traffic',
      'phase9-report-traffic@example.test',
      null,
      'traffic_officer',
      true
    );
    raise exception using errcode='P0001',message='Invitation configuration accepted a non-invited Auth user';
  exception when insufficient_privilege then raise notice 'PASS: non-invited Auth users cannot use invitation setup'; end;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000005',
      'Phase 9 Missing Auth User',
      'phase9-missing@example.test',
      null,
      'traffic_officer',
      false
    );
    raise exception using errcode='P0001',message='Invitation configuration accepted a missing Auth user';
  exception when insufficient_privilege then raise notice 'PASS: invitation setup requires an existing Auth user'; end;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000004',
      'Phase 9 Report Inactive',
      'wrong-address@example.test',
      null,
      'finance_officer',
      false
    );
    raise exception using errcode='P0001',message='Invitation configuration accepted a mismatched Auth email';
  exception when insufficient_privilege then raise notice 'PASS: invitation email must match its Auth user'; end;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000004',
      ' ',
      'phase9-report-inactive@example.test',
      null,
      'finance_officer',
      false
    );
    raise exception using errcode='P0001',message='Invitation configuration accepted invalid profile input';
  exception when invalid_parameter_value then raise notice 'PASS: invitation profile inputs are checked by PostgreSQL'; end;
  begin
    perform public.configure_invited_profile('78000000-0000-4000-8000-000000000001',
      'Phase 9 Self Change', 'phase9-self-change@example.test', null, 'finance_officer', false);
    raise exception using errcode='P0001',message='Administrator reconfigured their own profile';
  exception when insufficient_privilege then raise notice 'PASS: Administrators cannot reconfigure their own profile'; end;
end;
$$;

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$
declare v_profile_before public.profiles%rowtype;
begin
  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
  select profile.* into v_profile_before from public.profiles profile
  where profile.id='78000000-0000-4000-8000-000000000004';
  if not found then raise exception 'The pending invitation fixture is missing'; end if;
  if not v_profile_before.is_active or v_profile_before.invitation_profile_configured_at is not null then
    raise exception 'The invitation authorization target must be active and unconfigured';
  end if;
  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
  if not exists(select 1 from public.profiles where id=auth.uid()
      and role='traffic_officer'::public.app_role and is_active) then
    raise exception 'The Traffic Officer authorization fixture must be active';
  end if;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000004',
      'Traffic Officer Must Not Configure',
      'phase9-report-inactive@example.test',
      '555-TRAFFIC',
      'administrator',
      false
    );
    raise exception using errcode='P0001',message='An active Traffic Officer configured an invited profile';
  exception when insufficient_privilege then raise notice 'PASS: active Traffic Officers cannot configure invited profiles'; end;

  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
  if not exists(select 1 from public.profiles profile where profile.id=v_profile_before.id
      and row(profile.full_name,profile.email,profile.phone,profile.role,profile.is_active,
          profile.created_at,profile.updated_at,profile.invitation_profile_configured_at)
        is not distinct from row(v_profile_before.full_name,v_profile_before.email,v_profile_before.phone,
          v_profile_before.role,v_profile_before.is_active,v_profile_before.created_at,v_profile_before.updated_at,
          v_profile_before.invitation_profile_configured_at)) then
    raise exception 'Traffic Officer denial changed the target profile';
  end if;
  if exists(select 1 from public.search_activity_logs(
      p_action=>'account_created',p_entity_type=>'profile',p_entity_id=>'78000000-0000-4000-8000-000000000004')) then
    raise exception 'Traffic Officer denial created an account_created audit event';
  end if;
end;
$$;

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$
declare v_profile_before public.profiles%rowtype;
begin
  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
  select profile.* into v_profile_before from public.profiles profile
  where profile.id='78000000-0000-4000-8000-000000000004';
  if not found then raise exception 'The pending invitation fixture is missing'; end if;
  if not v_profile_before.is_active or v_profile_before.invitation_profile_configured_at is not null then
    raise exception 'The invitation authorization target must remain active and unconfigured';
  end if;
  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
  if not exists(select 1 from public.profiles where id=auth.uid()
      and role='finance_officer'::public.app_role and is_active) then
    raise exception 'The Finance Officer authorization fixture must be active';
  end if;
  begin
    perform public.configure_invited_profile(
      '78000000-0000-4000-8000-000000000004',
      'Finance Officer Must Not Configure',
      'phase9-report-inactive@example.test',
      '555-FINANCE',
      'administrator',
      false
    );
    raise exception using errcode='P0001',message='An active Finance Officer configured an invited profile';
  exception when insufficient_privilege then raise notice 'PASS: active Finance Officers cannot configure invited profiles'; end;

  perform set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
  if not exists(select 1 from public.profiles profile where profile.id=v_profile_before.id
      and row(profile.full_name,profile.email,profile.phone,profile.role,profile.is_active,
          profile.created_at,profile.updated_at,profile.invitation_profile_configured_at)
        is not distinct from row(v_profile_before.full_name,v_profile_before.email,v_profile_before.phone,
          v_profile_before.role,v_profile_before.is_active,v_profile_before.created_at,v_profile_before.updated_at,
          v_profile_before.invitation_profile_configured_at)) then
    raise exception 'Finance Officer denial changed the target profile';
  end if;
  if exists(select 1 from public.search_activity_logs(
      p_action=>'account_created',p_entity_type=>'profile',p_entity_id=>'78000000-0000-4000-8000-000000000004')) then
    raise exception 'Finance Officer denial created an account_created audit event';
  end if;
end;
$$;

do $$
begin
  perform public.update_managed_profile('78000000-0000-4000-8000-000000000004','finance_officer',false);
  raise notice 'PASS: Administrator ticket, road and account operations create saved reportable audit context';
end;
$$;

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
set local role authenticated;
do $$
declare v_report uuid; v_incident uuid;
begin
  v_report := public.submit_traffic_report(current_setting('test.phase9_road')::uuid,'heavy','Phase 9 report note');
  v_incident := public.create_traffic_incident(current_setting('test.phase9_road')::uuid,'road_obstruction','Phase 9 report incident fixture');
  perform set_config('test.phase9_report',v_report::text,true);
  perform set_config('test.phase9_incident',v_incident::text,true);
  if (select total_reports from public.get_traffic_observation_report_summary(null,null,current_setting('test.phase9_road')::uuid,null,null)) <> 1 then
    raise exception 'Traffic observation report total does not match its saved fixture';
  end if;
  if not exists(select 1 from public.search_traffic_observation_report(p_road_id=>current_setting('test.phase9_road')::uuid)
      where id=v_report and condition='heavy' and description='Phase 9 report note' and reporting_officer_id=auth.uid()) then
    raise exception 'Traffic observation report omitted the saved report or trusted reporter identity';
  end if;
  if (select current_condition from public.road_condition_status where id=current_setting('test.phase9_road')::uuid) <> 'heavy' then
    raise exception 'Traffic report did not determine the current road condition';
  end if;
  if not exists(select 1 from public.get_report_filter_options('traffic') where option_kind='road'
      and option_id=current_setting('test.phase9_road')::uuid) then
    raise exception 'Traffic report road filters do not include the saved road';
  end if;
  if (select total_incidents from public.get_incident_report_summary(null,null,current_setting('test.phase9_road')::uuid,null,null,null)) <> 1 then
    raise exception 'Incident report total does not match visible saved incidents';
  end if;
  perform public.resolve_traffic_incident(v_incident,'Phase 9 rollback-only resolution fixture');
  begin
    perform * from public.get_payment_report_summary(null,null,null,null,null,null);
    raise exception using errcode='P0001',message='Traffic Officer accessed financial reports';
  exception when insufficient_privilege then raise notice 'PASS: Traffic Officers cannot query payment reporting'; end;
  raise notice 'PASS: Traffic reports reconcile to saved observations and incident ownership';
end;
$$;

-- Simulate an expired historical fixture as the SQL Editor's privileged session.
reset role;
select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000002","role":"authenticated"}',true);
update public.traffic_reports set submitted_at=statement_timestamp()-interval '2 hours', validity_minutes=30,
  expires_at=statement_timestamp()-interval '90 minutes'
where id=current_setting('test.phase9_report')::uuid;
set local role authenticated;
do $$
begin
  if not exists(select 1 from public.search_traffic_observation_report(p_road_id=>current_setting('test.phase9_road')::uuid)
      where id=current_setting('test.phase9_report')::uuid and freshness_status='expired') then
    raise exception 'Expired observations are not available in historical traffic reports';
  end if;
  if (select current_condition from public.road_condition_status where id=current_setting('test.phase9_road')::uuid) <> 'unknown' then
    raise exception 'Expired observation incorrectly affects the current road condition';
  end if;
  raise notice 'PASS: expired observations remain historical and are excluded from current conditions';
end;
$$;

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000003","role":"authenticated"}',true);
set local role authenticated;
do $$
declare v_payment uuid; v_amount numeric(12,2);
begin
  select fine_amount_snapshot into v_amount from public.tickets where id=current_setting('test.phase9_ticket')::uuid;
  v_payment := public.record_ticket_payment(current_setting('test.phase9_ticket')::uuid,v_amount,'cash','P9-REPORT-PAYMENT');
  perform set_config('test.phase9_payment',v_payment::text,true);
  if (select total_tickets from public.get_ticket_report_summary(null,null,null,current_setting('test.phase9_violation')::uuid,null)) <> 2 then
    raise exception 'Ticket report total does not include both saved fixture tickets';
  end if;
  -- These saved-row checks execute both PL/pgSQL search guards and catch ambiguous OUT-column references.
  if (select count(*) from public.search_ticket_report(p_violation_id=>current_setting('test.phase9_violation')::uuid)) <> 2 then
    raise exception 'Ticket report rows do not match saved ticket fixtures';
  end if;
  if (select count(*) from public.get_report_filter_options('tickets') where option_kind='violation'
      and option_id=current_setting('test.phase9_violation')::uuid) <> 1 then
    raise exception 'Ticket violation filters omit the saved ticket category';
  end if;
  if not exists(select 1 from public.search_payment_report(p_officer_id=>auth.uid(),p_violation_id=>current_setting('test.phase9_violation')::uuid)
      where id=v_payment and amount=v_amount and ticket_status='paid') then
    raise exception 'Payment report omitted the actual full payment or its ticket status';
  end if;
  if (select payment_count from public.get_payment_report_summary(p_officer_id=>auth.uid(),p_violation_id=>current_setting('test.phase9_violation')::uuid)) <> 1
    or (select collected_revenue from public.get_payment_report_summary(p_officer_id=>auth.uid(),p_violation_id=>current_setting('test.phase9_violation')::uuid)) <> v_amount then
    raise exception 'Finance payment totals do not reconcile to the actual payment row';
  end if;
  if not exists(select 1 from public.get_report_filter_options('payments') where option_kind='recorder' and option_id=auth.uid()) then
    raise exception 'Payment recorder filters omit the Finance Officer';
  end if;
  begin
    perform * from public.search_activity_logs(null,null,null,null,null,null,null,1,25);
    raise exception using errcode='P0001',message='Finance Officer accessed audit history';
  exception when insufficient_privilege then raise notice 'PASS: Finance Officers cannot access audit history'; end;
  begin
    perform * from public.search_traffic_observation_report(p_page=>1,p_page_size=>20);
    raise exception using errcode='P0001',message='Finance Officer accessed traffic reports';
  exception when insufficient_privilege then raise notice 'PASS: Finance Officers cannot access traffic reports'; end;
  begin
    perform * from public.get_report_filter_options('audit');
    raise exception using errcode='P0001',message='Finance Officer accessed audit filter options';
  exception when insufficient_privilege then raise notice 'PASS: Finance Officers cannot retrieve audit filter options'; end;
  if (select count(*) from public.traffic_incidents) <> 0 then raise exception 'Finance Officer RLS exposed incident rows'; end if;
  raise notice 'PASS: Finance ticket, payment, revenue and incident restrictions match role policy';
end;
$$;

select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000004","role":"authenticated"}',true);
set local role authenticated;
do $$
begin
  begin perform * from public.search_ticket_report(null,null,null,null,null,null,1,20);
    raise exception using errcode='P0001',message='Inactive user queried ticket reports';
  exception when insufficient_privilege then raise notice 'PASS: inactive accounts cannot query reports'; end;
  begin perform * from public.search_activity_logs(null,null,null,null,null,null,null,1,25);
    raise exception using errcode='P0001',message='Inactive user queried audit history';
  exception when insufficient_privilege then raise notice 'PASS: inactive accounts cannot query audit history'; end;
end;
$$;

select set_config('request.jwt.claims','{}',true);
set local role anon;
do $$
begin
  begin perform * from public.search_activity_logs(null,null,null,null,null,null,null,1,25);
    raise exception using errcode='P0001',message='Anonymous user queried audit history';
  exception when insufficient_privilege then raise notice 'PASS: anonymous users cannot execute report/audit RPCs'; end;
end;
$$;

reset role;
select set_config('request.jwt.claims','{"sub":"78000000-0000-4000-8000-000000000001","role":"authenticated"}',true);
set local role authenticated;
do $$
declare v_road uuid:=current_setting('test.phase9_road')::uuid;
begin
  perform public.cancel_traffic_ticket(current_setting('test.phase9_ticket')::uuid,'Rollback-only cancelled payment report fixture');
  if not exists(select 1 from public.search_payment_report(p_violation_id=>current_setting('test.phase9_violation')::uuid)
      where ticket_id=current_setting('test.phase9_ticket')::uuid and ticket_status='cancelled') then
    raise exception 'Cancelled-ticket payment history was removed from its report';
  end if;
  if (select payment_count from public.get_payment_report_summary(p_officer_id=>'78000000-0000-4000-8000-000000000003',
      p_violation_id=>current_setting('test.phase9_violation')::uuid)) <> 1
    or (select collected_revenue from public.get_payment_report_summary(p_officer_id=>'78000000-0000-4000-8000-000000000003',
      p_violation_id=>current_setting('test.phase9_violation')::uuid)) <> 0
    or not exists(select 1 from public.payments where id=current_setting('test.phase9_payment')::uuid) then
    raise exception 'Cancelled ticket payment history was not counted, revenue was not excluded, or history was deleted';
  end if;
  if (select count(*) from public.search_activity_logs(p_entity_id=>v_road)) < 1 then
    raise exception 'Administrator audit report cannot find the road creation event';
  end if;
  if not exists(select 1 from public.search_activity_logs(
        p_action=>'ticket_issued',p_entity_id=>current_setting('test.phase9_ticket')::uuid)
      where actor_id=auth.uid() and entity_type='ticket'
        and details->>'ticket_reference'=(select ticket_reference from public.tickets
          where id=current_setting('test.phase9_ticket')::uuid)
        and occurred_at=(select issued_at from public.tickets
          where id=current_setting('test.phase9_ticket')::uuid)) then
    raise exception 'Administrator audit report omitted the ticket issuance event';
  end if;
  if not exists(select 1 from public.search_activity_logs(
        p_action=>'ticket_cancelled',p_entity_id=>current_setting('test.phase9_cancelled_ticket')::uuid)
      where actor_id=auth.uid() and entity_type='ticket'
        and details->>'ticket_reference'=(select ticket_reference from public.tickets
          where id=current_setting('test.phase9_cancelled_ticket')::uuid)
        and details->>'previous_status'='unpaid'
        and details->>'new_status'='cancelled'
        and details->>'cancellation_reason'='Rollback-only Phase 9 report fixture'
        and occurred_at=(select cancelled_at from public.tickets
          where id=current_setting('test.phase9_cancelled_ticket')::uuid)) then
    raise exception 'Administrator audit report omitted the ticket cancellation event';
  end if;
  if exists(select 1 from public.profiles where id='78000000-0000-4000-8000-000000000004' and is_active)
    or not exists(select 1 from public.search_activity_logs(
        p_action=>'account_deactivated',p_entity_type=>'profile',p_entity_id=>'78000000-0000-4000-8000-000000000004')
      where actor_id=auth.uid()
        and details->>'previous_is_active'='true'
        and details->>'new_is_active'='false'
        and occurred_at is not null) then
    raise exception 'Administrator deactivation or its account_deactivated audit event is missing';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_search=>'traffic_report_submitted')
      where entity_id=current_setting('test.phase9_report')::uuid) then
    raise exception 'Traffic observation audit event is absent';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_search=>'incident_created')
      where entity_id=current_setting('test.phase9_incident')::uuid) then
    raise exception 'Incident creation audit event is absent';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_search=>'incident_resolved')
      where entity_id=current_setting('test.phase9_incident')::uuid) then
    raise exception 'Incident resolution audit event is absent';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_action=>'vehicle_registered',p_entity_id=>current_setting('test.phase9_vehicle')::uuid))
    or not exists(select 1 from public.search_activity_logs(p_action=>'offender_registered',p_entity_id=>current_setting('test.phase9_offender')::uuid))
    or not exists(select 1 from public.search_activity_logs(p_action=>'violation_created',p_entity_id=>current_setting('test.phase9_violation')::uuid)) then
    raise exception 'Registry or violation activity events are absent';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_action=>'traffic_settings_changed',
      p_entity_id=>'00000000-0000-4000-8000-000000000001')) then
    raise exception 'Traffic settings activity event is absent';
  end if;
  if not exists(select 1 from public.search_activity_logs(p_search=>'ticket_payment_recorded')
      where entity_id=current_setting('test.phase9_payment')::uuid) then
    raise exception 'Payment audit event is absent';
  end if;
  begin update public.activity_logs set action='tampered' where entity_id=v_road;
    raise exception using errcode='P0001',message='Authenticated user modified audit data';
  exception when insufficient_privilege then raise notice 'PASS: ordinary users cannot mutate append-only audit data'; end;
  raise notice 'PASS: Administrator audit viewer finds cross-module actor and event history';
end;
$$;

rollback;
