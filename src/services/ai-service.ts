import Groq from 'groq-sdk'
import { AIRecommendationSchema, AIRecommendation } from '@/types/schemas'

const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
})

export class AIService {
  static async generateRecommendation(
    exerciseName: string,
    history: any[],
    userSettings: any
  ): Promise<AIRecommendation> {
    const prompt = `
      You are an elite strength coach. Analyze the workout history and suggest a progressive overload for the next session.
      
      Exercise: ${exerciseName}
      History: ${JSON.stringify(history)}
      User Mode: ${userSettings.ai_aggressiveness || 'balanced'}
      
      RULES:
      1. Increase weight by NO MORE than 5% for compounds, 2.5kg for isolation.
      2. If reps were maxed out last time, increase weight.
      3. If reps were low, keep weight and aim for more reps.
      4. Suggest 3 sets.
      5. Respond ONLY with valid JSON.
      
      OUTPUT FORMAT:
      {
        "exercise_id": "...", 
        "exercise_name": "${exerciseName}",
        "recommendation": [{"set": 1, "weight": 100, "reps": "8-10"}],
        "reasoning": "...",
        "confidence": 0.9,
        "overload_type": "weight"
      }
    `

    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' },
    })

    const rawResponse = JSON.parse(completion.choices[0]?.message?.content || '{}')
    
    // Safety Validation Layer
    return this.validateAndSanitize(rawResponse)
  }

  static async generateMuscleCoachInsights(
    muscleData: { 
      muscleName: string, 
      weeklyVolumeKg: number, 
      strengthTrend: number,
      exercises: { name: string, progressionTrend: string, change30Day: number }[]
    }[]
  ): Promise<Record<string, string>> {
    const prompt = `
      You are an elite performance coach. Analyze the workout data for these muscle groups and provide a single, high-impact insight (max 2 sentences) for EACH group.
      
      DATA:
      ${JSON.stringify(muscleData)}
      
      RULES:
      1. Be direct, technical, and analytical.
      2. Focus on volume trends, plateaus, and progression.
      3. Speak as a professional coach reviewing a training log.
      4. Respond ONLY with a valid JSON object where keys are muscle names and values are the insights.
      
      FORMAT:
      {
        "Chest": "...",
        "Back": "..."
      }
    `

    const completion = await groq.chat.completions.create({
      messages: [{ role: 'user', content: prompt }],
      model: 'llama-3.3-70b-versatile',
      response_format: { type: 'json_object' },
    })

    try {
      return JSON.parse(completion.choices[0]?.message?.content || '{}')
    } catch (e) {
      console.error('Failed to parse AI coach insights', e)
      return {}
    }
  }

  private static validateAndSanitize(data: any): AIRecommendation {
    // 1. Structural Validation
    const parsed = AIRecommendationSchema.parse(data)

    // 2. Logical Safety Constraints
    parsed.recommendation = parsed.recommendation.map((set) => ({
      ...set,
      // Ensure no insane weight jumps (e.g., > 20% in one go)
      // This would require baseline weight which we'd get from context
      weight: Math.min(set.weight, 500), // Sanity cap
    }))

    return parsed
  }
}
