-- Run after the Phase 2, Phase 4, and Phase 5 freshness migrations in the Supabase SQL Editor as one transaction.
-- All synthetic fixtures are rolled back. No operational records are retained.
begin;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('40000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase4-admin@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 4 Admin"}', false, false),
  ('40000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase4-officer@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 4 Officer"}', false, false),
  ('40000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase4-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 4 Finance"}', false, false),
  ('40000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase4-inactive@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Phase 4 Inactive"}', false, false);

update public.profiles
set role = case
      when email = 'phase4-admin@example.test' then 'administrator'::public.app_role
      when email = 'phase4-finance@example.test' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = email <> 'phase4-inactive@example.test'
where email like 'phase4-%@example.test';

select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

insert into public.roads (road_code, name, area, latitude, longitude)
values
  ('tst-road-a', 'Synthetic Road A', 'Rollback Test Area', 0.123456, 1.234567),
  ('TST-ROAD-B', 'Synthetic Road B', 'Rollback Test Area', 2.123456, 3.234567),
  ('TST-ROAD-OLD', 'Synthetic Inactive Road', 'Rollback Test Area', 4.123456, 5.234567),
  ('TST-ROAD-EXPIRED', 'Synthetic Expired Road', 'Rollback Test Area', 6.123456, 7.234567);

do $$
declare
  v_initial_validity integer;
  v_anchor timestamptz := '2026-01-01 00:00:00+00'::timestamptz;
  v_expires_at timestamptz := '2026-01-01 00:30:00+00'::timestamptz;
begin
  if (select count(*) from public.traffic_settings) <> 1 then
    raise exception 'Traffic validity settings must contain exactly one row';
  end if;

  select default_validity_minutes
  into v_initial_validity
  from public.traffic_settings
  where setting_id = 1;

  if v_initial_validity <> 30 then
    raise exception 'The initial traffic validity setting must be 30 minutes';
  end if;
  raise notice 'PASS: singleton traffic setting defaults to 30 minutes';

  if public.traffic_report_freshness_at(
    v_anchor, 30, v_expires_at, v_anchor + interval '22 minutes 29.999999 seconds'
  ) <> 'fresh' then
    raise exception 'A report became outdated before the 75 percent threshold';
  end if;

  if public.traffic_report_freshness_at(
    v_anchor, 30, v_expires_at, v_anchor + interval '22 minutes 30 seconds'
  ) <> 'becoming_outdated' then
    raise exception 'A report was not Becoming outdated at exactly 75 percent elapsed';
  end if;

  if public.traffic_report_freshness_at(
    v_anchor, 30, v_expires_at, v_expires_at - interval '1 microsecond'
  ) <> 'becoming_outdated' then
    raise exception 'A report expired before its expiry timestamp';
  end if;

  if public.traffic_report_freshness_at(
    v_anchor, 30, v_expires_at, v_expires_at
  ) <> 'expired' then
    raise exception 'A report was not Expired at exactly expires_at';
  end if;
  raise notice 'PASS: freshness threshold and expiry boundaries are inclusive as approved';

  perform public.set_default_traffic_validity(1);
  if (select default_validity_minutes from public.traffic_settings where setting_id = 1) <> 1 then
    raise exception 'Administrator could not set the minimum validity';
  end if;

  perform public.set_default_traffic_validity(1440);
  if (select default_validity_minutes from public.traffic_settings where setting_id = 1) <> 1440 then
    raise exception 'Administrator could not set the maximum validity';
  end if;

  begin
    perform public.set_default_traffic_validity(0);
    raise exception using errcode = 'P0001', message = 'A zero-minute setting was accepted';
  exception
    when sqlstate '22023' then
      raise notice 'PASS: validity below the minimum is rejected';
  end;

  begin
    perform public.set_default_traffic_validity(1441);
    raise exception using errcode = 'P0001', message = 'A setting above 1440 minutes was accepted';
  exception
    when sqlstate '22023' then
      raise notice 'PASS: validity above the maximum is rejected';
  end;

  perform public.set_default_traffic_validity(v_initial_validity);
  raise notice 'PASS: Administrator can change and restore the validity setting';
end;
$$;

reset role;
set local role service_role;

