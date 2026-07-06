import { SupabaseClient } from '@supabase/supabase-js'
import { createAdminClient } from '@/utils/supabase/admin'

export interface WeeklyMuscleVolumeRow {
  user_id: string
  primary_muscle: string
  sets_last_7_days: number
  volume_last_7_days: number
}

export interface RecoveryStatusRow {
  user_id: string
  primary_muscle: string
  recovery_state: string
  recovery_percentage: number
}

export interface SetLogWithDetails {
  id: string
  weight: number
  reps: number
  is_pr: boolean
  rpe: number | null
  created_at: string
  exercise_id: string
  exercises: {
    id: string
    name: string
    primary_muscle: string | null
  }[] | {
    id: string
    name: string
    primary_muscle: string | null
  } | null
  workout_logs: {
    id: string
    user_id: string
  }[] | {
    id: string
    user_id: string
  } | null
}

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

export interface ExercisePerformanceV3 {
  id: string
  name: string
  currentE1RM: number
  change30Day: number
  change90Day: number
  bestSet: { weight: number, reps: number }
  bestWeightEver: number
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

export class AnalyticsService {
  static async getAnalyticsV3Data(supabase: SupabaseClient, userId: string): Promise<AnalyticsV3Data | null> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const adminClient = await createAdminClient()

    // 1. Fetch from Database views with graceful fallbacks using elevated adminClient
    const [
      volumeResult,
      dashboardResult,
      setLogsResult
    ] = await Promise.all([
      adminClient.from('v_weekly_muscle_volume').select('*').eq('user_id', userId),
      adminClient.from('v_dashboard_summary').select('*').eq('user_id', userId).maybeSingle(),
      adminClient
        .from('set_logs')
        .select(`
          id,
          weight,
          reps,
          is_pr,
          rpe,
          created_at,
          exercise_id,
          exercises!inner (
            id,
            name,
            primary_muscle
          ),
          workout_logs!inner (
            id,
            user_id
          )
        `)
        .eq('workout_logs.user_id', userId)
        .eq('is_completed', true)
        .order('created_at', { ascending: true })
    ])

    if (setLogsResult.error) {
      console.error('[AnalyticsService] Error fetching set logs:', setLogsResult.error)
      throw new Error(`Failed to load workout performance logs: ${setLogsResult.error.message}`)
    }

    if (volumeResult.error) {
      console.warn('[AnalyticsService] Error fetching weekly muscle volume view:', volumeResult.error)
    }

    if (dashboardResult.error) {
      console.warn('[AnalyticsService] Error fetching dashboard summary view:', dashboardResult.error)
    }

    const setLogsData = (setLogsResult.data || []) as SetLogWithDetails[]

    // Fallback Weekly Volume calculations in JS from setLogsData in case database view fails or returns empty
    let volumeList = (volumeResult.data || []) as WeeklyMuscleVolumeRow[]
    if (volumeResult.error || volumeList.length === 0) {
      const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
      const jsVolumeList: Record<string, { sets: number, volume: number }> = {}
      
      setLogsData.forEach(set => {
        const exercise = Array.isArray(set.exercises) ? set.exercises[0] : set.exercises
        if (!exercise || !exercise.primary_muscle) return
        const muscle = exercise.primary_muscle
        const time = new Date(set.created_at).getTime()
        if (time >= oneWeekAgo) {
          if (!jsVolumeList[muscle]) {
            jsVolumeList[muscle] = { sets: 0, volume: 0 }
          }
          jsVolumeList[muscle].sets++
          jsVolumeList[muscle].volume += (Number(set.weight) * Number(set.reps) || 0)
        }
      })

      volumeList = Object.entries(jsVolumeList).map(([muscle, stats]) => ({
        user_id: userId,
        primary_muscle: muscle,
        sets_last_7_days: stats.sets,
        volume_last_7_days: stats.volume
      }))
    }

    const summary = dashboardResult.data || { total_weekly_tonnage: 0, readiness_score: 80 }

    // 2. Process Completed Sets into Exercise Performance Groups
    const exerciseGroups: Record<string, {
      id: string
      name: string
      primaryMuscle: string
      sets: SetLogWithDetails[]
    }> = {}

