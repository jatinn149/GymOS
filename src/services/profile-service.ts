import { SupabaseClient } from '@supabase/supabase-js'
import { RecoveryService } from './recovery-service'
import { WorkoutService } from './workout-service'

export interface AthleteStats {
  totalWorkouts: number
  currentStreak: number
  longestStreak: number
  totalVolume: number
  totalPRs: number
  mostImprovedLift: { name: string; improvement: number } | null
  mostTrainedMuscle: string
  avgDuration: number
  consistency: number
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
  static async calculateMostImprovedLift(supabase: SupabaseClient, userId: string): Promise<{
    name: string
    improvement: number
  } | null> {
    const { data: logs, error } = await supabase
      .from('set_logs')
      .select(`
        weight,
        created_at,
        exercise_id,
        exercises!inner(name),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .order('created_at', { ascending: true })

    if (error || !logs || logs.length === 0) return null

    // Group logs by exercise
    const exerciseGroups = new Map<string, { name: string; logs: { weight: number; dateStr: string }[] }>()
    logs.forEach(log => {
      const exerciseId = log.exercise_id
      const exerciseName = (Array.isArray(log.exercises) ? log.exercises[0]?.name : (log.exercises as unknown as { name: string })?.name) || 'Unknown'
      const dateStr = new Date(log.created_at).toDateString()

      if (!exerciseGroups.has(exerciseId)) {
        exerciseGroups.set(exerciseId, { name: exerciseName, logs: [] })
      }
      exerciseGroups.get(exerciseId)!.logs.push({
        weight: log.weight,
        dateStr
      })
    })

    let bestExercise: string | null = null
    let maxImprovement = 0

    exerciseGroups.forEach((group) => {
      // Find all unique dates
      const uniqueDates = Array.from(new Set(group.logs.map(l => l.dateStr)))
      if (uniqueDates.length < 2) return // Need at least 2 sessions

      const earliestDate = uniqueDates[0]
      const latestDate = uniqueDates[uniqueDates.length - 1]

      // Max weight on earliest date
      const earliestWeights = group.logs.filter(l => l.dateStr === earliestDate).map(l => l.weight)
      const earliestMax = Math.max(...earliestWeights)

      // Max weight on latest date
      const latestWeights = group.logs.filter(l => l.dateStr === latestDate).map(l => l.weight)
      const latestMax = Math.max(...latestWeights)

      const improvement = latestMax - earliestMax
      if (improvement > maxImprovement) {
        maxImprovement = improvement
        bestExercise = group.name
      }
    })

    if (bestExercise && maxImprovement > 0) {
      return {
        name: bestExercise,
        improvement: maxImprovement
      }
    }

    return null
  }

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
      mostImproved,
      mostTrainedMuscle,
      { data: durationData },
      consistency
    ] = await Promise.all([
      supabase.from('workout_logs').select('*', { count: 'exact', head: true }).eq('user_id', userId),
      WorkoutService.getWorkoutStreakData(supabase, userId),
      supabase.from('workout_logs').select('total_volume').eq('user_id', userId),
      supabase.from('set_logs').select('id', { count: 'exact', head: true }).eq('is_pr', true).eq('workout_logs.user_id', userId),
      ProfileService.calculateMostImprovedLift(supabase, userId),
      WorkoutService.getMostTrainedMuscleGroup(supabase, userId),
      supabase.from('workout_logs').select('duration_seconds').eq('user_id', userId).not('duration_seconds', 'is', null),
      WorkoutService.getConsistencyScore(supabase, userId, 30)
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

    return {
      totalWorkouts: workoutCount || 0,
      currentStreak: streakData.currentStreak,
      longestStreak: streakData.longestStreak,
      totalVolume,
      totalPRs: realPRCount || prCount || 0,
      mostImprovedLift: mostImproved,
      mostTrainedMuscle: mostTrainedMuscle || 'N/A',
      avgDuration,
      consistency: consistency || 0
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

  static async evaluateAndPersistAchievements(
    supabase: SupabaseClient,
    userId: string,
    stats: AthleteStats,
    dbMap: Map<string, string>
  ): Promise<void> {
    const achievementsToUnlock = [
      { id: 'first_workout', condition: stats.totalWorkouts >= 1 },
      { id: '10_workouts', condition: stats.totalWorkouts >= 10 },
      { id: '50_workouts', condition: stats.totalWorkouts >= 50 },
      { id: '100_workouts', condition: stats.totalWorkouts >= 100 },
      { id: '5_prs', condition: stats.totalPRs >= 5 },
      { id: '25_prs', condition: stats.totalPRs >= 25 },
      { id: 'streak_3', condition: stats.longestStreak >= 3 },
      { id: 'streak_7', condition: stats.longestStreak >= 7 },
      { id: 'streak_30', condition: stats.longestStreak >= 30 },
      { id: 'streak_100', condition: stats.longestStreak >= 100 },
      { id: 'volume_10k', condition: stats.totalVolume >= 10000 },
      { id: 'volume_100k', condition: stats.totalVolume >= 100000 }
    ]

    const newUnlocked = achievementsToUnlock
      .filter(a => a.condition && !dbMap.has(a.id))
      .map(a => a.id)

    if (newUnlocked.length === 0) return

    const records = newUnlocked.map(id => ({
      user_id: userId,
      achievement_id: id
    }))

    const { error } = await supabase
      .from('user_achievements')
      .insert(records)

    if (error) {
      console.error('[ProfileService] Error persisting achievements:', error)
    } else {
      console.log(`[ProfileService] Unlocked and persisted new achievements: ${newUnlocked.join(', ')}`)
      const nowStr = new Date().toISOString()
      newUnlocked.forEach(id => {
        dbMap.set(id, nowStr)
      })
    }
  }

  static async getAchievements(supabase: SupabaseClient, userId: string, stats: AthleteStats): Promise<Achievement[]> {
    // 1. Fetch currently persisted achievements first
    const { data: dbAchievements, error } = await supabase
      .from('user_achievements')
      .select('achievement_id, unlocked_at')
      .eq('user_id', userId)

    if (error) {
      console.error('[ProfileService] Error fetching user achievements:', error)
    }

    const dbMap = new Map<string, string>()
    if (dbAchievements) {
      dbAchievements.forEach((r: { achievement_id: string; unlocked_at: string }) => {
        dbMap.set(r.achievement_id, r.unlocked_at)
      })
    }

    // 2. Evaluate and persist any new achievements
    await this.evaluateAndPersistAchievements(supabase, userId, stats, dbMap)

    // 3. Define the achievements array
    const achievements: Achievement[] = [
      { id: 'first_workout', title: 'Initiation', description: 'Complete your first workout', icon: '🚀', unlocked: dbMap.has('first_workout') },
      { id: '10_workouts', title: 'Consistent', description: 'Complete 10 workouts', icon: '🔥', unlocked: dbMap.has('10_workouts') },
      { id: '50_workouts', title: 'Veteran', description: 'Complete 50 workouts', icon: '🏆', unlocked: dbMap.has('50_workouts') },
      { id: '100_workouts', title: 'Centurion', description: 'Complete 100 workouts', icon: '💯', unlocked: dbMap.has('100_workouts') },
      { id: '5_prs', title: 'Strength Surge', description: 'Break 5 personal records', icon: '⚡', unlocked: dbMap.has('5_prs') },
      { id: '25_prs', title: 'Iron Specialist', description: 'Break 25 personal records', icon: '💎', unlocked: dbMap.has('25_prs') },
      
      // Streak Milestones
      { id: 'streak_3', title: 'Habit Builder', description: 'Achieve a 3-day workout streak', icon: '🌱', unlocked: dbMap.has('streak_3') },
      { id: 'streak_7', title: 'Weekly Warrior', description: 'Achieve a 7-day workout streak', icon: '🗓️', unlocked: dbMap.has('streak_7') },
      { id: 'streak_30', title: 'Dedicated Athlete', description: 'Achieve a 30-day workout streak', icon: '🦁', unlocked: dbMap.has('streak_30') },
      { id: 'streak_100', title: 'Unstoppable', description: 'Achieve a 100-day streak', icon: '♾️', unlocked: dbMap.has('streak_100') },

      // Volume Milestones
      { id: 'volume_10k', title: 'Tonnage Titan', description: 'Lift a total volume of 10,000 kg', icon: '🏋️', unlocked: dbMap.has('volume_10k') },
      { id: 'volume_100k', title: 'Iron Giant', description: 'Lift a total volume of 100,000 kg', icon: '🏛️', unlocked: dbMap.has('volume_100k') }
    ]

    // 4. Attach unlock dates
    achievements.forEach(ach => {
      if (ach.unlocked && dbMap.has(ach.id)) {
        ach.date = dbMap.get(ach.id)
      }
    })

    return achievements
  }
}
