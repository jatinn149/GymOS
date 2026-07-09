'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, 
  Check, 
  AlertCircle, 
  BarChart3,
  StickyNote,
  MoreVertical,
  Eye,
  Zap
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { WorkoutService } from '@/services/workout-service'
import { ProgressionEngine } from '@/services/progression-engine'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { finishWorkoutAnalysis } from '@/app/dashboard/workouts/active/analysis-action'
import { WorkoutLog } from '@/types/schemas'
import { WorkoutGroup } from '@/utils/workout/group-adapter'
import { getExercises } from '@/app/dashboard/workouts/check-db'

// NEW TACTICAL COMPONENTS
import { CommandHeader } from './logger/CommandHeader'
import { ExecutionPanel } from './logger/ExecutionPanel'
import { TacticalTools } from './logger/TacticalTools'
import { NextExercisePreview } from './logger/NextExercisePreview'
import { PlateCalculatorPanel } from './logger/PlateCalculatorPanel'
import { SwapExercisePalette } from './logger/SwapExercisePalette'
import { AIRecommendationView } from './AIRecommendationView'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog"

export function WorkoutLogger() {
  const router = useRouter()
  const supabase = createClient()
  const queryClient = useQueryClient()
  
  const { 
    groups, 
    workoutLog, 
    startTime, 
    activeGroupIndex,
    activeSetIndex,
    updateSet, 
    adjustSetMetric,
    setExerciseSets,
    setActiveGroup,
    setActiveSet,
    resetWorkout,
    addSetToExercise,
    removeSetFromExercise
  } = useActiveWorkout()
  
  const [duration, setDuration] = useState(0)
  const [restTime, setRestTime] = useState(0)
  const [isResting, setIsResting] = useState(false)
  const [totalRestTaken, setTotalRestTaken] = useState(0)
  const [totalRestRecommended, setTotalRestRecommended] = useState(0)
  const [sessionNotes, setSessionNotes] = useState('')
  
  // MODAL STATES
  const [isAbortDialogOpen, setIsAbortDialogOpen] = useState(false)
  const [isFinishDialogOpen, setIsFinishDialogOpen] = useState(false)
  const [isFinishEarlyDialogOpen, setIsFinishEarlyDialogOpen] = useState(false)
  const [isSkipExerciseConfirmOpen, setIsSkipExerciseConfirmOpen] = useState(false)
  const [isSkipSetConfirmOpen, setIsSkipSetConfirmOpen] = useState(false)
  const [isSkipReasonOpen, setIsSkipReasonOpen] = useState(false)
  const [isSwapOpen, setIsSwapOpen] = useState(false)
  const [isCalcOpen, setIsCalcOpen] = useState(false)
  const [isNotesOpen, setIsNotesOpen] = useState(false)
  const [isDetailsDialogOpen, setIsDetailsDialogOpen] = useState(false)

  // SKIP / MENU STATES
  const [exerciseToSkip, setExerciseToSkip] = useState<{ gIdx: number, exIdx: number } | null>(null)
  const [skipTarget, setSkipTarget] = useState<{ type: 'exercise' | 'set', gIdx: number, exIdx: number, sIdx?: number } | null>(null)
  const [activeMenuIndex, setActiveMenuIndex] = useState<number | null>(null)
  const [selectedExerciseForDetails, setSelectedExerciseForDetails] = useState<any | null>(null)

  // DATA
  const currentGroup = groups[activeGroupIndex]
  
  // Track active exercise within the group (for Supersets/Circuits)
  const [activeExInGroup, setActiveExInGroup] = useState(0)
  const currentExercise = currentGroup?.exercises[activeExInGroup]
  const currentSet = currentExercise?.sets[activeSetIndex]

  const completedExercises = groups.slice(0, activeGroupIndex).length
  const workoutProgress = Math.round((completedExercises / groups.length) * 100) || 0
  const exerciseProgress = Math.round(((activeSetIndex) / (currentExercise?.sets.length || 1)) * 100)

  // Reset active exercise when group changes
  const [prevActiveGroupIndex, setPrevActiveGroupIndex] = useState(activeGroupIndex)
  if (activeGroupIndex !== prevActiveGroupIndex) {
    setPrevActiveGroupIndex(activeGroupIndex)
    setActiveExInGroup(0)
  }

  // Fetch all exercises for swapping
  const { data: allExercises } = useQuery({
    queryKey: ['exercises-all'],
    queryFn: async () => {
      const { data, error } = await getExercises()
      if (error) throw error
      return data
    }
  })

  // Fetch performance context for active exercise
  const { data: exerciseContext } = useQuery({
    queryKey: ['exercise-context', currentExercise?.exercise_id],
    enabled: !!currentExercise,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return null
      
      const [prev, stats, lastNote, sessionHistory, consistencyScore, recoveryData] = await Promise.all([
        WorkoutService.getPreviousPerformance(supabase, user.id, currentExercise.exercise_id),
        WorkoutService.getExerciseStats(supabase, user.id, currentExercise.exercise_id),
        WorkoutService.getExerciseLastNote(supabase, user.id, currentExercise.exercise_id),
        WorkoutService.getExerciseSessionHistory(supabase, user.id, currentExercise.exercise_id, 5),
        WorkoutService.getConsistencyScore(supabase, user.id, 30),
        supabase
          .from('recovery_metrics')
          .select('readiness_score')
          .eq('user_id', user.id)
          .order('date', { ascending: false })
          .limit(1)
          .maybeSingle()
      ])

      const readinessScore = recoveryData?.data?.readiness_score ?? 80

      // Calculate Plateau Risk and PR Potential dynamically using our modular progression engine
      const plateauRisk = ProgressionEngine.calculatePlateauRisk(sessionHistory, consistencyScore)
      const prPotential = ProgressionEngine.calculatePRPotential(sessionHistory, readinessScore, consistencyScore)

      return { 
        prev, 
        stats, 
        lastNote, 
        plateauRisk, 
        prPotential 
      }
    }
  })

  // Fetch AI recommendation context for active exercise (shared cache with AIRecommendationView)
  const { data: aiRecommendation } = useQuery<any>({
    queryKey: ['ai-recommendation', currentExercise?.exercise_id],
    enabled: !!currentExercise,
    queryFn: async () => {
      const res = await fetch(`/api/ai/recommendation/${currentExercise.exercise_id}?name=${encodeURIComponent(currentExercise.name)}`)
      if (!res.ok) throw new Error('Failed to fetch AI insight')
      return res.json()
    },
    staleTime: 1000 * 60 * 30, // 30 mins
  })

  // TIMERS
  useEffect(() => {
    if (!startTime) return
    const interval = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [startTime])

  useEffect(() => {
    if (!isResting) return
    const interval = setInterval(() => {
      setRestTime(prev => {
        if (prev <= 1) {
          setIsResting(false)
          return 0
        }
        return prev - 1
      })
      setTotalRestTaken(prev => prev + 1)
    }, 1000)
    return () => clearInterval(interval)
  }, [isResting])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const s = seconds % 60
    return `${mins}:${s.toString().padStart(2, '0')}`
  }

  const lastPrefilledExerciseId = useRef<string | null>(null)

  // SMART PRE-FILL
  useEffect(() => {
    const prevHistory = exerciseContext?.prev
    if (prevHistory && currentExercise && activeSetIndex === 0) {
      if (lastPrefilledExerciseId.current === currentExercise.id) {
        return
      }

      const isUntouched = currentExercise.sets.every((s: { weight: number; is_completed: boolean }) => s.weight === 0 && !s.is_completed)
      if (isUntouched && prevHistory.length > 0) {
        lastPrefilledExerciseId.current = currentExercise.id
        
        currentExercise.sets.forEach((set: { weight: number }, sIdx: number) => {
          const prev = prevHistory[sIdx]
          if (prev) {
             updateSet(activeGroupIndex, activeExInGroup, sIdx, { weight: prev.weight })
          }
        })
      }
    }
  }, [exerciseContext?.prev, currentExercise, activeSetIndex, updateSet, activeGroupIndex, activeExInGroup])

  // CORE ACTIONS
  const startRest = () => {
    const type = currentExercise?.exercise_type
    const isCompound = currentExercise?.category?.toLowerCase() === 'compound'
    
    let time = 60
    if (type === 'barbell') time = 180
    else if (isCompound) time = 120
    
    setRestTime(time)
    setTotalRestRecommended(prev => prev + time)
    setIsResting(true)
  }

  const handleCompleteSet = () => {
    if (!currentSet) return
    
    updateSet(activeGroupIndex, activeExInGroup, activeSetIndex, { is_completed: true })
    
    const isLastExInGroup = activeExInGroup === currentGroup.exercises.length - 1
    const isLastSetInEx = activeSetIndex === currentExercise.sets.length - 1

    if (currentGroup.groupType === 'straight_set') {
       startRest()
       if (!isLastSetInEx) {
          setActiveSet(activeSetIndex + 1)
       } else {
          if (activeGroupIndex < groups.length - 1) {
             setActiveGroup(activeGroupIndex + 1)
          } else {
             setIsFinishDialogOpen(true)
          }
       }
    } else {
       if (!isLastExInGroup) {
          setActiveExInGroup(activeExInGroup + 1)
       } else {
          startRest()
          if (!isLastSetInEx) {
             setActiveExInGroup(0)
             setActiveSet(activeSetIndex + 1)
          } else {
             if (activeGroupIndex < groups.length - 1) {
                setActiveGroup(activeGroupIndex + 1)
             } else {
                setIsFinishDialogOpen(true)
             }
          }
       }
    }
  }

  const handleMatchPrevious = () => {
    const prevHistory = exerciseContext?.prev
    if (prevHistory && prevHistory.length > 0) {
      const prev = prevHistory[activeSetIndex] || prevHistory[prevHistory.length - 1]
      if (prev) {
        updateSet(activeGroupIndex, activeExInGroup, activeSetIndex, { weight: prev.weight, reps: prev.reps })
      }
    }
  }

  const handleGenerateWarmup = () => {
    if (!currentExercise) return
    const hasWarmups = currentExercise.sets.some((s: any) => s.set_type === 'warmup')
    if (hasWarmups) return

    let baseWeight = currentSet?.weight || exerciseContext?.stats?.bestWeight || 0
    if (baseWeight === 0) {
      baseWeight = 20 // Default fallback weight for new users with no logs
    }

    const warmups = [
      { weight: Math.round((baseWeight * 0.5) / 2.5) * 2.5, reps: 10 },
      { weight: Math.round((baseWeight * 0.7) / 2.5) * 2.5, reps: 5 }
    ]

    const newSets = [
      ...warmups.map((w, i) => ({
        exercise_id: currentExercise.exercise_id,
        set_number: i + 1,
        weight: w.weight,
        reps: w.reps,
        is_pr: false,
        is_completed: false,
        is_skipped: false,
        skip_reason: null,
        rpe: null,
        rir: null,
        set_type: 'warmup' as const
      })),
      ...currentExercise.sets.map((s, i) => ({ ...s, set_number: i + warmups.length + 1 }))
    ]
    setExerciseSets(activeGroupIndex, activeExInGroup, newSets)
  }

  const saveMutation = useMutation({
    mutationFn: async ({ log, groups }: { log: Partial<WorkoutLog>, groups: WorkoutGroup[] }) => {
      const flatEx = groups.flatMap(g => g.exercises)
      const finalLog = {
        ...log,
        duration_seconds: duration,
        actual_rest_seconds: totalRestTaken,
        recommended_rest_seconds: totalRestRecommended,
        ended_at: new Date().toISOString(),
        notes: sessionNotes
      }
      const saved = await WorkoutService.saveWorkoutSession(supabase, finalLog, flatEx)
      finishWorkoutAnalysis(saved.id, finalLog.user_id!).catch((err) => {
        console.error('[WorkoutLogger] Background analysis failed:', err)
      })
      return saved
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['workouts'] })
      queryClient.invalidateQueries({ queryKey: ['nextWorkout'] })
      queryClient.invalidateQueries({ queryKey: ['athlete-stats'] })
      queryClient.invalidateQueries({ queryKey: ['exercise-context'] })
      queryClient.invalidateQueries({ queryKey: ['ai-recommendation'] })
      resetWorkout()
      router.refresh()
      router.push('/dashboard')
    },
    onError: (err: unknown) => alert('Sync Failed: ' + ((err as Error).message || 'Unknown'))
  })

  const handleToggleSkipSet = () => {
    if (currentExercise?.is_skipped) {
      useActiveWorkout.getState().skipExercise(activeGroupIndex, activeExInGroup, false)
    } else if (currentSet?.is_skipped) {
      useActiveWorkout.getState().skipSet(activeGroupIndex, activeExInGroup, activeSetIndex, false)
    } else {
      setIsSkipSetConfirmOpen(true)
    }
  }

  const handleConfirmSkipSet = () => {
    useActiveWorkout.getState().skipSet(activeGroupIndex, activeExInGroup, activeSetIndex, true)
    setSkipTarget({ type: 'set', gIdx: activeGroupIndex, exIdx: activeExInGroup, sIdx: activeSetIndex })
    setIsSkipSetConfirmOpen(false)
    setIsSkipReasonOpen(true)
  }

  const handleConfirmSkipExercise = () => {
    if (!exerciseToSkip) return
    const { gIdx, exIdx } = exerciseToSkip
    useActiveWorkout.getState().skipExercise(gIdx, exIdx, true)
    setSkipTarget({ type: 'exercise', gIdx, exIdx })
    setIsSkipExerciseConfirmOpen(false)
    setExerciseToSkip(null)
    setIsSkipReasonOpen(true)
  }

  const handleSelectSkipReason = (reason: string) => {
    if (!skipTarget) return
    const { type, gIdx, exIdx, sIdx } = skipTarget
    if (type === 'exercise') {
      useActiveWorkout.getState().skipExercise(gIdx, exIdx, true, reason)
    } else if (type === 'set') {
      useActiveWorkout.getState().skipSet(gIdx, exIdx, sIdx!, true, reason)
    }
    setIsSkipReasonOpen(false)
    setSkipTarget(null)
  }

  const handleConfirmFinishEarly = () => {
    if (!workoutLog) return
    const updatedGroups = groups.map((group, idx) => {
      const isPastOrActive = idx >= activeGroupIndex
      if (isPastOrActive) {
        const updatedExercises = group.exercises.map((ex, exIdx) => {
          const isCurrentActiveEx = idx === activeGroupIndex && exIdx === activeExInGroup
          
          const sets = ex.sets.map(s => {
            if (!s.is_completed && !s.is_skipped) {
              return { ...s, is_skipped: true, skip_reason: 'Finish Early', is_completed: false }
            }
            return s
          })
          
          const hasAnyCompleted = sets.some(s => s.is_completed)
          const allSkipped = sets.every(s => s.is_skipped)
          
          return {
            ...ex,
            sets,
            is_skipped: ex.is_skipped || (!hasAnyCompleted || allSkipped),
            skip_reason: ex.is_skipped || (!hasAnyCompleted || allSkipped) ? (ex.skip_reason || 'Finish Early') : null
          }
        })
        return { ...group, exercises: updatedExercises }
      }
      return group
    })

    saveMutation.mutate({ log: workoutLog, groups: updatedGroups })
    setIsFinishEarlyDialogOpen(false)
  }

  if (!workoutLog || !currentExercise) return null

  return (
    <div className="min-h-screen bg-matte-black text-white flex flex-col pb-32 lg:pb-10">
      
      {/* ZONE 1: COMMAND HEADER */}
      <CommandHeader 
        exerciseName={currentExercise.name}
        currentSet={activeSetIndex + 1}
        totalSets={currentExercise.sets.length}
        exerciseProgress={exerciseProgress}
        workoutProgress={workoutProgress}
        restTime={restTime}
        duration={duration}
        isResting={isResting}
        formatTime={formatTime}
        onAbort={() => setIsAbortDialogOpen(true)}
        onFinish={() => setIsFinishDialogOpen(true)}
      />

      <main className="flex-1 max-w-[1400px] mx-auto w-full p-4 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
         
         {/* LEFT/CENTER: PRIMARY CONTROLS */}
         <div className="lg:col-span-8 space-y-8">
            
            {/* ZONE 2: EXECUTION PANEL */}
            <ExecutionPanel 
              currentSet={currentSet}
              currentExercise={currentExercise}
              activeSetIndex={activeSetIndex}
              prevPerformance={exerciseContext?.prev?.[activeSetIndex]}
              aiTarget={
                aiRecommendation?.recommendation
                  ? (aiRecommendation.recommendation[activeSetIndex] || aiRecommendation.recommendation[0] || { weight: 0, reps: 10 })
                  : null
              }
              plateauRisk={exerciseContext?.plateauRisk ?? 10}
              prPotential={exerciseContext?.prPotential ?? 90}
              onUpdateSet={(upd) => updateSet(activeGroupIndex, activeExInGroup, activeSetIndex, upd)}
              onAdjustMetric={(metric, delta, isAbsolute) => adjustSetMetric(activeGroupIndex, activeExInGroup, activeSetIndex, metric, delta, isAbsolute)}
              onCompleteSet={handleCompleteSet}
              onMatchPrevious={handleMatchPrevious}
              onSelectSet={(sIdx) => setActiveSet(sIdx)}
              onAddSet={() => addSetToExercise(activeGroupIndex, activeExInGroup)}
              onRemoveSet={(sIdx) => {
                 removeSetFromExercise(activeGroupIndex, activeExInGroup, sIdx)
                 const totalSets = currentExercise.sets.length
                 if (sIdx >= totalSets - 1) {
                    setActiveSet(Math.max(0, totalSets - 2))
                 }
              }}
              onToggleSkipSet={handleToggleSkipSet}
            />

            {/* REAL-TIME AI RECOMMENDED INTEL */}
            <AIRecommendationView 
              exerciseId={currentExercise.exercise_id} 
              exerciseName={currentExercise.name} 
            />

            {/* ZONE 3: TACTICAL TOOLS */}
            <section className="space-y-4">
               <div className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] ml-2 italic">Support Ordnance</div>
               <TacticalTools 
                  onOpenCalculator={() => setIsCalcOpen(true)}
                  onOpenSwap={() => setIsSwapOpen(true)}
                  onOpenNotes={() => setIsNotesOpen(true)}
                  onMatchPrevious={handleMatchPrevious}
                  onAutoWarmup={handleGenerateWarmup}
               />
            </section>

            {/* EXERCISE NOTE DISPLAY */}
            {exerciseContext?.lastNote && (
               <div className="hud-border bg-forest-green/5 border-forest-green/20 p-6 rounded-3xl flex items-start gap-4">
                  <StickyNote className="w-5 h-5 text-forest-green shrink-0 mt-1" />
                  <div className="space-y-1">
                     <div className="text-[8px] font-black text-forest-green uppercase tracking-widest">Tactical Note from last session</div>
                     <p className="text-sm font-medium text-white/80 leading-relaxed uppercase tracking-tight italic">
                        &quot;{exerciseContext.lastNote}&quot;
                     </p>
                  </div>
               </div>
            )}

            {/* FINISH WORKOUT EARLY */}
            <div className="pt-8 border-t border-white/5 flex justify-center">
              <button
                type="button"
                onClick={() => setIsFinishEarlyDialogOpen(true)}
                className="px-6 py-3 rounded-xl bg-amber-500/5 hover:bg-amber-500/10 border border-amber-500/10 text-amber-500/70 hover:text-amber-500 font-bold uppercase tracking-widest text-[10px] transition-all flex items-center gap-2 cursor-pointer"
              >
                <AlertCircle className="w-3.5 h-3.5" /> Finish Workout Early
              </button>
            </div>
         </div>

         {/* RIGHT SIDE: QUEUE & INTEL */}
         <div className="lg:col-span-4 space-y-8 h-full">
            
            {/* ZONE 4: NEXT PREVIEW */}
            <section className="space-y-4">
               <div className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] ml-2 italic">Next Exercises</div>
               <NextExercisePreview 
                 nextExercise={groups[activeGroupIndex + 1]?.exercises[0]} 
                 totalRemaining={groups.length - activeGroupIndex - 1}
               />
            </section>

            {/* SEQUENCE PROGRESS TRACKER */}
            <div className="hud-border glass-dark p-8 rounded-[2.5rem] space-y-6 hidden lg:block overflow-y-auto max-h-[50vh] custom-scrollbar">
               <div className="flex items-center gap-3 mb-2">
                  <BarChart3 className="w-4 h-4 text-forest-green" />
                  <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Workout Plan</span>
               </div>
               <div className="space-y-3">
                  {groups.map((group, idx) => {
                     const isCompleted = group.exercises.every(ex => ex.sets.every(s => s.is_completed))
                     const isActive = idx === activeGroupIndex
                     const isSkipped = (group.exercises[0] as any).is_skipped
                     return (
                        <div 
                           key={group.groupId} 
                           onClick={() => {
                              if (!isSkipped) {
                                 setActiveGroup(idx)
                              }
                           }} 
                           className={cn(
                              "p-4 border rounded-2xl transition-all cursor-pointer group flex items-center justify-between gap-4 relative",
                              isActive 
                                ? "bg-forest-green/10 border-forest-green/30" 
                                : "bg-white/[0.01] border-white/5 opacity-40 hover:opacity-100",
                              isSkipped && "border-amber-500/20 bg-amber-500/5 opacity-60 hover:opacity-80"
                           )}
                        >
                           <div className="flex items-center gap-4 min-w-0 flex-1">
                              <div className={cn(
                                 "w-6 h-6 rounded flex items-center justify-center text-[10px] font-black border shrink-0",
                                 isCompleted 
                                   ? "bg-forest-green border-forest-green text-white" 
                                   : isSkipped
                                     ? "bg-amber-500/20 border-amber-500 text-amber-500"
                                     : isActive 
                                       ? "bg-forest-green/20 border-forest-green text-forest-green" 
                                       : "bg-black border-white/10 text-white/20"
                              )}>
                                 {isCompleted ? <Check className="w-3 h-3" /> : isSkipped ? 'S' : idx + 1}
                              </div>
                              <div className="flex-1 min-w-0">
                                 <div className="text-xs font-bold uppercase truncate flex items-center gap-2">
                                    <span className={cn(isSkipped && "line-through text-white/40")}>
                                       {group.exercises[0].name}
                                    </span>
                                    {isSkipped && (
                                       <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-500 text-[6px] font-black uppercase tracking-widest rounded border border-amber-500/30 shrink-0">
                                          Skipped
                                       </span>
                                    )}
                                 </div>
                                 <div className="text-[8px] font-black text-white/20 uppercase mt-1">{group.exercises[0].sets.length} Sets</div>
                              </div>
                           </div>

                           {/* Overflow Action Menu */}
                           <div className="relative z-30">
                              <button 
                                 type="button"
                                 onClick={(e) => {
                                    e.stopPropagation()
                                    setActiveMenuIndex(activeMenuIndex === idx ? null : idx)
                                 }}
                                 className="p-1 hover:bg-white/10 rounded-lg transition-colors text-white/40 hover:text-white"
                              >
                                 <MoreVertical className="w-4 h-4" />
                              </button>
                              {activeMenuIndex === idx && (
                                 <div className="absolute right-0 top-8 z-40 w-48 rounded-xl bg-matte-black border border-white/10 p-1 shadow-2xl animate-in fade-in slide-in-from-top-2 duration-150">
                                    <button
                                       type="button"
                                       onClick={(e) => {
                                          e.stopPropagation()
                                          setActiveMenuIndex(null)
                                          if (isSkipped) {
                                             useActiveWorkout.getState().skipExercise(idx, 0, false)
                                          } else {
                                             setExerciseToSkip({ gIdx: idx, exIdx: 0 })
                                             setIsSkipExerciseConfirmOpen(true)
                                          }
                                       }}
                                       className="w-full text-left px-3 py-2 text-[9px] font-black uppercase tracking-wider hover:bg-white/5 rounded-lg flex items-center gap-2 text-white"
                                    >
                                       <Zap className="w-3.5 h-3.5 text-amber-500" />
                                       {isSkipped ? 'Undo Skip' : 'Skip Exercise'}
                                    </button>
                                    <button
                                       type="button"
                                       onClick={(e) => {
                                          e.stopPropagation()
                                          setActiveMenuIndex(null)
                                          setSelectedExerciseForDetails(group.exercises[0])
                                          setIsDetailsDialogOpen(true)
                                       }}
                                       className="w-full text-left px-3 py-2 text-[9px] font-black uppercase tracking-wider hover:bg-white/5 rounded-lg flex items-center gap-2 text-white/60"
                                    >
                                       <Eye className="w-3.5 h-3.5" />
                                       View Details
                                    </button>
                                 </div>
                              )}
                           </div>
                        </div>
                     )
                  })}
               </div>
            </div>

         </div>

      </main>

      {/* FLOATING REST TIMER */}
      <AnimatePresence>
        {isResting && !isAbortDialogOpen && !isFinishDialogOpen && !isSwapOpen && !isCalcOpen && !isNotesOpen && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-6 left-4 right-4 z-40 glass-dark border border-forest-green/30 rounded-full p-2 flex items-center justify-between shadow-[0_10px_40px_rgba(0,0,0,0.8)] backdrop-blur-xl max-w-lg mx-auto"
          >
            <div className="flex items-center gap-4 pl-4">
              <div className="relative flex items-center justify-center w-12 h-12">
                <svg className="absolute inset-0 w-full h-full -rotate-90">
                  <circle cx="24" cy="24" r="20" className="stroke-white/10 fill-none stroke-[2]" />
                  <motion.circle cx="24" cy="24" r="20" className="stroke-forest-green fill-none stroke-[3]" style={{ strokeDasharray: 125.6 }} animate={{ strokeDashoffset: 125.6 - (125.6 * (restTime / (currentExercise.category === 'compound' ? 120 : 60))) }} transition={{ duration: 1, ease: 'linear' }} />
                </svg>
                <span className="text-sm font-black tabular-nums">{formatTime(restTime)}</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[10px] font-black text-forest-green uppercase tracking-widest">Rest Timer</span>
                <span className="text-[7px] text-white/20 font-bold uppercase">Preparing for Set {activeSetIndex + 1}</span>
              </div>
            </div>
            
            <div className="flex items-center gap-2 pr-2">
              <button onClick={() => setRestTime((p) => Math.max(0, p - 30))} className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black active:bg-white/10">-30</button>
              <button onClick={() => setRestTime((p) => p + 30)} className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center text-[10px] font-black active:bg-white/10">+30</button>
              <button onClick={() => setIsResting(false)} className="w-12 h-12 rounded-full bg-forest-green text-white flex items-center justify-center active:scale-95 transition-transform shadow-[0_0_20px_rgba(34,197,94,0.4)]"><Check className="w-5 h-5" /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* PANELS */}
      <AnimatePresence>
         {isCalcOpen && <PlateCalculatorPanel targetWeight={currentSet?.weight || 0} onClose={() => setIsCalcOpen(false)} />}
         {isSwapOpen && <SwapExercisePalette currentExercise={currentExercise} allExercises={allExercises || []} onSwap={(newEx) => { useActiveWorkout.getState().swapExerciseInGroup(activeGroupIndex, activeExInGroup, newEx); setIsSwapOpen(false); }} onClose={() => setIsSwapOpen(false)} />}
      </AnimatePresence>

      <FinishDialog isOpen={isFinishDialogOpen} onClose={() => setIsFinishDialogOpen(false)} onConfirm={() => saveMutation.mutate({ log: workoutLog, groups })} isPending={saveMutation.isPending} />
      <AbortDialog isOpen={isAbortDialogOpen} onClose={() => setIsAbortDialogOpen(false)} onConfirm={() => { resetWorkout(); router.push('/dashboard'); }} />

      <Dialog open={isNotesOpen} onOpenChange={setIsNotesOpen}>
        <DialogContent className="glass-dark border-white/10">
          <DialogTitle className="uppercase font-black text-xl">Workout Notes</DialogTitle>
          <textarea 
             value={sessionNotes}
             onChange={(e) => setSessionNotes(e.target.value)}
             className="w-full bg-transparent border border-white/5 p-4 text-xs font-medium outline-none focus:border-forest-green/30 transition-all min-h-[200px] resize-none uppercase tracking-tighter"
             placeholder="Write workout notes..."
           />
           <Button onClick={() => setIsNotesOpen(false)} className="bg-forest-green h-12 uppercase font-black tracking-widest">Save Note</Button>
        </DialogContent>
      </Dialog>

      {/* Global Overlay click catcher for overflow dropdown menus */}
      {activeMenuIndex !== null && (
        <div 
          className="fixed inset-0 z-20 cursor-default" 
          onClick={(e) => {
            e.stopPropagation()
            setActiveMenuIndex(null)
          }} 
        />
      )}

      {/* NEW DISCOVERY DIALOGS */}
      <SkipExerciseConfirmDialog 
        isOpen={isSkipExerciseConfirmOpen} 
        onClose={() => setIsSkipExerciseConfirmOpen(false)} 
        onConfirm={handleConfirmSkipExercise} 
      />

      <SkipSetConfirmDialog 
        isOpen={isSkipSetConfirmOpen} 
        onClose={() => setIsSkipSetConfirmOpen(false)} 
        onConfirm={handleConfirmSkipSet} 
      />

      <SkipReasonDialog 
        isOpen={isSkipReasonOpen} 
        onClose={() => setIsSkipReasonOpen(false)} 
        onSelectReason={handleSelectSkipReason} 
      />

      <FinishEarlyDialog 
        isOpen={isFinishEarlyDialogOpen} 
        onClose={() => setIsFinishEarlyDialogOpen(false)} 
        onConfirm={handleConfirmFinishEarly}
        completedCount={groups.filter(g => g.exercises.every(ex => ex.sets.some(s => s.is_completed))).length}
        totalCount={groups.length}
        isPending={saveMutation.isPending}
      />

      <ExerciseDetailsDialog 
        isOpen={isDetailsDialogOpen} 
        onClose={() => setIsDetailsDialogOpen(false)} 
        exercise={selectedExerciseForDetails} 
      />
    </div>
  )
}

