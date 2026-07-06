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
    try {
      if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is not configured.')
      }

      let contextStr = ''
      if (userSettings) {
        if (userSettings.goal) contextStr += `Goal: ${userSettings.goal}\n`
        if (userSettings.experience_level) contextStr += `Experience: ${userSettings.experience_level}\n`
        if (userSettings.consistency_score !== undefined) contextStr += `Workout Consistency (30D): ${userSettings.consistency_score}%\n`
        if (userSettings.readiness_score !== undefined) contextStr += `Physiological Readiness: ${userSettings.readiness_score}%\n`
        if (userSettings.protein_enabled && userSettings.protein_intake !== undefined) {
          contextStr += `Protein Intake Today: ${userSettings.protein_intake}g / ${userSettings.protein_goal}g\n`
        }
        if (userSettings.hydration_enabled && userSettings.hydration_intake !== undefined) {
          contextStr += `Hydration Today: ${userSettings.hydration_intake}ml / ${userSettings.hydration_goal}ml\n`
        }
        if (userSettings.supplements_enabled && userSettings.supplements_taken) {
          contextStr += `Supplements Logged Today: ${userSettings.supplements_taken.join(', ')}\n`
        }
        if (userSettings.recent_prs && userSettings.recent_prs.length > 0) {
          contextStr += `Recent PRs: ${JSON.stringify(userSettings.recent_prs)}\n`
        }
      }

      const prompt = `
        You are an elite strength coach. Analyze the workout history and suggest a progressive overload for the next session.
        
        Exercise: ${exerciseName}
        History: ${JSON.stringify(history)}
        User Mode: ${userSettings?.ai_aggressiveness || 'balanced'}
        
        Additional User Context:
        ${contextStr || 'No additional recovery or consistency metrics available.'}
        
        RULES:
        1. Increase weight by NO MORE than 5% for compounds, 2.5kg for isolation.
        2. If reps were maxed out last time, increase weight.
        3. If reps were low, keep weight and aim for more reps.
        4. Suggest 3 sets.
        5. Respond ONLY with valid JSON.
        6. In the "reasoning" property, incorporate the physiological context (protein, hydration, recovery status, consistency, goal, or experience level) if it is provided. Write a professional, high-impact insight.
        
        OUTPUT FORMAT:
        {
          "exercise_id": "", 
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
      return this.validateAndSanitize(rawResponse, exerciseName)
    } catch (error) {
      console.error('[AIService] generateRecommendation failed. Falling back to progressive overload heuristics:', error)
      
      // Heuristic fallback logic
      let weight = 40
      let reps = 8
      let overloadType: 'weight' | 'reps' | 'volume' | 'intensity' = 'reps'
      let reasoning = 'AI subsystem offline. Initializing default baseline protocol.'

      if (history && history.length > 0) {
        // Sort history by date/created_at descending
        const sortedHistory = [...history].sort((a, b) => {
          const dateA = new Date(a.date || a.created_at || 0).getTime()
          const dateB = new Date(b.date || b.created_at || 0).getTime()
          return dateB - dateA
        })
        const lastSession = sortedHistory[0]
        
        if (lastSession && typeof lastSession.weight === 'number' && typeof lastSession.reps === 'number') {
          weight = lastSession.weight
          reps = lastSession.reps
          
          if (reps >= 10) {
            // Progression: increment weight
            const isCompound = ['bench', 'squat', 'deadlift', 'press', 'row'].some(word => 
              exerciseName.toLowerCase().includes(word)
            )
            const increment = isCompound ? Math.max(2.5, Math.round((weight * 0.05) / 2.5) * 2.5) : 2.5
            weight = weight + increment
            overloadType = 'weight'
            reasoning = `AI subsystem offline. Target volume completed in previous session. Incremented load by ${increment}kg.`
          } else {
            // Progression: increase reps
            reps = reps + 1
            overloadType = 'reps'
            reasoning = `AI subsystem offline. Target repetition range not completed yet. Aiming for +1 rep at ${weight}kg.`
          }
        }
      }

      return {
        exercise_id: '',
        exercise_name: exerciseName,
        recommendation: [
          { weight, reps },
          { weight, reps },
          { weight, reps }
        ],
        reasoning,
        confidence_score: 80,
        overload_type: overloadType
      }
    }
  }

  static async generateMuscleCoachInsights(
    muscleData: { 
      muscleName: string, 
      weeklyVolumeKg: number, 
      strengthTrend: number,
      exercises: { name: string, progressionTrend: string, change30Day: number }[]
    }[]
  ): Promise<Record<string, string>> {
    try {
      if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is not configured.')
      }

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

      return JSON.parse(completion.choices[0]?.message?.content || '{}')
    } catch (e) {
      console.error('[AIService] generateMuscleCoachInsights failed. Using heuristic insights fallback:', e)
      
      const fallbackInsights: Record<string, string> = {}
      muscleData.forEach(m => {
        if (m.strengthTrend > 0) {
          fallbackInsights[m.muscleName] = `Positive progression trend (+${m.strengthTrend}%) observed in ${m.muscleName}. Maintain progressive overload intensity.`
        } else if (m.strengthTrend < 0) {
          fallbackInsights[m.muscleName] = `Stagnation detected in ${m.muscleName} progression. Consider deloading volume or switching variation patterns.`
        } else {
          fallbackInsights[m.muscleName] = `Volume levels are steady for ${m.muscleName}. Ensure recovery compliance matches training loads.`
        }
      })
      return fallbackInsights
    }
  }

  static async generateRecoveryInsight(
    recoveryData: {
      proteinAdherence: number,
      hydrationAdherence: number,
      creatineConsistency: number,
      workoutLoad: string,
      recoveryScore: number,
      bodyweightTrend: string
    }
  ): Promise<string> {
    try {
      if (!process.env.GROQ_API_KEY) {
        throw new Error('GROQ_API_KEY is not configured.')
      }

      const prompt = `
        You are an elite recovery specialist. Analyze the athlete's adherence data and provide a single, high-impact insight (max 3 sentences).
        
        DATA:
        ${JSON.stringify(recoveryData)}
        
        RULES:
        1. Be extremely concise.
        2. Identify the single most important factor for recovery today.
        3. Use a professional, Mission Control tone.
        4. Focus on how adherence supports the workout load.
        5. Respond ONLY with the insight text.
      `

      const completion = await groq.chat.completions.create({
        messages: [{ role: 'user', content: prompt }],
        model: 'llama-3.3-70b-versatile',
      })

      return completion.choices[0]?.message?.content || "Data analysis complete. Adherence is optimal."
    } catch (error) {
      console.error('[AIService] generateRecoveryInsight failed. Using local recovery heuristic fallback:', error)
      
      let insight = "Adherence metrics are stable. Ensure 7-8 hours of sleep and keep recovery hydration levels steady."
      if (recoveryData.proteinAdherence < 70) {
        insight = `Protein intake is below target (${recoveryData.proteinAdherence}%). Prioritize high-quality amino acids immediately to support muscle protein synthesis.`
      } else if (recoveryData.hydrationAdherence < 70) {
        insight = `Hydration levels are critical (${recoveryData.hydrationAdherence}%). Restore fluid levels with electrolyte-infused water to prevent output stalls.`
      } else if (recoveryData.recoveryScore < 50) {
        insight = `Physical recovery score has depleted (${recoveryData.recoveryScore}%). Recommend reducing training volume or planning a tactical deload session.`
      }
      return insight
    }
  }

  private static validateAndSanitize(data: any, exerciseName: string): AIRecommendation {
    // Map confidence (0.0 - 1.0) from LLM to confidence_score (0 - 100) if needed
    if (typeof data.confidence === 'number' && data.confidence_score === undefined) {
      data.confidence_score = Math.round(data.confidence * 100)
    }

    // Ensure exercise_id is set
    if (data.exercise_id === undefined) {
      data.exercise_id = ''
    }

    // 1. Structural Validation
    const parsed = AIRecommendationSchema.parse(data)

    // 2. Logical Safety Constraints
    parsed.recommendation = parsed.recommendation.map((set) => ({
      ...set,
      weight: Math.min(Math.max(0, set.weight), 500), // Sanity bounds
    }))

    if (!parsed.exercise_name) {
      parsed.exercise_name = exerciseName
    }

    return parsed
  }
}
