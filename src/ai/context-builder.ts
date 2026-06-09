import { WorkoutService } from '@/services/workout-service'
import { AIService } from '@/services/ai-service'
import { createClient } from '@/utils/supabase/server'

export class AIContextBuilder {
  static async getContextForExercise(userId: string, exerciseId: string, exerciseName: string) {
    const supabase = await createClient()
    
    // 1. Get user settings
    const { data: user } = await supabase
      .from('users')
      .select('ai_aggressiveness, goal, experience_level')
      .eq('id', userId)
      .single()

    // 2. Get exercise history (last 5 sessions)
    const history = await WorkoutService.getExerciseHistory(supabase, userId, exerciseId, 5)

    // 3. Get Personal Best
    const pb = await WorkoutService.getPersonalBest(supabase, userId, exerciseId)

    // 4. Get recent recovery trend
    const { data: recovery } = await supabase
      .from('recovery_metrics')
      .select('readiness_score')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(1)
      .single()

    return {
      exerciseName,
      history: history.map(h => ({
        date: h.workout_logs.started_at,
        weight: h.weight,
        reps: h.reps,
        rpe: h.rpe
      })),
      pb,
      userSettings: user,
      readiness: recovery?.readiness_score || 80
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
        recommendation: [{ set: 1, weight: 0, reps: "8-12" }],
        reasoning: "No history found. Start with a comfortable weight to establish a baseline.",
        overload_type: "baseline",
        confidence: 0.5
      }
    }

    const recommendation = await AIService.generateRecommendation(
      context.exerciseName,
      context.history,
      context.userSettings
    )

    // Save to database for dashboard consumption
    await supabase.from('ai_recommendations').insert({
      user_id: userId,
      recommendation_json: recommendation
    })

    return recommendation
  }
}
