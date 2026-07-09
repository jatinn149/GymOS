-- Database Schema for Premium AI Gym Planner (V2)

-- Enable UUID extension
create extension if not exists "uuid-ossp";

-- 1. USERS TABLE (Extended from Auth.Users)
create table public.users (
  id uuid references auth.users on delete cascade primary key,
  name text,
  age integer,
  height numeric, -- in cm
  current_weight numeric, -- in kg
  experience_level text check (experience_level in ('beginner', 'intermediate', 'advanced', 'elite')),
  goal text check (goal in ('strength', 'hypertrophy', 'endurance', 'maintenance')),
  preferred_split text,
  hydration_target numeric default 4500, -- in ml
  hydration_multiplier numeric default 35, -- ml per kg
  protein_multiplier numeric default 1.8, -- g per kg
  creatine_usage boolean default false,
  avatar_url text,
  ai_aggressiveness text check (ai_aggressiveness in ('conservative', 'balanced', 'aggressive')) default 'balanced',
  onboarding_completed boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 2. EXERCISES DATABASE
create table public.exercises (
  id uuid default uuid_generate_v4() primary key,
  name text not null constraint exercises_name_key unique,
  primary_muscle text not null,
  secondary_muscles text[],
  category text check (category in ('compound', 'isolation')),
  movement_pattern text check (movement_pattern in ('push', 'pull', 'squat', 'hinge', 'lunge', 'carry', 'isolation')),
  difficulty_level integer check (difficulty_level between 1 and 5),
  equipment text,
  exercise_type text check (exercise_type in ('barbell', 'dumbbell', 'machine', 'cable', 'bodyweight')) default 'machine',
  created_at timestamp with time zone default now()
);

-- 3. WORKOUTS (Splits/Templates)
create table public.workouts (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  name text not null,
  split_day text, -- e.g., 'Push A', 'Pull', 'Legs'
  created_at timestamp with time zone default now()
);

-- 4. WORKOUT EXERCISES (Mapping Exercises to Workouts)
create table public.workout_exercises (
  id uuid default uuid_generate_v4() primary key,
  workout_id uuid references public.workouts(id) on delete cascade not null,
  exercise_id uuid references public.exercises(id) on delete cascade not null,
  "order" integer not null,
  default_sets integer default 3,
  default_reps text default '8-12',
  group_id text,
  group_type text check (group_type in ('straight_set', 'superset', 'circuit', 'giant_set')) default 'straight_set',
  group_order integer,
  created_at timestamp with time zone default now()
);

-- 5. WORKOUT LOGS (Actual Sessions)
create table public.workout_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  workout_id uuid references public.workouts(id) on delete set null,
  started_at timestamp with time zone default now(),
  ended_at timestamp with time zone,
  fatigue_score integer check (fatigue_score between 1 and 10),
  notes text,
  actual_rest_seconds integer default 0,
  recommended_rest_seconds integer default 0,
  duration_seconds integer default 0,
  total_volume numeric default 0,
  created_at timestamp with time zone default now()
);

-- 6. SET LOGS (Individual Sets within a Session)
create table public.set_logs (
  id uuid default uuid_generate_v4() primary key,
  workout_log_id uuid references public.workout_logs(id) on delete cascade not null,
  exercise_id uuid references public.exercises(id) on delete cascade not null,
  set_number integer not null,
  weight numeric not null,
  reps integer not null,
  is_pr boolean default false,
  is_completed boolean default false,
  is_skipped boolean default false,
  skip_reason text,
  rpe integer check (rpe between 1 and 10),
  rir integer check (rir between 0 and 10),
  set_type text default 'working' check (set_type in ('warmup', 'working', 'drop', 'failure')),
  notes text,
  group_id text,
  group_type text check (group_type in ('straight_set', 'superset', 'circuit', 'giant_set')),
  group_order integer,
  created_at timestamp with time zone default now()
);

-- 7. BODYWEIGHT LOGS
create table public.bodyweight_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  weight numeric not null,
  logged_at timestamp with time zone default now()
);

-- 8. SUPPLEMENT LOGS
create table public.supplement_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  type text check (type in ('creatine', 'protein')),
  amount numeric, -- in grams
  unit text default 'grams',
  logged_at timestamp with time zone default now()
);

-- 8.1 PROTEIN LOGS
create table public.protein_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  amount numeric not null, -- in grams
  logged_at timestamp with time zone default now()
);

