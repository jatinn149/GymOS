import { SetLog } from '@/types/schemas'

export type GroupType = 'straight_set' | 'superset' | 'circuit' | 'giant_set'

export interface WorkoutGroup {
  groupId: string
  groupType: GroupType
  groupOrder: number
  exercises: {
    id: string // instanceId
    exercise_id: string
    name: string
    primary_muscle: string
    exercise_type?: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight'
    category?: 'compound' | 'isolation'
    sets: SetLog[]
    target_rpe?: number
    target_percentage_1rm?: number
    is_skipped?: boolean
    skip_reason?: string | null
  }[]
}

export interface FlatExerciseInput {
  id?: string
  instanceId?: string
  exercise_id?: string
  name: string
  primary_muscle?: string
  exercise_type?: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight'
  category?: 'compound' | 'isolation'
  sets?: SetLog[] | number
  reps?: string
  target_rpe?: number
  target_percentage_1rm?: number
  group_id?: string | null
  group_type?: string | null
  group_order?: number
}

export interface FlatExerciseOutput {
  exercise_id: string
  group_id: string | null
  group_type: GroupType
  group_order: number
  order: number
  default_sets: number
  default_reps: string
  target_rpe?: number
  target_percentage_1rm?: number
}

export class GroupAdapter {
  /**
   * Adapts a flat list of exercises (potentially legacy) into a grouped structure.
   */
  static adaptExercisesToGroups(flatExercises: FlatExerciseInput[]): WorkoutGroup[] {
    const groups: WorkoutGroup[] = []
    const groupMap = new Map<string, WorkoutGroup>()

    flatExercises.forEach((ex, index) => {
      // Legacy data check: if no group_id, create a unique group for each individual exercise
      const groupId = ex.group_id || `legacy_${ex.instanceId || ex.id || index}`
      const groupType = ex.group_type || 'straight_set'
      const groupOrder = ex.group_order !== undefined ? ex.group_order : index

      if (!groupMap.has(groupId)) {
        const newGroup: WorkoutGroup = {
          groupId,
          groupType: groupType as GroupType,
          groupOrder,
          exercises: []
        }
        groupMap.set(groupId, newGroup)
        groups.push(newGroup)
      }

      const group = groupMap.get(groupId)!
      group.exercises.push({
        id: (ex.instanceId || ex.id)!,
        exercise_id: (ex.exercise_id || ex.id)!,
        name: ex.name,
        primary_muscle: ex.primary_muscle || 'Unknown',
        exercise_type: ex.exercise_type,
        category: ex.category,
        sets: Array.isArray(ex.sets) ? ex.sets : [],
        target_rpe: ex.target_rpe,
        target_percentage_1rm: ex.target_percentage_1rm
      })
    })

    return groups.sort((a, b) => a.groupOrder - b.groupOrder)
  }

  /**
   * Flattens groups back into a list of workout_exercises for DB saving.
   */
  static flattenGroups(groups: WorkoutGroup[]): FlatExerciseOutput[] {
    const flat: FlatExerciseOutput[] = []
    groups.forEach((group) => {
      group.exercises.forEach((ex) => {
        flat.push({
          exercise_id: ex.exercise_id,
          group_id: group.groupId.startsWith('legacy_') ? null : group.groupId,
          group_type: group.groupType,
          group_order: group.groupOrder,
          order: flat.length, // Global order for legacy systems
          default_sets: ex.sets.length,
          // Extract default reps string if possible
          default_reps: ex.sets[0]?.reps?.toString() || '8-12',
          target_rpe: ex.target_rpe,
          target_percentage_1rm: ex.target_percentage_1rm
        })
      })
    })
    return flat
  }
}
