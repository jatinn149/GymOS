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

export async function changeStartingDayAction(userId: string, selectedWorkoutId: string) {
  const user = await getAuthenticatedUser()
  if (!user || user.id !== userId) {
    return { error: 'Unauthorized' }
  }

  const supabase = await createAdminClient()

  try {
    // 1. Fetch all workouts of the user ordered by created_at ascending
    const { data: allWorkouts, error: workoutsError } = await supabase
      .from('workouts')
      .select('id, name')
      .eq('user_id', userId)
      .order('created_at', { ascending: true })

    if (workoutsError) throw workoutsError
    if (!allWorkouts || allWorkouts.length === 0) {
      throw new Error('No workouts found for this user.')
    }

    // Find the index of the selected workout
    const selectedIdx = allWorkouts.findIndex(w => w.id === selectedWorkoutId)
    if (selectedIdx === -1) {
      throw new Error('Selected workout not found in user routine.')
    }

    // Determine the predecessor workout ID
    const predecessorIdx = (selectedIdx - 1 + allWorkouts.length) % allWorkouts.length
    const predecessorWorkoutId = allWorkouts[predecessorIdx].id

    // 2. Fetch recent logs to find the active progression log (up to 15 logs)
    const { data: recentLogs, error: logsError } = await supabase
      .from('workout_logs')
      .select('id, workout_id, workouts(name)')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(15)

    if (logsError) throw logsError

    let matchedLog = null
    if (recentLogs && recentLogs.length > 0) {
      // Find the most recent log that matches a workout in allWorkouts
      for (const log of recentLogs) {
        let lastIdx = allWorkouts.findIndex(w => w.id === log.workout_id)
        if (lastIdx === -1 && (log.workouts as any)?.name) {
          const logName = (log.workouts as any).name.toLowerCase()
          lastIdx = allWorkouts.findIndex(w => w.name.toLowerCase() === logName)
        }
        if (lastIdx !== -1) {
          matchedLog = log
          break
        }
      }
    }

    if (matchedLog) {
      // If we have a matching log, update its workout_id to the predecessor workout ID
      const { error: updateLogError } = await supabase
        .from('workout_logs')
        .update({ workout_id: predecessorWorkoutId })
        .eq('id', matchedLog.id)

      if (updateLogError) throw updateLogError
    }

    // Always also set/update starting_workout_id fallback in users.tracking_preferences
    const { data: userProfile, error: profileError } = await supabase
      .from('users')
      .select('tracking_preferences')
      .eq('id', userId)
      .single()

    if (profileError) throw profileError

    const currentPrefs = userProfile.tracking_preferences || {}
    const updatedPrefs = {
      ...currentPrefs,
      starting_workout_id: selectedWorkoutId
    }

    const { error: updateProfileError } = await supabase
      .from('users')
      .update({ tracking_preferences: updatedPrefs })
      .eq('id', userId)

    if (updateProfileError) throw updateProfileError

    return { success: true }
  } catch (error: any) {
    console.error('[changeStartingDayAction] Error:', error)
    return { error: error.message || 'Failed to update starting day' }
  }
}
