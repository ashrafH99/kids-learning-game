-- =====================================================================
-- EduQuest Malaysia — Supabase / PostgreSQL schema (migration target)
-- =====================================================================
-- STATUS: This schema is the documented migration path. The app currently
-- runs in LOCAL MODE (Next.js API + JSON database file). The Supabase data
-- adapter is NOT yet wired in — see docs/SUPABASE_MIGRATION.md.
--
-- Security model
--  * Parents authenticate with Supabase Auth (auth.users).
--  * Students do NOT get Supabase Auth accounts. They log in with
--    username + 4-digit PIN through the Next.js server, which verifies the
--    PIN hash using the service-role key (server-side only, never shipped
--    to the browser) and issues its own signed session cookie.
--  * All reward/exam mutations go through SECURITY DEFINER functions
--    called by the server; RLS blocks direct writes from clients.
--  * Parents can only read rows belonging to their own children.
-- =====================================================================

create extension if not exists pgcrypto;

-- ---------- Accounts ----------
create table parents (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create table students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references parents(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 2 and 60),
  username text not null unique check (username ~ '^[a-z0-9_]{2,20}$'),
  pin_hash text not null,                 -- bcrypt via pgcrypto crypt()
  school_year smallint not null check (school_year between 1 and 6),
  active boolean not null default true,
  pin_fails smallint not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table student_profiles (
  student_id uuid primary key references students(id) on delete cascade,
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 0 check (coins >= 0),   -- never negative
  streak_current integer not null default 0,
  streak_best integer not null default 0,
  streak_last_date date
);

create table avatar_configurations (
  student_id uuid primary key references students(id) on delete cascade,
  base text not null default 'kid',
  skin smallint not null default 0,
  hair_color text not null default '#1f1308',
  hair text, top text, bottom text, shoes text, hat text, glasses text, accessory text, costume text,
  updated_at timestamptz not null default now()
);

create table parent_settings (
  parent_id uuid primary key references parents(id) on delete cascade,
  enabled_subjects text[] not null default array['bm','en','mt','sn','sj','pi','pm'],
  leaderboard_enabled boolean not null default true,
  allow_lower_year_practice boolean not null default true,
  daily_coin_limit integer not null default 600 check (daily_coin_limit >= 0),
  reward_correct integer not null default 10,
  reward_run5 integer not null default 20,
  reward_complete10 integer not null default 30,
  reward_daily_quest integer not null default 50,
  reward_perfect_exam integer not null default 100,
  reward_streak7 integer not null default 150,
  disabled_shop_categories text[] not null default '{}'
);

-- ---------- Curriculum ----------
create table subjects (
  id text primary key,                     -- bm, en, mt, sn, sj, pi, pm
  name_ms text not null,
  name_en text not null
);

create table topics (
  id uuid primary key default gen_random_uuid(),
  subject_id text not null references subjects(id),
  school_year smallint not null check (school_year between 1 and 6),
  name text not null,
  unique (subject_id, school_year, name)
);

create table questions (
  id text primary key,
  topic_id uuid not null references topics(id),
  subtopic text not null default '',
  difficulty smallint not null check (difficulty between 1 and 3),
  qtype text not null check (qtype in ('mcq','tf','fill','match')),
  lang text not null check (lang in ('ms','en')),
  question text not null,
  correct_answer text not null,            -- never selected by client roles
  explanation text not null default '',
  curriculum_reference text not null default '',
  reference_verified boolean not null default false,
  enabled boolean not null default true,
  source text not null default 'seed',
  updated_at timestamptz not null default now()
);

create table answer_options (
  id uuid primary key default gen_random_uuid(),
  question_id text not null references questions(id) on delete cascade,
  position smallint not null,
  option_text text not null,               -- for match: left side
  match_text text                          -- for match: right side
);

-- ---------- Learning sessions / exams ----------
create table learning_activities (           -- one row per session (practice, exam, challenge, game)
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  mode text not null check (mode in ('practice','exam','challenge','game')),
  kind text not null,
  school_year smallint not null,
  subject_id text,
  status text not null default 'active' check (status in ('active','finished','abandoned')),
  time_limit_sec integer,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  coins_earned integer not null default 0,
  xp_earned integer not null default 0,
  best_run integer not null default 0
);

create table examination_sessions (
  activity_id uuid primary key references learning_activities(id) on delete cascade,
  question_count smallint not null check (question_count in (10,20,30,50)),
  timed boolean not null default false
);

create table examination_answers (            -- also used for practice answers
  activity_id uuid not null references learning_activities(id) on delete cascade,
  idx smallint not null,
  question_id text references questions(id),
  answer text not null default '',
  is_correct boolean,                          -- hidden from students until finished
  answered_at timestamptz not null default now(),
  primary key (activity_id, idx)
);

create table examination_results (
  activity_id uuid primary key references learning_activities(id) on delete cascade,
  correct_count smallint not null,
  total smallint not null,
  percentage smallint not null,
  duration_sec integer not null
);

-- ---------- Economy ----------
create table coin_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  amount integer not null,
  balance_after integer not null check (balance_after >= 0),
  kind text not null check (kind in ('earn','spend','adjust','bonus')),
  activity text not null,
  idempotency_key text unique,              -- prevents duplicate reward claims
  created_at timestamptz not null default now()
);

