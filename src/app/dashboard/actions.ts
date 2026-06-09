'use server'

import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { revalidatePath } from 'next/cache'

export async function completeOnboarding(payload: any) {
  // 1. We still use the standard client to VERIFY the user session exists
  const authClient = await createClient()
  const { data: { user }, error: authError } = await authClient.auth.getUser()
  
  if (authError || !user) {
    console.error('[Action] Auth Verification Failed:', authError)
    return { error: 'Unauthorized session' }
  }

  // 2. Security Check: ID Mismatch
  if (payload.id !== user.id) {
    console.error('[Action] Identity Mismatch!')
    return { error: 'Identity mismatch' }
  }

  // 3. ROOT FIX: Use Admin Client to bypass RLS for profile initialization
  // This is the optimal way to handle "First Row" creation
  const adminClient = await createAdminClient()
  console.log('[Action] Using Admin Privileges for profile sync...')

  const { error: dbError } = await adminClient
    .from('users')
    .upsert(payload)

  if (dbError) {
    console.error('[Action] Critical Admin DB Error:', dbError)
    return { error: dbError.message }
  }

  console.log('[Action] Profile synced successfully via Service Role.')

  // 4. Force cache reset
  revalidatePath('/dashboard')
  revalidatePath('/')
  
  return { success: true }
}

export async function logHydrationAction(amountMl: number) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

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
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return { error: 'Unauthorized' }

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