interface FinishDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  isPending: boolean
}

function FinishDialog({ isOpen, onClose, onConfirm, isPending }: FinishDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
        <Trophy className="w-12 h-12 text-forest-green mx-auto mb-6" />
        <DialogTitle className="text-3xl font-heading font-black text-white uppercase mb-4">Finish Workout?</DialogTitle>
        <DialogDescription className="text-white/40 uppercase text-[10px] mb-8">All stats will be saved to your history.</DialogDescription>
        <Button onClick={onConfirm} disabled={isPending} className="w-full h-16 bg-forest-green text-white font-black uppercase tracking-[0.4em] text-[10px] rounded-none">
          {isPending ? "Saving..." : "Save Workout"}
        </Button>
      </DialogContent>
    </Dialog>
  )
}

interface AbortDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

function AbortDialog({ isOpen, onClose, onConfirm }: AbortDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
        <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-6" />
        <DialogTitle className="text-3xl font-heading font-black text-white uppercase mb-4">End Workout?</DialogTitle>
        <Button onClick={onConfirm} className="w-full h-14 bg-red-500 text-white font-black uppercase tracking-[0.4em] text-[10px] rounded-none">End Workout</Button>
      </DialogContent>
    </Dialog>
  )
}

/* NEW COMPONENT DEFINITIONS FOR SKIP DIALOGS */

