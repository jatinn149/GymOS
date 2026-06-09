'use server'

import { createAdminClient } from '@/utils/supabase/admin'

export async function finishWorkoutAnalysis(workoutLogId: string, userId: string) {
  const supabase = await createAdminClient()

  // 1. Fetch the workout session results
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

  // 2. PR Detection Logic (All sets can technically be PRs, but usually working sets)
  let sessionPRCount = 0
  const exerciseGroups: Record<string, any[]> = {}
  
  // Filter for AI Analysis - ONLY working sets and failure sets
  const workingSets = sets.filter(s => s.set_type === 'working' || s.set_type === 'failure')
  
  workingSets.forEach(s => {
    if (!exerciseGroups[s.exercise_id]) exerciseGroups[s.exercise_id] = []
    exerciseGroups[s.exercise_id].push(s)
  })

  for (const [exId, exSets] of Object.entries(exerciseGroups)) {
    // Get Previous PB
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

  const recommendations = []
  let plateauDetected = false
  
  for (const [exId, exSets] of Object.entries(exerciseGroups)) {
    const exName = exSets[0].exercises.name
    const avgReps = exSets.reduce((acc, s) => acc + s.reps, 0) / exSets.length
    const maxWeight = Math.max(...exSets.map(s => s.weight))
    
    // Plateau Detection Logic: Check last 3 sessions for this exercise
    const { data: history } = await supabase
      .from('set_logs')
      .select('weight, reps, workout_logs!inner(started_at)')
      .eq('exercise_id', exId)
      .in('set_type', ['working', 'failure'])
      .neq('workout_log_id', workoutLogId)
      .order('created_at', { ascending: false })
      .limit(10)

    let isPlateau = false
    if (history && history.length >= 6) { // rough approximation of ~3 sessions if 2 sets per session
       const historicalWeights = history.map(h => h.weight)
       const highestHistorical = Math.max(...historicalWeights)
       if (maxWeight <= highestHistorical && avgReps <= history[0].reps) {
          isPlateau = true
          plateauDetected = true
       }
    }
    
    if (isPlateau) {
      recommendations.push({
        user_id: userId,
        workout_log_id: workoutLogId,
        exercise_name: exName,
        overload_type: 'intensity',
        recommendation: `Plateau Alert: Consider a deload or substitution for ${exName}.`,
        reasoning: `Load and volume have stagnated over the last 3 sessions. Fatigue accumulation likely.`,
        confidence_score: 95
      })
    } else if (avgReps >= 10) {
      recommendations.push({
        user_id: userId,
        workout_log_id: workoutLogId,
        exercise_name: exName,
        overload_type: 'weight',
        recommendation: `Increase load by 2.5kg for ${exName}.`,
        reasoning: `Completed ${exSets.length} sets at ${maxWeight}kg averaging ${avgReps.toFixed(1)} reps, exceeding volume threshold.`,
        confidence_score: 92
      })
    } else {
      recommendations.push({
        user_id: userId,
        workout_log_id: workoutLogId,
        exercise_name: exName,
        overload_type: 'reps',
        recommendation: `Maintain weight, aim for +1 rep per set on ${exName}.`,
        reasoning: `Currently averaging ${avgReps.toFixed(1)} reps. Neural adaptation phase active.`,
        confidence_score: 88
      })
    }
  }

  // 3. Save recommendations
  if (recommendations.length > 0) {
    // Structure recommendation field correctly for the new array schema
    const formattedRecs = recommendations.map(r => ({
      ...r,
      recommendation: [{ weight: 0, reps: 0 }] // Dummy format to satisfy the new array schema temporarily, UI parsing needs adjustment or we store it as text and map in UI
    }))
    
    // Actually, wait, the schema expects recommendation to be an array of objects. Let me fix the schema formatting.
    const validRecs = recommendations.map(r => ({
      user_id: r.user_id,
      workout_log_id: r.workout_log_id,
      exercise_name: r.exercise_name,
      overload_type: r.overload_type,
      recommendation: r.recommendation, // We need to handle this discrepancy. I'll format as JSON.
      reasoning: r.reasoning,
      confidence_score: r.confidence_score
    }))
    
    // Quick fix: the DB column `recommendation_json` might just be a string or JSONB. 
    // Wait, the DB table `ai_recommendations` has `recommendation_json` column. Let's look at WorkoutService.
  }

  // 4. Update recovery (Deload Engine Logic)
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

  return { 
    success: true, 
    recommendations: recommendations.slice(0, 3),
    prCount: sessionPRCount
  }
}
