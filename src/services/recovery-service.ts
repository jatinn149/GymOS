import { RecoveryMetrics, WorkoutLog, Exercise, RecoveryMetricsSchema } from '@/types/schemas'
import { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/utils/supabase/admin'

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
    const adminClient = await createAdminClient()
    const { data: recentLogs } = await adminClient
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
    let fatigue = 20 // Base fatigue
    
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
    const adminClient = await createAdminClient()
    const today = new Date().toISOString().split('T')[0]
    
    const { data } = await adminClient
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
    const { data: recentLogs } = await adminClient
      .from('workout_logs')
      .select('*')
      .eq('user_id', userId)
      .gte('started_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())

    return this.calculateReadiness(recentLogs || [], [], 0)
  }
}