do $$
declare
  v_created_by uuid;
  v_created_at timestamptz;
  v_backfill_cutoff timestamptz;
  v_legacy_report_count bigint;
  v_now timestamptz;
  v_old_road_id uuid;
  v_expired_road_id uuid;
  v_current_condition text;
  v_current_freshness text;
  v_latest_freshness text;
  v_current_report_at timestamptz;
  v_latest_report_at timestamptz;
begin
  select backfill_cutoff_at
  into v_backfill_cutoff
  from public.traffic_settings
  where setting_id = 1;

  select count(*)
  into v_legacy_report_count
  from public.traffic_reports
  where submitted_at <= v_backfill_cutoff;

  if exists (
    select 1
    from public.traffic_reports
    where submitted_at <= v_backfill_cutoff
      and (
        validity_minutes <> 30
        or expires_at is distinct from submitted_at + interval '30 minutes'
      )
  ) then
    raise exception 'A pre-Phase-5 report did not retain its original timestamp with a 30-minute backfill';
  end if;
  raise notice 'PASS: % pre-Phase-5 reports retain their original timestamp and 30-minute expiry snapshot', v_legacy_report_count;

  begin
    update public.traffic_settings
    set default_validity_minutes = 0
    where setting_id = 1;
    raise exception using errcode = 'P0001', message = 'Database accepted a setting below one minute';
  exception
    when check_violation then
      raise notice 'PASS: database setting constraint rejects values below one minute';
  end;

  begin
    update public.traffic_settings
    set default_validity_minutes = 1441
    where setting_id = 1;
    raise exception using errcode = 'P0001', message = 'Database accepted a setting above 1440 minutes';
  exception
    when check_violation then
      raise notice 'PASS: database setting constraint rejects values above 1440 minutes';
  end;

  v_now := clock_timestamp();
  select id into v_old_road_id from public.roads where road_code = 'TST-ROAD-OLD';
  select id into v_expired_road_id from public.roads where road_code = 'TST-ROAD-EXPIRED';

  insert into public.traffic_reports (
    road_id, condition, submitted_at, validity_minutes, expires_at,
    reporting_officer_id, description, is_demo
  ) values
    (
      v_old_road_id, 'moderate', v_now - interval '20 minutes', 1440,
      v_now - interval '20 minutes' + interval '1440 minutes',
      '40000000-0000-4000-8000-000000000002', 'Synthetic valid older report', true
    ),
    (
      v_old_road_id, 'blocked', v_now - interval '2 minutes', 1,
      v_now - interval '1 minute',
      '40000000-0000-4000-8000-000000000002', 'Synthetic expired newer report', true
    ),
    (
      v_expired_road_id, 'heavy', v_now - interval '2 minutes', 1,
      v_now - interval '1 minute',
      '40000000-0000-4000-8000-000000000002', 'Synthetic only expired report', true
    );

  select current_condition, freshness_status, latest_report_freshness,
         current_report_at, latest_report_at
  into v_current_condition, v_current_freshness, v_latest_freshness,
       v_current_report_at, v_latest_report_at
  from public.road_condition_status
  where road_code = 'TST-ROAD-OLD';

  if v_current_condition is distinct from 'moderate'
    or v_current_freshness is distinct from 'fresh'
    or v_latest_freshness is distinct from 'expired'
    or v_current_report_at is null
    or v_latest_report_at is null
    or v_current_report_at >= v_latest_report_at then
    raise exception 'An expired newer report displaced the latest still-valid report';
  end if;
  raise notice 'PASS: current condition selects the latest valid report and keeps newer expired history distinct';

  select current_condition, freshness_status, latest_report_freshness
  into v_current_condition, v_current_freshness, v_latest_freshness
  from public.road_condition_status
  where road_code = 'TST-ROAD-EXPIRED';

  if v_current_condition is distinct from 'unknown'
    or v_current_freshness is distinct from 'unknown'
    or v_latest_freshness is distinct from 'expired' then
    raise exception 'A road with only expired reports must have Unknown current condition';
  end if;

  if not exists (
    select 1 from public.traffic_report_freshness
    where road_id = v_expired_road_id and freshness_status = 'expired'
  ) then
    raise exception 'Expired report history was not retained or made available';
  end if;
  raise notice 'PASS: no valid report produces Unknown while expired history remains available';

  select created_by, created_at
  into v_created_by, v_created_at
  from public.roads
  where road_code = 'TST-ROAD-A';

  if v_created_by is distinct from '40000000-0000-4000-8000-000000000001'::uuid
    or v_created_at is null then
    raise exception 'Road audit actor and creation timestamp were not generated by the database';
  end if;
  raise notice 'PASS: road creation audit metadata is database generated';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  begin
    insert into public.roads (road_code, name, area, latitude, longitude)
    values ('tst-road-a', 'Duplicate Synthetic Road', 'Rollback Test Area', 6, 7);
    raise exception using errcode = 'P0001', message = 'Duplicate road identifier was accepted';
  exception
    when unique_violation then
      raise notice 'PASS: duplicate road identifiers are rejected';
  end;

  begin
    insert into public.roads (road_code, name, area, latitude, longitude)
    values ('TST-INVALID', 'Invalid Synthetic Road', 'Rollback Test Area', 91, 0);
    raise exception using errcode = 'P0001', message = 'Invalid latitude was accepted';
  exception
    when check_violation then
      raise notice 'PASS: invalid coordinates are rejected';
  end;

  update public.roads set name = 'Edited Synthetic Road A'
  where road_code = 'TST-ROAD-A';
  update public.roads set is_active = false
  where road_code = 'TST-ROAD-OLD';
  update public.roads set is_active = false
  where road_code = 'TST-ROAD-EXPIRED';

  if (select is_active from public.roads where road_code = 'TST-ROAD-OLD') then
    raise exception 'Road deactivation failed';
  end if;

  update public.roads set is_active = true
  where road_code = 'TST-ROAD-OLD';

  if not (select is_active from public.roads where road_code = 'TST-ROAD-OLD') then
    raise exception 'Road activation failed';
  end if;

  update public.roads set is_active = false
  where road_code = 'TST-ROAD-OLD';

  if not exists (
    select 1 from public.roads
    where road_code = 'TST-ROAD-A'
      and name = 'Edited Synthetic Road A'
  ) then
    raise exception 'Road editing failed';
  end if;

  if (select current_condition from public.road_condition_status where road_code = 'TST-ROAD-B') is distinct from 'unknown' then
    raise exception 'Road without a report did not resolve to Unknown';
  end if;

  if not exists (
    select 1 from public.road_condition_status
    where road_code = 'TST-ROAD-OLD' and not is_active
  ) then
    raise exception 'Administrator could not read an inactive road';
  end if;

  raise notice 'PASS: road creation, editing, activation and Unknown status';
