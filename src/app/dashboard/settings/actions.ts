'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const user = await getAuthenticatedUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const updates = {
    current_weight: parseFloat(formData.get('current_weight') as string) || null,
    height: parseFloat(formData.get('height') as string) || null,
    goal: formData.get('goal') as string,
    ai_aggressiveness: formData.get('ai_aggressiveness') as string,
    hydration_target: parseFloat(formData.get('hydration_target') as string) || 4500,
    protein_multiplier: parseFloat(formData.get('protein_multiplier') as string) || 1.8,
    experience_level: formData.get('experience_level') as string,
    updated_at: new Date().toISOString()
  }

  const supabase = await createClient()
  const { error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', user.id)

  if (error) {
    return { error: error.message }
  }

  revalidatePath('/dashboard/settings')
  return { success: true }
}
