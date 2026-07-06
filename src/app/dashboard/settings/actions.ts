'use server'

import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { revalidatePath } from 'next/cache'

export async function updateProfile(formData: FormData) {
  const user = await getAuthenticatedUser()

  if (!user) {
    return { error: 'Not authenticated' }
  }

  const trackProtein = formData.get('track_protein') === 'on'
  const trackHydration = formData.get('track_hydration') === 'on'
  const trackSupplements = formData.get('track_supplements') === 'on'
  const selectedSupplements = formData.getAll('selected_supplements') as string[]

  const updates = {
    current_weight: parseFloat(formData.get('current_weight') as string) || null,
    height: parseFloat(formData.get('height') as string) || null,
    goal: formData.get('goal') as string,
    ai_aggressiveness: formData.get('ai_aggressiveness') as string,
    hydration_target: parseFloat(formData.get('hydration_target') as string) || 4500,
    protein_multiplier: parseFloat(formData.get('protein_multiplier') as string) || 1.8,
    experience_level: formData.get('experience_level') as string,
    creatine_usage: trackSupplements && selectedSupplements.map(s => s.toLowerCase()).includes('creatine'),
    tracking_preferences: {
      protein: trackProtein,
      hydration: trackHydration,
      supplements: trackSupplements,
      selected_supplements: selectedSupplements
    },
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