    setLogsData.forEach((log) => {
      const exercise = Array.isArray(log.exercises) ? log.exercises[0] : log.exercises
      if (!exercise) return
      const name = exercise.name
      if (!exerciseGroups[name]) {
        exerciseGroups[name] = {
          id: exercise.id,
          name: name,
          primaryMuscle: exercise.primary_muscle || 'Unknown',
          sets: []
        }
      }
      exerciseGroups[name].sets.push(log)
    })

    const processedExercises: Record<string, ExercisePerformanceV3[]> = {}

    Object.values(exerciseGroups).forEach(group => {
      const muscle = group.primaryMuscle
      if (!processedExercises[muscle]) {
        processedExercises[muscle] = []
      }

      // Group sets by date to build session-level history
      const setsByDate: Record<string, SetLogWithDetails[]> = {}
      group.sets.forEach(set => {
        const dateStr = new Date(set.created_at).toISOString().split('T')[0]
        if (!setsByDate[dateStr]) {
          setsByDate[dateStr] = []
        }
        setsByDate[dateStr].push(set)
      })

      // History maps the best set (by E1RM) for each day
      const history = Object.entries(setsByDate).map(([date, sets]) => {
        let bestSet = sets[0]
        let maxE1RM = 0
        sets.forEach(s => {
          const e1rm = s.weight * (1 + s.reps / 30.0)
          if (e1rm > maxE1RM) {
            maxE1RM = e1rm
            bestSet = s
          }
        })
        return {
          date,
          weight: Number(bestSet.weight),
          reps: Number(bestSet.reps),
          e1RM: Math.round(maxE1RM * 10) / 10
        }
      }).sort((a, b) => a.date.localeCompare(b.date))

      if (history.length === 0) return

      // bestSet (by weight)
      let bestSetRecord = group.sets[0]
      let maxWeight = 0
      group.sets.forEach(s => {
        if (s.weight > maxWeight) {
          maxWeight = s.weight
          bestSetRecord = s
        }
      })

      const bestWeightEver = maxWeight
      const bestE1RMEver = Math.max(...history.map(h => h.e1RM))
      const currentE1RM = history[history.length - 1].e1RM

      // Calculate 30D and 90D changes (lookback closest to target days)
      const latestDate = new Date(history[history.length - 1].date)
      
      const findE1RMAroundDaysAgo = (days: number) => {
        const targetTime = latestDate.getTime() - days * 24 * 60 * 60 * 1000
        let closest = history[0]
        let minDiff = Math.abs(new Date(history[0].date).getTime() - targetTime)
        
        history.forEach(h => {
          const diff = Math.abs(new Date(h.date).getTime() - targetTime)
          if (diff < minDiff) {
            minDiff = diff
            closest = h
          }
        })
        
        if (new Date(closest.date).getTime() < latestDate.getTime()) {
          return closest.e1RM
        }
        return null
      }

      const e1rm30DaysAgo = findE1RMAroundDaysAgo(30)
      const e1rm90DaysAgo = findE1RMAroundDaysAgo(90)

      const change30Day = e1rm30DaysAgo !== null ? Math.round((currentE1RM - e1rm30DaysAgo) * 10) / 10 : 0
      const change90Day = e1rm90DaysAgo !== null ? Math.round((currentE1RM - e1rm90DaysAgo) * 10) / 10 : 0

      const progressionTrend = change30Day > 0.5 ? 'Improving' : change30Day < -0.5 ? 'Declining' : 'Stable'

      // Volume & PR tracking
      const now = Date.now()
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000
      const oneMonthAgo = now - 30 * 24 * 60 * 60 * 1000

      let weeklyVolume = 0
      let monthlyVolume = 0
      let recentPRCount = 0

      group.sets.forEach(s => {
        const time = new Date(s.created_at).getTime()
        const vol = s.weight * s.reps
        if (time >= oneWeekAgo) {
          weeklyVolume += vol
          if (s.is_pr) recentPRCount++
        }
        if (time >= oneMonthAgo) {
          monthlyVolume += vol
        }
      })

      processedExercises[muscle].push({
        id: group.id,
        name: group.name,
        currentE1RM: Math.round(currentE1RM * 10) / 10,
        change30Day,
        change90Day,
        bestSet: {
          weight: Number(bestSetRecord.weight),
          reps: Number(bestSetRecord.reps)
        },
        bestWeightEver,
        bestE1RMEver: Math.round(bestE1RMEver * 10) / 10,
        progressionTrend,
        volumeContribution: 0, // Computed relative to muscle group below
        weeklyVolume: Math.round(weeklyVolume),
        monthlyVolume: Math.round(monthlyVolume),
        recentPRCount,
        history
      })
    })

