'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { ProfileService } from '@/services/profile-service'
import { AIService } from '@/services/ai-service'
import { RecoveryService } from '@/services/recovery-service'
import { WorkoutService } from '@/services/workout-service'
import { PRService } from '@/services/pr-service'
import { revalidatePath } from 'next/cache'

export async function finishWorkoutAnalysis(workoutLogId: string, userId: string) {
  // 1. Authenticate user session using header-optimized helper
  const user = await getAuthenticatedUser()
  if (!user || user.id !== userId) {
    return { success: false, error: 'Unauthorized: Session identity mismatch' }
  }

  const supabase = await createClient()

  // 2. Validate that the workout log actually belongs to the authenticated user
  const { data: logOwnerCheck, error: ownerError } = await supabase
    .from('workout_logs')
    .select('user_id')
    .eq('id', workoutLogId)
    .single()

  if (ownerError || !logOwnerCheck || logOwnerCheck.user_id !== user.id) {
    console.error('[analysis-action] Owner verification failed:', ownerError)
    return { success: false, error: 'Unauthorized: Workout session access denied' }
  }

  // 3. Fetch the workout session results
  const { data: sets, error: setsError } = await supabase
    .from('set_logs')
    .select(`
      id,
      weight,
      reps,
      exercise_id,
      is_pr,
      set_type,
      exercises (name, primary_muscle, category)
    `)
    .eq('workout_log_id', workoutLogId)

  if (setsError || !sets) return { success: false, error: 'Could not fetch session data' }

  // 4. PR Detection Logic
  let sessionPRCount = 0
  const exerciseGroups: Record<string, any[]> = {}
  
  // Filter for AI Analysis - ONLY working sets and failure sets
  const workingSets = sets.filter(s => s.set_type === 'working' || s.set_type === 'failure')
  
  workingSets.forEach(s => {
    if (!exerciseGroups[s.exercise_id]) exerciseGroups[s.exercise_id] = []
    exerciseGroups[s.exercise_id].push(s)
  })

  for (const [exId, exSets] of Object.entries(exerciseGroups)) {
    // Get Previous PB using user-scoped client
    const { data: previousPB } = await supabase
      .from('set_logs')
      .select('weight, reps')
      .eq('exercise_id', exId)
      .eq('is_pr', true)
      .neq('workout_log_id', workoutLogId)
      .order('weight', { ascending: false })
      .limit(1)
      .maybeSingle()

    const prevWeight = previousPB?.weight || 0
    const prevReps = previousPB?.reps || 0

    for (const set of exSets) {
      const isNewPR = set.weight > prevWeight || (set.weight === prevWeight && set.reps > prevReps)
      
      if (isNewPR) {
        await supabase.from('set_logs').update({ is_pr: true }).eq('id', set.id)
        set.is_pr = true
        sessionPRCount++
      }
    }
  }

  // Load user details for context building
  const { data: userProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', userId)
    .maybeSingle()

  const trackingPrefs = (userProfile?.tracking_preferences as any) || {
    protein: false,
    hydration: false,
    supplements: false,
    selected_supplements: []
  }

  // Gather additional context parallelly
  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const [proteinToday, hydrationToday, loggedSups, consistencyScore, recentPRs] = await Promise.all([
    trackingPrefs.protein ? RecoveryService.getProteinToday(supabase, userId) : Promise.resolve(0),
    trackingPrefs.hydration ? RecoveryService.getHydrationToday(supabase, userId) : Promise.resolve(0),
    trackingPrefs.supplements
      ? supabase
          .from('supplement_logs')
          .select('type')
          .eq('user_id', userId)
          .gte('logged_at', todayStart.toISOString())
      : Promise.resolve({ data: [] }),
    WorkoutService.getConsistencyScore(supabase, userId, 30),
    PRService.getRecentPRs(supabase, userId, 3)
  ])

  const weight = userProfile?.current_weight || 80
  const proteinGoal = RecoveryService.calculateProteinGoal(weight, userProfile?.protein_multiplier || 1.8)
  const hydrationGoal = RecoveryService.calculateHydrationGoal(
    weight, 
    userProfile?.hydration_multiplier || 35,
    'medium',
    userProfile?.ai_aggressiveness || 'balanced',
    userProfile?.hydration_target
  )

  const supplementsTaken = loggedSups?.data ? loggedSups.data.map((s: any) => s.type) : []

  const richUserSettings = {
    ai_aggressiveness: userProfile?.ai_aggressiveness || 'balanced',
    goal: userProfile?.goal || 'strength',
    experience_level: userProfile?.experience_level || 'intermediate',
    protein_enabled: trackingPrefs.protein,
    protein_intake: proteinToday,
    protein_goal: proteinGoal,
    hydration_enabled: trackingPrefs.hydration,
    hydration_intake: hydrationToday,
    hydration_goal: hydrationGoal,
    supplements_enabled: trackingPrefs.supplements,
    supplements_taken: supplementsTaken,
    recent_prs: recentPRs,
    consistency_score: consistencyScore,
    readiness_score: 80 // baseline fallback
  }

  const recommendations = []
  let plateauDetected = false

  const promises = Object.entries(exerciseGroups).map(async ([exId, exSets]) => {
    const exName = exSets[0].exercises.name
    const avgReps = exSets.reduce((acc, s) => acc + s.reps, 0) / exSets.length
    const maxWeight = Math.max(...exSets.map(s => s.weight))
    
    // Fetch exercise history
    const { data: history } = await supabase
      .from('set_logs')
      .select('weight, reps, workout_logs!inner(started_at)')
      .eq('exercise_id', exId)
      .in('set_type', ['working', 'failure'])
      .neq('workout_log_id', workoutLogId)
      .order('created_at', { ascending: false })
      .limit(10)

    const historyFormatted = (history || []).map(h => ({
      date: (Array.isArray(h.workout_logs) ? h.workout_logs[0]?.started_at : (h.workout_logs as any)?.started_at) || new Date().toISOString(),
      weight: h.weight,
      reps: h.reps
    }))

    // Calculate baseline heuristic first (our fallback)
    let isPlateau = false
    if (history && history.length >= 6) {
       const historicalWeights = history.map(h => h.weight)
       const highestHistorical = Math.max(...historicalWeights)
       if (maxWeight <= highestHistorical && avgReps <= history[0].reps) {
          isPlateau = true
          plateauDetected = true
       }
    }

    let fallbackRec;
    if (isPlateau) {
      fallbackRec = {
        overload_type: 'intensity',
        recommendation: [{ weight: maxWeight, reps: Math.max(1, Math.floor(avgReps * 0.7)) }],
        reasoning: `Plateau Alert: Consider a deload or substitution for ${exName}. Load and volume have stagnated.`,
        confidence_score: 95
      }
    } else if (avgReps >= 10) {
      fallbackRec = {
        overload_type: 'weight',
        recommendation: [{ weight: maxWeight + 2.5, reps: Math.floor(avgReps) }],
        reasoning: `Completed ${exSets.length} sets at ${maxWeight}kg averaging ${avgReps.toFixed(1)} reps, exceeding volume threshold. Increase load.`,
        confidence_score: 92
      }
    } else {
      fallbackRec = {
        overload_type: 'reps',
        recommendation: [{ weight: maxWeight, reps: Math.floor(avgReps) + 1 }],
        reasoning: `Currently averaging ${avgReps.toFixed(1)} reps. Neural adaptation phase active. Aim for +1 rep.`,
        confidence_score: 88
      }
    }

    // Try calling AIService.generateRecommendation for true AI insight
    try {
      const aiRec = await AIService.generateRecommendation(exName, historyFormatted, richUserSettings)
      return {
        user_id: userId,
        workout_log_id: workoutLogId,
        exercise_name: exName,
        overload_type: aiRec.overload_type,
        recommendation: aiRec.recommendation,
        reasoning: aiRec.reasoning,
        confidence_score: aiRec.confidence_score
      }
    } catch (err) {
      console.warn(`[analysis-action] AI Coach generation failed for ${exName}, using fallback:`, err)
      return {
        user_id: userId,
        workout_log_id: workoutLogId,
        exercise_name: exName,
        ...fallbackRec
      }
    }
  })

  const resolvedRecommendations = await Promise.all(promises)
  recommendations.push(...resolvedRecommendations)

  // 5. Update recovery (Deload Engine Logic)
  const readiness = plateauDetected ? 40 : Math.max(70 - (workingSets.length * 2), 50)
  const fatigue = plateauDetected ? 80 : Math.min(30 + (workingSets.length * 2), 90)
  
  const recoveryRec = plateauDetected 
    ? "SYSTEM WARNING: Accumulated fatigue detected. -30% volume recommended for next 7 days."
    : "Central nervous system functioning optimally. Proceed with standard progressive overload."

  await supabase.from('recovery_metrics').upsert({
    user_id: userId,
    date: new Date().toISOString().split('T')[0],
    readiness_score: readiness,
    recovery_score: readiness + 10,
    fatigue_level: fatigue,
    recommendation: recoveryRec
  })

  // Format valid recommendations for DB Insertion
  const dbRecs = recommendations.map(r => ({
     user_id: userId,
     workout_log_id: workoutLogId,
     recommendation_json: {
        exercise_name: r.exercise_name,
        overload_type: r.overload_type,
        recommendation: r.recommendation,
        reasoning: r.reasoning,
        confidence_score: r.confidence_score
     }
  }))

  if (dbRecs.length > 0) {
    await supabase.from('ai_recommendations').insert(dbRecs)
  }

  // 6. Trigger achievement evaluation and persistence
  try {
    const stats = await ProfileService.getAthleteStats(supabase, userId)
    
    // Fetch currently persisted achievements first
    const { data: dbAchievements } = await supabase
      .from('user_achievements')
      .select('achievement_id')
      .eq('user_id', userId)

    const dbMap = new Map<string, string>()
    if (dbAchievements) {
      dbAchievements.forEach((r: { achievement_id: string }) => {
        dbMap.set(r.achievement_id, '')
      })
    }

    await ProfileService.evaluateAndPersistAchievements(supabase, userId, stats, dbMap)
  } catch (achError) {
    console.error('[analysis-action] Error triggering achievement evaluation post-workout:', achError)
  }

  // Purge Next.js router cache for all server component pages dependent on workout data
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/history')
  revalidatePath('/dashboard/analytics')
  revalidatePath('/dashboard/workouts')

  return { 
    success: true, 
    recommendations: recommendations.slice(0, 3),
    prCount: sessionPRCount
  }
}
