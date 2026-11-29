do $$
declare
  uid uuid;
  c_prog uuid;
  c_eng uuid;
  c_read uuid;
  day_start timestamptz;
begin
  select id into uid from auth.users where email = 'demo@tymiqo.app';
  if uid is null then
    raise exception 'Create the demo@tymiqo.app user first';
  end if;

  delete from public.sessions where user_id = uid;
  delete from public.categories where user_id = uid;

  update public.user_settings
     set daily_goal_minutes = 180, weekly_goal_minutes = 900
   where user_id = uid;

  insert into public.categories (user_id, name, color) values (uid, 'Programación', '#2F6FE0') returning id into c_prog;
  insert into public.categories (user_id, name, color) values (uid, 'Inglés', '#8B7CF6') returning id into c_eng;
  insert into public.categories (user_id, name, color) values (uid, 'Lectura', '#33A673') returning id into c_read;

  -- Sessions for the 7 days before today (today is left empty for testing)
  for d in 1..7 loop
    day_start := (date_trunc('day', now() at time zone 'Europe/Madrid') - make_interval(days => d)) at time zone 'Europe/Madrid';

    insert into public.sessions (user_id, category_id, mode, started_at, ended_at, duration_seconds)
    values
      (uid, c_prog, 'pomodoro', day_start + interval '9 hours',  day_start + interval '9 hours 25 minutes', 1500),
      (uid, c_prog, 'pomodoro', day_start + interval '9 hours 30 minutes', day_start + interval '9 hours 55 minutes', 1500);

    if d % 2 = 1 then
      insert into public.sessions (user_id, category_id, mode, started_at, ended_at, duration_seconds)
      values (uid, c_prog, 'free', day_start + interval '11 hours', day_start + interval '12 hours 10 minutes', 3900);
    end if;

    if d <> 3 then
      insert into public.sessions (user_id, category_id, mode, started_at, ended_at, duration_seconds)
      values (uid, c_eng, 'free', day_start + interval '18 hours', day_start + interval '18 hours 35 minutes', 2100);
    end if;

    if d in (2, 5, 6) then
      insert into public.sessions (user_id, category_id, mode, started_at, ended_at, duration_seconds, note)
      values (uid, c_read, 'free', day_start + interval '21 hours', day_start + interval '21 hours 40 minutes', 2400, 'Capítulo nuevo');
    end if;
  end loop;
end $$;