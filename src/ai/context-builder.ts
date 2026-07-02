import { WorkoutService } from '@/services/workout-service'
import { AIService } from '@/services/ai-service'
import { createClient } from '@/utils/supabase/server'

export class AIContextBuilder {
  static async getContextForExercise(userId: string, exerciseId: string, exerciseName: string) {
    const supabase = await createClient()
    
    // 1. Get user settings with try-catch fallback
    let userSettings = { ai_aggressiveness: 'balanced', goal: 'strength', experience_level: 'intermediate' }
    try {
      const { data: user } = await supabase
        .from('users')
        .select('ai_aggressiveness, goal, experience_level')
        .eq('id', userId)
        .maybeSingle()
      if (user) {
        userSettings = {
          ai_aggressiveness: user.ai_aggressiveness || 'balanced',
          goal: user.goal || 'strength',
          experience_level: user.experience_level || 'intermediate'
        }
      }
    } catch (err) {
      console.warn('[AIContextBuilder] Failed to load user settings, using defaults:', err)
    }

    // 2. Get exercise history (last 5 sessions)
    let history: any[] = []
    try {
      const dbHistory = await WorkoutService.getExerciseHistory(supabase, userId, exerciseId, 5)
      history = (dbHistory || []).map(h => ({
        date: h.workout_logs?.started_at || new Date().toISOString(),
        weight: h.weight,
        reps: h.reps,
        rpe: h.rpe
      }))
    } catch (err) {
      console.warn('[AIContextBuilder] Failed to load exercise history:', err)
    }

    // 3. Get Personal Best
    let pb = null
    try {
      pb = await WorkoutService.getPersonalBest(supabase, userId, exerciseId)
    } catch (err) {
      console.warn('[AIContextBuilder] Failed to load personal best:', err)
    }

    // 4. Get recent recovery trend
    let readiness = 80
    try {
      const { data: recovery } = await supabase
        .from('recovery_metrics')
        .select('readiness_score')
        .eq('user_id', userId)
        .order('date', { ascending: false })
        .limit(1)
        .maybeSingle()
      if (recovery) {
        readiness = recovery.readiness_score
      }
    } catch (err) {
      console.warn('[AIContextBuilder] Failed to load recovery metrics:', err)
    }

    return {
      exerciseName,
      history,
      pb,
      userSettings,
      readiness
    }
  }

  static async getRecommendation(userId: string, exerciseId: string, exerciseName: string) {
    const context = await this.getContextForExercise(userId, exerciseId, exerciseName)
    const supabase = await createClient()
    
    // Check if we have enough data
    if (!context.history.length) {
      return {
        exercise_id: exerciseId,
        exercise_name: exerciseName,
        recommendation: [{ weight: 0, reps: 10 }, { weight: 0, reps: 10 }, { weight: 0, reps: 10 }],
        reasoning: "No history found. Start with a comfortable weight to establish a baseline.",
        overload_type: "reps" as const,
        confidence_score: 50
      }
    }

    // Wrap in try-catch to guarantee response even if Groq is totally down
    let recommendation
    try {
      recommendation = await AIService.generateRecommendation(
        context.exerciseName,
        context.history,
        context.userSettings
      )
      recommendation.exercise_id = exerciseId
    } catch (err) {
      console.error('[AIContextBuilder] AIService call threw directly:', err)
      recommendation = {
        exercise_id: exerciseId,
        exercise_name: exerciseName,
        recommendation: [{ weight: 0, reps: 10 }, { weight: 0, reps: 10 }, { weight: 0, reps: 10 }],
        reasoning: "Failed to generate AI recommendation. Standard baseline protocol active.",
        overload_type: "reps" as const,
        confidence_score: 50
      }
    }

    // Save to database for dashboard consumption defensively
    try {
      await supabase.from('ai_recommendations').insert({
        user_id: userId,
        recommendation_json: recommendation
      })
    } catch (dbError) {
      console.error('[AIContextBuilder] Failed to save AI recommendation to database:', dbError)
    }

    return recommendation
  }
}
