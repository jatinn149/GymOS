import { SupabaseClient } from '@supabase/supabase-js'

export type PRType = 'weight' | 'reps' | 'volume' | 'e1RM'

export interface PersonalBest {
  exercise_id: string
  exercise_name: string
  weight: number
  reps: number
  volume: number
  e1RM: number
  logged_at: string
}

export class PRService {
  /**
   * Identifies the most likely PR candidate for the next workout session.
   */
  static async getNextPRTarget(supabase: SupabaseClient, userId: string): Promise<{
    exercise_name: string,
    current_performance: string,
    target_performance: string,
    confidence: number,
    potential_gain: string,
    status: 'ready' | 'no_data' | 'insufficient_history'
  }> {
    // Verify authenticated user matches target userId to enforce security
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    // Fetch all set logs using the user-scoped client
    const { data: logs, error } = await supabase
      .from('set_logs')
      .select(`
        weight, reps, created_at, exercise_id,
        exercises!inner(name, primary_muscle),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .order('created_at', { ascending: false })

    if (error || !logs || logs.length === 0) {
      return { 
        exercise_name: '', current_performance: '', target_performance: '', confidence: 0, potential_gain: '',
        status: 'no_data' 
      }
    }

    // Group by exercise and analyze
    const exerciseStats = new Map<string, { 
      name: string, 
      history: { weight: number, reps: number, date: Date }[],
      lastWeight: number,
      lastReps: number
    }>()

    logs.forEach(log => {
      if (!exerciseStats.has(log.exercise_id)) {
        const exercise = Array.isArray(log.exercises) ? log.exercises[0] : log.exercises
        exerciseStats.set(log.exercise_id, { 
          name: exercise?.name || 'Unknown', 
          history: [],
          lastWeight: 0,
          lastReps: 0
        })
      }
      const stats = exerciseStats.get(log.exercise_id)!
      stats.history.push({ 
        weight: log.weight, 
        reps: log.reps, 
        date: new Date(log.created_at) 
      })
    })

    const candidates: any[] = []

    exerciseStats.forEach((stats, id) => {
      // Need at least 2 sessions for trend analysis
      const uniqueDates = new Set(stats.history.map(h => h.date.toDateString()))
      if (uniqueDates.size < 2) return

      const lastSession = stats.history[0]
      const prevSession = stats.history.find(h => h.date.toDateString() !== lastSession.date.toDateString())
      
      if (!prevSession) return

      const lastE1RM = this.calculateE1RM(lastSession.weight, lastSession.reps)
      const prevE1RM = this.calculateE1RM(prevSession.weight, prevSession.reps)
      
      // Progression Score (Trend)
      const trend = lastE1RM - prevE1RM
      const progressionScore = trend > 0 ? 40 : trend === 0 ? 20 : 0
      
      // Frequency Score (How recently trained)
      const daysSinceLast = (new Date().getTime() - lastSession.date.getTime()) / (1000 * 60 * 60 * 24)
      const frequencyScore = daysSinceLast < 7 ? 30 : daysSinceLast < 14 ? 15 : 0

      // Consistency Score
      const consistencyScore = Math.min(20, uniqueDates.size * 2)

      const totalScore = progressionScore + frequencyScore + consistencyScore
      
      candidates.push({
        id,
        name: stats.name,
        lastWeight: lastSession.weight,
        lastReps: lastSession.reps,
        score: totalScore,
        trend
      })
    })

    if (candidates.length === 0) {
      return { 
        exercise_name: '', current_performance: '', target_performance: '', confidence: 0, potential_gain: '',
        status: 'insufficient_history' 
      }
    }

    // Pick top candidate
    const top = candidates.sort((a, b) => b.score - a.score)[0]
    
    // Calculate target
    let targetWeight = top.lastWeight
    let targetReps = top.lastReps
    let gainText = ''

    if (top.trend >= 0) {
      // If progressing, suggest small weight jump or +1 rep
      if (top.lastReps >= 10) {
        targetWeight = top.lastWeight + 2.5
        gainText = '+2.5kg'
      } else {
        targetReps = top.lastReps + 1
        gainText = '+1 rep'
      }
    } else {
      // If plateaued, match last but encourage completion
      gainText = 'Match & Clean'
    }

    return {
      exercise_name: top.name,
      current_performance: `${top.lastWeight}kg × ${top.lastReps}`,
      target_performance: `${targetWeight}kg × ${targetReps}`,
      confidence: Math.min(95, 70 + (top.score / 2)),
      potential_gain: gainText,
      status: 'ready'
    }
  }

  // Epley Formula: e1RM = Weight × (1 + Reps / 30)
  static calculateE1RM(weight: number, reps: number): number {
    if (reps === 0) return 0
    if (reps === 1) return weight
    return Math.round(weight * (1 + reps / 30) * 10) / 10
  }

  static async getExercisePRs(supabase: SupabaseClient, userId: string, exerciseId: string): Promise<{
    weightPR: PersonalBest | null,
    repsPR: PersonalBest | null,
    volumePR: PersonalBest | null,
    e1RMPR: PersonalBest | null
  }> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data: logs, error } = await supabase
      .from('set_logs')
      .select(`
        weight, reps, created_at, exercise_id,
        exercises!inner(name),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('exercise_id', exerciseId)

    if (error || !logs || logs.length === 0) {
      return { weightPR: null, repsPR: null, volumePR: null, e1RMPR: null }
    }

    const prs = {
      weightPR: logs[0],
      repsPR: logs[0],
      volumePR: logs[0],
      e1RMPR: logs[0]
    }

    logs.forEach(log => {
      const volume = log.weight * log.reps
      const e1RM = this.calculateE1RM(log.weight, log.reps)
      
      if (log.weight > prs.weightPR.weight) prs.weightPR = log
      if (log.reps > prs.repsPR.reps) prs.repsPR = log
      if (volume > (prs.volumePR.weight * prs.volumePR.reps)) prs.volumePR = log
      if (e1RM > this.calculateE1RM(prs.e1RMPR.weight, prs.e1RMPR.reps)) prs.e1RMPR = log
    })

    const mapToPB = (log: any): PersonalBest => ({
      exercise_id: log.exercise_id,
      exercise_name: log.exercises.name,
      weight: log.weight,
      reps: log.reps,
      volume: log.weight * log.reps,
      e1RM: this.calculateE1RM(log.weight, log.reps),
      logged_at: log.created_at
    })

    return {
      weightPR: mapToPB(prs.weightPR),
      repsPR: mapToPB(prs.repsPR),
      volumePR: mapToPB(prs.volumePR),
      e1RMPR: mapToPB(prs.e1RMPR)
    }
  }

  static async getRecentPRs(supabase: SupabaseClient, userId: string, limit = 5): Promise<PersonalBest[]> {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user || user.id !== userId) {
      throw new Error('Unauthorized')
    }

    const { data: logs, error } = await supabase
      .from('set_logs')
      .select(`
        weight, reps, created_at, exercise_id,
        exercises!inner(name),
        workout_logs!inner(user_id)
      `)
      .eq('workout_logs.user_id', userId)
      .eq('is_pr', true)
      .order('created_at', { ascending: false })
      .limit(limit)

    if (error || !logs) return []

    return logs.map(log => ({
      exercise_id: log.exercise_id,
      exercise_name: (log.exercises as any).name,
      weight: log.weight,
      reps: log.reps,
      volume: log.weight * log.reps,
      e1RM: this.calculateE1RM(log.weight, log.reps),
      logged_at: log.created_at || new Date().toISOString()
    }))
  }

  /**
   * Identifies if a new set is a PR across any category.
   */
  static async checkNewSetForPRs(supabase: SupabaseClient, userId: string, exerciseId: string, weight: number, reps: number): Promise<{
    isWeightPR: boolean,
    isRepsPR: boolean,
    isVolumePR: boolean,
    isE1RMPR: boolean
  }> {
    const currentPRs = await this.getExercisePRs(supabase, userId, exerciseId)
    const volume = weight * reps
    const e1RM = this.calculateE1RM(weight, reps)

    return {
      isWeightPR: !currentPRs.weightPR || weight > currentPRs.weightPR.weight,
      isRepsPR: !currentPRs.repsPR || reps > currentPRs.repsPR.reps,
      isVolumePR: !currentPRs.volumePR || volume > currentPRs.volumePR.volume,
      isE1RMPR: !currentPRs.e1RMPR || e1RM > currentPRs.e1RMPR.e1RM
    }
  }
}
