'use client'

import { useQuery } from '@tanstack/react-query'
import { getUserWorkouts } from '@/app/dashboard/workouts/check-db'
import { WorkoutBuilder } from '@/features/workouts/components/WorkoutBuilder'
import { useMemo } from 'react'

export default function EditWorkoutClient({ userId }: { userId: string }) {
  const { data: workoutsData, isLoading, isError } = useQuery({
    queryKey: ['workouts', userId],
    queryFn: async () => {
      const { data, error } = await getUserWorkouts(userId)
      if (error) throw error
      return data || []
    },
    staleTime: 60 * 1000,
  })

  const formattedRoutine = useMemo(() => {
    if (!workoutsData || !Array.isArray(workoutsData)) return []
    return (workoutsData as any[]).map(w => ({
      id: w.id,
      name: w.name,
      split_day: w.split_day,
      exercises: (w.workout_exercises || [])
        .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
        .map((we: any) => {
          const joinedEx = we.exercises || we.exercise
          const exData = Array.isArray(joinedEx) ? joinedEx[0] : joinedEx
          return {
            id: we.exercise_id,
            instanceId: we.id,
            name: exData?.name || 'Protocol Pattern',
            primary_muscle: exData?.primary_muscle || 'Optimized',
            category: exData?.category || 'isolation',
            difficulty_level: exData?.difficulty_level || 1,
            sets: we.default_sets,
            reps: we.default_reps,
            group_id: we.group_id,
            group_type: we.group_type,
            group_order: we.group_order
          }
        })
    }))
  }, [workoutsData])

  if (isLoading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-12 animate-pulse">
        <div className="h-12 w-48 bg-white/5 rounded-xl" />
        <div className="h-[400px] w-full bg-white/5 rounded-[2.5rem]" />
      </div>
    )
  }

  if (isError || formattedRoutine.length === 0) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto text-center space-y-4">
        <h2 className="text-2xl font-bold text-white">No active workout plan to edit.</h2>
        <p className="text-white/40">Create a plan first before attempting to edit.</p>
      </div>
    )
  }

  return (
    <div className="flex-1 p-8 pt-6 max-w-[1600px] mx-auto min-h-screen">
      <WorkoutBuilder mode="edit" initialRoutine={formattedRoutine} />
    </div>
  )
}
