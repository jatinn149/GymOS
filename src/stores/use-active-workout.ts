import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SetLog, WorkoutLog } from '@/types/schemas'
import { GroupAdapter, WorkoutGroup, GroupType, FlatExerciseInput } from '@/utils/workout/group-adapter'

interface ExerciseDefinition {
  id: string
  name: string
  primary_muscle: string
  exercise_type?: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight'
  category?: 'compound' | 'isolation'
}

interface ActiveWorkoutState {
  workoutLog: Partial<WorkoutLog> | null
  groups: WorkoutGroup[]
  isPaused: boolean
  startTime: number | null
  activeGroupIndex: number
  activeSetIndex: number
  
  // Actions
  startWorkout: (workoutId: string | null, userId: string, initialExercises?: FlatExerciseInput[]) => void
  addGroup: (type: GroupType, exercises: { exercise_id: string, name: string, muscle?: string, category?: 'compound' | 'isolation', exercise_type?: 'barbell' | 'dumbbell' | 'machine' | 'cable' | 'bodyweight' }[]) => void
  addExercise: (exerciseId: string, name: string) => void
  updateSet: (groupIndex: number, exerciseIndex: number, setIndex: number, updates: Partial<SetLog>) => void
  setExerciseSets: (groupIndex: number, exerciseIndex: number, sets: SetLog[]) => void
  addSetToExercise: (groupIndex: number, exerciseIndex: number) => void
  removeSetFromExercise: (groupIndex: number, exerciseIndex: number, setIndex: number) => void
  setActiveGroup: (index: number) => void
  setActiveSet: (index: number) => void
  adjustSetMetric: (groupIndex: number, exerciseIndex: number, setIndex: number, metric: 'weight' | 'reps', delta: number, isAbsolute?: boolean) => void
  swapExerciseInGroup: (groupIndex: number, exerciseIndex: number, newExercise: ExerciseDefinition) => void
  skipExercise: (groupIndex: number, exerciseIndex: number, isSkipped: boolean, reason?: string | null) => void
  skipSet: (groupIndex: number, exerciseIndex: number, setIndex: number, isSkipped: boolean, reason?: string | null) => void
  finishWorkout: () => void
  resetWorkout: () => void
}

