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
  creatine_usage boolean default false,
  ai_aggressiveness text check (ai_aggressiveness in ('conservative', 'balanced', 'aggressive')) default 'balanced',
  onboarding_completed boolean default false,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- 2. EXERCISES DATABASE
create table public.exercises (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  primary_muscle text not null,
  secondary_muscles text[],
  category text check (category in ('compound', 'isolation')),
  movement_pattern text check (movement_pattern in ('push', 'pull', 'squat', 'hinge', 'lunge', 'carry', 'isolation')),
  difficulty_level integer check (difficulty_level between 1 and 5),
  equipment text,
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
  rpe integer check (rpe between 1 and 10),
  rir integer check (rir between 0 and 10),
  set_type text default 'working' check (set_type in ('warmup', 'working', 'drop', 'failure')),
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
  logged_at timestamp with time zone default now()
);

-- 9. HYDRATION LOGS
create table public.hydration_logs (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  amount_ml numeric not null,
  logged_at timestamp with time zone default now()
);

-- 10. AI RECOMMENDATIONS
create table public.ai_recommendations (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  workout_log_id uuid references public.workout_logs(id) on delete cascade,
  context_hash text, -- For tracking if context has changed significantly
  recommendation_json jsonb not null,
  created_at timestamp with time zone default now()
);

-- 11. RECOVERY METRICS
create table public.recovery_metrics (
  id uuid default uuid_generate_v4() primary key,
  user_id uuid references public.users(id) on delete cascade not null,
  readiness_score integer check (readiness_score between 1 and 100),
  recovery_score integer check (recovery_score between 1 and 100),
  date date default current_date,
  created_at timestamp with time zone default now()
);

-- RLS POLICIES (Row Level Security)
alter table public.users enable row level security;
alter table public.workouts enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_logs enable row level security;
alter table public.set_logs enable row level security;
alter table public.bodyweight_logs enable row level security;
alter table public.supplement_logs enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.ai_recommendations enable row level security;
alter table public.recovery_metrics enable row level security;

-- USERS POLICIES
-- Enable RLS
alter table public.users enable row level security;

-- Single comprehensive policy for all operations
create policy "Users can manage own profile" 
on public.users
for all 
to authenticated 
using ( (select auth.uid()) = id )
with check ( (select auth.uid()) = id );

-- WORKOUTS POLICIES
create policy "Users can manage own workouts" on public.workouts for all using (auth.uid() = user_id);

-- WORKOUT EXERCISES POLICIES
create policy "Users can manage own workout exercises" on public.workout_exercises for all using (
  exists (select 1 from public.workouts where id = workout_id and user_id = auth.uid())
);

-- LOGS POLICIES
create policy "Users can manage own workout logs" on public.workout_logs for all using (auth.uid() = user_id);
create policy "Users can manage own set logs" on public.set_logs for all using (
  exists (select 1 from public.workout_logs where id = workout_log_id and user_id = auth.uid())
);
create policy "Users can manage own bodyweight logs" on public.bodyweight_logs for all using (auth.uid() = user_id);
create policy "Users can manage own supplement logs" on public.supplement_logs for all using (auth.uid() = user_id);
create policy "Users can manage own hydration logs" on public.hydration_logs for all using (auth.uid() = user_id);

-- AI & RECOVERY POLICIES
create policy "Users can view own recommendations" on public.ai_recommendations for select using (auth.uid() = user_id);
create policy "Users can view own recovery metrics" on public.recovery_metrics for all using (auth.uid() = user_id);

-- EXERCISES POLICIES
create policy "Exercises are viewable by everyone" on public.exercises for select using (true);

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
