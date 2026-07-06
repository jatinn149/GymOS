import { SetLog, WorkoutLog, WorkoutLogSchema, SetLogSchema } from '@/types/schemas'
import { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/utils/supabase/admin'
import { WORKOUT_TEMPLATES, ExperienceLevel, SplitType } from '@/features/workouts/workout-templates'

export class WorkoutService {
  static async saveWorkoutSession(
    supabase: SupabaseClient,
    workoutLog: Partial<WorkoutLog>,
    exerciseLogs: { exercise_id: string; sets: SetLog[] }[]
  ) {
    // 1. Validate data
    const validatedLog = WorkoutLogSchema.parse(workoutLog)
    
    // 2. Prepare Set Logs
    const allSets = exerciseLogs.flatMap((ex, exIdx) => 
      ex.sets.map((set) => {
        const validatedSet = SetLogSchema.parse(set)
        return {
          exercise_id: ex.exercise_id,
          set_number: validatedSet.set_number,
          weight: validatedSet.weight,
          reps: validatedSet.reps,
          rpe: validatedSet.rpe,
          rir: validatedSet.rir,
          set_type: validatedSet.set_type || 'working',
          is_pr: validatedSet.is_pr || false,
          notes: validatedSet.notes || null,
          group_id: (validatedSet as any).group_id || null,
          group_type: (validatedSet as any).group_type || 'straight_set',
          group_order: (validatedSet as any).group_order !== undefined ? (validatedSet as any).group_order : exIdx
        }
      })
    )

    console.log(`[WorkoutService] Client-side saving session log: ${validatedLog.id} with ${allSets.length} sets...`)

    // Idempotency check: check if log already exists
    const { data: existingLog, error: checkError } = await supabase
      .from('workout_logs')
      .select('id')
      .eq('id', validatedLog.id)
      .maybeSingle()

    if (checkError) {
      console.error('[WorkoutService] Error checking log existence:', checkError)
      throw checkError
    }

    const logId = validatedLog.id!

    if (!existingLog) {
      // 1. Insert Workout Log
      const { error: logInsertError } = await supabase
        .from('workout_logs')
        .insert({
          id: logId,
          user_id: validatedLog.user_id,
          workout_id: validatedLog.workout_id || null,
          duration_seconds: validatedLog.duration_seconds || 0,
          actual_rest_seconds: validatedLog.actual_rest_seconds || 0,
          recommended_rest_seconds: validatedLog.recommended_rest_seconds || 0,
          started_at: new Date(Date.now() - (validatedLog.duration_seconds || 0) * 1000).toISOString(),
          ended_at: new Date().toISOString()
        })

      if (logInsertError) {
        console.error('[WorkoutService] Error inserting workout log:', logInsertError)
        throw logInsertError
      }

      // 2. Insert Set Logs in bulk
      const dbSets = allSets.map(set => ({
        workout_log_id: logId,
        exercise_id: set.exercise_id,
        set_number: set.set_number,
        weight: set.weight,
        reps: set.reps,
        rpe: set.rpe,
        rir: set.rir,
        set_type: set.set_type,
        is_pr: set.is_pr,
        is_completed: true,
        notes: set.notes,
        group_id: set.group_id,
        group_type: set.group_type,
        group_order: set.group_order
      }))

      if (dbSets.length > 0) {
        const { error: setsInsertError } = await supabase
          .from('set_logs')
          .insert(dbSets)

        if (setsInsertError) {
          console.error('[WorkoutService] Error inserting set logs:', setsInsertError)
          throw setsInsertError
        }
      }
    }

    // Compute total volume in JS for completed sets
    const totalVolume = allSets.reduce((acc, set) => acc + (Number(set.weight) * Number(set.reps) || 0), 0)

    // Update the workout log with the computed total volume and notes
    const { error: updateError } = await supabase
      .from('workout_logs')
      .update({ 
        total_volume: totalVolume,
        notes: validatedLog.notes || null
      })
      .eq('id', logId)

    if (updateError) {
      console.error('[WorkoutService] Error updating total volume and notes for log:', updateError)
    }

    return {
      ...validatedLog,
      total_volume: totalVolume,
      id: logId
    }
  }

  static async getExerciseHistory(supabase: SupabaseClient, userId: string, exerciseId: string, limit = 5) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        *,
        workout_logs!inner(started_at, user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('exercise_id', exerciseId)
      .order('created_at', { ascending: false })
      .limit(limit * 5) // Approximate sets

    if (error) throw error
    return data
  }

  static async getPersonalBest(supabase: SupabaseClient, userId: string, exerciseId: string) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        weight, reps,
        workout_logs!inner(user_id)
      `)
      .eq('exercise_id', exerciseId)
      .eq('workout_logs.user_id', userId)
      .eq('is_pr', true)
      .order('weight', { ascending: false })
      .limit(1)
      .maybeSingle()

    if (error) throw error
    return data
  }

  static async getMostLoggedExercise(supabase: SupabaseClient, userId: string) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        exercise_id,
        exercises!inner(name),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)

    if (error || !data || data.length === 0) return null

    const counts: Record<string, { count: number, name: string }> = {}
    data.forEach((log: any) => {
      const id = log.exercise_id
      if (!counts[id]) counts[id] = { count: 0, name: log.exercises?.name || 'Unknown' }
      counts[id].count++
    })

    const mostLogged = Object.entries(counts).sort((a, b) => b[1].count - a[1].count)[0]
    return mostLogged ? { id: mostLogged[0], name: mostLogged[1].name } : null
  }

  static async getMostTrainedMuscleGroup(supabase: SupabaseClient, userId: string): Promise<string> {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        exercises!inner(primary_muscle),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)

    if (error || !data || data.length === 0) return 'N/A'

    const counts: Record<string, number> = {}
    data.forEach((log: any) => {
      const muscle = log.exercises?.primary_muscle
      if (muscle) {
        counts[muscle] = (counts[muscle] || 0) + 1
      }
    })

    const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
    return sorted[0]?.[0] || 'N/A'
  }

  static async getConsistencyScore(supabase: SupabaseClient, userId: string, days = 30): Promise<number> {
    const adminClient = await createAdminClient()
    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    startDate.setHours(0, 0, 0, 0)

    // 1. Get completed workouts in period
    const { data: logs } = await adminClient
      .from('workout_logs')
      .select('started_at')
      .eq('user_id', userId)
      .gte('started_at', startDate.toISOString())

    if (!logs) return 0

    const completedDays = new Set(logs.map(l => new Date(l.started_at).toDateString())).size
    
    // 2. Estimate expected workouts (Assuming 4 workouts per week as baseline if no plan)
    const weeks = days / 7
    const expectedWorkouts = Math.round(weeks * 4)

    return Math.min(100, Math.round((completedDays / expectedWorkouts) * 100))
  }

  static async getWorkoutStreak(supabase: SupabaseClient, userId: string): Promise<number> {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('workout_logs')
      .select('started_at')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })

    if (error || !data || data.length === 0) return 0

    const dates = data.map(log => new Date(log.started_at).toDateString())
    const uniqueDates = Array.from(new Set(dates))
    
    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const lastWorkoutDate = new Date(uniqueDates[0])
    lastWorkoutDate.setHours(0, 0, 0, 0)

    // If last workout was not today or yesterday, streak is broken
    if (lastWorkoutDate.getTime() !== today.getTime() && lastWorkoutDate.getTime() !== yesterday.getTime()) {
      return 0
    }

    for (let i = 0; i < uniqueDates.length; i++) {
      const d = new Date(uniqueDates[i])
      d.setHours(0, 0, 0, 0)
      
      const expected = new Date(lastWorkoutDate)
      expected.setDate(expected.getDate() - i)
      expected.setHours(0, 0, 0, 0)

      if (d.getTime() === expected.getTime()) {
        streak++
      } else {
        break
      }
    }
    return streak
  }

  static async getRecentPRs(supabase: SupabaseClient, userId: string, limit = 3) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        weight,
        reps,
        created_at,
        exercise_id,
        exercises (name),
        workout_logs!inner(user_id)
      `)
      .eq('is_pr', true)
      .eq('workout_logs.user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error) return []
    return data
  }

  static async logHydration(supabase: SupabaseClient, userId: string, amountMl: number) {
    const { error } = await supabase
      .from('hydration_logs')
      .insert({
        user_id: userId,
        amount_ml: amountMl,
        logged_at: new Date().toISOString()
      })
    
    if (error) throw error
  }

  static async logSupplement(supabase: SupabaseClient, userId: string, type: string, amount: number) {
    const { error } = await supabase
      .from('supplement_logs')
      .insert({
        user_id: userId,
        type,
        amount,
        logged_at: new Date().toISOString()
      })
    
    if (error) throw error
  }

  static async getHydrationToday(supabase: SupabaseClient, userId: string): Promise<number> {
    const adminClient = await createAdminClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data, error } = await adminClient
      .from('hydration_logs')
      .select('amount_ml')
      .eq('user_id', userId)
      .gte('logged_at', today.toISOString())

    if (error || !data) return 0
    return data.reduce((acc, log) => acc + log.amount_ml, 0)
  }

  static async getSupplementLoggedToday(supabase: SupabaseClient, userId: string, type: string): Promise<boolean> {
    const adminClient = await createAdminClient()
    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data, error } = await adminClient
      .from('supplement_logs')
      .select('id')
      .eq('user_id', userId)
      .eq('type', type)
      .gte('logged_at', today.toISOString())
      .limit(1)

    if (error || !data || data.length === 0) return false
    return true
  }

  static async getBodyweightTrend(supabase: SupabaseClient, userId: string) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('bodyweight_logs')
      .select('weight, logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })
      .limit(2)

    if (error || !data || data.length < 2) return { current: data?.[0]?.weight || 0, change: 0 }

    const current = data[0].weight
    const previous = data[1].weight
    return {
      current,
      change: current - previous
    }
  }

  static async getNextWorkout(supabase: SupabaseClient, userId: string, preferredSplit: string | null) {
    const adminClient = await createAdminClient()
    // 1. Get last completed workout
    const { data: lastLog, error } = await adminClient
      .from('workout_logs')
      .select('workout_id, workouts(name, split_day)')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })
      .limit(1)
      .maybeSingle()

    let workout: any = null

    if (error || !lastLog || !lastLog.workouts) {
      // Get first workout in split
      const { data: firstWorkout } = await adminClient
        .from('workouts')
        .select(`
          id,
          name, 
          split_day,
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
        .limit(1)
        .maybeSingle()
      
      workout = firstWorkout
    } else {
      // Determine next in sequence
      const { data: allWorkouts } = await adminClient
        .from('workouts')
        .select(`
          id,
          name, 
          split_day,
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

      if (allWorkouts && allWorkouts.length > 0) {
        const lastLogName = (lastLog.workouts as any)?.name
        const lastIdx = allWorkouts.findIndex(w => w.name === lastLogName)
        const nextIdx = (lastIdx + 1) % allWorkouts.length
        workout = allWorkouts[nextIdx]
      }
    }

    if (!workout) return { name: 'First Session', split_day: preferredSplit || 'Custom', exercises: [] }
    
    return {
      ...workout,
      exercises: (workout.workout_exercises || [])
        .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
        .map((we: any) => {
          const joinedEx = we.exercises || we.exercise
          const exData = Array.isArray(joinedEx) ? joinedEx[0] : joinedEx
          return {
            id: we.exercise_id,
            instanceId: we.id,
            name: exData?.name || 'Protocol Pattern',
            primary_muscle: exData?.primary_muscle || 'Optimized',
            category: exData?.category || 'isolation',
            difficulty_level: exData?.difficulty_level || 1,
            exercise_type: (exData as any)?.exercise_type || (exData?.name?.toLowerCase().includes('barbell') ? 'barbell' : 'machine'),
            sets: we.default_sets,
            reps: we.default_reps,
            group_id: we.group_id,
            group_type: we.group_type,
            group_order: we.group_order
          }
        })
    }
  }

  static async getVolumeData(supabase: SupabaseClient, userId: string, limit = 20) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('workout_logs')
      .select(`
        id,
        started_at,
        set_logs (weight, reps)
      `)
      .eq('user_id', userId)
      .order('started_at', { ascending: true })
      .limit(limit)

    if (error) return []
    
    return data.map(log => ({
      date: new Date(log.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      volume: log.set_logs.reduce((acc, set) => acc + (set.weight * set.reps), 0)
    }))
  }

  static async getStrengthData(supabase: SupabaseClient, userId: string, exerciseName: string, limit = 20) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        weight,
        created_at,
        exercises!inner(name),
        workout_logs!inner(user_id)
      `)
      .eq('exercises.name', exerciseName)
      .eq('workout_logs.user_id', userId)
      .order('created_at', { ascending: true })
      .limit(limit)

    if (error) {
      console.error('Error fetching strength data:', error)
      return []
    }

    // Get max weight per day
    const groupedByDate: Record<string, number> = {}
    data.forEach(log => {
      const date = new Date(log.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
      groupedByDate[date] = Math.max(groupedByDate[date] || 0, log.weight)
    })

    return Object.entries(groupedByDate).map(([date, weight]) => ({ date, weight }))
  }

  static async getBodyweightHistory(supabase: SupabaseClient, userId: string, limit = 20) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('bodyweight_logs')
      .select('weight, logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: true })
      .limit(limit)

    if (error) return []
    return data.map(log => ({
      date: new Date(log.logged_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      weight: log.weight
    }))
  }

  static async getExerciseStats(supabase: SupabaseClient, userId: string, exerciseId: string) {
    const adminClient = await createAdminClient()
    const { data: sets, error } = await adminClient
      .from('set_logs')
      .select(`
        weight,
        reps,
        is_pr,
        workout_logs!inner(user_id)
      `)
      .eq('exercise_id', exerciseId)
      .eq('workout_logs.user_id', userId)
      .order('weight', { ascending: false })

    if (error || !sets || sets.length === 0) return null

    const pr = sets.find(s => s.is_pr) || sets[0]
    // Brzycki formula for e1RM: weight * (36 / (37 - reps))
    const e1RM = sets.reduce((max, s) => {
      const currentE1RM = s.weight * (36 / (37 - s.reps))
      return Math.max(max, currentE1RM)
    }, 0)

    return {
      bestWeight: pr.weight,
      bestReps: pr.reps,
      e1RM: Math.round(e1RM * 10) / 10
    }
  }

  static async getPreviousPerformance(supabase: SupabaseClient, userId: string, exerciseId: string) {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        weight,
        reps,
        workout_logs!inner(started_at, user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('exercise_id', exerciseId)
      .order('created_at', { ascending: false })
      .limit(10) // Get last 10 sets (usually 2-3 sessions)

    if (error || !data) return null
    return data
  }

  static async saveAIRecommendation(supabase: SupabaseClient, userId: string, workoutLogId: string, recommendation: any) {
    const adminClient = await createAdminClient()
    const { error } = await adminClient
      .from('ai_recommendations')
      .insert({
        user_id: userId,
        workout_log_id: workoutLogId,
        recommendation_json: recommendation
      })
    
    if (error) console.error('Error saving AI recommendation:', error)
  }

  static async getWeeklyMuscleVolume(supabase: SupabaseClient, userId: string): Promise<Record<string, number>> {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('v_weekly_muscle_volume')
      .select('primary_muscle, volume_last_7_days')
      .eq('user_id', userId)
    if (error || !data) return {}
    const result: Record<string, number> = {}
    data.forEach((row: any) => {
      result[row.primary_muscle] = Number(row.volume_last_7_days) || 0
    })
    return result
  }

  static async getWeeklyVolumeTargets(supabase: SupabaseClient, userId: string): Promise<Record<string, number>> {
    // Fetch experience level and goal to personalize targets
    let experienceLevel = 'intermediate'
    let goal = 'hypertrophy'
    try {
      const { data } = await supabase
        .from('users')
        .select('experience_level, goal')
        .eq('id', userId)
        .maybeSingle()
      if (data) {
        experienceLevel = data.experience_level || 'intermediate'
        goal = data.goal || 'hypertrophy'
      }
    } catch (e) {
      console.warn('[WorkoutService] Failed to fetch user experience level for volume targets, using defaults:', e)
    }

    // Base volume targets (sets per week) for intermediate hypertrophy
    const baseTargets: Record<string, number> = {
      'Chest': 12,
      'Back': 12,
      'Quads': 10,
      'Hamstrings': 10,
      'Shoulders': 10,
      'Biceps': 8,
      'Triceps': 8,
      'Calves': 6
    }

    // Scale based on experience level
    let scale = 1.0
    if (experienceLevel === 'beginner') scale = 0.8
    else if (experienceLevel === 'advanced') scale = 1.2
    else if (experienceLevel === 'elite') scale = 1.4

    // Adjust based on goal
    if (goal === 'strength') {
      // Lower volume, higher intensity/load focuses
      scale *= 0.9
    } else if (goal === 'endurance') {
      scale *= 1.1
    }

    const scaledTargets: Record<string, number> = {}
    Object.entries(baseTargets).forEach(([muscle, target]) => {
      scaledTargets[muscle] = Math.round(target * scale)
    })

    return scaledTargets
  }

  static async getWorkoutStreakData(supabase: SupabaseClient, userId: string): Promise<{ currentStreak: number; longestStreak: number }> {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('workout_logs')
      .select('started_at')
      .eq('user_id', userId)
      .order('started_at', { ascending: false })

    if (error || !data || data.length === 0) {
      return { currentStreak: 0, longestStreak: 0 }
    }

    const dates = data.map(log => new Date(log.started_at).toDateString())
    const uniqueDates = Array.from(new Set(dates))

    let currentStreak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const lastWorkoutDate = new Date(uniqueDates[0])
    lastWorkoutDate.setHours(0, 0, 0, 0)

    if (lastWorkoutDate.getTime() === today.getTime() || lastWorkoutDate.getTime() === yesterday.getTime()) {
      for (let i = 0; i < uniqueDates.length; i++) {
        const d = new Date(uniqueDates[i])
        d.setHours(0, 0, 0, 0)
        
        const expected = new Date(lastWorkoutDate)
        expected.setDate(expected.getDate() - i)
        expected.setHours(0, 0, 0, 0)

        if (d.getTime() === expected.getTime()) {
          currentStreak++
        } else {
          break
        }
      }
    }

    let longestStreak = 0
    let tempStreak = 0
    let prevDate: Date | null = null

    const sortedDates = uniqueDates.map(d => new Date(d)).sort((a, b) => a.getTime() - b.getTime())

    for (const d of sortedDates) {
      d.setHours(0, 0, 0, 0)
      if (!prevDate) {
        tempStreak = 1
      } else {
        const diffTime = d.getTime() - prevDate.getTime()
        const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24))
        if (diffDays === 1) {
          tempStreak++
        } else if (diffDays > 1) {
          longestStreak = Math.max(longestStreak, tempStreak)
          tempStreak = 1
        }
      }
      prevDate = d
    }
    longestStreak = Math.max(longestStreak, tempStreak)

    return { currentStreak, longestStreak }
  }

  static async getExerciseLastNote(supabase: SupabaseClient, userId: string, exerciseId: string): Promise<string | null> {
    const adminClient = await createAdminClient()
    const { data, error } = await adminClient
      .from('set_logs')
      .select('notes, workout_logs!inner(user_id, started_at)')
      .eq('exercise_id', exerciseId)
      .eq('workout_logs.user_id', userId)
      .not('notes', 'is', null)
      .order('workout_logs.started_at', { ascending: false })
      .limit(1)
      .maybeSingle()
    if (error || !data) return null
    return (data as any).notes
  }

  static async assignDefaultTemplate(
    supabase: SupabaseClient,
    userId: string,
    experienceLevel: string | null,
    preferredSplit: string | null
  ) {
    if (!preferredSplit || preferredSplit === 'Custom') return;

    // Check if the user already has workouts to prevent duplicate generation
    const { data: existingWorkouts, error: checkError } = await supabase
      .from('workouts')
      .select('id')
      .eq('user_id', userId)
      .limit(1);

    if (checkError) {
      console.error('[WorkoutService] Error checking existing workouts:', checkError);
    }

    if (existingWorkouts && existingWorkouts.length > 0) {
      console.log(`[WorkoutService] User ${userId} already has workouts. Skipping template assignment.`);
      return;
    }

    // 1. Format split and level
    const split = preferredSplit as SplitType;
    const level = (experienceLevel 
      ? (experienceLevel.charAt(0).toUpperCase() + experienceLevel.slice(1).toLowerCase()) 
      : 'Beginner') as ExperienceLevel;

    // Get the template generator
    const templateFn = WORKOUT_TEMPLATES[split];
    if (!templateFn) {
      console.warn(`[WorkoutService] No template found for split: ${split}`);
      return;
    }
    const template = templateFn(level);

    // 2. Fetch all exercises from DB to get their UUIDs
    const { data: dbExercises, error: exercisesError } = await supabase
      .from('exercises')
      .select('id, name, primary_muscle, category, difficulty_level')

    if (exercisesError || !dbExercises || dbExercises.length === 0) {
      console.error('[WorkoutService] Failed to load exercises for template mapping:', exercisesError || '0 exercises returned from DB. Check SELECT RLS policies on exercises table.');
      throw new Error('Exercise library is uninitialized or inaccessible due to database RLS policies. Please ensure RLS SELECT policy is created.');
    }

    const normalized = (name: string) => {
      return name.toLowerCase()
        .replace(/^(barbell|dumbbell|cable|machine|ez bar|seated|standing|flat|incline|decline|single arm|rope|bar)\s+/gi, '')
        .replace(/\s+(barbell|dumbbell|cable|machine|ez bar|seated|standing|flat|incline|decline|single arm|rope|bar)$/gi, '')
        .trim();
    }

    const findExerciseMatch = (
      teName: string,
      exercisesList: { id: string; name: string; primary_muscle?: string; category?: string; difficulty_level?: number; exercise_type?: string }[]
    ) => {
      let match = exercisesList.find(ex => ex.name.toLowerCase() === teName.toLowerCase());
      if (match) return match;

      const normTe = normalized(teName);
      match = exercisesList.find(ex => normalized(ex.name) === normTe);
      if (match) return match;

      match = exercisesList.find(ex => ex.name.toLowerCase().includes(normTe) || normTe.includes(ex.name.toLowerCase()));
      if (match) return match;

      return null;
    }

    // 3. Insert each day of the template
    for (const day of template.days) {
      // Create workout header
      const { data: workout, error: workoutError } = await supabase
        .from('workouts')
        .insert({
          user_id: userId,
          name: day.name,
          split_day: split
        })
        .select()
        .single();

      if (workoutError || !workout) {
        console.error(`[WorkoutService] Failed to create workout day ${day.name}:`, workoutError);
        continue;
      }

      // Map and insert exercises
      const workoutExercises = day.exercises.map((te, index) => {
        const realEx = findExerciseMatch(te.name, dbExercises);
        return {
          workout_id: workout.id,
          exercise_id: realEx ? realEx.id : null,
          order: index,
          default_sets: te.sets,
          default_reps: te.reps,
          group_type: 'straight_set',
          group_order: index
        };
      }).filter(we => we.exercise_id !== null); // Only insert exercises that matched

      if (workoutExercises.length > 0) {
        const { error: insertError } = await supabase
          .from('workout_exercises')
          .insert(workoutExercises);

        if (insertError) {
          console.error(`[WorkoutService] Failed to insert exercises for day ${day.name}:`, insertError);
        }
      }
    }
  }
}
