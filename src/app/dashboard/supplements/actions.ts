'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { AIService } from '@/services/ai-service'
import { RecoveryService } from '@/services/recovery-service'
import { WorkoutService } from '@/services/workout-service'

export async function logCreatineAction(amount: number = 5) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('supplement_logs').insert({
    user_id: user.id,
    type: 'creatine',
    amount: amount,
    unit: 'grams'
  })

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/supplements')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function logProteinAction(amount: number) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('protein_logs').insert({
    user_id: user.id,
    amount: amount
  })

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/supplements')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function logHydrationAction(amountMl: number) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('hydration_logs').insert({
    user_id: user.id,
    amount_ml: amountMl
  })

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/supplements')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function generateRecoveryInsightAction() {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()

  // 1. Check if insight exists for today
  const existing = await RecoveryService.getLatestRecoveryInsight(supabase, user.id)
  const today = new Date().toISOString().split('T')[0]
  if (existing && existing.date === today) {
    return { success: true, insight: existing.insight_text }
  }

  // 2. Gather data for AI
  const [profile, protein, hydration, creatineStreak, weightTrend, readiness] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    RecoveryService.getProteinToday(supabase, user.id),
    RecoveryService.getHydrationToday(supabase, user.id),
    RecoveryService.getCreatineStreak(supabase, user.id),
    WorkoutService.getBodyweightTrend(supabase, user.id),
    RecoveryService.getReadinessScore(supabase, user.id)
  ])

  const userProfile = profile.data
  const weight = userProfile?.current_weight || 80
  const proteinGoal = RecoveryService.calculateProteinGoal(weight, userProfile?.protein_multiplier || 1.8)
  const hydrationGoal = RecoveryService.calculateHydrationGoal(weight)

  const data = {
    proteinAdherence: Math.round((protein / proteinGoal) * 100),
    hydrationAdherence: Math.round((hydration / hydrationGoal) * 100),
    creatineConsistency: creatineStreak,
    workoutLoad: readiness.recommendation,
    recoveryScore: readiness.recovery_score,
    bodyweightTrend: weightTrend.change > 0 ? 'increasing' : weightTrend.change < 0 ? 'decreasing' : 'stable'
  }

  // 3. Call AI
  const insight = await AIService.generateRecoveryInsight(data)

  // 4. Save
  await RecoveryService.saveRecoveryInsight(supabase, user.id, insight)

  revalidatePath('/dashboard/supplements')
  return { success: true, insight }
}

export async function logSupplementAction(type: string, amount: number = 1, unit: string = 'servings') {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase.from('supplement_logs').insert({
    user_id: user.id,
    type: type,
    amount: amount,
    unit: unit,
    logged_at: new Date().toISOString()
  })

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/supplements')
  revalidatePath('/dashboard')
  return { success: true }
}

export async function undoLastProteinAction() {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  
  // Find the last protein log for the user logged today
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const { data, error: fetchError } = await supabase
    .from('protein_logs')
    .select('id')
    .eq('user_id', user.id)
    .gte('logged_at', today.toISOString())
    .order('logged_at', { ascending: false })
    .limit(1)
    .maybeSingle()

  if (fetchError) return { error: fetchError.message }
  if (!data) return { error: 'No logs found to undo' }

  // Delete that log
  const { error: deleteError } = await supabase
    .from('protein_logs')
    .delete()
    .eq('id', data.id)

  if (deleteError) return { error: deleteError.message }

  revalidatePath('/dashboard/supplements')
  revalidatePath('/dashboard')
  return { success: true }
}
