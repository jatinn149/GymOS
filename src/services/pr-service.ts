
import { createAdminClient } from '@/utils/supabase/admin'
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
  // Epley Formula: e1RM = Weight × (1 + Reps / 30)
  static calculateE1RM(weight: number, reps: number): number {
    if (reps === 0) return 0
    if (reps === 1) return weight
    return Math.round(weight * (1 + reps / 30) * 10) / 10
  }

  static async getExercisePRs(userId: string, exerciseId: string): Promise<{
    weightPR: PersonalBest | null,
    repsPR: PersonalBest | null,
    volumePR: PersonalBest | null,
    e1RMPR: PersonalBest | null
  }> {
    const adminClient = await createAdminClient()
    const { data: logs, error } = await adminClient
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

  static async getRecentPRs(userId: string, limit = 5): Promise<PersonalBest[]> {
    const adminClient = await createAdminClient()
    const { data: logs, error } = await adminClient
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
  static async checkNewSetForPRs(userId: string, exerciseId: string, weight: number, reps: number): Promise<{
    isWeightPR: boolean,
    isRepsPR: boolean,
    isVolumePR: boolean,
    isE1RMPR: boolean
  }> {
    const currentPRs = await this.getExercisePRs(userId, exerciseId)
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
