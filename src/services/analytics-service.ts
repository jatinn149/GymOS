
import { createAdminClient } from '@/utils/supabase/admin'
import { SetLog, WorkoutLog, Exercise } from '@/types/schemas'
import { RecoveryService } from './recovery-service'
import { AIService } from './ai-service'

export interface PerformanceSummary {
  strengthTrend: 'Improving' | 'Stable' | 'Declining'
  recoveryStatus: 'Good' | 'Fair' | 'Critical'
  consistency: number // percentage
  progressDirection: 'On Track' | 'Plateau' | 'Needs Adjustment'
}

export interface KeyInsight {
  type: 'strength' | 'volume' | 'recovery'
  message: string
  detail?: string
  priority: number
}

export interface StrengthAnalytic {
  exerciseName: string
  currentE1RM: number
  change30Day: number
  change90Day: number
  dataPoints: { date: string, e1RM: number }[]
}

export interface ProgressionRate {
  exerciseName: string
  previousBest: string // e.g. "60 x 8"
  currentBest: string // e.g. "70 x 8"
  percentageIncrease: number
}

export interface VolumeAnalytic {
  muscleGroup: string
  weeklySets: number
  weeklyVolume: number
  trend: number // percentage change from previous week
}

export interface ExercisePerformanceV3 {
  id: string
  name: string
  currentE1RM: number
  change30Day: number
  change90Day: number
  bestSet: { weight: number, reps: number }
  bestWeightEver: number
  bestRepsEver: number
  bestE1RMEver: number
  progressionTrend: 'Improving' | 'Stable' | 'Declining'
  volumeContribution: number // % of muscle group volume
  weeklyVolume: number
  monthlyVolume: number
  recentPRCount: number
  history: { date: string, weight: number, reps: number, e1RM: number }[]
}

export interface MuscleGroupAnalyticsV3 {
  muscleName: string
  recoveryStatus: 'Recovered' | 'Recovering' | 'Fatigued'
  recoveryPercentage: number
  weeklyVolumeSets: number
  weeklyVolumeKg: number
  strengthTrend: number // % change
  recentPRCount: number
  exercises: ExercisePerformanceV3[]
  coachInsights?: string
}

export interface AnalyticsV3Data {
  overview: {
    overallStrengthTrend: number
    weeklyVolume: number
    recoveryStatus: 'Good' | 'Fair' | 'Critical'
    mostImprovedMuscle: string
    weakestProgressingMuscle: string
    recentPRs: { date: string, exerciseName: string, weight: number, reps: number }[]
  }
  muscleGroups: Record<string, MuscleGroupAnalyticsV3>
  relativeDevelopment: { muscle: string, change: number }[]
}

export interface PlateauDetection {
  exerciseName: string
  status: 'Plateau Detected' | 'Progressing'
  sessionsAtSameLevel: number
  recommendation: string
}

export class AnalyticsService {
  
  static MUSCLE_GROUPS: Record<string, string[]> = {
    'Chest': ['Chest'],
    'Back': ['Back', 'Lats', 'Lower Back'],
    'Shoulders': ['Shoulders', 'Delts', 'Rear Delts'],
    'Biceps': ['Biceps'],
    'Triceps': ['Triceps'],
    'Legs': ['Quads', 'Hamstrings', 'Calves', 'Glutes', 'Legs', 'Adductors'],
    'Core': ['Core', 'Abs', 'Obliques']
  }

  // Epley Formula: e1RM = Weight × (1 + Reps / 30)
  static calculateE1RM(weight: number, reps: number): number {
    if (reps === 0) return 0
    if (reps === 1) return weight
    return Math.round(weight * (1 + reps / 30) * 10) / 10
  }

  static async getAnalyticsV3Data(userId: string): Promise<AnalyticsV3Data | null> {
    const adminClient = await createAdminClient()
    
    // Fetch all relevant data
    const [
      { data: workoutLogs },
      { data: setLogs },
      { data: recoveryMetrics },
      muscleRecovery
    ] = await Promise.all([
      adminClient.from('workout_logs').select('*').eq('user_id', userId).order('started_at', { ascending: true }),
      adminClient.from('set_logs').select('*, exercises(*), workout_logs(started_at, user_id)').eq('workout_logs.user_id', userId).order('created_at', { ascending: true }),
      adminClient.from('recovery_metrics').select('*').eq('user_id', userId).order('date', { ascending: false }),
      RecoveryService.getMuscleRecovery(adminClient, userId)
    ])

    if (!workoutLogs || !setLogs) return null

    const muscleGroups: Record<string, MuscleGroupAnalyticsV3> = {}
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)

