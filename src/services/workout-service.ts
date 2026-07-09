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
          is_completed: validatedSet.is_completed || false,
          is_skipped: validatedSet.is_skipped || false,
          skip_reason: validatedSet.skip_reason || null,
          notes: validatedSet.notes || null,
          group_id: (validatedSet as any).group_id || null,
          group_type: (validatedSet as any).group_type || 'straight_set',
          group_order: (validatedSet as any).group_order !== undefined ? (validatedSet as any).group_order : exIdx
        }
      })
    )

    console.log(`[WorkoutService] Client-side saving session log: ${validatedLog.id} with ${allSets.length} sets...`)

    const logId = validatedLog.id!

    // Execute atomic, transactional save function in PostgreSQL database
    const { error: saveError } = await supabase.rpc('save_workout_session_atomic', {
      p_log_id: logId,
      p_user_id: validatedLog.user_id,
      p_workout_id: validatedLog.workout_id || null,
      p_duration_seconds: validatedLog.duration_seconds || 0,
      p_actual_rest_seconds: validatedLog.actual_rest_seconds || 0,
      p_recommended_rest_seconds: validatedLog.recommended_rest_seconds || 0,
      p_notes: validatedLog.notes || null,
      p_sets: allSets
    })

    if (saveError) {
      console.error('[WorkoutService] Error in save_workout_session_atomic RPC:', saveError)
      throw saveError
    }

    const totalVolume = allSets
      .filter(set => set.is_completed && !set.is_skipped)
      .reduce((acc, set) => acc + (Number(set.weight) * Number(set.reps) || 0), 0)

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
      .eq('is_completed', true)
      .eq('is_skipped', false)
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
    
    // 1. Get all workouts of the user ordered by created_at ascending (which matches visual order)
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

    let workout: any = null

    if (allWorkouts && allWorkouts.length > 0) {
      // 2. Fetch history (recent logs, up to 15) to find the most recent log matching an active workout
      const { data: recentLogs } = await adminClient
        .from('workout_logs')
        .select('workout_id, workouts(name)')
        .eq('user_id', userId)
        .order('started_at', { ascending: false })
        .limit(15)

      let lastIdx = -1

      if (recentLogs && recentLogs.length > 0) {
        for (const log of recentLogs) {
          let idx = allWorkouts.findIndex(w => w.id === log.workout_id)
          if (idx === -1) {
            const logName = (log.workouts as any)?.name
            if (logName) {
              idx = allWorkouts.findIndex(w => w.name.toLowerCase() === logName.toLowerCase())
            }
          }
          if (idx !== -1) {
            lastIdx = idx
            break
          }
        }
      }

      const nextIdx = lastIdx !== -1 ? (lastIdx + 1) % allWorkouts.length : 0
      workout = allWorkouts[nextIdx]

      // If no matching history, check for starting_workout_id fallback in user profile
      if (lastIdx === -1) {
        const { data: userProfile } = await adminClient
          .from('users')
          .select('tracking_preferences')
          .eq('id', userId)
          .maybeSingle()

        const startingWorkoutId = (userProfile?.tracking_preferences as any)?.starting_workout_id
        if (startingWorkoutId) {
          const startIdx = allWorkouts.findIndex(w => w.id === startingWorkoutId)
          if (startIdx !== -1) {
            workout = allWorkouts[startIdx]
          }
        }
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
      .eq('is_completed', true)
      .eq('is_skipped', false)
      .order('weight', { ascending: false })

    if (error || !sets || sets.length === 0) return null

    const pr = sets.find(s => s.is_pr) || sets[0]
    // Epley formula for e1RM: weight * (1 + reps / 30.0)
    const e1RM = sets.reduce((max, s) => {
      const currentE1RM = s.weight * (1 + s.reps / 30.0)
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
    
    // 1. Get the most recent workout log ID that contains this exercise
    const { data: recentLogs, error: logError } = await adminClient
      .from('set_logs')
      .select(`
        workout_log_id,
        workout_logs!inner(started_at, user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('is_completed', true)
      .eq('is_skipped', false)
      .order('created_at', { ascending: false })
      .limit(1)

    if (logError || !recentLogs || recentLogs.length === 0) return null
    const latestLogId = recentLogs[0].workout_log_id

    // 2. Fetch all sets for this exercise from that specific session, sorted by set_number ascending
    const { data: sets, error: setsError } = await adminClient
      .from('set_logs')
      .select('weight, reps, set_number, set_type')
      .eq('workout_log_id', latestLogId)
      .eq('exercise_id', exerciseId)
      .eq('is_completed', true)
      .eq('is_skipped', false)
      .order('set_number', { ascending: true })

    if (setsError || !sets) return null
    return sets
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

  static async getExerciseSessionHistory(supabase: SupabaseClient, userId: string, exerciseId: string, limit = 5) {
    const adminClient = await createAdminClient()
    
    // Fetch last sets for this exercise, ordered by workout date descending
    const { data, error } = await adminClient
      .from('set_logs')
      .select(`
        weight,
        reps,
        set_number,
        workout_log_id,
        workout_logs!inner(id, started_at)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('exercise_id', exerciseId)
      .eq('is_completed', true)
      .eq('is_skipped', false)
      .order('created_at', { ascending: false })
      
    if (error || !data) return []

    // Group by workout_log_id
    const sessionsMap = new Map<string, { started_at: string, sets: { weight: number, reps: number, set_number: number }[] }>()
    for (const row of data) {
      const log = Array.isArray(row.workout_logs) ? row.workout_logs[0] : row.workout_logs
      if (!log) continue
      const logId = log.id || (row as any).workout_log_id
      if (!logId) continue
      
      if (!sessionsMap.has(logId)) {
        sessionsMap.set(logId, {
          started_at: log.started_at,
          sets: []
        })
      }
      sessionsMap.get(logId)!.sets.push({
        weight: Number(row.weight),
        reps: Number(row.reps),
        set_number: Number(row.set_number)
      })
    }

    // Sort sets in each session ascending by set_number
    for (const session of sessionsMap.values()) {
      session.sets.sort((a, b) => a.set_number - b.set_number)
    }

    // Convert map to sorted array by started_at descending
    return Array.from(sessionsMap.values())
      .sort((a, b) => new Date(b.started_at).getTime() - new Date(a.started_at).getTime())
      .slice(0, limit)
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