create table xp_transactions (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references students(id) on delete cascade,
  amount integer not null check (amount > 0),
  activity text not null,
  idempotency_key text unique,
  created_at timestamptz not null default now()
);

create table achievements (
  id text primary key,
  name_ms text not null, name_en text not null,
  reward_item_id text
);

create table student_achievements (
  student_id uuid not null references students(id) on delete cascade,
  achievement_id text not null references achievements(id),
  unlocked_at timestamptz not null default now(),
  primary key (student_id, achievement_id)
);

create table reward_shop_items (
  id text primary key,
  name_ms text not null, name_en text not null,
  category text not null, slot text not null,
  price integer not null check (price >= 0),
  rarity text not null, art text not null, color text not null default '',
  available boolean not null default true,
  starter boolean not null default false,
  unlock_achievement text references achievements(id)
);

create table student_inventories (
  student_id uuid not null references students(id) on delete cascade,
  item_id text not null references reward_shop_items(id),
  source text not null check (source in ('purchase','achievement','starter','parent')),
  acquired_at timestamptz not null default now(),
  primary key (student_id, item_id)        -- unique items can't be bought twice
);

create table daily_quests (
  id text primary key,
  name_ms text not null, name_en text not null,
  metric text not null, target integer not null, subject_id text
);

create table daily_quest_claims (
  student_id uuid not null references students(id) on delete cascade,
  quest_date date not null,
  quest_id text not null references daily_quests(id),
  claimed_at timestamptz not null default now(),
  primary key (student_id, quest_date, quest_id)
);

create table learning_streaks (                  -- daily log used for streak history
  student_id uuid not null references students(id) on delete cascade,
  learn_date date not null,
  primary key (student_id, learn_date)
);

create table question_attempts (                 -- analytics / weak-topic detection
  id bigserial primary key,
  student_id uuid not null references students(id) on delete cascade,
  activity_id uuid references learning_activities(id) on delete cascade,
  question_id text,
  subject_id text not null, topic text not null, school_year smallint not null,
  mode text not null, is_correct boolean not null,
  created_at timestamptz not null default now()
);
create index on question_attempts (student_id, subject_id, topic);
create index on coin_transactions (student_id, created_at);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table parents enable row level security;
alter table students enable row level security;
alter table student_profiles enable row level security;
alter table avatar_configurations enable row level security;
alter table parent_settings enable row level security;
alter table learning_activities enable row level security;
alter table examination_sessions enable row level security;
alter table examination_answers enable row level security;
alter table examination_results enable row level security;
alter table coin_transactions enable row level security;
alter table xp_transactions enable row level security;
alter table student_achievements enable row level security;
alter table student_inventories enable row level security;
alter table daily_quest_claims enable row level security;
alter table learning_streaks enable row level security;
alter table question_attempts enable row level security;
alter table questions enable row level security;
alter table answer_options enable row level security;
alter table topics enable row level security;
alter table subjects enable row level security;
alter table reward_shop_items enable row level security;
alter table achievements enable row level security;
alter table daily_quests enable row level security;