-- 9. HYDRATION LOGS
create table public.hydration_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  amount_ml numeric not null,
  logged_at timestamp with time zone default now()
);

-- 10. RECOVERY METRICS
create table public.recovery_metrics (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  date date not null default current_date,
  readiness_score integer not null,
  recovery_score integer not null,
  fatigue_level integer not null,
  recommendation text,
  unique(user_id, date)
);

-- 11. AI RECOMMENDATIONS
create table public.ai_recommendations (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  workout_log_id uuid references public.workout_logs(id) on delete cascade,
  recommendation_json jsonb not null,
  created_at timestamp with time zone default now()
);

-- 12. RECOVERY INSIGHTS
create table public.recovery_insights (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  insight_text text not null,
  date date default current_date,
  created_at timestamp with time zone default now(),
  unique(user_id, date)
);

-- RLS POLICIES (Row Level Security)
alter table public.users enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_logs enable row level security;
alter table public.set_logs enable row level security;
alter table public.bodyweight_logs enable row level security;
alter table public.supplement_logs enable row level security;
alter table public.protein_logs enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.recovery_metrics enable row level security;
alter table public.recovery_insights enable row level security;

-- ... users, workouts, workout_exercises, workout_logs, set_logs, bodyweight_logs ...

-- SUPPLEMENTS, PROTEIN & HYDRATION POLICIES
create policy "Users can manage own supplement logs" 
on public.supplement_logs 
for all 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own protein logs" 
on public.protein_logs 
for all 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can manage own hydration logs" 
on public.hydration_logs 
for all 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- USERS POLICIES
create policy "Users can select own profile" 
on public.users 
for select 
using (auth.uid() = id);

create policy "Users can insert own profile" 
on public.users 
for insert 
with check (auth.uid() = id);

create policy "Users can update own profile" 
on public.users 
for update 
using (auth.uid() = id)
with check (auth.uid() = id);

-- WORKOUTS POLICIES
create policy "Users can select own workouts" 
on public.workouts 
for select 
using (auth.uid() = user_id);

create policy "Users can insert own workouts" 
on public.workouts 
for insert 
with check (auth.uid() = user_id);

create policy "Users can update own workouts" 
on public.workouts 
for update 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own workouts" 
on public.workouts 
for delete 
using (auth.uid() = user_id);

-- WORKOUT EXERCISES POLICIES
create policy "Users can select own workout exercises" 
on public.workout_exercises 
for select 
using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

create policy "Users can insert own workout exercises" 
on public.workout_exercises 
for insert 
with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

