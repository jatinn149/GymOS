'use server'

import { createAdminClient } from '@/utils/supabase/admin'
import { getAuthenticatedUser } from '@/utils/supabase/server'

export async function seedExercises() {
  const user = await getAuthenticatedUser()
  if (!user) {
    return { success: false, error: 'Unauthorized' }
  }

  const supabase = await createAdminClient()

  const exercises = [
    // BICEPS
    { name: 'Bayesian Curl', primary_muscle: 'Biceps', secondary_muscles: ['Forearms'], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Preacher Curl', primary_muscle: 'Biceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Incline Dumbbell Curl', primary_muscle: 'Biceps', secondary_muscles: [], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Cable Hammer Curl', primary_muscle: 'Biceps', secondary_muscles: ['Forearms'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Dumbbell Hammer Curl', primary_muscle: 'Biceps', secondary_muscles: ['Forearms'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },

    // TRICEPS
    { name: 'Close Grip Bench Press', primary_muscle: 'Triceps', secondary_muscles: ['Chest', 'Shoulders'], difficulty_level: 3, category: 'compound', movement_pattern: 'push' },
    { name: 'Bench Dips', primary_muscle: 'Triceps', secondary_muscles: ['Chest', 'Shoulders'], difficulty_level: 1, category: 'isolation', movement_pattern: 'push' },
    { name: 'Parallel Bar Dips', primary_muscle: 'Triceps', secondary_muscles: ['Chest', 'Shoulders'], difficulty_level: 3, category: 'compound', movement_pattern: 'push' },
    { name: 'Tricep Pushdown Rope', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Tricep Pushdown Bar', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Single Arm Overhead Extension', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },

    // CHEST
    { name: 'Dumbbell Incline Press', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'push' },
    { name: 'Dumbbell Flat Press', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'push' },
    { name: 'Barbell Incline Press', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 3, category: 'compound', movement_pattern: 'push' },
    { name: 'Barbell Flat Bench Press', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 3, category: 'compound', movement_pattern: 'push' },
    { name: 'Pec Deck Fly', primary_muscle: 'Chest', secondary_muscles: ['Front Delts'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Cable Fly', primary_muscle: 'Chest', secondary_muscles: ['Front Delts'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },

    // LEGS
    { name: 'Leg Extension', primary_muscle: 'Quads', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Hamstring Curl', primary_muscle: 'Hamstrings', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Adductor Machine', primary_muscle: 'Adductors', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Standing Calf Raise', primary_muscle: 'Calves', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Seated Calf Raise', primary_muscle: 'Calves', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Bulgarian Split Squat', primary_muscle: 'Quads', secondary_muscles: ['Glutes', 'Hamstrings'], difficulty_level: 4, category: 'compound', movement_pattern: 'squat' },

    // SHOULDERS
    { name: 'EZ Bar Front Raise', primary_muscle: 'Shoulders', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Seated Dumbbell Press', primary_muscle: 'Shoulders', secondary_muscles: ['Triceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'push' },
    { name: 'Dumbbell Lateral Raise', primary_muscle: 'Shoulders', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Cable Lateral Raise', primary_muscle: 'Shoulders', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Face Pull', primary_muscle: 'Shoulders', secondary_muscles: ['Back'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Rear Delt Fly', primary_muscle: 'Shoulders', secondary_muscles: ['Back'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Shrugs', primary_muscle: 'Traps', secondary_muscles: ['Shoulders'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },

    // BACK
    { name: 'Dumbbell Row', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Hyperextension', primary_muscle: 'Lower Back', secondary_muscles: ['Glutes', 'Hamstrings'], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Lat Pulldown', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Single Arm Lat Pulldown', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Single Arm Cable Row', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Lat Pullover', primary_muscle: 'Back', secondary_muscles: ['Triceps'], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Chest Supported Row', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },

    // ADDITIONAL BEGINNER EXERCISES
    { name: 'Barbell Back Squat', primary_muscle: 'Quads', secondary_muscles: ['Glutes', 'Hamstrings'], difficulty_level: 3, category: 'compound', movement_pattern: 'squat' },
    { name: 'Leg Press', primary_muscle: 'Quads', secondary_muscles: ['Glutes', 'Hamstrings'], difficulty_level: 2, category: 'compound', movement_pattern: 'squat' },
    { name: 'Romanian Deadlift', primary_muscle: 'Hamstrings', secondary_muscles: ['Glutes', 'Lower Back'], difficulty_level: 3, category: 'compound', movement_pattern: 'hinge' },
    { name: 'Leg Curl', primary_muscle: 'Hamstrings', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Seated Cable Row', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Assisted Pull-up', primary_muscle: 'Back', secondary_muscles: ['Biceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'pull' },
    { name: 'Dumbbell Curl', primary_muscle: 'Biceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'EZ Bar Curl', primary_muscle: 'Biceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Cable Curl', primary_muscle: 'Biceps', secondary_muscles: [], difficulty_level: 1, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Machine Chest Press', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 2, category: 'compound', movement_pattern: 'push' },
    { name: 'Tricep Overhead Rope Extension', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Overhead Rope Extension', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Skull Crushers', primary_muscle: 'Triceps', secondary_muscles: [], difficulty_level: 3, category: 'isolation', movement_pattern: 'isolation' },
    { name: 'Upright Row', primary_muscle: 'Shoulders', secondary_muscles: ['Traps'], difficulty_level: 3, category: 'compound', movement_pattern: 'pull' },
    { name: 'Push-ups', primary_muscle: 'Chest', secondary_muscles: ['Front Delts', 'Triceps'], difficulty_level: 1, category: 'compound', movement_pattern: 'push' },
    { name: 'Straight Arm Pulldown', primary_muscle: 'Back', secondary_muscles: [], difficulty_level: 2, category: 'isolation', movement_pattern: 'isolation' }
  ]

  console.log(`[Seed] Starting idempotent seed for ${exercises.length} exercises...`)

  // 1. Fetch existing exercises to avoid duplicates (manual idempotency)
  const { data: existingData, error: fetchError } = await supabase
    .from('exercises')
    .select('name')
  
  if (fetchError) {
    console.error('[Seed] Fetch Error:', fetchError)
    return { success: false, error: fetchError.message }
  }

  const existingNames = new Set(existingData.map(e => e.name.toLowerCase()))
  const newExercises = exercises.filter(e => !existingNames.has(e.name.toLowerCase()))

  if (newExercises.length === 0) {
    console.log('[Seed] No new exercises to add.')
    const { count } = await supabase.from('exercises').select('*', { count: 'exact', head: true })
    return { success: true, count: count || 0, added: 0 }
  }

  console.log(`[Seed] Inserting/Upserting ${newExercises.length} new exercises...`)
  
  const { data, error } = await supabase
    .from('exercises')
    .upsert(newExercises, { onConflict: 'name' })
    .select('id')

  if (error) {
    console.error('[Seed] Insert Error:', error)
    return { success: false, error: error.message }
  }

  const { count: finalCount } = await supabase.from('exercises').select('*', { count: 'exact', head: true })

  console.log(`[Seed] Success. Added ${newExercises.length} exercises. Total: ${finalCount}`)
  return { 
    success: true, 
    count: finalCount || 0, 
    added: newExercises.length
  }
}
