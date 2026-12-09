-- SchoolSchedule: общий класс (код класса, участники, домашка).
-- Вставить целиком в Supabase → SQL Editor → Run. Можно запускать повторно.
--
-- Как защищено:
--  * все таблицы закрыты (RLS включён, политик нет, права у anon/authenticated отозваны),
--    страница работает только через функции ниже;
--  * у участника есть секретный токен, в базе лежит только его хэш;
--  * код класса: 8 случайных символов (вида K7M2-9QXA), перебор ограничен;
--  * лимиты: размер текста, число записей, число участников, частота создания.

-- ---------- таблицы ----------
create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  owner_member uuid,
  grade int not null check (grade between 5 and 11),
  program text not null check (program in ('kz', 'ru')),
  shift int not null check (shift in (1, 2)),
  six boolean not null default false,
  week jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
alter table public.classes add column if not exists bells jsonb not null default '[]'::jsonb;
alter table public.classes add column if not exists custom jsonb not null default '[]'::jsonb;

create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  token_hash text not null unique,
  device_id text not null check (char_length(device_id) between 8 and 80),
  initials text not null,
  joined_at timestamptz not null default now(),
  last_seen timestamptz not null default now()
);
alter table public.members add column if not exists is_editor boolean not null default false;
create index if not exists members_class_idx on public.members (class_id);

create table if not exists public.bans (
  class_id uuid not null references public.classes (id) on delete cascade,
  device_id text not null,
  primary key (class_id, device_id)
);

create table if not exists public.homework (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  member_id uuid references public.members (id) on delete set null,
  author text not null,
  subj text not null check (char_length(subj) between 1 and 40),
  body text not null check (char_length(body) between 1 and 500),
  due date,
  created_at timestamptz not null default now()
);
create index if not exists homework_class_idx on public.homework (class_id, created_at desc);

-- замены на конкретную неделю: week — понедельник; subj = null значит «урок отменён»
create table if not exists public.overrides (
  class_id uuid not null references public.classes (id) on delete cascade,
  week date not null,
  day smallint not null check (day between 0 and 5),
  idx smallint not null check (idx between 0 and 11),
  subj text check (subj is null or char_length(subj) between 1 and 40),
  room text not null default '' check (char_length(room) <= 20),
  primary key (class_id, week, day, idx)
);

create table if not exists public.attempts (
  at timestamptz not null default now(),
  kind text not null
);
create index if not exists attempts_idx on public.attempts (kind, at);

-- ---------- закрыть таблицы от прямого доступа ----------
alter table public.classes enable row level security;
alter table public.members enable row level security;
alter table public.bans enable row level security;
alter table public.homework enable row level security;
alter table public.attempts enable row level security;
alter table public.overrides enable row level security;
revoke all on public.classes, public.members, public.bans, public.homework, public.attempts, public.overrides from anon, authenticated;

-- ---------- внутренние помощники (снаружи недоступны) ----------
create or replace function public._hash(t text) returns text
language sql immutable set search_path = '' as
$$ select encode(sha256(convert_to(t, 'utf8')), 'hex') $$;

create or replace function public._newcode() returns text
language plpgsql set search_path = '' as
$$
declare
  alpha constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   -- 32 символа, без O/0/I/1
  b bytea := uuid_send(gen_random_uuid());
  idx int[] := array[0, 1, 2, 3, 4, 5, 9, 10];                -- случайные байты uuid v4
  s text := '';
  i int;
begin
  for i in 1..8 loop
    s := s || substr(alpha, (get_byte(b, idx[i]) % 32) + 1, 1);
    if i = 4 then s := s || '-'; end if;
  end loop;
  return s;
end
$$;

create or replace function public._norm(c text) returns text
language sql immutable set search_path = '' as
$$
  select case when length(x) = 8 then substr(x, 1, 4) || '-' || substr(x, 5, 4) else '' end
  from (select upper(regexp_replace(coalesce(c, ''), '[^A-Za-z0-9]', '', 'g')) as x) q
$$;

create or replace function public._initials(t text) returns text
language plpgsql immutable set search_path = '' as
$$
declare x text := regexp_replace(coalesce(t, ''), '[^[:alpha:]]', '', 'g');
begin
  if char_length(x) <> 2 then raise exception 'bad_initials'; end if;
  return upper(substr(x, 1, 1)) || '.' || upper(substr(x, 2, 1)) || '.';
end
$$;

create or replace function public._me(p_token text) returns public.members
language plpgsql security definer set search_path = '' as
$$
declare m public.members;
begin
  if p_token is null or char_length(p_token) < 20 then raise exception 'not_member'; end if;
  select * into m from public.members where token_hash = public._hash(p_token);
  if not found then raise exception 'not_member'; end if;
  return m;
end
$$;