    // 3. Compute recovery status in JavaScript to bypass auth.uid() view deadlock
    const lastTrained: Record<string, { lastTrainedAt: Date, rpeSum: number, rpeCount: number }> = {}
    
    setLogsData.forEach(set => {
      const exercise = Array.isArray(set.exercises) ? set.exercises[0] : set.exercises
      if (!exercise || !exercise.primary_muscle) return
      const muscle = exercise.primary_muscle
      const date = new Date(set.created_at)
      const rpe = set.rpe || 7

      if (!lastTrained[muscle]) {
        lastTrained[muscle] = { lastTrainedAt: date, rpeSum: 0, rpeCount: 0 }
      }
      if (date > lastTrained[muscle].lastTrainedAt) {
        lastTrained[muscle].lastTrainedAt = date
      }
      lastTrained[muscle].rpeSum += rpe
      lastTrained[muscle].rpeCount++
    })

    const recoveryWindows: Record<string, number> = {
      'Biceps': 24,
      'Triceps': 36,
      'Shoulders': 36,
      'Chest': 48,
      'Back': 48,
      'Quads': 72,
      'Hamstrings': 72,
      'Calves': 24,
      'Core': 24,
      'Glutes': 48,
      'Forearms': 24,
      'Traps': 36,
      'Lower Back': 48,
      'Adductors': 48
    }

    // 4. Format Muscle Groups Analytics
    const muscleGroups: Record<string, MuscleGroupAnalyticsV3> = {}
    
    // Dynamically query all muscles present in logs or default ones
    const defaultMuscles = [
      'Biceps', 
      'Triceps', 
      'Shoulders', 
      'Chest', 
      'Back', 
      'Quads', 
      'Hamstrings', 
      'Calves', 
      'Core', 
      'Glutes',
      'Forearms',
      'Traps',
      'Lower Back'
    ]

    const allMusclesSet = new Set(defaultMuscles)
    setLogsData.forEach(set => {
      const exercise = Array.isArray(set.exercises) ? set.exercises[0] : set.exercises
      if (exercise && exercise.primary_muscle) {
        allMusclesSet.add(exercise.primary_muscle)
      }
    })

    Array.from(allMusclesSet).forEach(muscle => {
      const vol = volumeList.find((v) => v.primary_muscle === muscle)
      const lt = lastTrained[muscle]
      
      let recoveryStatus: 'Recovered' | 'Recovering' | 'Fatigued' = 'Recovered'
      let recoveryPercentage = 100

      if (lt) {
        const baseWindow = recoveryWindows[muscle] || 24
        const avgRpe = lt.rpeCount > 0 ? lt.rpeSum / lt.rpeCount : 7
        const intensityMultiplier = avgRpe > 8 ? 1.5 : avgRpe > 6 ? 1.0 : 0.8
        const totalWindowHours = baseWindow * intensityMultiplier
        
        const hoursSinceTrained = (Date.now() - lt.lastTrainedAt.getTime()) / (1000 * 60 * 60)
        recoveryPercentage = Math.min(100, Math.max(0, Math.round((hoursSinceTrained / totalWindowHours) * 100)))
        
        if (hoursSinceTrained > totalWindowHours || recoveryPercentage >= 80) {
          recoveryStatus = 'Recovered'
        } else if (recoveryPercentage > 40) {
          recoveryStatus = 'Recovering'
        } else {
          recoveryStatus = 'Fatigued'
        }
      }

      muscleGroups[muscle] = {
        muscleName: muscle,
        recoveryStatus,
        recoveryPercentage,
        weeklyVolumeSets: vol?.sets_last_7_days || 0,
        weeklyVolumeKg: vol?.volume_last_7_days || 0,
        strengthTrend: 0,
        recentPRCount: 0,
        exercises: processedExercises[muscle] || []
      }
    })

