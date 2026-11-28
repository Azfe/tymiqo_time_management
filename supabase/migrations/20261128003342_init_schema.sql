create table public.user_settings (
  user_id uuid primary key references auth.users on delete cascade,
  daily_goal_minutes int check (daily_goal_minutes > 0),
  weekly_goal_minutes int check (weekly_goal_minutes > 0),
  pomodoro_focus_minutes int not null default 25 check (pomodoro_focus_minutes between 5 and 120),
  pomodoro_short_break_minutes int not null default 5 check (pomodoro_short_break_minutes between 1 and 30),
  pomodoro_long_break_minutes int not null default 15 check (pomodoro_long_break_minutes between 5 and 60),
  pomodoro_long_break_interval int not null default 4 check (pomodoro_long_break_interval between 2 and 10),
  timezone text not null default 'Europe/Madrid',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  color text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz not null default now()
);
create unique index categories_user_name_idx on public.categories (user_id, lower(name));

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  category_id uuid references public.categories on delete set null,
  mode text not null check (mode in ('free', 'pomodoro')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  duration_seconds int not null check (duration_seconds >= 60),
  note text check (char_length(note) <= 280),
  created_at timestamptz not null default now(),
  check (ended_at > started_at),
  check (duration_seconds <= extract(epoch from (ended_at - started_at)))
);
create index sessions_user_started_idx on public.sessions (user_id, started_at desc);
create index sessions_category_idx on public.sessions (category_id);

-- Crear los ajustes al registrarse
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.user_settings (user_id) values (new.id);
  return new;
end;
$$;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.user_settings enable row level security;
alter table public.categories enable row level security;
alter table public.sessions enable row level security;

-- user_settings: leer y actualizar (se crea con el trigger)
create policy "own settings select" on public.user_settings for select using ((select auth.uid()) = user_id);
create policy "own settings update" on public.user_settings for update using ((select auth.uid()) = user_id);

-- categories: CRUD completo sobre las propias
create policy "own categories" on public.categories for all
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- sessions: CRUD sobre las propias y solo con categorías propias
create policy "own sessions" on public.sessions for all
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (category_id is null or exists (
      select 1 from public.categories c
      where c.id = category_id and c.user_id = (select auth.uid())
    ))
  );

create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger user_settings_set_updated_at
  before update on public.user_settings
  for each row execute function public.set_updated_at();