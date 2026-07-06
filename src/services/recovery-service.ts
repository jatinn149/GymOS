import { RecoveryMetrics, WorkoutLog, Exercise, RecoveryMetricsSchema } from '@/types/schemas'
import { SupabaseClient } from '@supabase/supabase-js'

export class RecoveryService {
  static RECOVERY_WINDOWS: Record<string, number> = {
    'Biceps': 24,
    'Triceps': 36,
    'Shoulders': 36,
    'Chest': 48,
    'Back': 48,
    'Quads': 72,
    'Hamstrings': 72,
    'Calves': 24,
    'Core': 24,
    'Glutes': 48
  }

  static async getMuscleRecovery(supabase: SupabaseClient, userId: string) {
    // Verify authenticated user
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data: recentLogs } = await supabase
      .from('set_logs')
      .select(`
        weight, reps, rpe, created_at,
        exercises!inner(primary_muscle),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()) // Last 7 days

    const muscles: Record<string, { volume: number, lastTrained: Date, avgRPE: number, count: number }> = {}
    const defaultMuscles = Object.keys(this.RECOVERY_WINDOWS)

    defaultMuscles.forEach(m => {
       muscles[m] = { volume: 0, lastTrained: new Date(0), avgRPE: 0, count: 0 }
    })

    if (recentLogs) {
      recentLogs.forEach((log: any) => {
        const muscle = log.exercises?.primary_muscle
        if (!muscle || !muscles[muscle]) return
        
        muscles[muscle].volume += (log.weight * log.reps)
        muscles[muscle].count++
        muscles[muscle].avgRPE += (log.rpe || 7) // Default RPE 7
        
        const logDate = new Date(log.created_at)
        if (logDate > muscles[muscle].lastTrained) {
           muscles[muscle].lastTrained = logDate
        }
      })
    }

    const heatmap: Record<string, { status: 'Recovered' | 'Partially Recovered' | 'Fatigued', percentage: number }> = {}
    const now = new Date()

    for (const [muscle, data] of Object.entries(muscles)) {
       const hoursSinceTrained = (now.getTime() - data.lastTrained.getTime()) / (1000 * 60 * 60)
       const baseWindow = this.RECOVERY_WINDOWS[muscle] || 48
       
       // Adjust window based on Intensity (RPE)
       const avgRPE = data.count > 0 ? data.avgRPE / data.count : 7
       const intensityMultiplier = avgRPE > 8 ? 1.5 : avgRPE > 6 ? 1.0 : 0.8
       const adjustedWindow = baseWindow * intensityMultiplier

       if (data.count === 0 || hoursSinceTrained > adjustedWindow) {
          heatmap[muscle] = { status: 'Recovered', percentage: 100 }
       } else {
          const recoveryProgress = (hoursSinceTrained / adjustedWindow) * 100
          heatmap[muscle] = { 
            status: recoveryProgress > 80 ? 'Recovered' : recoveryProgress > 40 ? 'Partially Recovered' : 'Fatigued', 
            percentage: Math.round(recoveryProgress) 
          }
       }
    }

    return heatmap
  }

  /**
   * Calculates a readiness score (1-100) based on recent training volume and frequency.
   */
  static calculateReadiness(
    recentWorkouts: WorkoutLog[],
    allExercises: Exercise[],
    skippedWorkoutsCount: number
  ): RecoveryMetrics {
    let fatigue = recentWorkouts.length > 0 ? 20 : 0 // Base fatigue only active if recently trained
    
    // 1. Impact from recent workouts (last 7 days)
    recentWorkouts.forEach(workout => {
      // Simple logic: Each workout adds fatigue
      fatigue += 15
    })

    // 2. Impact of skips (reduces fatigue but also readiness for high intensity)
    fatigue -= skippedWorkoutsCount * 5

    const readiness = Math.max(1, Math.min(100, 100 - fatigue))
    const recovery = Math.min(100, readiness + 10) // Recovery is slightly higher than readiness usually

    return {
      readiness_score: Math.round(readiness),
      recovery_score: Math.round(recovery),
      fatigue_level: Math.round(fatigue),
      recommendation: this.getRecommendation(readiness)
    }
  }

  private static getRecommendation(readiness: number): string {
    if (readiness > 80) return "Optimal state. Focus on PRs today."
    if (readiness > 60) return "Balanced state. Standard training recommended."
    if (readiness > 40) return "Fatigue detected. Consider moderate intensity."
    return "Recovery critical. Suggest rest or deload."
  }

  static async getReadinessScore(supabase: SupabaseClient, userId: string): Promise<RecoveryMetrics> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const today = new Date().toISOString().split('T')[0]
    
    const { data } = await supabase
      .from('recovery_metrics')
      .select('*')
      .eq('user_id', userId)
      .eq('date', today)
      .maybeSingle()

    if (data) {
      return {
        readiness_score: data.readiness_score,
        recovery_score: data.recovery_score,
        fatigue_level: 100 - data.readiness_score,
        recommendation: this.getRecommendation(data.readiness_score)
      }
    }

    // Calculate baseline if no entry today
    const { data: recentLogs } = await supabase
      .from('workout_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

    return this.calculateReadiness(recentLogs || [], [], 0)
  }

  static async getCreatineStreak(supabase: SupabaseClient, userId: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data } = await supabase
      .from('supplement_logs')
      .select('logged_at')
      .eq('user_id', userId)
      .eq('type', 'creatine')
      .order('logged_at', { ascending: false })

    if (!data || data.length === 0) return 0

    const dates = data.map(log => new Date(log.logged_at).toDateString())
    const uniqueDates = Array.from(new Set(dates))
    
    let streak = 0
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    const yesterday = new Date(today)
    yesterday.setDate(yesterday.getDate() - 1)

    const lastLoggedDate = new Date(uniqueDates[0])
    lastLoggedDate.setHours(0, 0, 0, 0)

    if (lastLoggedDate.getTime() !== today.getTime() && lastLoggedDate.getTime() !== yesterday.getTime()) {
      return 0
    }

    for (let i = 0; i < uniqueDates.length; i++) {
      const d = new Date(uniqueDates[i])
      d.setHours(0, 0, 0, 0)
      const expected = new Date(lastLoggedDate)
      expected.setDate(expected.getDate() - i)
      expected.setHours(0, 0, 0, 0)

      if (d.getTime() === expected.getTime()) streak++
      else break
    }
    return streak
  }

  static async getProteinToday(supabase: SupabaseClient, userId: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data } = await supabase
      .from('protein_logs')
      .select('amount')
      .eq('user_id', userId)
      .gte('logged_at', today.toISOString())

    if (!data) return 0
    return data.reduce((acc, log) => acc + log.amount, 0)
  }

  static async getHydrationToday(supabase: SupabaseClient, userId: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const { data } = await supabase
      .from('hydration_logs')
      .select('amount_ml')
      .eq('user_id', userId)
      .gte('logged_at', today.toISOString())

    if (!data) return 0
    return data.reduce((acc, log) => acc + log.amount_ml, 0)
  }

  static calculateProteinGoal(weight: number, multiplier: number = 1.8): number {
    return Math.round(weight * multiplier)
  }

  static calculateHydrationGoal(weight: number, multiplier: number = 35, trainingLoad: 'low' | 'medium' | 'high' = 'medium', aggressiveness: 'conservative' | 'balanced' | 'aggressive' = 'balanced', manualTarget?: number | null): number {
    // Priority 1: Manual User Override from Settings
    if (manualTarget && manualTarget > 0) return manualTarget

    // Priority 2: Dynamic Formula
    let base = weight * multiplier
    
    // Training Load Bonus
    if (trainingLoad === 'high') base += 1000
    else if (trainingLoad === 'medium') base += 500

    // Aggressiveness Bonus
    if (aggressiveness === 'aggressive') base += 500
    else if (aggressiveness === 'conservative') base -= 300

    return Math.round(base)
  }

  static calculateRecoveryAdherenceScore(proteinPct: number, hydrationPercent: number, creatineLogged: boolean): number {
    const proteinScore = Math.min(1, proteinPct / 100) * 40
    const hydrationScore = Math.min(1, hydrationPercent / 100) * 40
    const creatineScore = creatineLogged ? 20 : 0
    
    return Math.round(proteinScore + hydrationScore + creatineScore)
  }

  static async getLatestRecoveryInsight(supabase: SupabaseClient, userId: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data } = await supabase
      .from('recovery_insights')
      .select('*')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .maybeSingle()
    
    return data
  }

  static async getCreatineConsistency(supabase: SupabaseClient, userId: string, days = 30): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - days)
    
    const { data } = await supabase
      .from('supplement_logs')
      .select('logged_at')
      .eq('user_id', userId)
      .eq('type', 'creatine')
      .gte('logged_at', startDate.toISOString())

    if (!data) return 0
    const uniqueDates = new Set(data.map(l => new Date(l.logged_at).toDateString()))
    return uniqueDates.size
  }

  static async getWeeklyAverageProtein(supabase: SupabaseClient, userId: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const { data } = await supabase
      .from('protein_logs')
      .select('amount')
      .eq('user_id', userId)
      .gte('logged_at', sevenDaysAgo.toISOString())

    if (!data || data.length === 0) return 0
    const total = data.reduce((acc, log) => acc + log.amount, 0)
    return Math.round(total / 7)
  }

  static async getWeeklyAverageHydration(supabase: SupabaseClient, userId: string): Promise<number> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const sevenDaysAgo = new Date()
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

    const { data } = await supabase
      .from('hydration_logs')
      .select('amount_ml')
      .eq('user_id', userId)
      .gte('logged_at', sevenDaysAgo.toISOString())

    if (!data || data.length === 0) return 0
    const total = data.reduce((acc, log) => acc + log.amount_ml, 0)
    return Math.round(total / 7)
  }

  static async getRecoveryTrend(supabase: SupabaseClient, userId: string, weeks = 3) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const startDate = new Date()
    startDate.setDate(startDate.getDate() - (weeks * 7))

    const { data } = await supabase
      .from('recovery_metrics')
      .select('readiness_score, date')
      .eq('user_id', userId)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: true })

    return data || []
  }

  static async saveRecoveryInsight(supabase: SupabaseClient, userId: string, insightText: string) {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const today = new Date().toISOString().split('T')[0]
    
    const { error } = await supabase
      .from('recovery_insights')
      .upsert({
        user_id: userId,
        insight_text: insightText,
        date: today
      }, { onConflict: 'user_id, date' })
    
    if (error) console.error('Error saving recovery insight:', error)
  }
}
