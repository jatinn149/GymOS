'use server'

import { createAdminClient } from '@/utils/supabase/admin'

export async function getExerciseCount() {
  const supabase = await createAdminClient()
  const { count, error } = await supabase
    .from('exercises')
    .select('*', { count: 'exact', head: true })
  
  return { count: count || 0, error }
}

export async function getExercises() {
  const supabase = await createAdminClient()
  const { data, error } = await supabase
    .from('exercises')
    .select('*')
    .order('name')
  
  return { data: data || [], error }
}

export async function getUserWorkouts(userId: string) {
  const supabase = await createAdminClient()
  const { data, error } = await supabase
    .from('workouts')
    .select(`
      *,
      workout_exercises (
        id,
        exercise_id,
        default_sets,
        default_reps,
        order,
        exercises (name, primary_muscle, category, difficulty_level)
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    
  return { data: data || [], error }
}
