'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { WorkoutService } from '@/services/workout-service'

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
    .select('id, name, primary_muscle, secondary_muscles, category, difficulty_level')
    .order('name')
  
  return { data: data || [], error }
}

export async function getUserWorkouts(userId: string) {
  console.log(`[DB] Fetching workouts for user: ${userId}`)
  
  // Verify user authorization before executing read
  const user = await getAuthenticatedUser()
  if (!user || user.id !== userId) {
    console.error('[DB] getUserWorkouts unauthorized fetch attempted.')
    return { data: [], error: new Error('Unauthorized') }
  }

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
        group_id,
        group_type,
        group_order,
        exercises (name, primary_muscle, category, difficulty_level)
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    
  if (error) {
    console.error('[DB] getUserWorkouts error:', error)
  } else {
    console.log(`[DB] Successfully fetched ${data?.length || 0} workouts`)
  }

  return { data: data || [], error }
}

export async function getNextWorkoutAction(userId: string, preferredSplit: string | null) {
  const user = await getAuthenticatedUser()
  if (!user || user.id !== userId) {
    console.error('[DB] getNextWorkoutAction unauthorized fetch attempted.')
    return { data: null, error: new Error('Unauthorized') }
  }

  const supabase = await createAdminClient()
  try {
    const data = await WorkoutService.getNextWorkout(supabase, userId, preferredSplit)
    return { data, error: null }
  } catch (err: any) {
    console.error('[DB] getNextWorkoutAction error:', err)
    return { data: null, error: err }
  }
}
