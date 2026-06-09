import { SetLog, WorkoutLog, WorkoutLogSchema, SetLogSchema } from '@/types/schemas'
import { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/utils/supabase/admin'

export class WorkoutService {
  static async saveWorkoutSession(
    supabase: SupabaseClient,
    workoutLog: Partial<WorkoutLog>,
    exerciseLogs: { exercise_id: string; sets: SetLog[] }[]
  ) {
    // 1. Validate data
    const validatedLog = WorkoutLogSchema.parse(workoutLog)
    
    // 2. Insert Workout Log
    const { data: logData, error: logError } = await supabase
      .from('workout_logs')
      .insert(validatedLog)
      .select()
      .single()

    if (logError) throw logError

    // 3. Prepare and Insert Set Logs
    const allSets = exerciseLogs.flatMap((ex) => 
      ex.sets.map((set) => ({
        ...set,
        workout_log_id: logData.id,
        // Validate each set
        ...SetLogSchema.parse(set)
      }))
    )

    const { error: setsError } = await supabase
      .from('set_logs')
      .insert(allSets)

    if (setsError) throw setsError

    return logData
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
            exercise_id,
            exercises (name)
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
            exercise_id,
            exercises (name)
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
      exercises: workout.workout_exercises.map((we: any) => ({
        id: we.exercise_id,
        name: we.exercises?.name || 'Unknown Exercise'
      }))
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
}
