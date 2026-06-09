'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Plus, 
  Timer, 
  MoreVertical,
  Trophy,
  Save,
  Loader2,
  Trash2,
  Activity,
  ChevronRight,
  Zap,
  Play,
  Pause,
  SkipForward,
  Clock,
  TrendingUp,
  Sparkles,
  Check,
  AlertCircle,
  ArrowRight,
  Target,
  BarChart3,
  Dumbbell,
  Brain
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { WorkoutService } from '@/services/workout-service'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { finishWorkoutAnalysis } from '@/app/dashboard/workouts/active/analysis-action'
import { WorkoutSummary } from './WorkoutSummary'
import { PlateCalculator } from './PlateCalculator'

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"

export function WorkoutLogger() {
  const router = useRouter()
  const supabase = createClient()
  
  const { 
    exercises, 
    workoutLog, 
    startTime, 
    activeExerciseIndex,
    updateSet, 
    setExerciseSets,
    addSet, 
    removeSet,
    setActiveExercise,
    finishWorkout,
    resetWorkout
  } = useActiveWorkout()
  
  const [duration, setDuration] = useState(0)
  const [restTime, setRestTime] = useState(0)
  const [isResting, setIsResting] = useState(false)
  const [sessionNotes, setSessionNotes] = useState('')
  const [isEndDialogOpen, setIsEndDialogOpen] = useState(false)
  const [isSummaryOpen, setIsSummaryOpen] = useState(false)
  const [summaryData, setSummaryData] = useState<any>(null)
  const [isSwapDialogOpen, setIsSwapDialogOpen] = useState(false)

  // Fetch all exercises for swapping
  const { data: allExercises } = useQuery({
    queryKey: ['exercises-all'],
    queryFn: async () => {
      const { data, error } = await supabase.from('exercises').select('*')
      if (error) throw error
      return data
    }
  })

  // Duration Timer
  useEffect(() => {
    if (!startTime) return
    const interval = setInterval(() => {
      setDuration(Math.floor((Date.now() - startTime) / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [startTime])

  // Rest Timer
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
    }, 1000)
    return () => clearInterval(interval)
  }, [isResting])

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}:${m.toString().padStart(2, '0')}:${(seconds % 60).toString().padStart(2, '0')}` : `${m}:${(seconds % 60).toString().padStart(2, '0')}`
  }

  const currentExercise = exercises[activeExerciseIndex]
  
  // Progress Calculation
  const totalSets = useMemo(() => exercises.reduce((acc, ex) => acc + ex.sets.length, 0), [exercises])
  const completedSets = useMemo(() => exercises.reduce((acc, ex) => acc + ex.sets.filter(s => s.is_completed).length, 0), [exercises])
  const setsRemaining = totalSets - completedSets
  const progressPercent = totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0

  // Estimated Finish Time Logic
  const estFinishTime = useMemo(() => {
    if (completedSets === 0 || !startTime) return 'Analyzing...'
    const elapsedSeconds = duration
    const secondsPerSet = elapsedSeconds / completedSets
    const remainingSeconds = setsRemaining * secondsPerSet
    const finishTimestamp = startTime + ((elapsedSeconds + remainingSeconds) * 1000)
    return new Date(finishTimestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  }, [completedSets, setsRemaining, duration, startTime])

  // Previous Data & Last Note
  const { data: previousData } = useQuery({
    queryKey: ['session-prev', currentExercise?.exercise_id],
    enabled: !!currentExercise,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return null
      
      const [performance, { data: noteData }] = await Promise.all([
        WorkoutService.getPreviousPerformance(supabase, user.id, currentExercise.exercise_id),
        supabase.from('workout_logs')
          .select('notes')
          .eq('user_id', user.id)
          .not('notes', 'is', null)
          .order('started_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      ])

      return {
        performance,
        lastNote: noteData?.notes || null
      }
    }
  })

  const previousPerformance = previousData?.performance
  const lastNote = previousData?.lastNote

  // Smart Pre-fill
  useEffect(() => {
    if (previousPerformance && currentExercise) {
      const isUntouched = currentExercise.sets.every(s => s.weight === 0 && s.reps === 0 && !s.is_completed)
      if (isUntouched && previousPerformance.length > 0) {
        currentExercise.sets.forEach((set, sIdx) => {
          const prev = previousPerformance[sIdx]
          if (prev && !set.is_completed) {
             updateSet(activeExerciseIndex, sIdx, { weight: prev.weight, reps: prev.reps })
          }
        })
      }
    }
  }, [previousPerformance, currentExercise?.id, activeExerciseIndex])

  // Exercise Stats (PR, e1RM)
  const { data: exerciseStats } = useQuery({
    queryKey: ['exercise-stats', currentExercise?.exercise_id],
    enabled: !!currentExercise,
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return null
      return WorkoutService.getExerciseStats(supabase, user.id, currentExercise.exercise_id)
    }
  })

  const checkIsPR = (weight: number, reps: number) => {
    if (!exerciseStats) return false
    return weight > exerciseStats.bestWeight || (weight === exerciseStats.bestWeight && reps > exerciseStats.bestReps)
  }

  const startRest = (exercise: any) => {
    const pattern = exercise?.movement_pattern?.toLowerCase()
    const isHeavyCompound = ['squat', 'hinge', 'push'].includes(pattern) && exercise?.category === 'compound'
    const isModerateCompound = exercise?.category === 'compound' && !isHeavyCompound
    
    let time = 60
    if (isHeavyCompound) time = 180
    else if (isModerateCompound) time = 120
    
    setRestTime(time)
    setIsResting(true)
  }

  const toggleSet = (exIdx: number, setIdx: number) => {
    const set = exercises[exIdx].sets[setIdx]
    const isNowCompleted = !set.is_completed
    updateSet(exIdx, setIdx, { is_completed: isNowCompleted })
    
    if (isNowCompleted) {
      startRest(exercises[exIdx])
    }
  }

  const handleGenerateWarmup = () => {
    const firstWorkingSet = currentExercise.sets.find(s => s.set_type === 'working' || s.weight > 0)
    const baseWeight = firstWorkingSet?.weight || 0
    if (baseWeight === 0) return

    const warmups = [
      { weight: Math.round((baseWeight * 0.5) / 2.5) * 2.5, reps: 10 },
      { weight: Math.round((baseWeight * 0.7) / 2.5) * 2.5, reps: 5 },
      { weight: Math.round((baseWeight * 0.9) / 2.5) * 2.5, reps: 3 }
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
      ...currentExercise.sets.map((s, i) => ({ 
        ...s, 
        set_number: i + warmups.length + 1 
      }))
    ]

    setExerciseSets(activeExerciseIndex, newSets)
  }

  const handleSwap = (newEx: any) => {
    const { swapExercise } = useActiveWorkout.getState()
    swapExercise(activeExerciseIndex, newEx)
    setIsSwapDialogOpen(false)
  }

  const handleNextExercise = () => {
    if (activeExerciseIndex < exercises.length - 1) {
      setActiveExercise(activeExerciseIndex + 1)
      setRestTime(0)
      setIsResting(false)
    } else {
      setIsEndDialogOpen(true)
    }
  }

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (!workoutLog) return
      const finalLog = {
        ...workoutLog,
        duration_seconds: duration,
        ended_at: new Date().toISOString()
      }
      const saved = await WorkoutService.saveWorkoutSession(supabase, finalLog, exercises)
      
      // Trigger AI Analysis Pipeline
      const analysis = await finishWorkoutAnalysis(saved.id, finalLog.user_id!)
      
      // Prepare Summary Data
      const totalVolume = exercises.reduce((acc, ex) => 
        acc + ex.sets.filter(s => s.is_completed).reduce((sAcc, s) => sAcc + (s.weight * s.reps), 0), 0
      )
      
      setSummaryData({
        duration,
        exercisesCompleted: exercises.filter(ex => ex.sets.some(s => s.is_completed)).length,
        setsCompleted: exercises.reduce((acc, ex) => acc + ex.sets.filter(s => s.is_completed).length, 0),
        volume: totalVolume,
        prs: analysis.prCount || 0,
        analysis: analysis.recommendations || []
      })


      return saved
    },
    onSuccess: () => {
      setIsEndDialogOpen(false)
      setIsSummaryOpen(true)
    }
  })

  const confirmEndSession = () => {
    finishWorkout()
    saveMutation.mutate()
  }

  if (!workoutLog) return null

  if (isSummaryOpen) {
    return <WorkoutSummary data={summaryData} onDone={() => { resetWorkout(); router.push('/dashboard/workouts'); }} />
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 max-w-[1800px] mx-auto min-h-screen pb-10">
      
      {/* TACTICAL OVERLAY: LEFT */}
      <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
        
        {/* SESSION TELEMETRY */}
        <div className="hud-border glass-dark p-8 space-y-8">
           <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                 <Activity className="w-4 h-4 text-forest-green" />
                 <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Telemetry</span>
              </div>
              <div className="text-forest-green font-black text-xs">{progressPercent}%</div>
           </div>
           
           <div className="space-y-6">
              <div className="space-y-2">
                 <div className="flex justify-between text-[8px] font-bold text-white/20 uppercase tracking-widest">
                    <span>Active Time</span>
                    <span>{formatTime(duration)}</span>
                 </div>
                 <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                    <motion.div 
                       initial={{ width: 0 }}
                       animate={{ width: `${progressPercent}%` }}
                       className="h-full bg-forest-green shadow-[0_0_10px_rgba(15,107,62,0.5)]"
                    />
                 </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/5">
                 <div className="space-y-1">
                    <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Est. Finish</div>
                    <div className="text-sm font-bold text-white uppercase tabular-nums">{estFinishTime}</div>
                 </div>
                 <div className="space-y-1">
                    <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Remaining</div>
                    <div className="text-sm font-bold text-white uppercase tabular-nums">{setsRemaining} SETS</div>
                 </div>
              </div>
           </div>
        </div>

        {/* SEQUENCE QUEUE */}
        <div className="hud-border glass-dark p-8 space-y-6 max-h-[50vh] overflow-y-auto custom-scrollbar">
           <div className="flex items-center gap-3 mb-2">
              <BarChart3 className="w-4 h-4 text-forest-green" />
              <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Sequence</span>
           </div>
           <div className="space-y-2">
              {exercises.map((ex, idx) => {
                 const isCompleted = ex.sets.every(s => s.is_completed)
                 const isActive = idx === activeExerciseIndex
                 
                 return (
                    <motion.div 
                      key={ex.id}
                      onClick={() => setActiveExercise(idx)}
                      whileHover={{ x: 4 }}
                      className={cn(
                        "p-4 border transition-all cursor-pointer group relative overflow-hidden",
                        isActive ? "bg-forest-green/10 border-forest-green/30" : "bg-white/[0.01] border-white/5 hover:border-white/10",
                        isCompleted && !isActive && "opacity-20"
                      )}
                    >
                       {isActive && (
                          <div className="absolute left-0 top-0 w-1 h-full bg-forest-green" />
                       )}
                       <div className="flex items-center gap-4">
                          <div className={cn(
                            "w-6 h-6 rounded flex items-center justify-center text-[10px] font-black border transition-all",
                            isCompleted ? "bg-forest-green border-forest-green text-white" : isActive ? "bg-forest-green/20 border-forest-green text-forest-green" : "bg-black/40 border-white/5 text-white/20"
                          )}>
                             {isCompleted ? <Check className="w-3 h-3" /> : idx + 1}
                          </div>
                          <div>
                             <h5 className="font-bold text-xs leading-none uppercase tracking-tight text-white/80 group-hover:text-white transition-colors truncate max-w-[150px]">{ex.name}</h5>
                             <div className="flex items-center gap-2 mt-1.5">
                                <span className="text-[8px] text-white/20 font-black uppercase tracking-widest">{ex.sets.length} SETS</span>
                                {isActive && <span className="w-1 h-1 rounded-full bg-forest-green animate-pulse" />}
                             </div>
                          </div>
                       </div>
                    </motion.div>
                 )
              })}
           </div>
        </div>
      </div>

      {/* PRIMARY HUD: CENTER */}
      <div className="lg:col-span-6 space-y-6 order-1 lg:order-2">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentExercise?.id}
            initial={{ opacity: 0, scale: 0.99 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.01 }}
            className="hud-border glass-dark p-12 relative overflow-hidden flex flex-col min-h-[70vh]"
          >
             {/* BACKGROUND DECO */}
             <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-[0.02]">
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-px h-full bg-white" />
                <div className="absolute top-1/2 left-0 -translate-y-1/2 w-full h-px bg-white" />
             </div>

             {/* EXERCISE HEADER */}
             <div className="flex flex-col md:flex-row justify-between items-start mb-16 gap-8 relative z-10">
                <div className="space-y-4">
                   <div className="flex items-center gap-3">
                      <div className="px-2 py-0.5 bg-forest-green text-white text-[8px] font-black uppercase tracking-[0.3em]">Active Protocol</div>
                      <div className="text-[8px] font-black text-white/20 uppercase tracking-widest italic">{currentExercise?.primary_muscle} Optimized</div>
                   </div>
                   <div className="space-y-1">
                      <h2 className="text-6xl md:text-7xl font-heading font-black tracking-tighter leading-[0.8] text-white uppercase break-words max-w-lg">
                        {currentExercise?.name}
                      </h2>
                      <button 
                        onClick={() => setIsSwapDialogOpen(true)}
                        className="text-[10px] font-black uppercase text-white/20 hover:text-forest-green transition-colors border-b border-white/5 pb-1 mt-4"
                      >
                         Override Exercise
                      </button>
                   </div>
                </div>

                <div className="flex flex-col gap-4 items-end">
                   {exerciseStats && (
                      <div className="grid grid-cols-2 gap-8 px-10 py-6 bg-white/[0.02] hud-border">
                         <div className="text-center space-y-1">
                            <div className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em]">Best PR</div>
                            <div className="text-xl font-heading font-black text-white">{exerciseStats.bestWeight}kg</div>
                         </div>
                         <div className="text-center space-y-1">
                            <div className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em]">Est. 1RM</div>
                            <div className="text-xl font-heading font-black text-forest-green">{exerciseStats.e1RM}kg</div>
                         </div>
                      </div>
                   )}
                   <button 
                     onClick={() => setIsEndDialogOpen(true)}
                     className="px-6 py-2 hud-border bg-red-500/5 text-red-500 text-[8px] font-black uppercase tracking-[0.4em] hover:bg-red-500/10 transition-all flex items-center gap-2"
                   >
                     Abort Session
                   </button>
                </div>
             </div>

             {/* PERFORMANCE HUD */}
             <div className="space-y-8 flex-1 relative z-10">
                <div className="grid grid-cols-12 gap-8 text-[8px] font-black text-white/20 uppercase tracking-[0.4em] px-4">
                   <div className="col-span-1">ID</div>
                   <div className="col-span-2 text-center">MODE</div>
                   <div className="col-span-3 text-center">LOAD (KG)</div>
                   <div className="col-span-3 text-center">REPS</div>
                   <div className="col-span-2 text-center">INTENSITY</div>
                   <div className="col-span-1"></div>
                </div>

                <div className="space-y-4">
                   {currentExercise?.sets.map((set, sIdx) => {
                      const prev = previousPerformance?.[sIdx]
                      const isPR = checkIsPR(set.weight || 0, set.reps || 0)
                      
                      return (
                        <motion.div 
                          key={sIdx}
                          layout
                          className={cn(
                            "grid grid-cols-12 gap-8 items-center p-6 border transition-all",
                            set.is_completed ? "bg-forest-green/5 border-forest-green/40 shadow-[0_0_30px_rgba(15,107,62,0.1)]" : "bg-white/[0.01] border-white/5"
                          )}
                        >
                           <div className="col-span-1 text-2xl font-heading font-black text-white/10 tabular-nums">0{sIdx + 1}</div>
                           
                           <div className="col-span-2">
                              <select 
                                value={set.set_type}
                                onChange={(e) => updateSet(activeExerciseIndex, sIdx, { set_type: e.target.value as any })}
                                className="w-full bg-black border border-white/5 h-10 text-[8px] font-black uppercase text-center outline-none focus:border-forest-green/50 transition-colors"
                              >
                                 <option value="working">Work</option>
                                 <option value="warmup">Warm</option>
                                 <option value="drop">Drop</option>
                                 <option value="failure">Fail</option>
                              </select>
                           </div>

                           <div className="col-span-3 relative group/input">
                              <input 
                                type="number"
                                value={set.weight || ''}
                                onChange={(e) => updateSet(activeExerciseIndex, sIdx, { weight: parseFloat(e.target.value) || 0 })}
                                className="w-full bg-transparent border-b border-white/10 h-16 text-center text-4xl font-heading font-black outline-none focus:border-forest-green transition-all tabular-nums"
                                placeholder={prev?.weight?.toString() || "0"}
                              />
                              <AnimatePresence>
                                 {isPR && (
                                    <motion.div 
                                      initial={{ y: 10, opacity: 0 }}
                                      animate={{ y: 0, opacity: 1 }}
                                      exit={{ y: -10, opacity: 0 }}
                                      className="absolute -top-6 left-1/2 -translate-x-1/2 text-forest-green text-[8px] font-black tracking-widest whitespace-nowrap"
                                    >
                                       [ CRITICAL ADVANCEMENT ]
                                    </motion.div>
                                 )}
                              </AnimatePresence>
                              <div className="absolute -bottom-10 left-0 right-0 flex justify-center gap-1 opacity-0 group-focus-within/input:opacity-100 transition-opacity z-20">
                                 {[-5, -2.5, +2.5, +5].map(v => (
                                    <button 
                                      key={v}
                                      onClick={() => updateSet(activeExerciseIndex, sIdx, { weight: Math.max(0, (set.weight || 0) + v) })}
                                      className="px-2 py-1 bg-black border border-white/10 text-[8px] font-black hover:bg-forest-green hover:text-white transition-colors"
                                    >
                                       {v > 0 ? `+${v}` : v}
                                    </button>
                                 ))}
                              </div>
                           </div>

                           <div className="col-span-3">
                              <input 
                                type="number"
                                value={set.reps || ''}
                                onChange={(e) => updateSet(activeExerciseIndex, sIdx, { reps: parseInt(e.target.value) || 0 })}
                                className="w-full bg-transparent border-b border-white/10 h-16 text-center text-4xl font-heading font-black outline-none focus:border-forest-green transition-all tabular-nums"
                                placeholder={prev?.reps?.toString() || "0"}
                              />
                           </div>

                           <div className="col-span-2">
                              <div className="flex flex-wrap gap-1 justify-center">
                                 {[7, 8, 9, 10].map(r => (
                                    <button
                                      key={r}
                                      onClick={() => updateSet(activeExerciseIndex, sIdx, { rpe: r, rir: 10 - r })}
                                      className={cn(
                                        "w-8 h-8 flex items-center justify-center text-[10px] font-black transition-all border",
                                        set.rpe === r ? "bg-forest-green border-forest-green text-white shadow-[0_0_15px_rgba(15,107,62,0.4)]" : "bg-black border-white/5 text-white/20 hover:text-white"
                                      )}
                                    >
                                       {r}
                                    </button>
                                 ))}
                              </div>
                           </div>

                           <div className="col-span-1 flex justify-center">
                              <button 
                                onClick={() => toggleSet(activeExerciseIndex, sIdx)}
                                className={cn(
                                  "w-12 h-12 flex items-center justify-center transition-all border",
                                  set.is_completed ? "bg-forest-green border-forest-green text-white" : "bg-black border-white/10 text-white/5 hover:text-white/20 hover:border-white/20"
                                )}
                              >
                                 <Check className="w-5 h-5" />
                              </button>
                           </div>
                        </motion.div>
                      )
                   })}
                </div>

                <div className="flex gap-4 pt-10">
                   <Button 
                     variant="ghost" 
                     onClick={handleGenerateWarmup}
                     className="px-6 h-16 border border-white/10 hover:border-forest-green/50 hover:bg-forest-green/5 font-black uppercase tracking-[0.3em] text-[10px] rounded-none"
                   >
                      <Zap className="w-4 h-4 mr-2" /> Auto-Warmup
                   </Button>
                   <Button 
                     variant="ghost" 
                     onClick={() => addSet(activeExerciseIndex)}
                     className="px-10 h-16 border border-dashed border-white/10 hover:border-forest-green/50 hover:bg-forest-green/5 font-black uppercase tracking-[0.3em] text-[10px] rounded-none"
                   >
                      <Plus className="w-4 h-4 mr-2" /> Expansion Log
                   </Button>
                   <Button 
                     onClick={handleNextExercise}
                     className="flex-1 h-16 bg-forest-green text-white font-black uppercase tracking-[0.4em] text-[10px] rounded-none group"
                   >
                      {activeExerciseIndex < exercises.length - 1 ? (
                        <>Advance to Next Entry <ChevronRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" /></>
                      ) : (
                        <>Finalize Session Intelligence <Trophy className="w-4 h-4 ml-2" /></>
                      )}
                   </Button>
                </div>
             </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* TACTICAL OVERLAY: RIGHT */}
      <div className="lg:col-span-3 space-y-6 order-3">
        
        {/* OPTIMIZATION TIMER */}
        <div className="hud-border glass-dark p-10 flex flex-col items-center text-center space-y-10 relative overflow-hidden">
           <div className="absolute top-0 left-0 w-full h-1 bg-white/5" />
           <div className="text-[10px] font-black uppercase tracking-[0.4em] text-white/40 italic">Rest Optimization</div>
           
           <div className="relative">
              <svg className="w-56 h-56 -rotate-90">
                 <circle cx="112" cy="112" r="100" className="stroke-white/5 fill-none stroke-[2]" />
                 <motion.circle 
                    cx="112" cy="112" r="100" 
                    className="stroke-forest-green fill-none stroke-[4]" 
                    style={{ strokeDasharray: 628.3, strokeLinecap: 'square' }}
                    animate={{ strokeDashoffset: 628.3 - (628.3 * (restTime / (restTime > 60 ? 120 : 60))) }}
                    transition={{ duration: 1, ease: 'linear' }}
                 />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                 <div className="text-7xl font-heading font-black tracking-tighter text-white tabular-nums">{restTime}</div>
                 <div className="text-[8px] font-black text-white/20 uppercase tracking-[0.4em] mt-2">Recovery (SEC)</div>
              </div>
           </div>

           <div className="flex items-center gap-4 w-full">
              <button 
                onClick={() => { setIsResting(!isResting); if (!isResting && restTime === 0) setRestTime(60); }}
                className="flex-1 h-14 bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all group"
              >
                 {isResting ? <Pause className="w-5 h-5 text-white/80" /> : <Play className="w-5 h-5 text-forest-green fill-forest-green" />}
              </button>
              <button 
                onClick={() => { setRestTime(0); setIsResting(false); }}
                className="flex-1 h-14 bg-white/5 border border-white/10 flex items-center justify-center hover:bg-white/10 transition-all text-white/20 hover:text-white"
              >
                 <SkipForward className="w-5 h-5" />
              </button>
           </div>
        </div>

        {/* LOGIC ENGINE */}
        <div className="hud-border glass-dark p-8 space-y-6">
           <div className="flex items-center gap-3">
              <Brain className="w-4 h-4 text-forest-green" />
              <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Logic Engine</span>
           </div>
           
           <div className="p-5 border border-white/5 bg-white/[0.01] space-y-4">
              <div className="flex items-center gap-2">
                 <div className="w-1 h-1 rounded-full bg-forest-green animate-pulse" />
                 <span className="text-[8px] font-black uppercase tracking-widest text-forest-green">Real-time Inference</span>
              </div>
              <p className="text-[11px] font-medium text-white/60 leading-relaxed uppercase tracking-tight italic">
                Central nervous system shows high readiness. Recommended intensity adjustment: +2.5% load on current compound.
              </p>
           </div>

           {lastNote && (
              <div className="p-5 border border-white/5 bg-white/[0.01] space-y-2">
                 <div className="text-[8px] font-black uppercase tracking-widest text-white/40">Historical Note</div>
                 <p className="text-sm font-bold text-white/80 leading-relaxed">&quot;{lastNote}&quot;</p>
              </div>
           )}

           {currentExercise?.sets.some(s => s.weight > 20) && (
              <div className="pt-4 border-t border-white/5">
                 <PlateCalculator targetWeight={currentExercise.sets.find(s => !s.is_completed)?.weight || currentExercise.sets[0].weight} />
              </div>
           )}
        </div>

        {/* SESSION LOGS */}
        <div className="hud-border glass-dark p-8 space-y-4">
           <div className="flex items-center gap-3">
              <Target className="w-4 h-4 text-forest-green" />
              <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em]">Tactical Notes</span>
           </div>
           <textarea 
             value={sessionNotes}
             onChange={(e) => setSessionNotes(e.target.value)}
             className="w-full bg-transparent border border-white/5 p-4 text-xs font-medium outline-none focus:border-forest-green/30 transition-all min-h-[100px] resize-none uppercase tracking-tighter"
             placeholder="Capture mechanical insights..."
           />
        </div>
      </div>

      <Dialog open={isSwapDialogOpen} onOpenChange={setIsSwapDialogOpen}>
        <DialogContent className="max-w-xl glass-dark border-white/10 p-0 overflow-hidden hud-border">
          <div className="p-8 border-b border-white/10 bg-white/[0.02]">
            <DialogTitle className="text-2xl font-heading font-black tracking-tighter text-white uppercase">System Override</DialogTitle>
            <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest mt-2">Select alternative physical interface</p>
          </div>
          <div className="p-8 space-y-4 max-h-[60vh] overflow-y-auto custom-scrollbar">
             {allExercises?.filter(ex => ex.primary_muscle === currentExercise?.primary_muscle).map(ex => (
                <div 
                  key={ex.id} 
                  onClick={() => handleSwap(ex)}
                  className="p-5 border border-white/5 bg-white/[0.01] hover:border-forest-green/30 hover:bg-forest-green/5 transition-all cursor-pointer group flex justify-between items-center"
                >
                   <div>
                      <h5 className="text-sm font-bold text-white group-hover:text-forest-green transition-colors uppercase tracking-tight">{ex.name}</h5>
                      <p className="text-[8px] text-white/20 font-black uppercase tracking-widest mt-1">{ex.category}</p>
                   </div>
                   <Plus className="w-4 h-4 text-white/10 group-hover:text-forest-green" />
                </div>
             ))}
             <div className="text-[8px] font-black uppercase tracking-[0.4em] text-white/10 pt-8 pb-4 border-b border-white/5 mb-4">Tactical Outliers</div>
             {allExercises?.filter(ex => ex.primary_muscle !== currentExercise?.primary_muscle).map(ex => (
                <div 
                  key={ex.id} 
                  onClick={() => handleSwap(ex)}
                  className="p-5 border border-white/5 bg-white/[0.01] hover:border-forest-green/30 hover:bg-forest-green/5 transition-all cursor-pointer group flex justify-between items-center"
                >
                   <div>
                      <h5 className="text-sm font-bold text-white group-hover:text-forest-green transition-colors uppercase tracking-tight">{ex.name}</h5>
                      <p className="text-[8px] text-white/20 font-black uppercase tracking-widest mt-1">{ex.primary_muscle} • {ex.category}</p>
                   </div>
                   <Plus className="w-4 h-4 text-white/10 group-hover:text-forest-green" />
                </div>
             ))}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={isEndDialogOpen} onOpenChange={setIsEndDialogOpen}>
        <DialogContent className="max-w-md glass-dark border-white/10 p-12 text-center hud-border">
          <div className="w-20 h-20 bg-red-500/10 flex items-center justify-center mx-auto mb-8 text-red-500 border border-red-500/20 rounded-none relative">
             <div className="absolute -top-1 -left-1 w-2 h-2 border-t border-l border-red-500" />
             <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b border-r border-red-500" />
             <AlertCircle className="w-10 h-10" />
          </div>
          <DialogTitle className="text-3xl font-heading font-black tracking-tighter text-white uppercase mb-4">Abort Protocol?</DialogTitle>
          <DialogDescription className="text-white/40 text-sm font-medium leading-relaxed uppercase tracking-tight">
            You are about to terminate the current session. Intelligence captured will be finalized and archived.
          </DialogDescription>
          <div className="flex flex-col gap-4 mt-10">
             <Button 
               onClick={confirmEndSession}
               disabled={saveMutation.isPending}
               className="w-full h-16 bg-red-500 hover:bg-red-600 text-white font-black uppercase tracking-[0.4em] text-[10px] rounded-none"
             >
                {saveMutation.isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : "Confirm Termination"}
             </Button>
             <Button 
               variant="ghost" 
               onClick={() => setIsEndDialogOpen(false)}
               className="w-full h-16 border border-white/10 text-white/40 font-black uppercase tracking-[0.4em] text-[10px] rounded-none hover:text-white"
             >
                Resume Session
             </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
