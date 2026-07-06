'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Activity, 
  Plus, 
  Zap, 
  Layers,
  ArrowUpRight,
  Edit2,
  AlertCircle
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { getUserWorkouts, getNextWorkoutAction } from '@/app/dashboard/workouts/check-db'

export default function WorkoutsPageClient({ userId }: { userId: string }) {
  const router = useRouter()

  // Fetch real workouts via server action for robust data structure
  const { data: workoutsData, isLoading, isError, error: queryError } = useQuery({
    queryKey: ['workouts', userId],
    queryFn: async () => {
      try {
        const { data, error } = await getUserWorkouts(userId)
        if (error) {
           console.error('[Workouts] Server action returned error:', error)
           throw error
        }
        return data || []
      } catch (err) {
        console.error('[Workouts] fetch workouts failed:', err)
        throw err
      }
    },
    staleTime: 60 * 1000, // 1 minute
    retry: 2 // Limit retries to prevent infinite loops
  })

  const formattedRoutine = useMemo(() => {
    if (!workoutsData || !Array.isArray(workoutsData)) return []
    try {
      return (workoutsData as any[]).map(w => ({
        id: w.id,
        name: w.name,
        split_day: w.split_day,
        exercises: (w.workout_exercises || [])
          .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
          .map((we: any) => {
            // PostgREST join can return an object or an array, and can resolve to 'exercises' or 'exercise'
            const joinedEx = we.exercises || we.exercise
            const exData = Array.isArray(joinedEx) ? joinedEx[0] : joinedEx
            
            return {
              id: we.exercise_id,
              instanceId: we.id,
              name: exData?.name || 'Protocol Pattern',
              primary_muscle: exData?.primary_muscle || 'Optimized',
              category: exData?.category || 'isolation',
              difficulty_level: exData?.difficulty_level || 1,
              exercise_type: (exData as any)?.exercise_type || (exData?.name?.toLowerCase().includes('barbell') ? 'barbell' : 'machine'),
              sets: we.default_sets,
              reps: we.default_reps,
              group_id: we.group_id,
              group_type: we.group_type,
              group_order: we.group_order
            }
          })
      }))
    } catch (err) {
      console.error('[Workouts] error formatting routine:', err)
      return []
    }
  }, [workoutsData])

  const { data: nextWorkoutRaw, isLoading: isNextLoading } = useQuery({
    queryKey: ['nextWorkout', userId],
    queryFn: async () => {
      const res = await getNextWorkoutAction(userId, null)
      if (res.error) throw res.error
      return res.data
    },
    retry: 2
  })

  const nextWorkout = nextWorkoutRaw

  if (isLoading || isNextLoading) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-12 animate-pulse">
        <div className="h-12 w-48 bg-white/5 rounded-xl" />
        <div className="h-[300px] w-full bg-white/5 rounded-[2.5rem]" />
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-8">
        <div className="hud-border bg-red-500/5 border-red-500/20 p-8 rounded-3xl text-center">
           <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
           <h2 className="text-2xl font-bold text-white mb-2">Failed to load workouts</h2>
           <p className="text-white/40 mb-6 max-w-md mx-auto">Connection error. Error: {(queryError as any)?.message || 'Connection Interrupted'}</p>
           <button onClick={() => window.location.reload()} className="h-12 px-8 bg-white/5 border border-white/10 rounded-xl hover:bg-white/10 transition-all font-bold uppercase tracking-widest text-[10px]">Retry</button>
        </div>
      </div>
    )
  }

  if (formattedRoutine.length === 0) {
    return (
      <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto space-y-8 md:space-y-12 pb-32">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6">
          <div>
            <div className="text-[10px] md:text-xs font-black text-primary tracking-[0.4em] uppercase mb-2 md:mb-3">Workout Plans</div>
            <h2 className="text-4xl md:text-6xl font-bold tracking-tighter text-gradient leading-[0.9]">Workouts</h2>
          </div>
          <Link href="/dashboard/workouts/create">
             <button className="h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-3 font-bold uppercase tracking-widest text-[10px] md:text-xs text-white">
                <Plus className="w-4 h-4" /> Create Workout
             </button>
          </Link>
        </div>

        <div className="hud-border bg-white/[0.02] border-white/10 p-8 md:p-12 rounded-3xl text-center space-y-6 max-w-xl mx-auto mt-12">
          <Layers className="w-16 h-16 text-white/30 mx-auto" />
          <div className="space-y-2">
            <h3 className="text-2xl font-black uppercase tracking-wide">Custom Workout Needed</h3>
            <p className="text-sm text-white/40 leading-relaxed">
              You selected a <strong>Custom Split</strong> during onboarding. Before starting your first session, you need to create your workout plan.
            </p>
          </div>
          <Link href="/dashboard/workouts/create" className="block">
            <button className="h-14 px-8 rounded-2xl bg-primary hover:bg-emerald-green text-white font-black tracking-widest text-sm transition-all premium-shadow flex items-center justify-center gap-2 mx-auto active:scale-95">
              <Plus className="w-5 h-5" /> Create Workout
            </button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto space-y-8 md:space-y-12 pb-32">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 md:gap-6">
        <div>
          <div className="text-[10px] md:text-xs font-black text-primary tracking-[0.4em] uppercase mb-2 md:mb-3">Workout Plans</div>
          <h2 className="text-4xl md:text-6xl font-bold tracking-tighter text-gradient leading-[0.9]">Workouts</h2>
        </div>
        <Link href="/dashboard/workouts/create">
           <button className="h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-3 font-bold uppercase tracking-widest text-[10px] md:text-xs text-white">
              <Plus className="w-4 h-4" /> Create Workout
           </button>
        </Link>
      </div>

      <div className="space-y-6 md:space-y-10">
        {/* NEXT UP / ACTIVE PROTOCOL */}
        <section className="space-y-4 md:space-y-6">
           <div className="flex items-center gap-3 ml-1">
              <Zap className="w-4 h-4 text-primary fill-primary" />
              <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">Next Workout</h3>
           </div>
           
           <div className="glass p-6 md:p-10 rounded-3xl md:rounded-[3rem] border-primary/20 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-6 md:p-10 opacity-[0.03] group-hover:scale-110 transition-transform duration-700">
                <Activity className="w-48 h-48 md:w-64 md:h-64" />
              </div>
              
              <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 md:gap-12 items-center">
                <div className="lg:col-span-7 space-y-6 md:space-y-8">
                   <div className="space-y-2 md:space-y-4">
                      <div className="flex items-center gap-3">
                         <div className="px-2 py-0.5 bg-primary text-white text-[8px] font-black uppercase tracking-widest rounded">Ready</div>
                         <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Workout: {nextWorkout?.split_day || 'Custom'}</div>
                      </div>
                      <h2 className="text-4xl md:text-6xl font-black tracking-tight leading-none uppercase">{nextWorkout?.name || 'Quick Start'}</h2>
                   </div>
                   
                   <button 
                     onClick={() => {
                        console.log('[Workouts] BEGIN WORKOUT clicked', { workoutId: nextWorkout?.id, exerciseCount: nextWorkout?.exercises?.length })
                        if (nextWorkout) {
                           if (!nextWorkout.exercises || nextWorkout.exercises.length === 0) {
                              alert('This workout has no exercises. Redirecting to Workout Builder to configure your routine.')
                              router.push('/dashboard/workouts/create')
                              return
                           }
                           try {
                              useActiveWorkout.getState().startWorkout(nextWorkout.id, userId, nextWorkout.exercises)
                              console.log('[Workouts] Workout state initialized, navigating...')
                              router.push('/dashboard/workouts/active')
                           } catch (err) {
                              console.error('[Workouts] Failed to start workout:', err)
                              alert('Critical Failure: Could not start workout.')
                           }
                        } else {
                           console.warn('[Workouts] BEGIN WORKOUT clicked but nextWorkout is null')
                           router.push('/dashboard/workouts/create')
                        }
                     }}
                     className="h-16 md:h-20 w-full md:w-auto px-10 md:px-12 rounded-2xl md:rounded-[2rem] bg-primary hover:bg-emerald-green text-white font-black tracking-widest text-lg md:text-xl transition-all premium-shadow flex items-center justify-center gap-4 group-hover:scale-105 active:scale-95"
                   >
                      START WORKOUT <ArrowUpRight className="w-5 h-5 md:w-6 md:h-6" />
                   </button>
                </div>

                {/* Exercises List in Card */}
                <div className="lg:col-span-5 space-y-2 md:space-y-3">
                   {nextWorkout?.exercises.map((ex: any, idx: number) => (
                      <div key={ex.instanceId || idx} className={cn(
                        "bg-white/5 border border-white/5 rounded-2xl md:rounded-3xl p-4 md:p-6 flex items-center justify-between hover:bg-white/[0.07] transition-all cursor-default group/item",
                        ex.group_id && "border-l-4 border-l-primary"
                      )}>
                         <div className="flex items-center gap-4 md:gap-6 truncate flex-1">
                            <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-black/20 flex items-center justify-center text-[10px] md:text-xs font-black text-white/20 border border-white/5 group-hover/item:text-primary transition-colors shrink-0">
                               {idx + 1}
                            </div>
                            <div className="truncate">
                               <div className="flex items-center gap-2 md:gap-3 truncate">
                                  <h4 className="text-sm md:text-lg font-bold truncate">{ex.name}</h4>
                                  {ex.group_id && (
                                    <span className="px-2 py-0.5 bg-primary text-white text-[7px] md:text-[8px] font-black uppercase tracking-widest rounded whitespace-nowrap">
                                      {ex.group_type?.replace('_', ' ')}
                                    </span>
                                  )}
                               </div>
                               <p className="text-[8px] md:text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-0.5 md:mt-1 truncate">{ex.primary_muscle}</p>
                            </div>
                         </div>
                         <div className="flex gap-4 md:gap-6 shrink-0 ml-4">
                            <div className="text-right">
                               <p className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest">Sets</p>
                               <p className="text-xs md:text-sm font-bold text-white tabular-nums">{ex.sets}</p>
                            </div>
                            <div className="text-right">
                               <p className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest">Reps</p>
                               <p className="text-xs md:text-sm font-bold text-white tabular-nums">{ex.reps}</p>
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
              </div>
           </div>
        </section>
      </div>
    </div>
  )
}