create or replace function public._class_json(c public.classes, me public.members) returns jsonb
language sql stable set search_path = '' as
$$
  select jsonb_build_object(
    'code', c.code, 'grade', c.grade, 'program', c.program, 'shift', c.shift,
    'six', c.six, 'week', c.week, 'bells', c.bells, 'custom', c.custom,
    'owner', c.owner_member = me.id, 'editor', (c.owner_member = me.id or me.is_editor),
    'initials', me.initials)
$$;

-- проверка расписания: форма и размеры (всё, что приходит от редакторов, проверяется здесь)
create or replace function public._check_sched(p_week jsonb, p_bells jsonb, p_custom jsonb) returns void
language plpgsql immutable set search_path = '' as
$$
declare d jsonb; l jsonb; b jsonb; c jsonb;
begin
  if p_week is null or jsonb_typeof(p_week) <> 'array' or jsonb_array_length(p_week) > 6
     or char_length(p_week::text) > 20000 then raise exception 'bad_data'; end if;
  for d in select * from jsonb_array_elements(p_week) loop
    if jsonb_typeof(d) <> 'array' or jsonb_array_length(d) > 12 then raise exception 'bad_data'; end if;
    for l in select * from jsonb_array_elements(d) loop
      if jsonb_typeof(l) <> 'object' or coalesce(jsonb_typeof(l -> 'subj'), '') <> 'string'
         or char_length(l ->> 'subj') not between 1 and 40
         or char_length(coalesce(l ->> 'room', '')) > 20 then raise exception 'bad_data'; end if;
    end loop;
  end loop;
  if p_bells is null or jsonb_typeof(p_bells) <> 'array' or jsonb_array_length(p_bells) > 12 then raise exception 'bad_data'; end if;
  for b in select * from jsonb_array_elements(p_bells) loop
    if jsonb_typeof(b) <> 'object' or coalesce(jsonb_typeof(b -> 'start'), '') <> 'number'
       or coalesce(jsonb_typeof(b -> 'end'), '') <> 'number'
       or (b ->> 'start')::numeric not between 0 and 1439 or (b ->> 'end')::numeric not between 1 and 1440
       or (b ->> 'end')::numeric <= (b ->> 'start')::numeric then raise exception 'bad_data'; end if;
  end loop;
  if p_custom is null or jsonb_typeof(p_custom) <> 'array' or jsonb_array_length(p_custom) > 40
     or char_length(p_custom::text) > 12000 then raise exception 'bad_data'; end if;
  for c in select * from jsonb_array_elements(p_custom) loop
    if jsonb_typeof(c) <> 'object'
       or coalesce(c ->> 'id', '') !~ '^[A-Za-z0-9_-]{1,40}$'
       or char_length(coalesce(c ->> 'ru', '')) not between 1 and 40
       or char_length(coalesce(c ->> 'e', '')) not between 1 and 8
       or coalesce(c ->> 'c', '') !~ '^#[0-9A-Fa-f]{6}$'
       or char_length(coalesce(c ->> 'r', '')) > 20 then raise exception 'bad_data'; end if;
  end loop;
end
$$;

revoke execute on function public._hash(text), public._newcode(), public._norm(text), public._initials(text),
  public._me(text), public._class_json(public.classes, public.members), public._check_sched(jsonb, jsonb, jsonb)
  from public, anon, authenticated;

-- ---------- создать класс ----------
drop function if exists public.create_class(text, text, int, text, int, boolean, jsonb);
create or replace function public.create_class(
  p_initials text, p_device text, p_grade int, p_program text, p_shift int, p_six boolean, p_week jsonb,
  p_bells jsonb default '[]'::jsonb, p_custom jsonb default '[]'::jsonb
) returns jsonb
language plpgsql security definer set search_path = '' as
$$
declare
  c public.classes; m public.members; tok text; ini text; n int; tries int := 0; v_code text;
begin
  ini := public._initials(p_initials);
  perform public._check_sched(p_week, p_bells, p_custom);
  select count(*) into n from public.attempts where kind = 'create' and at > now() - interval '1 hour';
  if n >= 60 then raise exception 'rate'; end if;
  insert into public.attempts (kind) values ('create');

  loop
    v_code := public._newcode();
    exit when not exists (select 1 from public.classes where classes.code = v_code);
    tries := tries + 1;
    if tries > 10 then raise exception 'try_again'; end if;
  end loop;

  insert into public.classes (code, grade, program, shift, six, week, bells, custom)
  values (v_code, p_grade, p_program, p_shift, coalesce(p_six, false), p_week, p_bells, p_custom) returning * into c;

  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.members (class_id, token_hash, device_id, initials)
  values (c.id, public._hash(tok), p_device, ini) returning * into m;
  update public.classes set owner_member = m.id where id = c.id returning * into c;

  return jsonb_build_object('token', tok, 'class', public._class_json(c, m));
