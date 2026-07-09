import { SetLog } from '@/types/schemas'

export interface SessionHistoryItem {
  started_at: string
  sets: { weight: number, reps: number, set_number: number }[]
}

export interface ProgressionEngineOptions {
  plateauWeights?: {
    stagnationWeight: number
    consistencyWeight: number
  }
  prWeights?: {
    readinessWeight: number
    consistencyWeight: number
    stagnationWeight: number
  }
}

export class ProgressionEngine {
  /**
   * Calculates Estimated 1-Rep Max (e1RM) using Epley's linear formula:
   * e1RM = weight * (1 + reps / 30)
   * High-rep sets (>10 reps) use a dampened scaling factor to prevent strength trend skewing.
   */
  static calculateE1RM(weight: number, reps: number): number {
    if (reps <= 0) return 0
    const effectiveReps = reps > 10 ? 10 + (reps - 10) * 0.5 : reps
    return weight * (1 + effectiveReps / 30.0)
  }

  /**
   * Evaluates strength/volume plateau risk based on:
   * 1. Strength (e1RM) stagnation trend across N past sessions.
   * 2. Workout consistency (30D) where low consistency raises risk.
   */
  static calculatePlateauRisk(
    sessionHistory: SessionHistoryItem[],
    consistencyScore: number,
    options?: ProgressionEngineOptions
  ): number | string {
    const weights = options?.plateauWeights || {
      stagnationWeight: 0.8,
      consistencyWeight: 0.2
    }

    if (!sessionHistory || sessionHistory.length < 2) {
      return "Learning Strength"
    }

    // 1. Calculate max e1RM for each session
    const e1RMs = sessionHistory.map(session => {
      const sessionE1RMs = session.sets.map(s => this.calculateE1RM(s.weight, s.reps))
      return Math.max(...sessionE1RMs, 0)
    })

    // 2. Count consecutive sessions without strength/e1RM improvement
    let stagnationSessions = 0
    for (let i = 0; i < e1RMs.length - 1; i++) {
      if (e1RMs[i] <= e1RMs[i + 1]) {
        stagnationSessions++
      } else {
        break
      }
    }

    let stagnationScore = 0
    if (stagnationSessions >= 2) {
      stagnationScore = 80 // Long-term plateau
    } else if (stagnationSessions === 1) {
      stagnationScore = 40 // Stagnating
    } else {
      stagnationScore = 15 // Progressing
    }

    const consistencyScoreRisk = Math.max(0, 100 - consistencyScore)
    const finalRisk = (stagnationScore * weights.stagnationWeight) + (consistencyScoreRisk * weights.consistencyWeight)
    
    return Math.max(5, Math.min(95, Math.round(finalRisk)))
  }

  /**
   * Calculates PR (Personal Record) Potential based on:
   * 1. Recent stagnation trend (active progression creates high PR probability).
   * 2. Physiological Readiness score (neurological / physical fatigue check).
   * 3. consistencyScore (consistency drives neuromuscular adaptation).
   */
  static calculatePRPotential(
    sessionHistory: SessionHistoryItem[],
    readinessScore: number,
    consistencyScore: number,
    options?: ProgressionEngineOptions
  ): number | string {
    const weights = options?.prWeights || {
      stagnationWeight: 0.5,
      readinessWeight: 0.3,
      consistencyWeight: 0.2
    }

    if (!sessionHistory || sessionHistory.length < 2) {
      return "Building Baseline"
    }

    // 1. Calculate max e1RM for each session
    const e1RMs = sessionHistory.map(session => {
      const sessionE1RMs = session.sets.map(s => this.calculateE1RM(s.weight, s.reps))
      return Math.max(...sessionE1RMs, 0)
    })

    // 2. Count consecutive sessions without strength/e1RM improvement
    let stagnationSessions = 0
    for (let i = 0; i < e1RMs.length - 1; i++) {
      if (e1RMs[i] <= e1RMs[i + 1]) {
        stagnationSessions++
      } else {
        break
      }
    }

    let progressionFactor = 80
    if (stagnationSessions >= 2) {
      progressionFactor = 25
    } else if (stagnationSessions === 1) {
      progressionFactor = 50
    }

    const finalPotential = 
      (progressionFactor * weights.stagnationWeight) +
      (readinessScore * weights.readinessWeight) +
      (consistencyScore * weights.consistencyWeight)

    return Math.max(10, Math.min(99, Math.round(finalPotential)))
  }
}