create policy "Users can update own workout exercises" 
on public.workout_exercises 
for update 
using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()))
with check (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

create policy "Users can delete own workout exercises" 
on public.workout_exercises 
for delete 
using (exists (select 1 from public.workouts w where w.id = workout_id and w.user_id = auth.uid()));

-- WORKOUT LOGS POLICIES
create policy "Users can select own workout logs" 
on public.workout_logs 
for select 
using (auth.uid() = user_id);

create policy "Users can insert own workout logs" 
on public.workout_logs 
for insert 
with check (auth.uid() = user_id);

create policy "Users can update own workout logs" 
on public.workout_logs 
for update 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own workout logs" 
on public.workout_logs 
for delete 
using (auth.uid() = user_id);

-- SET LOGS POLICIES
create policy "Users can select own set logs" 
on public.set_logs 
for select 
using (exists (select 1 from public.workout_logs wl where wl.id = workout_log_id and wl.user_id = auth.uid()));

create policy "Users can insert own set logs" 
on public.set_logs 
for insert 
with check (exists (select 1 from public.workout_logs wl where wl.id = workout_log_id and wl.user_id = auth.uid()));

create policy "Users can update own set logs" 
on public.set_logs 
for update 
using (exists (select 1 from public.workout_logs wl where wl.id = workout_log_id and wl.user_id = auth.uid()))
with check (exists (select 1 from public.workout_logs wl where wl.id = workout_log_id and wl.user_id = auth.uid()));

create policy "Users can delete own set logs" 
on public.set_logs 
for delete 
using (exists (select 1 from public.workout_logs wl where wl.id = workout_log_id and wl.user_id = auth.uid()));

-- BODYWEIGHT LOGS POLICIES
create policy "Users can select own bodyweight logs" 
on public.bodyweight_logs 
for select 
using (auth.uid() = user_id);

create policy "Users can insert own bodyweight logs" 
on public.bodyweight_logs 
for insert 
with check (auth.uid() = user_id);

create policy "Users can update own bodyweight logs" 
on public.bodyweight_logs 
for update 
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "Users can delete own bodyweight logs" 
on public.bodyweight_logs 
for delete 
using (auth.uid() = user_id);

-- AI & RECOVERY POLICIES
create policy "Users can manage own recommendations" on public.ai_recommendations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage own recovery metrics" on public.recovery_metrics for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "Users can manage own recovery insights" on public.recovery_insights for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- EXERCISES POLICIES
create policy "Exercises are viewable by everyone" on public.exercises for select using (true);

-- 13. VIEWS FOR ANALYTICS
create or replace view public.v_recovery_status as
with last_trained as (
  select
    wl.user_id,
    ex.primary_muscle,
    max(sl.created_at) as last_trained_at,
    coalesce(avg(sl.rpe), 7) as avg_rpe
  from public.set_logs sl
  join public.workout_logs wl on sl.workout_log_id = wl.id
  join public.exercises ex on sl.exercise_id = ex.id
  where sl.is_completed = true
  group by wl.user_id, ex.primary_muscle
),
recovery_windows as (
  select m.muscle, m.hours
  from (values
    ('Biceps', 24),
    ('Triceps', 36),
    ('Shoulders', 36),
    ('Chest', 48),
    ('Back', 48),
    ('Quads', 72),
    ('Hamstrings', 72),
    ('Calves', 24),
    ('Core', 24),
    ('Glutes', 48)
  ) as m(muscle, hours)
),
calculated as (
  select
    lt.user_id,
    lt.primary_muscle,
    lt.last_trained_at,
    rw.hours as base_window,
    case
      when lt.avg_rpe > 8 then 1.5
      when lt.avg_rpe > 6 then 1.0
      else 0.8
    end as intensity_multiplier,
    extract(epoch from (now() - lt.last_trained_at)) / 3600 as hours_since_trained
  from last_trained lt
  join recovery_windows rw on lt.primary_muscle = rw.muscle
)
select
  user_id,
  primary_muscle,
  case
    when hours_since_trained > (base_window * intensity_multiplier) then 'Recovered'
    when (hours_since_trained / (base_window * intensity_multiplier)) * 100 > 80 then 'Recovered'
    when (hours_since_trained / (base_window * intensity_multiplier)) * 100 > 40 then 'Partially Recovered'
    else 'Fatigued'
  end::text as recovery_state,
  least(100, greatest(0, round((hours_since_trained / (base_window * intensity_multiplier)) * 100)))::integer as recovery_percentage
from calculated;

create or replace view public.v_weekly_muscle_volume as
select
  wl.user_id,
  ex.primary_muscle,
  count(sl.id) as sets_last_7_days,
  sum(sl.weight * sl.reps) as volume_last_7_days
from public.set_logs sl
join public.workout_logs wl on sl.workout_log_id = wl.id
join public.exercises ex on sl.exercise_id = ex.id
where sl.is_completed = true and sl.created_at >= now() - interval '7 days'
group by wl.user_id, ex.primary_muscle;

create or replace view public.v_dashboard_summary as
with weekly_tonnage as (
  select
    user_id,
    sum(total_volume) as total_weekly_tonnage
  from public.workout_logs
  where ended_at >= now() - interval '7 days'
  group by user_id
),
weekly_workouts as (
  select
    user_id,
    count(id) as workout_count
  from public.workout_logs
  where started_at >= now() - interval '7 days'
  group by user_id
)
select
  u.id as user_id,
  coalesce(wt.total_weekly_tonnage, 0) as total_weekly_tonnage,
  greatest(1, least(100, 100 - (20 + coalesce(ww.workout_count, 0) * 15)))::integer as readiness_score
from public.users u
left join weekly_tonnage wt on u.id = wt.user_id
left join weekly_workouts ww on u.id = ww.user_id;

create or replace view public.v_exercise_progression as
with ranked_sets as (
  select
    wl.user_id,
    sl.exercise_id,
    sl.weight,
    sl.reps,
    (sl.weight * (1 + sl.reps / 30.0)) as e1rm,
    row_number() over (partition by wl.user_id, sl.exercise_id order by (sl.weight * (1 + sl.reps / 30.0)) desc) as rank_by_e1rm
  from public.set_logs sl
  join public.workout_logs wl on sl.workout_log_id = wl.id
  where sl.is_completed = true
)
select
  rs.user_id,
  rs.exercise_id,
  ex.name as exercise_name,
  ex.primary_muscle,
  rs.weight as best_weight,
  rs.reps as best_reps,
  rs.e1rm as best_e1rm_ever
from ranked_sets rs
join public.exercises ex on rs.exercise_id = ex.id
where rs.rank_by_e1rm = 1;

-- Seed some common exercises
insert into public.exercises (name, primary_muscle, category, movement_pattern, difficulty_level) values
('Bench Press', 'Chest', 'compound', 'push', 3),
('Squat', 'Quads', 'compound', 'squat', 4),
('Deadlift', 'Back', 'compound', 'hinge', 5),
('Overhead Press', 'Shoulders', 'compound', 'push', 3),
('Pull Up', 'Back', 'compound', 'pull', 4),
('Barbell Row', 'Back', 'compound', 'pull', 3),
('Dumbbell Curl', 'Biceps', 'isolation', 'isolation', 1),
('Tricep Extension', 'Triceps', 'isolation', 'isolation', 1),
('Lateral Raise', 'Shoulders', 'isolation', 'isolation', 1),
('Leg Press', 'Quads', 'compound', 'squat', 2);

create or replace function public.save_workout_session_atomic(
  p_log_id uuid,
  p_user_id uuid,
  p_workout_id uuid,
  p_duration_seconds integer,
  p_actual_rest_seconds integer,
  p_recommended_rest_seconds integer,
  p_notes text,
  p_sets jsonb
) returns uuid as $$
declare
  v_set jsonb;
  v_total_volume numeric := 0;
begin
  -- 1. Security Check: Prevent spoofing by verifying caller identity
  if p_user_id <> auth.uid() then
    raise exception 'Unauthorized user identity';
  end if;

  -- 2. Idempotency Check: Skip insertion if log_id already exists
  if exists (select 1 from public.workout_logs where id = p_log_id) then
    return p_log_id;
  end if;

  -- 3. Calculate total volume from completed, non-skipped sets in jsonb
  for v_set in select * from jsonb_array_elements(p_sets)
  loop
    if coalesce((v_set->>'is_completed')::boolean, true) = true and coalesce((v_set->>'is_skipped')::boolean, false) = false then
      v_total_volume := v_total_volume + (coalesce((v_set->>'weight')::numeric, 0) * coalesce((v_set->>'reps')::integer, 0));
    end if;
  end loop;

  -- 4. Core Insertion: Insert Workout Log
  insert into public.workout_logs (
    id, user_id, workout_id, duration_seconds, actual_rest_seconds, recommended_rest_seconds, total_volume, notes, started_at, ended_at
  ) values (
    p_log_id,
    p_user_id,
    p_workout_id,
    p_duration_seconds,
    p_actual_rest_seconds,
    p_recommended_rest_seconds,
    v_total_volume,
    p_notes,
    now() - (p_duration_seconds * interval '1 second'),
    now()
  );

  -- 5. Core Insertion: Insert Set Logs
  for v_set in select * from jsonb_array_elements(p_sets)
  loop
    insert into public.set_logs (
      workout_log_id,
      exercise_id,
      set_number,
      weight,
      reps,
      rpe,
      rir,
      set_type,
      is_pr,
      is_completed,
      is_skipped,
      skip_reason,
      notes,
      group_id,
      group_type,
      group_order
    ) values (
      p_log_id,
      (v_set->>'exercise_id')::uuid,
      (v_set->>'set_number')::integer,
      (v_set->>'weight')::numeric,
      (v_set->>'reps')::integer,
      (v_set->>'rpe')::integer,
      (v_set->>'rir')::integer,
      coalesce(v_set->>'set_type', 'working'),
      coalesce((v_set->>'is_pr')::boolean, false),
      coalesce((v_set->>'is_completed')::boolean, true),
      coalesce((v_set->>'is_skipped')::boolean, false),
      v_set->>'skip_reason',
      v_set->>'notes',
      v_set->>'group_id',
      coalesce(v_set->>'group_type', 'straight_set'),
      (v_set->>'group_order')::integer
    );
  end loop;

  return p_log_id;
end;
$$ language plpgsql security definer;