end;
$$;

reset role;
set local role service_role;

do $$
declare
  v_inactive_road_id uuid;
begin
  if not exists (
    select 1
    from public.roads
    where road_code = 'TST-ROAD-A'
      and updated_by = '40000000-0000-4000-8000-000000000001'::uuid
      and updated_at >= created_at
  ) then
    raise exception 'Road update audit metadata was not generated by the database';
  end if;

  select id
  into v_inactive_road_id
  from public.roads
  where road_code = 'TST-ROAD-OLD';

  if v_inactive_road_id is null then
    raise exception 'Inactive road test fixture was not created';
  end if;

  -- Save the fixture ID while service_role can see the inactive row; officers cannot select it under RLS.
  perform set_config('phase4.inactive_road_id', v_inactive_road_id::text, true);
  raise notice 'PASS: road update audit metadata is database generated';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_first_report uuid;
  v_latest_report uuid;
  v_reporter uuid;
  v_submitted_at timestamptz;
  v_validity_minutes integer;
  v_expires_at timestamptz;
  v_affected integer;
begin
  if (select count(*) from public.roads where road_code like 'TST-%') <> 2 then
    raise exception 'Traffic Officer could not read exactly the active test roads';
  end if;

  begin
    insert into public.roads (road_code, name, area, latitude, longitude)
    values ('TST-OFFICER', 'Unauthorized Road', 'Rollback Test Area', 8, 9);
    raise exception using errcode = 'P0001', message = 'Traffic Officer unexpectedly created a road';
  exception
    when insufficient_privilege then
      raise notice 'PASS: Traffic Officer cannot create roads';
  end;

  update public.roads set name = 'Unauthorized edit' where road_code = 'TST-ROAD-A';
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Traffic Officer unexpectedly edited a road';
  end if;
  raise notice 'PASS: Traffic Officer cannot edit road records';

  v_first_report := public.submit_traffic_report(
    (select id from public.roads where road_code = 'TST-ROAD-A'),
    'moderate',
    'Synthetic earlier condition'
  );
  perform pg_sleep(0.01);
  v_latest_report := public.submit_traffic_report(
    (select id from public.roads where road_code = 'TST-ROAD-A'),
    'blocked',
    'Synthetic later condition'
  );

  select reporting_officer_id, submitted_at, validity_minutes, expires_at
  into v_reporter, v_submitted_at, v_validity_minutes, v_expires_at
  from public.traffic_reports
  where id = v_latest_report;

  if v_reporter is distinct from auth.uid()
    or v_submitted_at is null
    or v_submitted_at < transaction_timestamp() then
    raise exception 'Report attribution or server timestamp was not generated correctly';
  end if;

  if v_validity_minutes <> 30
    or v_expires_at is distinct from v_submitted_at + interval '30 minutes' then
    raise exception 'A new report did not snapshot the 30-minute setting and calculated expiry';
  end if;
  raise notice 'PASS: new report validity, expiry, timestamp, and reporter are database generated';

  if (select current_condition from public.road_condition_status where road_code = 'TST-ROAD-A') is distinct from 'blocked' then
    raise exception 'Latest report did not determine the current condition';
  end if;
  if (select current_condition from public.road_condition_status where road_code = 'TST-ROAD-B') is distinct from 'unknown' then
    raise exception 'A road without reports did not remain Unknown';
  end if;
  if (select count(*) from public.road_condition_status where road_code in ('TST-ROAD-A', 'TST-ROAD-B') and current_condition = 'blocked') <> 1 then
    raise exception 'Traffic conditions were not isolated by road';
  end if;
  if not exists (select 1 from public.traffic_reports where id = v_first_report and condition = 'moderate') then
    raise exception 'An older traffic report was not retained in history';
  end if;
  if not exists (
    select 1 from public.traffic_reports
    where id = v_latest_report and is_demo = false and submitted_at is not null
  ) then
    raise exception 'Operational report source marker or server timestamp is missing';
  end if;

  begin
    perform public.submit_traffic_report(
      current_setting('phase4.inactive_road_id')::uuid,
      'heavy',
      null
    );
    raise exception using errcode = 'P0001', message = 'Inactive road accepted a report';
  exception
    when foreign_key_violation then
      raise notice 'PASS: reports for inactive roads are rejected';
  end;

  begin
    perform public.submit_traffic_report('49999999-0000-4000-8000-000000000001', 'heavy', null);
    raise exception using errcode = 'P0001', message = 'Unknown road reference was accepted';
  exception
    when foreign_key_violation then
      raise notice 'PASS: invalid road references are rejected';
  end;

  begin
    insert into public.traffic_reports (
      road_id, condition, reporting_officer_id, submitted_at, validity_minutes, expires_at
    )
    values (
      (select id from public.roads where road_code = 'TST-ROAD-A'),
      'free_flowing',
      '40000000-0000-4000-8000-000000000001',
      '2000-01-01T00:00:00Z',
      1440,
      '2000-01-02T00:00:00Z'
    );
    raise exception using errcode = 'P0001', message = 'Direct report insert with forged identity/time/validity was accepted';
  exception
    when insufficient_privilege then
      raise notice 'PASS: direct report inserts cannot forge identity, timestamp, validity, or expiry';
  end;

  begin
    update public.traffic_reports
    set validity_minutes = 1440,
        expires_at = submitted_at + interval '1440 minutes'
    where id = v_latest_report;
    raise exception using errcode = 'P0001', message = 'Traffic Officer changed a persisted report validity snapshot';
  exception
    when insufficient_privilege then
      raise notice 'PASS: authenticated officers cannot rewrite report validity or expiry';
  end;

  begin
    perform public.set_default_traffic_validity(15);
    raise exception using errcode = 'P0001', message = 'Traffic Officer changed the global validity setting';
  exception
    when insufficient_privilege then
      raise notice 'PASS: Traffic Officer cannot change traffic settings';
  end;

  update public.traffic_settings
  set default_validity_minutes = 20
  where setting_id = 1;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Traffic Officer changed settings through a direct table update';
  end if;
  if exists (select 1 from public.traffic_settings) then
    raise exception 'Traffic Officer read administrator-only traffic settings';
  end if;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_first_validity integer;
  v_latest_validity integer;
