import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { SetLog, WorkoutLog } from '@/types/schemas'

interface ActiveWorkoutState {
  workoutLog: Partial<WorkoutLog> | null
  exercises: {
    id: string
    exercise_id: string
    name: string
    sets: SetLog[]
    primary_muscle?: string
    difficulty_level?: number
  }[]
  isPaused: boolean
  startTime: number | null
  activeExerciseIndex: number
  
  // Actions
  startWorkout: (workoutId: string | null, userId: string, initialExercises?: any[]) => void
  addExercise: (exerciseId: string, name: string, muscle?: string) => void
  swapExercise: (index: number, newExercise: any) => void
  updateSet: (exerciseIndex: number, setIndex: number, updates: Partial<SetLog>) => void
  setExerciseSets: (exerciseIndex: number, sets: SetLog[]) => void
  addSet: (exerciseIndex: number) => void
  removeSet: (exerciseIndex: number, setIndex: number) => void
  setActiveExercise: (index: number) => void
  finishWorkout: () => void
  resetWorkout: () => void
}

export const useActiveWorkout = create<ActiveWorkoutState>()(
  persist(
    (set) => ({
      workoutLog: null,
      exercises: [],
      isPaused: false,
      startTime: null,
      activeExerciseIndex: 0,

      startWorkout: (workoutId, userId, initialExercises) => set({
        startTime: Date.now(),
        workoutLog: {
          user_id: userId,
          workout_id: workoutId,
          started_at: new Date().toISOString(),
        },
        exercises: initialExercises?.map(ex => ({
          id: crypto.randomUUID(),
          exercise_id: ex.id,
          name: ex.name,
          primary_muscle: ex.primary_muscle,
          sets: Array.from({ length: ex.sets || 3 }).map((_, i) => ({
            exercise_id: ex.id,
            set_number: i + 1,
            weight: 0,
            reps: ex.reps ? (parseInt(ex.reps) || 0) : 0,
            is_pr: false,
            is_completed: false,
            rpe: null,
            rir: null,
            set_type: 'warmup' as const
          }))
        })) || [],
        activeExerciseIndex: 0
      }),

      addExercise: (exerciseId, name, muscle) => set((state) => ({
        exercises: [
          ...state.exercises,
          {
            id: crypto.randomUUID(),
            exercise_id: exerciseId,
            name,
            primary_muscle: muscle,
            sets: [{
              exercise_id: exerciseId,
              set_number: 1,
              weight: 0,
              reps: 0,
              is_pr: false,
              is_completed: false,
              rpe: null,
              rir: null,
              set_type: 'warmup' as const
            }]
          }
        ]
      })),

      swapExercise: (index, newExercise) => set((state) => {
        const newExercises = [...state.exercises]
        if (!newExercises[index]) return state
        
        newExercises[index] = {
          ...newExercises[index],
          exercise_id: newExercise.id,
          name: newExercise.name,
          primary_muscle: newExercise.primary_muscle,
          // Maintain sets structure but reset data for new exercise
          sets: newExercises[index].sets.map(s => ({
            ...s,
            exercise_id: newExercise.id,
            weight: 0,
            reps: 0,
            is_completed: false,
            is_pr: false
          }))
        }
        return { exercises: newExercises }
      }),

      setActiveExercise: (index) => set({ activeExerciseIndex: index }),

      updateSet: (exIdx, setIdx, updates) => set((state) => {
        const newExercises = [...state.exercises]
        if (!newExercises[exIdx]) return state
        
        newExercises[exIdx].sets[setIdx] = {
          ...newExercises[exIdx].sets[setIdx],
          ...updates
        }
        return { exercises: newExercises }
      }),

      setExerciseSets: (exIdx, sets) => set((state) => {
        const newExercises = [...state.exercises]
        if (!newExercises[exIdx]) return state
        
        newExercises[exIdx].sets = sets
        return { exercises: newExercises }
      }),

      addSet: (exIdx) => set((state) => {
        const newExercises = [...state.exercises]
        if (!newExercises[exIdx]) return state
        
        const currentSets = newExercises[exIdx].sets
        const lastSet = currentSets[currentSets.length - 1]
        
        newExercises[exIdx].sets.push({
          exercise_id: newExercises[exIdx].exercise_id,
          set_number: currentSets.length + 1,
          weight: lastSet?.weight || 0,
          reps: lastSet?.reps || 0,
          is_pr: false,
          is_completed: false,
          rpe: null,
          rir: null,
          set_type: lastSet?.set_type || 'working'
        })
        return { exercises: newExercises }
      }),

      removeSet: (exIdx, setIdx) => set((state) => {
        const newExercises = [...state.exercises]
        if (!newExercises[exIdx]) return state
        
        newExercises[exIdx].sets.splice(setIdx, 1)
        // Re-number sets
        newExercises[exIdx].sets = newExercises[exIdx].sets.map((s, i) => ({
          ...s,
          set_number: i + 1
        }))
        return { exercises: newExercises }
      }),

      finishWorkout: () => set((state) => ({
        workoutLog: {
          ...state.workoutLog,
          ended_at: new Date().toISOString(),
        }
      })),

      resetWorkout: () => set({
        workoutLog: null,
        exercises: [],
        startTime: null,
        activeExerciseIndex: 0,
        isPaused: false,
      }),
    }),
    {
      name: 'active-workout-storage',
    }
  )
)
