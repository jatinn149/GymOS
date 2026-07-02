'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateAIAggressiveness(mode: string) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('users')
    .update({ ai_aggressiveness: mode })
    .eq('id', user.id)

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/profile')
  return { success: true }
}

export async function updateProfileAvatar(url: string) {
  const user = await getAuthenticatedUser()
  if (!user) return { error: 'Not authenticated' }

  const supabase = await createClient()
  const { error } = await supabase
    .from('users')
    .update({ avatar_url: url })
    .eq('id', user.id)

  if (error) return { error: error.message }
  
  revalidatePath('/dashboard/profile')
  revalidatePath('/dashboard')
  return { success: true }
}