create or replace function is_my_child(sid uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from students s where s.id = sid and s.parent_id = auth.uid());
$$;

create policy parent_self on parents for all using (id = auth.uid()) with check (id = auth.uid());
create policy parent_settings_own on parent_settings for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());
-- Parents manage their own children (PIN hashes are set via set_student_pin()).
create policy students_parent on students for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());

-- Read-only monitoring of linked children. Writes happen only via the server functions below.
create policy r_profiles on student_profiles for select using (is_my_child(student_id));
create policy r_avatar on avatar_configurations for select using (is_my_child(student_id));
create policy r_activities on learning_activities for select using (is_my_child(student_id));
create policy r_exam_sessions on examination_sessions for select using (exists (select 1 from learning_activities a where a.id = activity_id and is_my_child(a.student_id)));
create policy r_exam_answers on examination_answers for select using (exists (select 1 from learning_activities a where a.id = activity_id and is_my_child(a.student_id)));
create policy r_exam_results on examination_results for select using (exists (select 1 from learning_activities a where a.id = activity_id and is_my_child(a.student_id)));
create policy r_coins on coin_transactions for select using (is_my_child(student_id));
create policy r_xp on xp_transactions for select using (is_my_child(student_id));
create policy r_ach on student_achievements for select using (is_my_child(student_id));
create policy r_inv on student_inventories for select using (is_my_child(student_id));
create policy r_claims on daily_quest_claims for select using (is_my_child(student_id));
create policy r_streaks on learning_streaks for select using (is_my_child(student_id));
create policy r_attempts on question_attempts for select using (is_my_child(student_id));

-- Content: parents (authenticated) can read and manage the question bank and shop.
create policy content_read_subjects on subjects for select to authenticated using (true);
create policy content_topics on topics for all to authenticated using (true) with check (true);
create policy content_questions on questions for all to authenticated using (true) with check (true);
create policy content_options on answer_options for all to authenticated using (true) with check (true);
create policy content_shop on reward_shop_items for all to authenticated using (true) with check (true);
create policy content_ach on achievements for select to authenticated using (true);
create policy content_quests on daily_quests for select to authenticated using (true);
-- The anon role gets no policies at all, so it can read nothing.

-- =====================================================================
-- Server-side functions (called by the Next.js server with the service role)
-- =====================================================================