    // Calculate volume contribution and group-level aggregates (percentage strength trends)
    Object.keys(muscleGroups).forEach(muscle => {
      const group = muscleGroups[muscle]
      const totalVolume = group.weeklyVolumeKg
      
      let totalStrengthTrendPct = 0
      let totalPRs = 0
      
      group.exercises.forEach(ex => {
        ex.volumeContribution = totalVolume > 0 ? Math.round((ex.weeklyVolume / totalVolume) * 100) : 0
        const prevE1RM = ex.currentE1RM - ex.change30Day
        const pct = prevE1RM > 0 ? (ex.change30Day / prevE1RM) * 100 : 0
        totalStrengthTrendPct += pct
        totalPRs += ex.recentPRCount
      })

      group.recentPRCount = totalPRs
      group.strengthTrend = group.exercises.length > 0 ? Math.round((totalStrengthTrendPct / group.exercises.length) * 10) / 10 : 0

      // Generate dynamic data-driven coach insights for this muscle group
      let coachInsights = ''
      if (group.exercises.length > 0) {
        const primaryEx = group.exercises[0]
        const weeklySets = group.weeklyVolumeSets
        
        if (group.recoveryStatus === 'Fatigued') {
          coachInsights = `High fatigue level detected in your ${muscle}. Reduce intensity and ensure at least 48 hours of recovery before training again.`
        } else if (primaryEx.progressionTrend === 'Improving') {
          coachInsights = `Excellent linear progression on ${primaryEx.name} (+${primaryEx.change30Day}kg e1RM over 30 days). Your ${muscle} stimulation is highly effective.`
        } else if (primaryEx.progressionTrend === 'Declining') {
          coachInsights = `Progression has stalled or declined on ${primaryEx.name} recently. Consider a tactical deload or substituting with a variation.`
        } else {
          coachInsights = `Your weekly ${muscle} volume of ${weeklySets} sets is stable. Continue maintaining progressive overload to push adaptation.`
        }
      } else {
        coachInsights = `No recent training logs found for ${muscle}. Add exercises to this muscle group to establish a performance baseline.`
      }
      group.coachInsights = coachInsights
    })

    // 5. Aggregate Legs
    const legMuscles = ['Quads', 'Hamstrings', 'Calves', 'Glutes', 'Adductors']
    const legGroupsData = legMuscles.map(m => muscleGroups[m]).filter(Boolean)
    
    if (legGroupsData.length > 0) {
      const weeklyVolumeSets = legGroupsData.reduce((acc, g) => acc + g.weeklyVolumeSets, 0)
      const weeklyVolumeKg = legGroupsData.reduce((acc, g) => acc + g.weeklyVolumeKg, 0)
      const recentPRCount = legGroupsData.reduce((acc, g) => acc + g.recentPRCount, 0)
      const exercises = legGroupsData.flatMap(g => g.exercises)
      
      const recoveryPercentage = Math.round(
        legGroupsData.reduce((acc, g) => acc + g.recoveryPercentage, 0) / legGroupsData.length
      )
      
      const recoveryStatus = recoveryPercentage >= 80 ? 'Recovered' : recoveryPercentage > 40 ? 'Recovering' : 'Fatigued'
      
      const strengthTrend = legGroupsData.length > 0
        ? Math.round((legGroupsData.reduce((acc, g) => acc + g.strengthTrend, 0) / legGroupsData.length) * 10) / 10
        : 0

      // Recompute exercise volume contributions relative to the aggregated Legs group
      exercises.forEach(ex => {
        ex.volumeContribution = weeklyVolumeKg > 0 ? Math.round((ex.weeklyVolume / weeklyVolumeKg) * 100) : 0
      })

      let coachInsights = ''
      if (exercises.length > 0) {
        const primaryEx = exercises[0]
        if (recoveryStatus === 'Fatigued') {
          coachInsights = 'High fatigue level detected in your legs. Focus on recovery and adjust training density.'
        } else if (primaryEx.progressionTrend === 'Improving') {
          coachInsights = `Excellent progress on your leg movements, led by ${primaryEx.name}. Maintain progressive overload.`
        } else {
          coachInsights = 'Leg training volume is stable. Ensure deep range of motion and controlled eccentrics.'
        }
      } else {
        coachInsights = 'No leg training data recorded recently.'
      }

      muscleGroups['Legs'] = {
        muscleName: 'Legs',
        recoveryStatus,
        recoveryPercentage,
        weeklyVolumeSets,
        weeklyVolumeKg,
        strengthTrend,
        recentPRCount,
        exercises,
        coachInsights
      }
    }

