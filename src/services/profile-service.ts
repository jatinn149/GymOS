import { SupabaseClient } from '@supabase/supabase-js'
import { RecoveryService } from './recovery-service'
import { WorkoutService } from './workout-service'

export interface AthleteStats {
  totalWorkouts: number
  currentStreak: number
  longestStreak: number
  totalVolume: number
  totalPRs: number
  favoriteExercise: string
  mostTrainedMuscle: string
  avgDuration: number
}

export interface PhysiqueStats {
  currentWeight: number
  weightChange: number
  lastCheckIn: string | null
  trend: 'increasing' | 'decreasing' | 'stable'
  hasData: boolean
}

export interface RecoveryProfile {
  currentScore: number
  avgRecovery: number
  mostFatiguedMuscle: string
  mostRecoveredMuscle: string
  hydrationCompliance: number
  creatineCompliance: number
}

export interface Achievement {
  id: string
  title: string
  description: string
  icon: string
  unlocked: boolean
  date?: string
}

export class ProfileService {
  static async getAthleteStats(supabase: SupabaseClient, userId: string): Promise<AthleteStats> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const [
      { count: workoutCount },
      streakData,
      { data: volumeData },
      { count: prCount },
      favoriteEx,
      weeklyVolume,
      { data: durationData }
    ] = await Promise.all([
      supabase.from('workout_logs').select('*', { count: 'exact', head: true }).eq('user_id', userId),
      WorkoutService.getWorkoutStreakData(supabase, userId),
      supabase.from('workout_logs').select('total_volume').eq('user_id', userId),
      supabase.from('set_logs').select('id', { count: 'exact', head: true }).eq('is_pr', true).eq('workout_logs.user_id', userId),
      WorkoutService.getMostLoggedExercise(supabase, userId),
      WorkoutService.getWeeklyMuscleVolume(supabase, userId),
      supabase.from('workout_logs').select('duration_seconds').eq('user_id', userId).not('duration_seconds', 'is', null)
    ])

    // Re-fetch PR count with join to be sure
    const { count: realPRCount } = await supabase
      .from('set_logs')
      .select('id, workout_logs!inner(user_id)', { count: 'exact', head: true })
      .eq('is_pr', true)
      .eq('workout_logs.user_id', userId)

    const totalVolume = volumeData?.reduce((acc, log) => acc + (Number(log.total_volume) || 0), 0) || 0
    const avgDuration = durationData && durationData.length > 0 
      ? Math.round(durationData.reduce((acc, log) => acc + (log.duration_seconds || 0), 0) / durationData.length / 60)
      : 0

    const mostTrainedMuscle = Object.entries(weeklyVolume).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A'