export const useActiveWorkout = create<ActiveWorkoutState>()(
  persist(
    (set) => ({
      workoutLog: null,
      groups: [],
      isPaused: false,
      startTime: null,
      activeGroupIndex: 0,
      activeSetIndex: 0,

      startWorkout: (workoutId, userId, initialExercises) => {
        // Adapt incoming exercises (potentially legacy flat array) to groups
        const adaptedGroups = GroupAdapter.adaptExercisesToGroups(initialExercises || [])
        
        // Initialize sets for groups that don't have them (templates)
        const initializedGroups = adaptedGroups.map(group => ({
          ...group,
          exercises: group.exercises.map(ex => {
            // Find original exercise target data
            const original = initialExercises?.find((ie: FlatExerciseInput) => 
              (ie.instanceId === ex.id || ie.id === ex.id || ie.exercise_id === ex.exercise_id)
            )
            
            const targetSetCount = typeof original?.sets === 'number' ? original.sets : 3
            // Parse reps string (e.g., "8-12" -> 8, "10" -> 10)
            const targetReps = original?.reps ? parseInt(original.reps.split('-')[0]) || 10 : 10

            return {
              ...ex,
              sets: (Array.isArray(ex.sets) && ex.sets.length > 0) 
                ? ex.sets.map(s => ({
                    ...s,
                    is_skipped: s.is_skipped ?? false,
                    skip_reason: s.skip_reason ?? null
                  }))
                : Array.from({ length: targetSetCount }).map((_, i) => ({
                    exercise_id: ex.exercise_id,
                    set_number: i + 1,
                    weight: 0,
                    reps: targetReps,
                    is_pr: false,
                    is_completed: false,
                    is_skipped: false,
                    skip_reason: null,
                    rpe: null,
                    rir: null,
                    set_type: 'working' as const
                  }))
            }
          })
        }))

        set({
          startTime: Date.now(),
          workoutLog: {
            id: crypto.randomUUID(),
            user_id: userId,
            workout_id: workoutId,
            started_at: new Date().toISOString(),
          },
          groups: initializedGroups,
          activeGroupIndex: 0,
          activeSetIndex: 0
        })
      },

      addGroup: (type, exercises) => set((state) => ({
        groups: [
          ...state.groups,
          {
            groupId: crypto.randomUUID(),
            groupType: type,
            groupOrder: state.groups.length,
            exercises: exercises.map(ex => ({
              id: crypto.randomUUID(),
              exercise_id: ex.exercise_id,
              name: ex.name,
              primary_muscle: ex.muscle || 'Unknown',
              exercise_type: ex.exercise_type || (ex.name?.toLowerCase().includes('barbell') ? 'barbell' : 'machine'),
              category: ex.category,
              sets: [{
                exercise_id: ex.exercise_id,
                set_number: 1,
                weight: 0,
                reps: 0,
                is_pr: false,
                is_completed: false,
                is_skipped: false,
                skip_reason: null,
                rpe: null,
                rir: null,
                set_type: 'working' as const
              }]
            }))
          }
        ]
      })),

      addExercise: (exerciseId, name) => set((state) => ({
        groups: [
          ...state.groups,
          {
            groupId: crypto.randomUUID(),
            groupType: 'straight_set',
            groupOrder: state.groups.length,
            exercises: [{
              id: crypto.randomUUID(),
              exercise_id: exerciseId,
              name: name,
              primary_muscle: 'Unknown',
              sets: [{
                exercise_id: exerciseId,
                set_number: 1,
                weight: 0,
                reps: 8,
                is_pr: false,
                is_completed: false,
                is_skipped: false,
                skip_reason: null,
                rpe: null,
                rir: null,
                set_type: 'working' as const
              }]
            }]
          }
        ]
      })),

      updateSet: (gIdx, exIdx, sIdx, updates) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state
        
        const sets = [...newGroups[gIdx].exercises[exIdx].sets]
        sets[sIdx] = {
          ...sets[sIdx],
          ...updates
        }
        
        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? { ...ex, sets } : ex
          )
        }
        
        return { groups: newGroups }
      }),

      adjustSetMetric: (gIdx, exIdx, sIdx, metric, delta, isAbsolute) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state

        const group = { ...newGroups[gIdx] }
        const exercises = [...group.exercises]
        const exercise = { ...exercises[exIdx] }
        const sets = [...exercise.sets]
        const setObj = { ...sets[sIdx] }

        if (metric === 'weight') {
          setObj.weight = isAbsolute ? delta : Math.max(0, (Number(setObj.weight) || 0) + delta)
        } else {
          setObj.reps = isAbsolute ? delta : Math.max(0, (Number(setObj.reps) || 0) + delta)
        }

        sets[sIdx] = setObj
        exercise.sets = sets
        exercises[exIdx] = exercise
        group.exercises = exercises
        newGroups[gIdx] = group

        return { groups: newGroups }
      }),

      setExerciseSets: (gIdx, exIdx, newSets) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state
        
        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? { ...ex, sets: newSets } : ex
          )
        }
        
        return { groups: newGroups }
      }),

      addSetToExercise: (gIdx, exIdx) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state
        
        const exercise = newGroups[gIdx].exercises[exIdx]
        const currentSets = [...exercise.sets]
        const lastSet = currentSets[currentSets.length - 1]
        
        currentSets.push({
          exercise_id: exercise.exercise_id,
          set_number: currentSets.length + 1,
          weight: lastSet?.weight || 0,
          reps: lastSet?.reps || 0,
          is_pr: false,
          is_completed: false,
          is_skipped: false,
          skip_reason: null,
          rpe: null,
          rir: null,
          set_type: lastSet?.set_type || 'working'
        })

        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? { ...ex, sets: currentSets } : ex
          )
        }

        return { groups: newGroups }
      }),

      removeSetFromExercise: (gIdx, exIdx, sIdx) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state
        
        const exercise = newGroups[gIdx].exercises[exIdx]
        const currentSets = exercise.sets.filter((_, i) => i !== sIdx).map((s, i) => ({
          ...s,
          set_number: i + 1
        }))

        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? { ...ex, sets: currentSets } : ex
          )
        }

        return { groups: newGroups }
      }),

      swapExerciseInGroup: (gIdx, exIdx, newExercise) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state
        
        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? {
              ...ex,
              exercise_id: newExercise.id,
              name: newExercise.name,
              primary_muscle: newExercise.primary_muscle,
              exercise_type: newExercise.exercise_type || (newExercise.name?.toLowerCase().includes('barbell') ? 'barbell' : 'machine'),
              category: newExercise.category,
              sets: ex.sets.map(s => ({
                ...s,
                exercise_id: newExercise.id,
                is_completed: false,
                is_pr: false
              }))
            } : ex
          )
        }
        return { groups: newGroups }
      }),

      skipExercise: (gIdx, exIdx, isSkipped, reason) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx]) return state

        const exercise = { ...newGroups[gIdx].exercises[exIdx] }
        ;(exercise as any).is_skipped = isSkipped
        ;(exercise as any).skip_reason = isSkipped ? (reason || null) : null
        
        exercise.sets = exercise.sets.map(s => ({
          ...s,
          is_completed: false,
          is_skipped: isSkipped,
          skip_reason: isSkipped ? (reason || null) : null
        }))

        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? exercise : ex
          )
        }

        return { groups: newGroups }
      }),

      skipSet: (gIdx, exIdx, sIdx, isSkipped, reason) => set((state) => {
        const newGroups = [...state.groups]
        if (!newGroups[gIdx] || !newGroups[gIdx].exercises[exIdx] || !newGroups[gIdx].exercises[exIdx].sets[sIdx]) return state

        const exercise = { ...newGroups[gIdx].exercises[exIdx] }
        const sets = [...exercise.sets]
        sets[sIdx] = {
          ...sets[sIdx],
          is_completed: false,
          is_skipped: isSkipped,
          skip_reason: isSkipped ? (reason || null) : null
        }

        exercise.sets = sets
        
        // If all sets in the exercise are skipped, mark the entire exercise as skipped
        const allSkipped = sets.every(s => s.is_skipped)
        if (allSkipped) {
          ;(exercise as any).is_skipped = true
          ;(exercise as any).skip_reason = reason || null
        } else {
          ;(exercise as any).is_skipped = false
          ;(exercise as any).skip_reason = null
        }

        newGroups[gIdx] = {
          ...newGroups[gIdx],
          exercises: newGroups[gIdx].exercises.map((ex, i) => 
            i === exIdx ? exercise : ex
          )
        }

        return { groups: newGroups }
      }),

      setActiveGroup: (index) => set({ activeGroupIndex: index, activeSetIndex: 0 }),
      setActiveSet: (index) => set({ activeSetIndex: index }),

      finishWorkout: () => set((state) => ({
        workoutLog: {
          ...state.workoutLog,
          ended_at: new Date().toISOString(),
        }
      })),

      resetWorkout: () => set({
        workoutLog: null,
        groups: [],
        startTime: null,
        activeGroupIndex: 0,
        activeSetIndex: 0,
        isPaused: false,
      }),
    }),
    {
      name: 'active-workout-storage',
      version: 1,
      // Migration logic to handle old persisted state
      migrate: (persistedState: unknown, version: number) => {
        console.log(`[Zustand] Migrating store from version ${version}`)
        
        const state = persistedState as Record<string, unknown> | null
        if (version === 0 && state) {
          // Legacy migration
          const exercises = state.exercises as FlatExerciseInput[] | undefined
          const groups = state.groups as unknown[] | undefined
          if (exercises && (!groups || groups.length === 0)) {
            return {
              ...state,
              groups: GroupAdapter.adaptExercisesToGroups(exercises),
              exercises: [] // Clear old exercises array
            }
          }
        }
        
        // Safety check: if state is too large, reset it (preventing UI stalls)
        const stateSize = JSON.stringify(persistedState).length
        if (stateSize > 5 * 1024 * 1024) { // 5MB localStorage limit
          console.warn('[Zustand] Persisted state too large, resetting to prevent stalls.')
          return {
            workoutLog: null,
            groups: [],
            isPaused: false,
            startTime: null,
            activeGroupIndex: 0,
            activeSetIndex: 0,
          }
        }

        return persistedState
      }
    }
  )
)
