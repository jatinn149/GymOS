import { z } from 'zod'

// 1. Database Schema Types (Aligned with Supabase)
export const ExerciseSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  primary_muscle: z.string(),
  secondary_muscles: z.array(z.string()).optional(),
  difficulty_level: z.number().min(1).max(5),
  category: z.enum(['compound', 'isolation']),
  movement_pattern: z.string(),
  created_at: z.string()
})

export type Exercise = z.infer<typeof ExerciseSchema>

export const WorkoutSchema = z.object({
  id: z.string().uuid(),
  user_id: z.string().uuid(),
  name: z.string(),
  split_day: z.string().nullable(),
  created_at: z.string()
})

export type Workout = z.infer<typeof WorkoutSchema>

export const WorkoutExerciseSchema = z.object({
  id: z.string().uuid(),
  workout_id: z.string().uuid(),
  exercise_id: z.string().uuid(),
  order: z.number(),
  default_sets: z.number(),
  default_reps: z.string(),
  created_at: z.string()
})

export type WorkoutExercise = z.infer<typeof WorkoutExerciseSchema>

export const WorkoutLogSchema = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().uuid(),
  workout_id: z.string().uuid().nullable(),
  started_at: z.string(),
  ended_at: z.string().nullable().optional(),
  total_volume: z.number().optional(),
  duration_seconds: z.number().optional(),
  actual_rest_seconds: z.number().optional(),
  recommended_rest_seconds: z.number().optional(),
  notes: z.string().nullable().optional()
})

export type WorkoutLog = z.infer<typeof WorkoutLogSchema>

export const SetLogSchema = z.object({
  id: z.string().uuid().optional(),
  workout_log_id: z.string().uuid().optional(),
  exercise_id: z.string().uuid(),
  set_number: z.number(),
  weight: z.number(),
  reps: z.number(),
  rpe: z.number().nullable().optional(),
  rir: z.number().nullable().optional(),
  set_type: z.enum(['warmup', 'working', 'drop', 'failure']).default('working'),
  is_pr: z.boolean().default(false),
  is_completed: z.boolean().default(false),
  is_skipped: z.boolean().default(false),
  skip_reason: z.string().optional().nullable(),
  notes: z.string().nullable().optional(),
  group_id: z.string().optional().nullable(),
  group_type: z.string().optional().nullable(),
  group_order: z.number().optional().nullable(),
  created_at: z.string().optional()
})

export type SetLog = z.infer<typeof SetLogSchema>

export const AIRecommendationSchema = z.object({
  id: z.string().uuid().optional(),
  user_id: z.string().uuid().optional(),
  workout_log_id: z.string().uuid().optional(),
  exercise_id: z.string().optional(),
  exercise_name: z.string(),
  overload_type: z.enum(['weight', 'reps', 'volume', 'intensity']),
  recommendation: z.array(z.object({
    weight: z.number(),
    reps: z.number()
  })),
  reasoning: z.string(),
  confidence_score: z.number().min(0).max(100).optional(),
  created_at: z.string().optional()
})

export type AIRecommendation = z.infer<typeof AIRecommendationSchema>

export const RecoveryMetricsSchema = z.object({
  user_id: z.string().uuid().optional(),
  date: z.string().optional(),
  readiness_score: z.number().min(1).max(100),
  recovery_score: z.number().min(1).max(100),
  fatigue_level: z.number().min(1).max(100),
  recommendation: z.string(),
})

export type RecoveryMetrics = z.infer<typeof RecoveryMetricsSchema>