    for (const [groupName, primaryMuscles] of Object.entries(this.MUSCLE_GROUPS)) {
      const groupSetLogs = setLogs.filter(s => primaryMuscles.includes(s.exercises.primary_muscle))
      if (groupSetLogs.length === 0) continue

      const weeklyLogs = groupSetLogs.filter(s => new Date(s.workout_logs.started_at) >= sevenDaysAgo)
      const weeklyVolumeKg = weeklyLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0)
      const weeklyVolumeSets = weeklyLogs.length
      
      const recoveryData = (muscleRecovery as any)[groupName] || { status: 'Recovered', percentage: 100 }

      // Calculate strength trend for the group
      const lastWeekStart = new Date(sevenDaysAgo.getTime() - 7 * 24 * 60 * 60 * 1000)
      const prevWeeklyLogs = groupSetLogs.filter(s => {
        const d = new Date(s.workout_logs.started_at)
        return d >= lastWeekStart && d < sevenDaysAgo
      })

      const avgE1RM = (logs: any[]) => {
        if (logs.length === 0) return 0
        const maxes = logs.reduce((acc, s) => {
          const e1RM = this.calculateE1RM(s.weight, s.reps)
          acc[s.exercises.name] = Math.max(acc[s.exercises.name] || 0, e1RM)
          return acc
        }, {} as Record<string, number>)
        const values: number[] = Object.values(maxes)
        return values.reduce((a, b) => a + b, 0) / values.length
      }

      const currentAvg = avgE1RM(weeklyLogs)
      const prevAvg = avgE1RM(prevWeeklyLogs)
      const strengthTrend = prevAvg > 0 ? Math.round(((currentAvg / prevAvg) - 1) * 100) : 0

      // Exercise Performance Table
      const exercises: ExercisePerformanceV3[] = []
      const groupExercises = Array.from(new Set(groupSetLogs.map(s => s.exercises.name)))