-- Hash and set a student PIN (bcrypt).
create or replace function set_student_pin(p_student uuid, p_pin text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if p_pin !~ '^\d{4}$' then raise exception 'PIN must be 4 digits'; end if;
  if not is_my_child(p_student) and auth.role() <> 'service_role' then raise exception 'not allowed'; end if;
  update students set pin_hash = crypt(p_pin, gen_salt('bf')), pin_fails = 0, locked_until = null where id = p_student;
end $$;

-- Verify a student PIN with lockout after 5 failures (service role only).
create or replace function verify_student_pin(p_username text, p_pin text) returns uuid
language plpgsql security definer set search_path = public as $$
declare s students;
begin
  select * into s from students where username = lower(p_username) and active for update;
  if not found then return null; end if;
  if s.locked_until is not null and s.locked_until > now() then raise exception 'locked'; end if;
  if s.pin_hash = crypt(p_pin, s.pin_hash) then
    update students set pin_fails = 0, locked_until = null where id = s.id;
    return s.id;
  end if;
  update students set pin_fails = case when pin_fails + 1 >= 5 then 0 else pin_fails + 1 end,
    locked_until = case when pin_fails + 1 >= 5 then now() + interval '5 minutes' else locked_until end
  where id = s.id;
  return null;
end $$;
revoke execute on function verify_student_pin(text, text) from public, anon, authenticated;

-- Idempotent, daily-capped coin award. Returns the coins actually awarded.
create or replace function award_coins(p_student uuid, p_amount integer, p_activity text, p_key text)
returns integer language plpgsql security definer set search_path = public as $$
declare v_limit integer; v_today integer; v_bal integer;
begin
  if p_amount <= 0 then return 0; end if;
  perform 1 from student_profiles where student_id = p_student for update;   -- serialize per student
  if p_key is not null and exists (select 1 from coin_transactions where idempotency_key = p_key) then return 0; end if;
  select ps.daily_coin_limit into v_limit from parent_settings ps join students s on s.parent_id = ps.parent_id where s.id = p_student;
  if v_limit > 0 then
    select coalesce(sum(amount), 0) into v_today from coin_transactions
      where student_id = p_student and kind = 'earn' and amount > 0
        and (created_at at time zone 'Asia/Kuala_Lumpur')::date = (now() at time zone 'Asia/Kuala_Lumpur')::date;
    p_amount := least(p_amount, greatest(0, v_limit - v_today));
  end if;
  if p_amount <= 0 then return 0; end if;
  update student_profiles set coins = coins + p_amount where student_id = p_student returning coins into v_bal;
  insert into coin_transactions (student_id, amount, balance_after, kind, activity, idempotency_key)
    values (p_student, p_amount, v_bal, 'earn', p_activity, p_key);
  return p_amount;
end $$;
revoke execute on function award_coins(uuid, integer, text, text) from public, anon, authenticated;

-- Atomic purchase: affordability check, single ownership, ledger entry.
create or replace function purchase_item(p_student uuid, p_item text) returns integer
language plpgsql security definer set search_path = public as $$
declare it reward_shop_items; v_bal integer;
begin
  select * into it from reward_shop_items where id = p_item and available;
  if not found or it.starter or it.unlock_achievement is not null then raise exception 'not for sale'; end if;
  perform 1 from student_profiles where student_id = p_student for update;
  if exists (select 1 from student_inventories where student_id = p_student and item_id = p_item) then raise exception 'already owned'; end if;
  update student_profiles set coins = coins - it.price where student_id = p_student and coins >= it.price returning coins into v_bal;
  if not found then raise exception 'insufficient coins'; end if;
  insert into student_inventories (student_id, item_id, source) values (p_student, p_item, 'purchase');
  insert into coin_transactions (student_id, amount, balance_after, kind, activity, idempotency_key)
    values (p_student, -it.price, v_bal, 'spend', 'Beli: ' || it.name_ms, 'buy:' || p_student || ':' || p_item);
  return v_bal;
end $$;
revoke execute on function purchase_item(uuid, text) from public, anon, authenticated;

-- Parent coin adjustment / bonus (balance can never go below zero).
create or replace function parent_adjust_coins(p_student uuid, p_amount integer, p_reason text, p_bonus boolean)
returns integer language plpgsql security definer set search_path = public as $$
declare v_bal integer;
begin
  if not is_my_child(p_student) then raise exception 'not allowed'; end if;
  update student_profiles set coins = coins + p_amount where student_id = p_student and coins + p_amount >= 0 returning coins into v_bal;
  if not found then raise exception 'balance cannot go below zero'; end if;
  insert into coin_transactions (student_id, amount, balance_after, kind, activity)
    values (p_student, p_amount, v_bal, case when p_bonus then 'bonus' else 'adjust' end, coalesce(nullif(p_reason, ''), 'Adjustment'));
  return v_bal;
end $$;