end
$$;

-- ---------- войти по коду ----------
create or replace function public.join_class(p_code text, p_initials text, p_device text) returns jsonb
language plpgsql security definer set search_path = '' as
$$
declare
  c public.classes; m public.members; tok text; ini text; n int;
begin
  ini := public._initials(p_initials);
  select count(*) into n from public.attempts where kind = 'fail' and at > now() - interval '1 minute';
  if n >= 20 then raise exception 'rate'; end if;

  select * into c from public.classes where classes.code = public._norm(p_code);
  if not found then
    insert into public.attempts (kind) values ('fail');
    raise exception 'bad_code';
  end if;
  if exists (select 1 from public.bans where class_id = c.id and device_id = p_device) then
    raise exception 'banned';
  end if;
  -- то же устройство входит заново: старую запись заменяем (не владельца)
  delete from public.members where class_id = c.id and device_id = p_device and id <> c.owner_member;
  select count(*) into n from public.members where class_id = c.id;
  if n >= 80 then raise exception 'full'; end if;

  tok := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.members (class_id, token_hash, device_id, initials)
  values (c.id, public._hash(tok), p_device, ini) returning * into m;
  return jsonb_build_object('token', tok, 'class', public._class_json(c, m));
end
$$;

-- ---------- данные класса (расписание + домашка) ----------
create or replace function public.get_class(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes; hw jsonb; ov jsonb;
begin
  m := public._me(p_token);
  update public.members set last_seen = now() where id = m.id;
  select * into c from public.classes where id = m.class_id;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', h.id, 'subj', h.subj, 'body', h.body, 'due', h.due, 'at', h.created_at,
      'author', h.author, 'mine', h.member_id = m.id) order by h.created_at desc), '[]'::jsonb)
    into hw
    from (select * from public.homework where class_id = c.id order by created_at desc limit 200) h;
  select coalesce(jsonb_agg(jsonb_build_object('week', o.week, 'day', o.day, 'idx', o.idx,
      'lesson', case when o.subj is null then null else jsonb_build_object('subj', o.subj, 'room', o.room) end)), '[]'::jsonb)
    into ov from public.overrides o where o.class_id = c.id and o.week >= current_date - 7;
  return jsonb_build_object('class', public._class_json(c, m), 'homework', hw, 'overrides', ov);
end
$$;

-- ---------- домашка ----------
create or replace function public.add_hw(p_token text, p_subj text, p_body text, p_due date) returns jsonb
language plpgsql security definer set search_path = '' as
$$
declare m public.members; n int; h public.homework;
begin
  m := public._me(p_token);
  p_subj := btrim(coalesce(p_subj, '')); p_body := btrim(coalesce(p_body, ''));
  if char_length(p_subj) not between 1 and 40 or char_length(p_body) not between 1 and 500 then
    raise exception 'bad_data';
  end if;
  select count(*) into n from public.homework where member_id = m.id and created_at > now() - interval '1 hour';
  if n >= 30 then raise exception 'rate'; end if;
  delete from public.homework where class_id = m.class_id and created_at < now() - interval '90 days';
  select count(*) into n from public.homework where class_id = m.class_id;
  if n >= 400 then raise exception 'full'; end if;
  insert into public.homework (class_id, member_id, author, subj, body, due)
  values (m.class_id, m.id, m.initials, p_subj, p_body, p_due) returning * into h;
  return jsonb_build_object('id', h.id);
end
$$;

create or replace function public.delete_hw(p_token text, p_id uuid) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; isowner boolean;
begin
  m := public._me(p_token);
  select owner_member = m.id into isowner from public.classes where id = m.class_id;
  delete from public.homework
   where id = p_id and class_id = m.class_id and (member_id = m.id or m.is_editor or isowner);
end
$$;

-- править задание: автор, редакторы и владелец класса
create or replace function public.update_hw(p_token text, p_id uuid, p_subj text, p_body text, p_due date) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; isowner boolean; n int;
begin
  m := public._me(p_token);
  p_subj := btrim(coalesce(p_subj, '')); p_body := btrim(coalesce(p_body, ''));
  if char_length(p_subj) not between 1 and 40 or char_length(p_body) not between 1 and 500 then
    raise exception 'bad_data';
  end if;
  select owner_member = m.id into isowner from public.classes where id = m.class_id;
  update public.homework set subj = p_subj, body = p_body, due = p_due
   where id = p_id and class_id = m.class_id and (member_id = m.id or m.is_editor or isowner);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'hw_forbidden'; end if;
end
$$;

-- ---------- создатель: участники, выгнать, сменить код ----------
create or replace function public.list_members(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if c.owner_member <> m.id then raise exception 'not_owner'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object(
      'id', x.id, 'initials', x.initials, 'joined', x.joined_at, 'seen', x.last_seen, 'owner', x.id = c.owner_member, 'editor', x.is_editor)
      order by x.joined_at) from public.members x where x.class_id = c.id), '[]'::jsonb);