    return {
      totalWorkouts: workoutCount || 0,
      currentStreak: streakData.currentStreak,
      longestStreak: streakData.longestStreak,
      totalVolume,
      totalPRs: realPRCount || prCount || 0,
      favoriteExercise: favoriteEx?.name || 'N/A',
      mostTrainedMuscle,
      avgDuration
    }
  }

  static async getPhysiqueStats(supabase: SupabaseClient, userId: string): Promise<PhysiqueStats> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data: logs } = await supabase
      .from('bodyweight_logs')
      .select('weight, logged_at')
      .eq('user_id', userId)
      .order('logged_at', { ascending: false })

    if (!logs || logs.length === 0) {
      return { currentWeight: 0, weightChange: 0, lastCheckIn: null, trend: 'stable', hasData: false }
    }

    const currentWeight = logs[0].weight
    const firstWeight = logs[logs.length - 1].weight
    const weightChange = Math.round((currentWeight - firstWeight) * 10) / 10
    const trend = weightChange > 0 ? 'increasing' : weightChange < 0 ? 'decreasing' : 'stable'

    return {
      currentWeight,
      weightChange,
      lastCheckIn: logs[0].logged_at,
      trend,
      hasData: true
    }
  }

  static async getRecoveryProfile(supabase: SupabaseClient, userId: string): Promise<RecoveryProfile> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }
    
    const [
      readiness,
      { data: recoveryHistory },
      muscleRecovery,
      { data: hydrationLogs },
      { data: creatineLogs }
    ] = await Promise.all([
      RecoveryService.getReadinessScore(supabase, userId),
      supabase.from('recovery_metrics').select('readiness_score').eq('user_id', userId),
      RecoveryService.getMuscleRecovery(supabase, userId),
      supabase.from('hydration_logs').select('amount_ml, logged_at').eq('user_id', userId).gte('logged_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString()),
      supabase.from('supplement_logs').select('type, logged_at').eq('user_id', userId).eq('type', 'creatine').gte('logged_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
    ])

    const avgRecovery = recoveryHistory && recoveryHistory.length > 0
      ? Math.round(recoveryHistory.reduce((acc, r) => acc + r.readiness_score, 0) / recoveryHistory.length)
      : readiness.readiness_score

    const muscleEntries = Object.entries(muscleRecovery)
    const mostFatigued = muscleEntries.sort((a, b) => a[1].percentage - b[1].percentage)[0]?.[0] || 'N/A'
    const mostRecovered = muscleEntries.sort((a, b) => b[1].percentage - a[1].percentage)[0]?.[0] || 'N/A'

    // Compliance (simplified)
    const hydrationDays = new Set(hydrationLogs?.map(l => new Date(l.logged_at).toDateString())).size
    const creatineDays = new Set(creatineLogs?.map(l => new Date(l.logged_at).toDateString())).size
    
    return {
      currentScore: readiness.readiness_score,
      avgRecovery,
      mostFatiguedMuscle: mostFatigued,
      mostRecoveredMuscle: mostRecovered,
      hydrationCompliance: Math.round((hydrationDays / 30) * 100),
      creatineCompliance: Math.round((creatineDays / 30) * 100)
    }
  }

  static async getAchievements(supabase: SupabaseClient, userId: string, stats: AthleteStats): Promise<Achievement[]> {
    const achievements: Achievement[] = [
      { id: 'first_workout', title: 'Initiation', description: 'Complete your first workout', icon: '🚀', unlocked: stats.totalWorkouts >= 1 },
      { id: '10_workouts', title: 'Consistent', description: 'Complete 10 workouts', icon: '🔥', unlocked: stats.totalWorkouts >= 10 },
      { id: '50_workouts', title: 'Veteran', description: 'Complete 50 workouts', icon: '🏆', unlocked: stats.totalWorkouts >= 50 },
      { id: '100_workouts', title: 'Centurion', description: 'Complete 100 workouts', icon: '💯', unlocked: stats.totalWorkouts >= 100 },
      { id: '5_prs', title: 'Strength Surge', description: 'Break 5 personal records', icon: '⚡', unlocked: stats.totalPRs >= 5 },
      { id: '25_prs', title: 'Iron Specialist', description: 'Break 25 personal records', icon: '💎', unlocked: stats.totalPRs >= 25 },
      
      // Streak Milestones
      { id: 'streak_3', title: 'Habit Builder', description: 'Achieve a 3-day workout streak', icon: '🌱', unlocked: stats.longestStreak >= 3 },
      { id: 'streak_7', title: 'Weekly Warrior', description: 'Achieve a 7-day workout streak', icon: '🗓️', unlocked: stats.longestStreak >= 7 },
      { id: 'streak_30', title: 'Dedicated Athlete', description: 'Achieve a 30-day workout streak', icon: '🦁', unlocked: stats.longestStreak >= 30 },
      { id: 'streak_100', title: 'Unstoppable', description: 'Achieve a 100-day streak', icon: '♾️', unlocked: stats.longestStreak >= 100 },

      // Volume Milestones
      { id: 'volume_10k', title: 'Tonnage Titan', description: 'Lift a total volume of 10,000 kg', icon: '🏋️', unlocked: stats.totalVolume >= 10000 },
      { id: 'volume_100k', title: 'Iron Giant', description: 'Lift a total volume of 100,000 kg', icon: '🏛️', unlocked: stats.totalVolume >= 100000 }
    ]
    return achievements
  }
}
