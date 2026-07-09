'use client'

import { useState, useMemo, useEffect } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Activity, 
  Plus, 
  Zap, 
  Layers,
  ArrowUpRight,
  Edit2,
  AlertCircle,
  Eye,
  Loader2,
  Calendar
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { cn } from '@/lib/utils'
import { motion } from 'framer-motion'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { getUserWorkouts, getNextWorkoutAction, changeStartingDayAction } from '@/app/dashboard/workouts/check-db'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'

export default function WorkoutsPageClient({ userId }: { userId: string }) {
  const router = useRouter()
  const queryClient = useQueryClient()
  const [isPlanOpen, setIsPlanOpen] = useState(false)
  const [isChangeDayOpen, setIsChangeDayOpen] = useState(false)
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(-1)
  const [isSavingDay, setIsSavingDay] = useState(false)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  useEffect(() => {
    const mainEl = document.querySelector('main')
    if (!mainEl) return
    
    if (isPlanOpen || isChangeDayOpen) {
      mainEl.style.overflowY = 'hidden'
    } else {
      mainEl.style.overflowY = 'auto'
    }

    return () => {
      mainEl.style.overflowY = 'auto'
    }
  }, [isPlanOpen, isChangeDayOpen])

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

  const schedule = useMemo(() => getWeeklySchedule(formattedRoutine), [formattedRoutine])

  const currentActiveDayIndex = useMemo(() => {
    if (!nextWorkout) return -1
    return schedule.findIndex(slot => !slot.isRest && slot.workout?.id === nextWorkout.id)
  }, [schedule, nextWorkout])

  const nextTargetWorkout = useMemo(() => {
    if (selectedSlotIndex === -1) return null
    const slot = schedule[selectedSlotIndex]
    if (!slot.isRest) return slot.workout
    // Find next training day after selected slot
    for (let i = 1; i <= 7; i++) {
      const idx = (selectedSlotIndex + i) % 7
      const nextSlot = schedule[idx]
      if (!nextSlot.isRest) return nextSlot.workout
    }
    return null
  }, [selectedSlotIndex, schedule])

  const handleConfirmDay = async () => {
    if (selectedSlotIndex === -1) return
    const selectedSlot = schedule[selectedSlotIndex]
    
    if (!nextTargetWorkout) {
      alert('Could not find any workouts in your routine to start from.')
      return
    }

    setIsSavingDay(true)
    try {
      const res = await changeStartingDayAction(userId, nextTargetWorkout.id)
      if (res.error) {
        throw new Error(res.error)
      }
      setSuccessMessage(`✓ Starting day updated to ${selectedSlot.day}`)
      
      // Invalidate cache to immediately reflect updates on screen without reload
      await queryClient.invalidateQueries({ queryKey: ['nextWorkout', userId] })

      setTimeout(() => {
        setIsChangeDayOpen(false)
        setSuccessMessage(null)
      }, 2000)
    } catch (err: any) {
      console.error('[WorkoutsClient] change starting day failed:', err)
      alert(err.message || 'Failed to change starting day.')
    } finally {
      setIsSavingDay(false)
    }
  }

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
        <div className="flex flex-wrap items-center gap-3">
          <button 
            onClick={() => setIsPlanOpen(true)}
            className="h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-3 font-bold uppercase tracking-widest text-[10px] md:text-xs text-white cursor-pointer"
          >
             <Eye className="w-4 h-4" /> View Full Plan
          </button>
          <Link href="/dashboard/workouts/edit">
             <button className="h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-3 font-bold uppercase tracking-widest text-[10px] md:text-xs text-white cursor-pointer">
                <Edit2 className="w-4 h-4" /> Edit Plan
             </button>
          </Link>
          <Link href="/dashboard/workouts/create">
             <button className="h-12 md:h-14 px-6 md:px-8 rounded-xl md:rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all flex items-center gap-3 font-bold uppercase tracking-widest text-[10px] md:text-xs text-white cursor-pointer">
                <Plus className="w-4 h-4" /> Create Workout
             </button>
          </Link>
        </div>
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
                   
                   <div className="flex flex-col items-start gap-4">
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

                      {formattedRoutine.length > 0 && (
                        <button
                          onClick={() => {
                            setSelectedSlotIndex(-1)
                            setSuccessMessage(null)
                            setIsChangeDayOpen(true)
                          }}
                          className="px-3 py-2 text-[10px] md:text-xs font-black text-white/40 hover:text-white uppercase tracking-widest transition-colors flex items-center gap-2 cursor-pointer border border-transparent hover:border-white/10 hover:bg-white/5 rounded-xl"
                        >
                          <Calendar className="w-3.5 h-3.5 text-primary" /> Started your routine on a different day?
                        </button>
                      )}
                    </div>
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

      <Dialog open={isPlanOpen} onOpenChange={setIsPlanOpen}>
        <DialogContent className="w-[95vw] sm:max-w-4xl lg:max-w-6xl glass-dark border-white/10 p-6 md:p-8 rounded-3xl hud-border max-h-[85vh] overflow-y-auto top-6 bottom-6 left-4 right-4 md:left-12 md:right-12 lg:left-24 lg:right-24 translate-x-0 translate-y-0 m-auto h-fit">
          <DialogHeader className="mb-6">
            <div className="text-[10px] font-black text-primary tracking-[0.3em] uppercase mb-1">Assigned Split</div>
            <DialogTitle className="text-2xl md:text-3xl font-black tracking-tight text-white uppercase">
              Full Workout Plan
            </DialogTitle>
            <DialogDescription className="text-white/40 uppercase text-[9px] tracking-wider">
              Review your complete routine day-by-day.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {formattedRoutine.map((day: any) => (
              <div key={day.id} className="bg-white/[0.02] border border-white/5 rounded-2xl overflow-hidden flex flex-col">
                {/* Day Header */}
                <div className="bg-white/5 border-b border-white/5 p-4 flex items-center justify-between">
                  <h3 className="font-bold text-sm text-white uppercase tracking-tight truncate flex-1 pr-2">
                    {day.name}
                  </h3>
                  <span className="px-2 py-0.5 bg-primary/20 text-primary border border-primary/30 text-[8px] font-black uppercase tracking-widest rounded whitespace-nowrap">
                    {day.split_day || 'Custom'}
                  </span>
                </div>

                {/* Exercises list for the day */}
                <div className="divide-y divide-white/5 flex-1">
                  {day.exercises && day.exercises.length > 0 ? (
                    day.exercises.map((ex: any, idx: number) => (
                      <div key={ex.instanceId || idx} className="p-4 flex items-center justify-between hover:bg-white/[0.02] transition-colors gap-4">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-6 h-6 rounded bg-black/20 flex items-center justify-center text-[9px] font-black text-white/20 border border-white/5 shrink-0">
                            {idx + 1}
                          </div>
                          <div className="min-w-0 flex-1">
                            <h4 className="text-xs font-bold text-white leading-tight whitespace-normal break-words">
                              {ex.name}
                            </h4>
                            <p className="text-[8px] text-white/40 uppercase tracking-widest font-black mt-0.5 whitespace-normal break-words">
                              {ex.primary_muscle}
                            </p>
                          </div>
                        </div>

                        <div className="flex gap-4 shrink-0">
                          <div className="text-right min-w-[32px]">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-wider block leading-none mb-0.5">Sets</span>
                            <span className="text-xs font-bold text-white/80 tabular-nums">{ex.sets}</span>
                          </div>
                          <div className="text-right min-w-[32px]">
                            <span className="text-[7px] font-black text-white/20 uppercase tracking-wider block leading-none mb-0.5">Reps</span>
                            <span className="text-xs font-bold text-white/80 tabular-nums">{ex.reps}</span>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-6 text-center text-xs text-white/30 uppercase tracking-widest font-black">
                      No Exercises Assigned
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isChangeDayOpen} onOpenChange={setIsChangeDayOpen}>
        <DialogContent className="w-[95vw] sm:max-w-2xl glass-dark border-white/10 p-6 md:p-8 rounded-3xl hud-border max-h-[85vh] overflow-y-auto">
          {successMessage ? (
            <div className="flex flex-col items-center justify-center py-16 space-y-4">
              <motion.div
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 200, damping: 15 }}
                className="w-16 h-16 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center text-3xl font-black border border-emerald-500/30"
              >
                ✓
              </motion.div>
              <motion.h3
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.1 }}
                className="text-xl font-bold uppercase tracking-widest text-center text-white"
              >
                Starting Day Updated
              </motion.h3>
              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.2 }}
                className="text-xs text-white/40 uppercase tracking-widest text-center"
              >
                {successMessage}
              </motion.p>
            </div>
          ) : (
            <>
              <DialogHeader className="mb-6">
                <div className="text-[10px] font-black text-primary tracking-[0.3em] uppercase mb-1">Workout Schedule</div>
                <DialogTitle className="text-2xl md:text-3xl font-black tracking-tight text-gradient uppercase">
                  Choose Your Starting Day
                </DialogTitle>
                <DialogDescription className="text-white/60 text-sm mt-2 leading-relaxed">
                  Choose the workout day you'd like GymOS to begin tracking from. Changing your starting day will <strong>not</strong> create workout history or mark previous workouts as completed.
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-6">
                {schedule.map((slot, index) => {
                  const isSelected = selectedSlotIndex === index
                  const isActive = currentActiveDayIndex === index
                  return (
                    <div
                      key={slot.day}
                      onClick={() => setSelectedSlotIndex(index)}
                      className={cn(
                        "glass p-5 rounded-2xl border border-white/5 cursor-pointer transition-all flex flex-col justify-between hover:border-primary/50 relative overflow-hidden group/card",
                        isSelected ? "border-primary bg-primary/10 shadow-lg shadow-primary/10" : "hover:bg-white/[0.03]",
                        isActive && "ring-1 ring-emerald-500/50"
                      )}
                    >
                      {isActive && (
                        <span className="absolute top-2 right-2 px-2 py-0.5 bg-emerald-500 text-black text-[8px] font-black uppercase tracking-widest rounded shadow">
                          Active
                        </span>
                      )}
                      <div>
                        <div className="text-[9px] font-black text-white/30 uppercase tracking-widest">{slot.day}</div>
                        {slot.isRest ? (
                          <h4 className="font-bold text-base text-white/55 mt-1 uppercase">Rest Day</h4>
                        ) : (
                          <h4 className="font-bold text-base text-white mt-1 uppercase truncate">{slot.workout.name}</h4>
                        )}
                      </div>
                      <div className="mt-4">
                        {slot.isRest ? (
                          <span className="px-2 py-0.5 bg-white/5 text-white/40 text-[8px] font-black uppercase tracking-widest rounded border border-white/10">
                            Rest
                          </span>
                        ) : (
                          <p className="text-[8px] text-primary font-black uppercase tracking-wider line-clamp-1">
                            {Array.from(new Set(slot.workout.exercises.map((ex: any) => ex.primary_muscle))).join(' • ') || 'General'}
                          </p>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>

              {selectedSlotIndex !== -1 && (
                <div className="glass p-5 rounded-2xl border border-primary/20 bg-primary/5 space-y-2 mt-6">
                  <div className="text-[10px] font-black text-primary uppercase tracking-[0.2em]">Preview Change</div>
                  <p className="text-xs text-white/75 leading-relaxed">
                    Your next workout will become <strong className="text-white uppercase">{nextTargetWorkout?.name || 'Rest'}</strong>.
                    {schedule[selectedSlotIndex].isRest && (
                      <span className="block mt-1 text-emerald-400 font-medium">
                        Note: You selected a Rest Day ({schedule[selectedSlotIndex].day}). GymOS will track the rest day, and your next active session will be {nextTargetWorkout?.name}.
                      </span>
                    )}
                  </p>
                  <div className="text-[9px] text-white/40 uppercase tracking-wider space-y-1 pt-1 border-t border-white/5">
                    <div>• This only changes your current position in the workout cycle.</div>
                    <div>• No workout history will be created.</div>
                    <div>• Previous workouts will NOT be marked as completed.</div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 justify-end mt-8">
                <button
                  onClick={() => setIsChangeDayOpen(false)}
                  className="px-5 py-3 rounded-xl bg-white/5 hover:bg-white/10 text-white font-bold uppercase tracking-widest text-[10px] transition-colors"
                >
                  Cancel
                </button>
                <button
                  disabled={selectedSlotIndex === -1 || isSavingDay}
                  onClick={handleConfirmDay}
                  className="px-5 py-3 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold uppercase tracking-widest text-[10px] transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingDay && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  START FROM {selectedSlotIndex !== -1 ? schedule[selectedSlotIndex].day.toUpperCase() : 'SELECT A DAY'}
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}

function getWeeklySchedule(workouts: any[]) {
  const weekdays = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
  const N = workouts.length
  
  const schedule = weekdays.map(day => ({
    day,
    isRest: true,
    workout: null as any
  }))

  if (N === 0) return schedule

  if (N === 1) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
  } else if (N === 2) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
    schedule[3].workout = workouts[1]
    schedule[3].isRest = false
  } else if (N === 3) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
    schedule[2].workout = workouts[1]
    schedule[2].isRest = false
    schedule[4].workout = workouts[2]
    schedule[4].isRest = false
  } else if (N === 4) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
    schedule[1].workout = workouts[1]
    schedule[1].isRest = false
    schedule[3].workout = workouts[2]
    schedule[3].isRest = false
    schedule[4].workout = workouts[3]
    schedule[4].isRest = false
  } else if (N === 5) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
    schedule[1].workout = workouts[1]
    schedule[1].isRest = false
    schedule[2].workout = workouts[2]
    schedule[2].isRest = false
    schedule[3].workout = workouts[3]
    schedule[3].isRest = false
    schedule[4].workout = workouts[4]
    schedule[4].isRest = false
  } else if (N === 6) {
    schedule[0].workout = workouts[0]
    schedule[0].isRest = false
    schedule[1].workout = workouts[1]
    schedule[1].isRest = false
    schedule[2].workout = workouts[2]
    schedule[2].isRest = false
    schedule[3].workout = workouts[3]
    schedule[3].isRest = false
    schedule[4].workout = workouts[4]
    schedule[4].isRest = false
    schedule[5].workout = workouts[5]
    schedule[5].isRest = false
  } else {
    for (let i = 0; i < 7; i++) {
      schedule[i].workout = workouts[i]
      schedule[i].isRest = false
    }
  }

  workouts.forEach(w => {
    const lowerName = w.name.toLowerCase()
    const matchedDayIdx = weekdays.findIndex(day => lowerName.includes(day.toLowerCase()))
    if (matchedDayIdx !== -1) {
      schedule[matchedDayIdx].workout = w
      schedule[matchedDayIdx].isRest = false
    }
  })

  return schedule
}