end
$$;

create or replace function public.kick_member(p_token text, p_member uuid) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes; t public.members;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if c.owner_member <> m.id then raise exception 'not_owner'; end if;
  select * into t from public.members where id = p_member and class_id = c.id;
  if not found or t.id = c.owner_member then return; end if;
  insert into public.bans (class_id, device_id) values (c.id, t.device_id) on conflict do nothing;
  delete from public.members where id = t.id;
end
$$;

create or replace function public.change_code(p_token text) returns text
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes; v_code text; tries int := 0;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if c.owner_member <> m.id then raise exception 'not_owner'; end if;
  loop
    v_code := public._newcode();
    exit when not exists (select 1 from public.classes where classes.code = v_code);
    tries := tries + 1;
    if tries > 10 then raise exception 'try_again'; end if;
  end loop;
  update public.classes set code = v_code where id = c.id;
  return v_code;
end
$$;

create or replace function public.leave_class(p_token text) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if c.owner_member = m.id then raise exception 'owner_cannot_leave'; end if;
  delete from public.members where id = m.id;
end
$$;

-- ---------- редакторы: расписание и замены ----------
create or replace function public.set_editor(p_token text, p_member uuid, p_on boolean) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if c.owner_member <> m.id then raise exception 'not_owner'; end if;
  update public.members set is_editor = coalesce(p_on, false) where id = p_member and class_id = c.id and id <> c.owner_member;
end
$$;

create or replace function public.save_schedule(p_token text, p_week jsonb, p_bells jsonb, p_custom jsonb) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if not (c.owner_member = m.id or m.is_editor) then raise exception 'not_editor'; end if;
  perform public._check_sched(p_week, p_bells, p_custom);
  update public.classes set week = p_week, bells = p_bells, custom = p_custom where id = c.id;
end
$$;

-- замена урока на неделю (p_subj = null — урок отменён)
create or replace function public.set_override(p_token text, p_week date, p_day int, p_idx int, p_subj text, p_room text) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes; n int;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if not (c.owner_member = m.id or m.is_editor) then raise exception 'not_editor'; end if;
  if extract(isodow from p_week) <> 1 or p_day not between 0 and 5 or p_idx not between 0 and 11
     or char_length(coalesce(p_room, '')) > 20 or (p_subj is not null and char_length(p_subj) not between 1 and 40)
     then raise exception 'bad_data'; end if;
  delete from public.overrides where class_id = c.id and week < current_date - 28;
  select count(*) into n from public.overrides where class_id = c.id;
  if n >= 300 then raise exception 'full'; end if;
  insert into public.overrides (class_id, week, day, idx, subj, room)
  values (c.id, p_week, p_day, p_idx, p_subj, coalesce(p_room, ''))
  on conflict (class_id, week, day, idx) do update set subj = excluded.subj, room = excluded.room;
end
$$;

create or replace function public.clear_override(p_token text, p_week date, p_day int, p_idx int) returns void
language plpgsql security definer set search_path = '' as
$$
declare m public.members; c public.classes;
begin
  m := public._me(p_token);
  select * into c from public.classes where id = m.class_id;
  if not (c.owner_member = m.id or m.is_editor) then raise exception 'not_editor'; end if;
  delete from public.overrides where class_id = c.id and week = p_week and day = p_day and idx = p_idx;
end
$$;

-- ---------- разрешить странице вызывать только эти функции ----------
revoke execute on function
  public.create_class(text, text, int, text, int, boolean, jsonb, jsonb, jsonb), public.join_class(text, text, text),
  public.get_class(text), public.add_hw(text, text, text, date), public.delete_hw(text, uuid), public.update_hw(text, uuid, text, text, date),
  public.list_members(text), public.kick_member(text, uuid), public.change_code(text), public.leave_class(text),
  public.set_editor(text, uuid, boolean), public.save_schedule(text, jsonb, jsonb, jsonb),
  public.set_override(text, date, int, int, text, text), public.clear_override(text, date, int, int)
  from public;
grant execute on function
  public.create_class(text, text, int, text, int, boolean, jsonb, jsonb, jsonb), public.join_class(text, text, text),
  public.get_class(text), public.add_hw(text, text, text, date), public.delete_hw(text, uuid), public.update_hw(text, uuid, text, text, date),
  public.list_members(text), public.kick_member(text, uuid), public.change_code(text), public.leave_class(text),
  public.set_editor(text, uuid, boolean), public.save_schedule(text, jsonb, jsonb, jsonb),
  public.set_override(text, date, int, int, text, text), public.clear_override(text, date, int, int)
  to anon, authenticated;
