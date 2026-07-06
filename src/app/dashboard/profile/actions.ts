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

export async function getRecentAchievements() {
  try {
    const user = await getAuthenticatedUser()
    if (!user) return { error: 'Not authenticated', achievements: [] }

    const supabase = await createClient()
    const sixtySecondsAgo = new Date(Date.now() - 60000).toISOString()
    
    const { data, error } = await supabase
      .from('user_achievements')
      .select('achievement_id, unlocked_at')
      .eq('user_id', user.id)
      .gte('unlocked_at', sixtySecondsAgo)

    if (error) {
      console.error('Error fetching recent achievements:', error)
      return { error: error.message, achievements: [] }
    }

    const achievementsList = [
      { id: 'first_workout', title: 'Initiation', description: 'Complete your first workout', icon: '🚀' },
      { id: '10_workouts', title: 'Consistent', description: 'Complete 10 workouts', icon: '🔥' },
      { id: '50_workouts', title: 'Veteran', description: 'Complete 50 workouts', icon: '🏆' },
      { id: '100_workouts', title: 'Centurion', description: 'Complete 100 workouts', icon: '💯' },
      { id: '5_prs', title: 'Strength Surge', description: 'Break 5 personal records', icon: '⚡' },
      { id: '25_prs', title: 'Iron Specialist', description: 'Break 25 personal records', icon: '💎' },
      { id: 'streak_3', title: 'Habit Builder', description: 'Achieve a 3-day workout streak', icon: '🌱' },
      { id: 'streak_7', title: 'Weekly Warrior', description: 'Achieve a 7-day workout streak', icon: '🗓️' },
      { id: 'streak_30', title: 'Dedicated Athlete', description: 'Achieve a 30-day workout streak', icon: '🦁' },
      { id: 'streak_100', title: 'Unstoppable', description: 'Achieve a 100-day streak', icon: '♾️' },
      { id: 'volume_10k', title: 'Tonnage Titan', description: 'Lift a total volume of 10,000 kg', icon: '🏋️' },
      { id: 'volume_100k', title: 'Iron Giant', description: 'Lift a total volume of 100,000 kg', icon: '🏛️' }
    ]

    const mapped = (data || []).map(row => {
      const meta = achievementsList.find(a => a.id === row.achievement_id)
      return {
        id: row.achievement_id,
        title: meta?.title || 'Achievement Unlocked',
        description: meta?.description || '',
        icon: meta?.icon || '🏆',
        unlocked_at: row.unlocked_at
      }
    })

    return { success: true, achievements: mapped }
  } catch (error: any) {
    console.error('[getRecentAchievements] Server action failed:', error)
    return { success: false, error: error?.message || 'Server action failed', achievements: [] }
  }
}