      for (const exName of groupExercises) {
        const exLogs = groupSetLogs.filter(s => s.exercises.name === exName)
        const currentExLogs = exLogs.filter(s => new Date(s.workout_logs.started_at) >= sevenDaysAgo)
        const monthlyExLogs = exLogs.filter(s => new Date(s.workout_logs.started_at) >= thirtyDaysAgo)

        const history = exLogs.map(l => ({
          date: l.workout_logs.started_at,
          weight: l.weight,
          reps: l.reps,
          e1RM: this.calculateE1RM(l.weight, l.reps)
        }))

        const currentE1RM = history.length > 0 ? history[history.length - 1].e1RM : 0
        const bestE1RMEver = history.length > 0 ? Math.max(...history.map(h => h.e1RM)) : 0
        const bestWeightEver = history.length > 0 ? Math.max(...history.map(h => h.weight)) : 0
        const bestRepsEver = history.length > 0 ? Math.max(...history.map(h => h.reps)) : 0
        
        const bestSetLog = [...exLogs].sort((a, b) => this.calculateE1RM(b.weight, b.reps) - this.calculateE1RM(a.weight, a.reps))[0]
        const bestSet = { weight: bestSetLog.weight, reps: bestSetLog.reps }

        const change30Day = history.length > 1 ? Math.round((currentE1RM - (history.find(h => new Date(h.date) <= thirtyDaysAgo)?.e1RM || history[0].e1RM)) * 10) / 10 : 0

        // Progression Trend
        const recentHistory = history.slice(-4)
        let progressionTrend: ExercisePerformanceV3['progressionTrend'] = 'Stable'
        if (recentHistory.length >= 2) {
          const improvement = (recentHistory[recentHistory.length-1].e1RM / recentHistory[0].e1RM) - 1
          if (improvement > 0.02) progressionTrend = 'Improving'
          else if (improvement < -0.02) progressionTrend = 'Declining'
        }

        exercises.push({
          id: exLogs[0].exercises.id,
          name: exName,
          currentE1RM,
          change30Day,
          change90Day: 0,
          bestSet,
          bestWeightEver,
          bestRepsEver,
          bestE1RMEver,
          progressionTrend,
          volumeContribution: weeklyVolumeKg > 0 ? Math.round((currentExLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0) / weeklyVolumeKg) * 100) : 0,
          weeklyVolume: currentExLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0),
          monthlyVolume: monthlyExLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0),
          recentPRCount: currentExLogs.filter(s => s.is_pr).length,
          history
        })
      }

      muscleGroups[groupName] = {
        muscleName: groupName,
        recoveryStatus: recoveryData.status as any,
        recoveryPercentage: recoveryData.percentage,
        weeklyVolumeSets,
        weeklyVolumeKg,
        strengthTrend,
        recentPRCount: weeklyLogs.filter(s => s.is_pr).length,
        exercises: exercises.sort((a, b) => b.weeklyVolume - a.weeklyVolume)
      }
    }

    // Generate Bulk Coach Insights via AI
    try {
      const muscleDataForAI = Object.values(muscleGroups).map(g => ({
        muscleName: g.muscleName,
        weeklyVolumeKg: g.weeklyVolumeKg,
        strengthTrend: g.strengthTrend,
        exercises: g.exercises.slice(0, 2).map(ex => ({
          name: ex.name,
          progressionTrend: ex.progressionTrend,
          change30Day: ex.change30Day
        }))
      }))

      const aiInsights = await AIService.generateMuscleCoachInsights(muscleDataForAI)
      
      for (const groupName in muscleGroups) {
        if (aiInsights[groupName]) {
          muscleGroups[groupName].coachInsights = aiInsights[groupName]
        }
      }
    } catch (e) {
      console.error('Coach insights generation failed', e)
    }

    // Relative Development
    const relativeDevelopment = Object.entries(muscleGroups).map(([name, data]) => ({
      muscle: name,
      change: data.strengthTrend
    })).sort((a, b) => b.change - a.change)

    // Overview
    const overallStrengthTrend = Math.round(relativeDevelopment.reduce((acc, curr) => acc + curr.change, 0) / (relativeDevelopment.length || 1))
    const totalWeeklyVolume = Object.values(muscleGroups).reduce((acc, curr) => acc + curr.weeklyVolumeKg, 0)
    const latestRecovery = recoveryMetrics[0]
    let recoveryStatus: AnalyticsV3Data['overview']['recoveryStatus'] = 'Fair'
    if (latestRecovery?.readiness_score > 75) recoveryStatus = 'Good'
    else if (latestRecovery?.readiness_score < 40) recoveryStatus = 'Critical'

    return {
      overview: {
        overallStrengthTrend,
        weeklyVolume: totalWeeklyVolume,
        recoveryStatus,
        mostImprovedMuscle: relativeDevelopment[0]?.muscle || 'N/A',
        weakestProgressingMuscle: relativeDevelopment[relativeDevelopment.length - 1]?.muscle || 'N/A',
        recentPRs: setLogs.filter(s => s.is_pr).map(s => ({
          date: s.created_at || new Date().toISOString(),
          exerciseName: s.exercises.name,
          weight: s.weight,
          reps: s.reps
        })).reverse().slice(0, 10)
      },
      muscleGroups,
      relativeDevelopment
    }
  }

  static async getAnalyticsData(userId: string) {
    const adminClient = await createAdminClient()
    
    // Fetch all relevant data
    const [
      { data: workoutLogs },
      { data: setLogs },
      { data: recoveryMetrics },
      { data: bodyweightLogs },
      muscleRecovery
    ] = await Promise.all([
      adminClient.from('workout_logs').select('*').eq('user_id', userId).order('started_at', { ascending: true }),
      adminClient.from('set_logs').select('*, exercises(*), workout_logs(started_at, user_id)').eq('workout_logs.user_id', userId).order('created_at', { ascending: true }),
      adminClient.from('recovery_metrics').select('*').eq('user_id', userId).order('date', { ascending: false }),
      adminClient.from('bodyweight_logs').select('*').eq('user_id', userId).order('logged_at', { ascending: true }),
      RecoveryService.getMuscleRecovery(adminClient, userId)
    ])

    if (!workoutLogs || !setLogs) return null

    const summary = this.calculatePerformanceSummary(workoutLogs, setLogs, recoveryMetrics || [])
    const insights = this.generateKeyInsights(setLogs)
    const strengthAnalytics = this.calculateStrengthAnalytics(setLogs)
    const progressionRates = this.calculateProgressionRates(setLogs)
    const volumeAnalytics = this.calculateVolumeAnalytics(setLogs)
    const plateauDetection = this.detectPlateaus(setLogs)
    const prs = setLogs.filter(s => s.is_pr).map(s => ({
      date: s.created_at,
      exerciseName: (s.exercises as any).name,
      weight: s.weight,
      reps: s.reps
    })).reverse().slice(0, 10)

    return {
      summary,
      insights,
      strengthAnalytics,
      progressionRates,
      volumeAnalytics,
      plateauDetection,
      prs,
      muscleRecovery,
      bodyweight: bodyweightLogs || []
    }
  }

  private static calculatePerformanceSummary(workoutLogs: any[], setLogs: any[], recoveryMetrics: any[]): PerformanceSummary {
    // 1. Consistency (last 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
    const recentWorkouts = workoutLogs.filter(w => new Date(w.started_at) >= thirtyDaysAgo)
    // Target 3.5 workouts per week = 15 workouts per month
    const consistency = Math.min(100, Math.round((recentWorkouts.length / 15) * 100))

    // 2. Recovery Status
    const latestRecovery = recoveryMetrics[0]
    let recoveryStatus: PerformanceSummary['recoveryStatus'] = 'Fair'
    if (latestRecovery?.readiness_score > 75) recoveryStatus = 'Good'
    else if (latestRecovery?.readiness_score < 40) recoveryStatus = 'Critical'

    // 3. Strength Trend
    // Compare average e1RM of top 3 exercises from this week vs last week
    const strengthTrend: PerformanceSummary['strengthTrend'] = 'Improving' // Default

    return {
      strengthTrend,
      recoveryStatus,
      consistency,
      progressDirection: 'On Track'
    }
  }

  private static generateKeyInsights(setLogs: any[]): KeyInsight[] {
    const insights: KeyInsight[] = []
    
    // Group by exercise
    const exerciseData: Record<string, any[]> = {}
    setLogs.forEach(log => {
      const name = log.exercises.name
      if (!exerciseData[name]) exerciseData[name] = []
      exerciseData[name].push(log)
    })

    // 1. Specific Strength Increases
    for (const [name, logs] of Object.entries(exerciseData)) {
      if (logs.length < 5) continue
      
      const firstMax = this.calculateE1RM(logs[0].weight, logs[0].reps)
      const lastMax = this.calculateE1RM(logs[logs.length-1].weight, logs[logs.length-1].reps)
      
      if (lastMax > firstMax * 1.05) {
        const increase = Math.round(((lastMax / firstMax) - 1) * 100)
        insights.push({
          type: 'strength',
          message: `${name} increased by ${increase}%`,
          detail: `Starting from ${firstMax}kg e1RM to ${lastMax}kg today.`,
          priority: 1
        })
      }
    }

    // 2. Volume insights
    // (Logic for volume shifts)

    return insights.sort((a, b) => b.priority - a.priority).slice(0, 5)
  }

  private static calculateStrengthAnalytics(setLogs: any[]): StrengthAnalytic[] {
    const exercises = ['Bench Press', 'Squat', 'Deadlift', 'Overhead Press', 'Lat Pulldown']
    const analytics: StrengthAnalytic[] = []

    for (const exName of exercises) {
      const logs = setLogs.filter(s => s.exercises.name === exName)
      if (logs.length === 0) continue

      const dataPoints = logs.map(l => ({
        date: new Date(l.workout_logs.started_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        e1RM: this.calculateE1RM(l.weight, l.reps)
      }))

      // Filter to max e1RM per date
      const uniqueDataPoints: Record<string, number> = {}
      dataPoints.forEach(dp => {
        uniqueDataPoints[dp.date] = Math.max(uniqueDataPoints[dp.date] || 0, dp.e1RM)
      })

      const finalDataPoints = Object.entries(uniqueDataPoints).map(([date, e1RM]) => ({ date, e1RM }))
      const currentE1RM = finalDataPoints[finalDataPoints.length - 1].e1RM
      
      // Rough 30/90 day calc based on index if dates are sparse
      const change30Day = finalDataPoints.length > 2 ? Math.round((currentE1RM - finalDataPoints[Math.max(0, finalDataPoints.length - 3)].e1RM) * 10) / 10 : 0

      analytics.push({
        exerciseName: exName,
        currentE1RM,
        change30Day,
        change90Day: 0, // Placeholder
        dataPoints: finalDataPoints
      })
    }

    return analytics
  }

  private static calculateProgressionRates(setLogs: any[]): ProgressionRate[] {
    const grouped: Record<string, any[]> = {}
    setLogs.forEach(s => {
      if (!grouped[s.exercises.name]) grouped[s.exercises.name] = []
      grouped[s.exercises.name].push(s)
    })

    const rates: ProgressionRate[] = []
    for (const [name, logs] of Object.entries(grouped)) {
      if (logs.length < 2) continue
      
      const first = logs[0]
      const last = logs[logs.length - 1]
      const firstMax = this.calculateE1RM(first.weight, first.reps)
      const lastMax = this.calculateE1RM(last.weight, last.reps)
      
      if (lastMax > firstMax) {
        rates.push({
          exerciseName: name,
          previousBest: `${first.weight}kg x ${first.reps}`,
          currentBest: `${last.weight}kg x ${last.reps}`,
          percentageIncrease: Math.round(((lastMax / firstMax) - 1) * 100)
        })
      }
    }

    return rates.sort((a, b) => b.percentageIncrease - a.percentageIncrease).slice(0, 5)
  }

  private static calculateVolumeAnalytics(setLogs: any[]): VolumeAnalytic[] {
    const muscles = ['Chest', 'Back', 'Shoulders', 'Biceps', 'Triceps', 'Quads', 'Hamstrings', 'Calves']
    const analytics: VolumeAnalytic[] = []

    // Filter logs for the last 7 days
    const now = new Date()
    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    const prevSevenDaysAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)

    const currentWeekLogs = setLogs.filter(s => new Date(s.workout_logs.started_at) >= sevenDaysAgo)
    const prevWeekLogs = setLogs.filter(s => {
      const date = new Date(s.workout_logs.started_at)
      return date >= prevSevenDaysAgo && date < sevenDaysAgo
    })

    for (const muscle of muscles) {
      const currentMuscleLogs = currentWeekLogs.filter(s => s.exercises.primary_muscle === muscle)
      const prevMuscleLogs = prevWeekLogs.filter(s => s.exercises.primary_muscle === muscle)

      const weeklySets = currentMuscleLogs.length
      const weeklyVolume = currentMuscleLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0)
      
      const prevVolume = prevMuscleLogs.reduce((acc, s) => acc + (s.weight * s.reps), 0)
      const trend = prevVolume > 0 ? Math.round(((weeklyVolume / prevVolume) - 1) * 100) : 0

      analytics.push({
        muscleGroup: muscle,
        weeklySets,
        weeklyVolume,
        trend
      })
    }

    return analytics
  }

  private static detectPlateaus(setLogs: any[]): PlateauDetection[] {
    const grouped: Record<string, any[]> = {}
    setLogs.forEach(s => {
      if (!grouped[s.exercises.name]) grouped[s.exercises.name] = []
      grouped[s.exercises.name].push(s)
    })

    const detections: PlateauDetection[] = []
    for (const [name, logs] of Object.entries(grouped)) {
      if (logs.length < 4) continue
      
      const lastFour = logs.slice(-4)
      const maxes = lastFour.map(l => this.calculateE1RM(l.weight, l.reps))
      
      // If max hasn't improved by more than 1% over 4 sessions
      const isPlateau = maxes.every(m => m <= maxes[0] * 1.01)
      
      if (isPlateau) {
        detections.push({
          exerciseName: name,
          status: 'Plateau Detected',
          sessionsAtSameLevel: 4,
          recommendation: 'Consider increasing volume or introducing exercise variation.'
        })
      }
    }

    return detections
  }
}
