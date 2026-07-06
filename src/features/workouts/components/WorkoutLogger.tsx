'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, 
  Check, 
  AlertCircle, 
  BarChart3,
  StickyNote
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { WorkoutService } from '@/services/workout-service'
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
  const [isSwapOpen, setIsSwapOpen] = useState(false)
  const [isCalcOpen, setIsCalcOpen] = useState(false)
  const [isNotesOpen, setIsNotesOpen] = useState(false)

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
      const [prev, stats, lastNote] = await Promise.all([
        WorkoutService.getPreviousPerformance(supabase, user.id, currentExercise.exercise_id),
        WorkoutService.getExerciseStats(supabase, user.id, currentExercise.exercise_id),
        WorkoutService.getExerciseLastNote(supabase, user.id, currentExercise.exercise_id)
      ])
      return { prev, stats, lastNote }
    }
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
      resetWorkout()
      router.refresh()
      router.push('/dashboard')
    },
    onError: (err: unknown) => alert('Sync Failed: ' + ((err as Error).message || 'Unknown'))
  })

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
              aiTarget={{ weight: (exerciseContext?.prev?.[activeSetIndex]?.weight || 0) + 2.5, reps: currentSet?.reps }}
              plateauRisk={15}
              isPRCandidate={activeSetIndex === currentExercise.sets.length - 1}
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
                     return (
                        <div key={group.groupId} onClick={() => setActiveGroup(idx)} className={cn(
                          "p-4 border rounded-2xl transition-all cursor-pointer group flex items-center gap-4",
                          isActive ? "bg-forest-green/10 border-forest-green/30" : "bg-white/[0.01] border-white/5 opacity-40 hover:opacity-100"
                        )}>
                           <div className={cn(
                              "w-6 h-6 rounded flex items-center justify-center text-[10px] font-black border",
                              isCompleted ? "bg-forest-green border-forest-green text-white" : isActive ? "bg-forest-green/20 border-forest-green text-forest-green" : "bg-black border-white/10 text-white/20"
                           )}>
                              {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                           </div>
                           <div className="flex-1 min-w-0">
                              <div className="text-xs font-bold uppercase truncate">{group.exercises[0].name}</div>
                              <div className="text-[8px] font-black text-white/20 uppercase mt-1">{group.exercises[0].sets.length} Sets</div>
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