begin
  perform public.set_default_traffic_validity(10);

  select validity_minutes into v_first_validity
  from public.traffic_reports
  where description = 'Synthetic earlier condition';

  select validity_minutes into v_latest_validity
  from public.traffic_reports
  where description = 'Synthetic later condition';

  if v_first_validity <> 30 or v_latest_validity <> 30 then
    raise exception 'Changing the default rewrote an existing report validity snapshot';
  end if;
  raise notice 'PASS: a settings change leaves existing report snapshots unchanged';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000002","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_future_report uuid;
  v_validity_minutes integer;
  v_submitted_at timestamptz;
  v_expires_at timestamptz;
begin
  v_future_report := public.submit_traffic_report(
    (select id from public.roads where road_code = 'TST-ROAD-B'),
    'free_flowing',
    'Synthetic report using the updated setting'
  );

  select validity_minutes, submitted_at, expires_at
  into v_validity_minutes, v_submitted_at, v_expires_at
  from public.traffic_reports
  where id = v_future_report;

  if v_validity_minutes <> 10
    or v_expires_at is distinct from v_submitted_at + interval '10 minutes'
    or (select reporting_officer_id from public.traffic_reports where id = v_future_report) is distinct from auth.uid() then
    raise exception 'A future report did not use the new setting with database-generated metadata';
  end if;
  raise notice 'PASS: future reports use the updated setting without changing prior reports';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;