interface SkipExerciseConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

function SkipExerciseConfirmDialog({ isOpen, onClose, onConfirm }: SkipExerciseConfirmDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-6" />
        <DialogTitle className="text-3xl font-heading font-black text-white uppercase mb-4">Skip Exercise?</DialogTitle>
        <DialogDescription className="text-white/40 uppercase text-[10px] mb-8 leading-relaxed">
          Skipping this exercise will only affect today's workout. It will return in your next scheduled workout. No workout history will be modified.
        </DialogDescription>
        <div className="flex gap-4">
          <Button onClick={onClose} className="flex-1 h-14 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest text-[9px] hover:bg-white/10 rounded-none">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="flex-1 h-14 bg-amber-500 hover:bg-amber-600 text-black font-black uppercase tracking-widest text-[9px] rounded-none">
            Skip Exercise
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface SkipSetConfirmDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
}

function SkipSetConfirmDialog({ isOpen, onClose, onConfirm }: SkipSetConfirmDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-6" />
        <DialogTitle className="text-3xl font-heading font-black text-white uppercase mb-4">Skip this set?</DialogTitle>
        <DialogDescription className="text-white/40 uppercase text-[10px] mb-8 leading-relaxed">
          Skipping this set will mark it as skipped in today's logs without contributing to volume.
        </DialogDescription>
        <div className="flex gap-4">
          <Button onClick={onClose} className="flex-1 h-14 bg-white/5 border border-white/10 text-white font-black uppercase tracking-widest text-[9px] hover:bg-white/10 rounded-none">
            Cancel
          </Button>
          <Button onClick={onConfirm} className="flex-1 h-14 bg-amber-500 hover:bg-amber-600 text-black font-black uppercase tracking-widest text-[9px] rounded-none">
            Skip Set
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface SkipReasonDialogProps {
  isOpen: boolean
  onClose: () => void
  onSelectReason: (reason: string) => void
}

function SkipReasonDialog({ isOpen, onClose, onSelectReason }: SkipReasonDialogProps) {
  const reasons = [
    'Fatigue',
    'Equipment Busy',
    'Pain / Discomfort',
    'Time Constraint',
    'Gym Too Crowded',
    'Other'
  ]

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-8 text-center hud-border">
        <DialogTitle className="text-xl font-heading font-black text-white uppercase mb-2">Help us improve your training insights</DialogTitle>
        <DialogDescription className="text-white/40 uppercase text-[9px] mb-6 tracking-wider">
          Why did you skip? This data helps refine AI coaching insights.
        </DialogDescription>
        <div className="grid grid-cols-1 gap-2">
          {reasons.map(reason => (
            <button
              key={reason}
              type="button"
              onClick={() => onSelectReason(reason)}
              className="w-full py-3.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold uppercase tracking-widest text-[9px] rounded-xl transition-all"
            >
              {reason}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onSelectReason('Skipped reason prompt')}
            className="w-full py-3.5 text-white/30 hover:text-white/50 font-bold uppercase tracking-widest text-[9px] transition-colors mt-2"
          >
            Skip
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface FinishEarlyDialogProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  completedCount: number
  totalCount: number
  isPending: boolean
}

function FinishEarlyDialog({ isOpen, onClose, onConfirm, completedCount, totalCount, isPending }: FinishEarlyDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
        <AlertCircle className="w-12 h-12 text-amber-500 mx-auto mb-6 animate-pulse" />
        <DialogTitle className="text-3xl font-heading font-black text-white uppercase mb-4">Finish Workout Early?</DialogTitle>
        <div className="text-white/60 uppercase text-[10px] tracking-wider mb-8 leading-relaxed">
          You are about to finish today's workout.
          <div className="text-sm font-black text-white my-3">
            Completed: {completedCount} / {totalCount} Exercises
          </div>
          Remaining exercises will be marked as skipped for this session only. Your routine will continue normally.
        </div>
        <div className="flex flex-col gap-3">
          <Button onClick={onConfirm} disabled={isPending} className="w-full h-16 bg-amber-500 hover:bg-amber-600 text-black font-black uppercase tracking-[0.4em] text-[10px] rounded-none">
            {isPending ? "Saving..." : "Finish Workout"}
          </Button>
          <button type="button" onClick={onClose} className="w-full h-12 text-white/40 hover:text-white uppercase tracking-widest text-[9px] font-black transition-colors">
            Continue Workout
          </button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

interface ExerciseDetailsDialogProps {
  isOpen: boolean
  onClose: () => void
  exercise: any
}

function ExerciseDetailsDialog({ isOpen, onClose, exercise }: ExerciseDetailsDialogProps) {
  if (!exercise) return null
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-md glass-dark border-white/10 p-8 text-center hud-border">
        <DialogTitle className="text-2xl font-heading font-black text-white uppercase mb-2">{exercise.name}</DialogTitle>
        <DialogDescription className="text-white/40 uppercase text-[9px] mb-6 tracking-wider">
          Exercise Details
        </DialogDescription>
        <div className="space-y-4 text-left">
          <div className="p-4 bg-white/5 border border-white/5 rounded-xl space-y-2">
            <div>
              <span className="text-[8px] font-black text-white/30 uppercase tracking-widest block">Primary Muscle Group</span>
              <span className="text-sm font-bold text-white uppercase">{exercise.primary_muscle || 'General'}</span>
            </div>
            {exercise.category && (
              <div>
                <span className="text-[8px] font-black text-white/30 uppercase tracking-widest block">Category</span>
                <span className="text-sm font-bold text-white uppercase">{exercise.category}</span>
              </div>
            )}
            {exercise.exercise_type && (
              <div>
                <span className="text-[8px] font-black text-white/30 uppercase tracking-widest block">Equipment Type</span>
                <span className="text-sm font-bold text-white uppercase">{exercise.exercise_type}</span>
              </div>
            )}
          </div>
        </div>
        <Button onClick={onClose} className="w-full bg-forest-green h-12 uppercase font-black tracking-widest text-[9px] mt-6 rounded-none">
          Close Details
        </Button>
      </DialogContent>
    </Dialog>
  )
}