    // 6. Overall Overview Calculations (excluding Legs to avoid double counting)
    const relativeDevelopment = Object.entries(muscleGroups)
      .filter(([name]) => name !== 'Legs')
      .map(([name, data]) => ({
        muscle: name,
        change: data.strengthTrend
      })).sort((a, b) => b.change - a.change)

    const allExercisesList = Object.entries(muscleGroups)
      .filter(([name]) => name !== 'Legs')
      .flatMap(([_, g]) => g.exercises)
      
    if (allExercisesList.length === 0) {
      return null
    }

    const totalPctChange = allExercisesList.reduce((acc, ex) => {
      const prevE1RM = ex.currentE1RM - ex.change30Day
      const pct = prevE1RM > 0 ? (ex.change30Day / prevE1RM) * 100 : 0
      return acc + pct
    }, 0)

    const overallStrengthTrend = allExercisesList.length > 0 
      ? Math.round((totalPctChange / allExercisesList.length) * 10) / 10 
      : 0

    // Filter out untrained muscle groups from mostImprovedMuscle and weakestProgressingMuscle
    const trainedMuscles = relativeDevelopment.filter(m => muscleGroups[m.muscle].exercises.length > 0)
    const mostImprovedMuscle = trainedMuscles.length > 0 ? trainedMuscles[0].muscle : 'N/A'
    const weakestProgressingMuscle = trainedMuscles.length > 1 ? trainedMuscles[trainedMuscles.length - 1].muscle : 'N/A'

    // JS Fallback for weeklyVolume if total_weekly_tonnage is 0
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000
    let calculatedWeeklyVolume = 0
    setLogsData.forEach(set => {
      const time = new Date(set.created_at).getTime()
      if (time >= oneWeekAgo) {
        calculatedWeeklyVolume += (Number(set.weight) * Number(set.reps) || 0)
      }
    })

    const recentPRs: { date: string, exerciseName: string, weight: number, reps: number }[] = []
    
    setLogsData.forEach((set) => {
      const exercise = Array.isArray(set.exercises) ? set.exercises[0] : set.exercises
      if (set.is_pr && new Date(set.created_at).getTime() >= oneWeekAgo && exercise) {
        recentPRs.push({
          date: new Date(set.created_at).toISOString().split('T')[0],
          exerciseName: exercise.name,
          weight: Number(set.weight),
          reps: Number(set.reps)
        })
      }
    })

    const readinessScore = summary.readiness_score ?? 80

    return {
      overview: {
        overallStrengthTrend,
        weeklyVolume: summary.total_weekly_tonnage || calculatedWeeklyVolume || 0,
        recoveryStatus: readinessScore > 75 ? 'Good' : readinessScore < 40 ? 'Critical' : 'Fair',
        mostImprovedMuscle,
        weakestProgressingMuscle,
        recentPRs: recentPRs.slice(0, 10)
      },
      muscleGroups,
      relativeDevelopment
    }
  }

  // Legacy fallback or simplified data
  static async getAnalyticsData(supabase: SupabaseClient, userId: string) {
     return this.getAnalyticsV3Data(supabase, userId)
  }
}
