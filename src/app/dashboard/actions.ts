'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'
import { WorkoutService } from '@/services/workout-service'

import { seedExercises } from '@/app/dashboard/workouts/seed-action'

export async function completeOnboarding(payload: any) {
  // 1. Verify user session using header-optimized auth helper
  const user = await getAuthenticatedUser()
  
  if (!user) {
    console.error('[Action] Onboarding Verification Failed: No user')
    return { error: 'Unauthorized session' }
  }

  // 2. Security Check: ID Mismatch
  if (payload.id !== user.id) {
    console.error('[Action] Identity Mismatch!')
    return { error: 'Identity mismatch' }
  }

  // 3. ROOT FIX: Use the user-scoped client since RLS policies are now declared
  const authClient = await createClient()
  console.log('[Action] Syncing profile using user-scoped client...')

  const { error: dbError } = await authClient
    .from('users')
    .upsert(payload)

  if (dbError) {
    console.error('[Action] Critical DB Error:', dbError)
    return { error: dbError.message }
  }

  console.log('[Action] Profile synced successfully.')

  const autoLevels = ['beginner', 'intermediate', 'advanced']
  // Assign default workout template if split != Custom and experience_level is supported
  if (payload.experience_level && autoLevels.includes(payload.experience_level) && payload.preferred_split && payload.preferred_split !== 'Custom') {
    try {
      console.log('[Action] Running seedExercises to ensure beginner exercises exist...')
      await seedExercises()
      console.log(`[Action] Assigning default template for split ${payload.preferred_split}...`)
      await WorkoutService.assignDefaultTemplate(
        authClient,
        user.id,
        payload.experience_level,
        payload.preferred_split
      )
    } catch (assignError) {
      console.error('[Action] Failed to assign default template during onboarding:', assignError)
    }
  }

  // 4. Force cache reset
  revalidatePath('/dashboard')
  revalidatePath('/')
  
  return { success: true }
}

export async function logHydrationAction(amountMl: number) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Unauthorized' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('hydration_logs')
    .insert({
      user_id: user.id,
      amount_ml: amountMl,
      logged_at: new Date().toISOString()
    })
  
  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  return { success: true }
}

export async function logCreatineAction() {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Unauthorized' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('supplement_logs')
    .insert({
      user_id: user.id,
      type: 'creatine',
      amount: 5,
      logged_at: new Date().toISOString()
    })
  
  if (error) return { error: error.message }
  revalidatePath('/dashboard')
  return { success: true }
}
