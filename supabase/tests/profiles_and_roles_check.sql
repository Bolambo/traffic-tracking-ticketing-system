-- Run this review script in the Dashboard SQL Editor for the exact owner-authorized Phase 2 project.
-- It uses built-in PostgreSQL assertions, creates only disposable fixtures, and rolls back.
begin;

insert into auth.users (
  id, aud, role, email, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_sso_user, is_anonymous
) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'phase2-admin-one@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin One"}', false, false),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'phase2-admin-two@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Admin Two"}', false, false),
  ('10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'phase2-traffic@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Traffic Officer"}', false, false),
  ('10000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'phase2-finance@example.test', now(), '{"provider":"email","providers":["email"]}', '{"full_name":"Finance Officer"}', false, false);

do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  )) <> 4 then
    raise exception 'Auth profile trigger did not create all four fixture profiles';
  end if;

  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  ) and role = 'traffic_officer' and not is_active) <> 4 then
    raise exception 'New Auth profiles did not default to inactive traffic-officer access';
  end if;
  raise notice 'PASS: Auth profile creation and safe defaults';
end;
$$;

update public.profiles
set role = case
      when email like 'phase2-admin-%' then 'administrator'::public.app_role
      when email like 'phase2-finance-%' then 'finance_officer'::public.app_role
      else 'traffic_officer'::public.app_role
    end,
    is_active = true
where id in (
  '10000000-0000-4000-8000-000000000001',
  '10000000-0000-4000-8000-000000000002',
  '10000000-0000-4000-8000-000000000003',
  '10000000-0000-4000-8000-000000000004'
);

select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000003","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  )) <> 1 then
    raise exception 'Traffic officer can see profiles other than their own';
  end if;

  begin
    update public.profiles
    set role = 'administrator'
    where id = '10000000-0000-4000-8000-000000000003';
    raise exception using errcode = 'P0001', message = 'Traffic officer unexpectedly updated a profile role';
  exception
    when insufficient_privilege then
      raise notice 'PASS: authenticated role updates are denied';
  end;
  raise notice 'PASS: traffic officer can read only their own profile';
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000004","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  )) <> 1 then
    raise exception 'Finance officer can see profiles other than their own';
  end if;
  raise notice 'PASS: finance officer can read only their own profile';
end;
$$;

reset role;
set local role anon;
do $$
begin
  begin
    perform id from public.profiles limit 1;
    raise exception using errcode = 'P0001', message = 'Anonymous role unexpectedly read profiles';
  exception
    when insufficient_privilege then
      raise notice 'PASS: anonymous role cannot read profiles';
  end;
end;
$$;

reset role;
select set_config('request.jwt.claims', '{"sub":"10000000-0000-4000-8000-000000000001","role":"authenticated"}', true);
set local role authenticated;
do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  )) <> 4 then
    raise exception 'Active administrator cannot read all fixture profiles';
  end if;
  raise notice 'PASS: active administrator can read all fixture profiles';
end;
$$;

reset role;
set local role service_role;
do $$
begin
  if (select count(*) from public.profiles where id in (
    '10000000-0000-4000-8000-000000000001',
    '10000000-0000-4000-8000-000000000002',
    '10000000-0000-4000-8000-000000000003',
    '10000000-0000-4000-8000-000000000004'
  )) <> 4 then
    raise exception 'Service role cannot read all fixture profiles';
  end if;

  update public.profiles
  set role = 'finance_officer', is_active = false
  where id = '10000000-0000-4000-8000-000000000001';
  raise notice 'PASS: one administrator can be disabled while another remains active';

  begin
    update public.profiles
    set role = 'finance_officer', is_active = false
    where id = '10000000-0000-4000-8000-000000000002';
    raise exception using errcode = 'P0001', message = 'Final active administrator was unexpectedly disabled';
  exception
    when check_violation then
      raise notice 'PASS: final active administrator cannot be demoted or deactivated';
  end;
end;
$$;

reset role;
delete from auth.users where id = '10000000-0000-4000-8000-000000000004';
do $$
begin
  if exists (select 1 from public.profiles where id = '10000000-0000-4000-8000-000000000004') then
    raise exception 'Auth user deletion did not cascade to its profile';
  end if;
  raise notice 'PASS: Auth user deletion cascades to the linked profile';
end;
$$;

rollback;