do $$
declare
  v_affected integer;
begin
  begin
    insert into public.roads (road_code, name, area, latitude, longitude)
    values ('TST-FINANCE', 'Unauthorized Finance Road', 'Rollback Test Area', 8, 9);
    raise exception using errcode = 'P0001', message = 'Finance Officer unexpectedly created a road';
  exception
    when insufficient_privilege then
      raise notice 'PASS: Finance Officer cannot create roads';
  end;

  begin
    perform public.submit_traffic_report(
      (select id from public.roads where road_code = 'TST-ROAD-A'),
      'free_flowing',
      null
    );
    raise exception using errcode = 'P0001', message = 'Finance Officer unexpectedly submitted a report';
  exception
    when insufficient_privilege then
      raise notice 'PASS: Finance Officer cannot submit traffic reports';
  end;

  begin
    perform public.set_default_traffic_validity(20);
    raise exception using errcode = 'P0001', message = 'Finance Officer changed the global validity setting';
  exception
    when insufficient_privilege then
      raise notice 'PASS: Finance Officer cannot change traffic settings';
  end;

  update public.traffic_settings
  set default_validity_minutes = 20
  where setting_id = 1;
  get diagnostics v_affected = row_count;
  if v_affected <> 0 then
    raise exception 'Finance Officer changed settings through a direct table update';
  end if;
  if exists (select 1 from public.traffic_settings) then
    raise exception 'Finance Officer read administrator-only traffic settings';
  end if;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"40000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;

do $$
begin
  if exists (select 1 from public.roads where road_code like 'TST-%') then
    raise exception 'Inactive profile unexpectedly read road records';
  end if;

  begin
    insert into public.roads (road_code, name, area, latitude, longitude)
    values ('TST-INACTIVE', 'Unauthorized Inactive Road', 'Rollback Test Area', 8, 9);
    raise exception using errcode = 'P0001', message = 'Inactive account unexpectedly created a road';
  exception
    when insufficient_privilege then
      raise notice 'PASS: inactive account cannot create roads';
  end;

  begin
    perform public.submit_traffic_report(
      (select id from public.roads where road_code = 'TST-ROAD-A'),
      'free_flowing',
      null
    );
    raise exception using errcode = 'P0001', message = 'Inactive account unexpectedly submitted a report';
  exception
    when insufficient_privilege then
      raise notice 'PASS: inactive account cannot submit traffic reports';
  end;

  begin
    perform public.set_default_traffic_validity(20);
    raise exception using errcode = 'P0001', message = 'Inactive account changed the global validity setting';
  exception
    when insufficient_privilege then
      raise notice 'PASS: inactive account cannot change traffic settings';
  end;
end;
$$;

rollback;
