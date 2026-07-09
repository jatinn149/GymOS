'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { 
  Plus, 
  Trash2, 
  Check, 
  ChevronRight,
  Search,
  Zap,
  ChevronDown,
  ChevronUp,
  Edit2
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { 
  WORKOUT_TEMPLATES, 
  ExperienceLevel, 
  SplitType, 
  TemplateExercise 
} from '../workout-templates'
import { seedExercises } from '@/app/dashboard/workouts/seed-action'
import { getExerciseCount, getExercises } from '@/app/dashboard/workouts/check-db'

const supabase = createClient()

interface WorkoutPlanExercise extends TemplateExercise {
  id: string
  instanceId: string
  primary_muscle: string
  category: string
  difficulty_level: number
  group_id?: string | null
  group_type?: string | null
  group_order?: number
}

interface WorkoutPlanDay {
  id: string
  name: string
  split_day?: string
  exercises: WorkoutPlanExercise[]
}

export function WorkoutBuilder({ 
  initialRoutine = [], 
  mode = 'create',
  onComplete
}: { 
  initialRoutine?: WorkoutPlanDay[], 
  mode?: 'create' | 'edit',
  onComplete?: () => void
}) {
  const router = useRouter()
  const queryClient = useQueryClient()
  
  const [step, setStep] = useState<'level' | 'split' | 'routine'>(mode === 'edit' ? 'routine' : 'level')
  const [experienceLevel, setExperienceLevel] = useState<ExperienceLevel | null>(null)
  const [selectedSplit, setSelectedSplit] = useState<SplitType | null>(
    mode === 'edit' && initialRoutine[0] ? (initialRoutine[0].split_day as SplitType) || 'Custom' : null
  )
  
  const [routine, setRoutine] = useState<WorkoutPlanDay[]>(initialRoutine)
  const [removedWorkoutIds, setRemovedWorkoutIds] = useState<string[]>([])
  const [activeDayId, setActiveDayId] = useState<string | null>(initialRoutine[0]?.id || null)
  
  const [selectedForGrouping, setSelectedForGrouping] = useState<string[]>([])

  const toggleExerciseSelection = (instanceId: string) => {
    setSelectedForGrouping(prev => 
      prev.includes(instanceId) ? prev.filter(id => id !== instanceId) : [...prev, instanceId]
    )
  }

  const groupSelectedExercises = (type: string) => {
    const groupId = crypto.randomUUID()
    setRoutine(prev => prev.map(day => {
      if (day.id === activeDayId) {
        return {
          ...day,
          exercises: day.exercises.map(ex => 
            selectedForGrouping.includes(ex.instanceId) 
              ? { ...ex, group_id: groupId, group_type: type } 
              : ex
          )
        }
      }
      return day
    }))
    setSelectedForGrouping([])
  }

  const ungroupExercise = (instanceId: string) => {
    setRoutine(prev => prev.map(day => {
      if (day.id === activeDayId) {
        return {
          ...day,
          exercises: day.exercises.map(ex => 
            ex.instanceId === instanceId 
              ? { ...ex, group_id: null, group_type: 'straight_set' } 
              : ex
          )
        }
      }
      return day
    }))
  }
  
  const [isSaving, setIsSaving] = useState(false)
  const [isSeeding, setIsSeeding] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [dbCount, setDbCount] = useState<number | null>(null)

  // Fetch real exercises from server action (bypassing RLS)
  const { data: exercises, isLoading, refetch } = useQuery({
    queryKey: ['exercises'],
    queryFn: async () => {
      console.log('[Builder] Fetching exercises via server action...')
      const { count } = await getExerciseCount()
      setDbCount(count)
      const { data, error } = await getExercises()
      if (error) throw error
      return data
    }
  })

  const [prevMode, setPrevMode] = useState<string | null>(null)
  const [prevInitialRoutine, setPrevInitialRoutine] = useState<WorkoutPlanDay[]>([])
  
  if (mode === 'edit' && initialRoutine.length > 0 && routine.length === 0) {
    if (mode !== prevMode || initialRoutine !== prevInitialRoutine) {
      setPrevMode(mode)
      setPrevInitialRoutine(initialRoutine)
      setRoutine(initialRoutine)
      if (!activeDayId) {
        setActiveDayId(initialRoutine[0].id)
      }
    }
  }

  const muscles = useMemo(() => {
    if (!exercises) return []
    return Array.from(new Set(exercises.map(ex => ex.primary_muscle))).sort()
  }, [exercises])

  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')

  const filteredExercises = useMemo(() => {
    if (!exercises) return []
    let filtered = exercises
    if (selectedMuscle) {
      filtered = filtered.filter(ex => ex.primary_muscle === selectedMuscle)
    }
    if (searchQuery) {
      filtered = filtered.filter(ex => 
        ex.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
        ex.primary_muscle.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }
    return filtered
  }, [exercises, selectedMuscle, searchQuery])

  const handleSelectLevel = (level: ExperienceLevel) => {
    setExperienceLevel(level)
    setStep('split')
  }

  const handleSelectSplit = async (split: SplitType) => {
    setSelectedSplit(split)
    
    if (mode === 'edit') {
      const idsToRemove = routine.map(d => d.id).filter(id => id.length > 20)
      if (idsToRemove.length > 0) {
        setRemovedWorkoutIds(prev => [...prev, ...idsToRemove])
      }
    }

    if (split === 'Custom') {
      setRoutine([{ id: crypto.randomUUID(), name: 'Day 1', exercises: [] }])
      setStep('routine')
      return
    }

    // Generate routine from template
    const template = WORKOUT_TEMPLATES[split](experienceLevel!)
    
    // We need to match template exercises with real exercise IDs from DB
    if (!exercises) {
      setError("Exercise library not loaded. Please wait or initialize.")
      return
    }

    const normalized = (name: string) => {
      return name.toLowerCase()
        .replace(/^(barbell|dumbbell|cable|machine|ez bar|seated|standing|flat|incline|decline|single arm|rope|bar)\s+/gi, '')
        .replace(/\s+(barbell|dumbbell|cable|machine|ez bar|seated|standing|flat|incline|decline|single arm|rope|bar)$/gi, '')
        .trim()
    }

    const findExerciseMatch = (teName: string, dbExercises: { name: string, id: string, primary_muscle?: string, category?: string, difficulty_level?: number, exercise_type?: string }[]) => {
      let match = dbExercises.find(ex => ex.name.toLowerCase() === teName.toLowerCase())
      if (match) return match

      const normTe = normalized(teName)
      match = dbExercises.find(ex => normalized(ex.name) === normTe)
      if (match) return match

      match = dbExercises.find(ex => ex.name.toLowerCase().includes(normTe) || normTe.includes(ex.name.toLowerCase()))
      if (match) return match

      return null
    }

    const generatedRoutine: WorkoutPlanDay[] = template.days.map(day => ({
      id: crypto.randomUUID(),
      name: day.name,
      exercises: day.exercises.map(te => {
        const realEx = findExerciseMatch(te.name, exercises)
        const exerciseType = (realEx as Record<string, unknown>)?.exercise_type as string | undefined
        return {
          ...te,
          id: realEx?.id || '',
          instanceId: crypto.randomUUID(),
          primary_muscle: realEx?.primary_muscle || 'Unknown',
          category: realEx?.category || 'compound',
          difficulty_level: realEx?.difficulty_level || 1,
          exercise_type: exerciseType || (realEx?.name?.toLowerCase().includes('barbell') ? 'barbell' : 'machine')
        }
      }).filter(ex => ex.id !== '') // Only include exercises found in DB
    }))

    setRoutine(generatedRoutine)
    setStep('routine')
  }

  const addExerciseToDay = (dayId: string, exercise: Record<string, unknown>) => {
    setRoutine(prev => prev.map(day => {
      if (day.id === dayId) {
        return {
          ...day,
          exercises: [...day.exercises, {
            ...exercise,
            instanceId: crypto.randomUUID(),
            sets: 3,
            reps: '8-12'
          } as WorkoutPlanExercise]
        }
      }
      return day
    }))
  }

  const removeExerciseFromDay = (dayId: string, instanceId: string) => {
    setRoutine(prev => prev.map(day => {
      if (day.id === dayId) {
        return {
          ...day,
          exercises: day.exercises.filter(ex => ex.instanceId !== instanceId)
        }
      }
      return day
    }))
  }

  const handleRemoveDay = (dayId: string) => {
    if (mode === 'edit' && dayId.length > 20) {
      setRemovedWorkoutIds(prev => [...prev, dayId])
    }
    setRoutine(prev => prev.filter(d => d.id !== dayId))
    if (activeDayId === dayId) setActiveDayId(null)
  }

  const updateExerciseInDay = (dayId: string, instanceId: string, field: string, value: unknown) => {
    setRoutine(prev => prev.map(day => {
      if (day.id === dayId) {
        return {
          ...day,
          exercises: day.exercises.map(ex => 
            ex.instanceId === instanceId ? { ...ex, [field]: value } : ex
          )
        }
      }
      return day
    }))
  }

  const moveExercise = (dayId: string, instanceId: string, direction: 'up' | 'down') => {
    setRoutine(prev => prev.map(day => {
      if (day.id === dayId) {
        const idx = day.exercises.findIndex(ex => ex.instanceId === instanceId)
        if (idx === -1) return day
        const newExercises = [...day.exercises]
        const nextIdx = direction === 'up' ? idx - 1 : idx + 1
        if (nextIdx < 0 || nextIdx >= newExercises.length) return day
        
        const temp = newExercises[idx]
        newExercises[idx] = newExercises[nextIdx]
        newExercises[nextIdx] = temp
        return { ...day, exercises: newExercises }
      }
      return day
    }))
  }
  const handleFinalize = async () => {
    setIsSaving(true)
    setError(null)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) throw new Error('Not authenticated')

      // Get existing workouts of this user to determine reference routine (for progression mapping)
      const { data: dbWorkouts, error: dbWorkoutsError } = await supabase
        .from('workouts')
        .select('id, name')
        .eq('user_id', user.id)
        .order('created_at', { ascending: true })

      if (dbWorkoutsError) throw dbWorkoutsError

      const referenceRoutine = mode === 'edit' ? initialRoutine : (dbWorkouts || [])

      // A. Query recent logs to find the active progression log (matching up to 15 logs)
      const { data: recentLogs } = await supabase
        .from('workout_logs')
        .select('id, workout_id, workouts(name)')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false })
        .limit(15)

      // Fetch user profile to get tracking_preferences starting_workout_id fallback
      const { data: userProfile } = await supabase
        .from('users')
        .select('tracking_preferences')
        .eq('id', user.id)
        .single()

      const startingWorkoutId = (userProfile?.tracking_preferences as any)?.starting_workout_id

      let matchedLog = null
      let oldNextIdx = 0

      if (recentLogs && recentLogs.length > 0 && referenceRoutine.length > 0) {
        for (const log of recentLogs) {
          let lastIdx = referenceRoutine.findIndex(w => w.id === log.workout_id)
          if (lastIdx === -1 && (log.workouts as any)?.name) {
            const logName = (log.workouts as any).name.toLowerCase()
            lastIdx = referenceRoutine.findIndex(w => w.name.toLowerCase() === logName)
          }
          if (lastIdx !== -1) {
            matchedLog = log
            oldNextIdx = (lastIdx + 1) % referenceRoutine.length
            break
          }
        }
      }

      // If no matched log in history, check if startingWorkoutId is set
      if (!matchedLog && startingWorkoutId && referenceRoutine.length > 0) {
        const startIdx = referenceRoutine.findIndex(w => w.id === startingWorkoutId)
        if (startIdx !== -1) {
          oldNextIdx = startIdx
        }
      }

      // Establish list of workouts to delete at the very end to protect logs foreign keys
      const workoutsToDelete = mode === 'create'
        ? (dbWorkouts || []).map(w => w.id)
        : removedWorkoutIds

      // 1. Save experience level
      await supabase.from('users').update({ experience_level: experienceLevel?.toLowerCase() }).eq('id', user.id)

      const savedWorkoutIds: string[] = []
      let index = 0

      for (const day of routine) {
        if (day.exercises.length === 0) continue

        let workoutId: string
        const isExisting = referenceRoutine.some(d => d.id === day.id)
        
        // Force sequential timestamps to ensure database created_at ascending order matches visual order
        const createdAt = new Date(Date.now() + index * 1000).toISOString()

        if (mode === 'edit' && isExisting) {
          // Update existing workout record if it exists in DB
          workoutId = day.id
          const { error: updateError } = await supabase
            .from('workouts')
            .update({ 
              name: day.name,
              created_at: createdAt
            })
            .eq('id', workoutId)

          if (updateError) throw updateError
          
          // Delete existing exercises to replace them (simplest way to handle reorders/removals)
          const { error: deleteExError } = await supabase
            .from('workout_exercises')
            .delete()
            .eq('workout_id', workoutId)

          if (deleteExError) throw deleteExError
        } else {
          // Create Workout Header
          const { data: workout, error: workoutError } = await supabase
            .from('workouts')
            .insert({
              user_id: user.id,
              name: day.name,
              split_day: selectedSplit,
              created_at: createdAt
            })
            .select()
            .single()

          if (workoutError) throw workoutError
          workoutId = workout.id
        }

        savedWorkoutIds.push(workoutId)

        // Insert Exercises
        const workoutExercises = day.exercises.map((ex, indexEx) => ({
          workout_id: workoutId,
          exercise_id: ex.id,
          order: indexEx,
          default_sets: ex.sets,
          default_reps: ex.reps,
          group_id: ex.group_id || null,
          group_type: ex.group_type || 'straight_set',
          group_order: ex.group_order !== undefined ? ex.group_order : indexEx
        }))

        const { error: exercisesError } = await supabase
          .from('workout_exercises')
          .insert(workoutExercises)

        if (exercisesError) throw exercisesError
        index++
      }

      // B. Update last log's workout_id to match the mapped progression
      if (matchedLog && savedWorkoutIds.length > 0) {
        const newNextIdx = Math.min(oldNextIdx, savedWorkoutIds.length - 1)
        const lastCompletedWorkoutId = newNextIdx === 0 
          ? savedWorkoutIds[savedWorkoutIds.length - 1] 
          : savedWorkoutIds[newNextIdx - 1]

        const { error: logUpdateError } = await supabase
          .from('workout_logs')
          .update({ workout_id: lastCompletedWorkoutId })
          .eq('id', matchedLog.id)

        if (logUpdateError) throw logUpdateError
      } else if (startingWorkoutId && savedWorkoutIds.length > 0) {
        const newNextIdx = Math.min(oldNextIdx, savedWorkoutIds.length - 1)
        const newStartingWorkoutId = savedWorkoutIds[newNextIdx]
        
        const updatedPrefs = {
          ...(userProfile?.tracking_preferences || {}),
          starting_workout_id: newStartingWorkoutId
        }

        const { error: profileUpdateError } = await supabase
          .from('users')
          .update({ tracking_preferences: updatedPrefs })
          .eq('id', user.id)

        if (profileUpdateError) throw profileUpdateError
      }

      // C. Delete old/removed workouts (run at the end so foreign key update is committed first)
      if (workoutsToDelete.length > 0) {
        const { error: deleteError } = await supabase
          .from('workouts')
          .delete()
          .in('id', workoutsToDelete)

        if (deleteError) throw deleteError
      }

      queryClient.invalidateQueries({ queryKey: ['workouts'] })
      queryClient.invalidateQueries({ queryKey: ['nextWorkout'] })

      if (onComplete) {
        onComplete()
      } else {
        router.push('/dashboard/workouts')
        router.refresh()
      }
    } catch (err: unknown) {
      setError((err as Error).message)
      setIsSaving(false)
    }
  }

  const handleSeed = async () => {
    setIsSeeding(true)
    try {
      const result = await seedExercises()
      if (result.success) await refetch()
    } catch (err: unknown) {
      setError(`Seed failed: ${(err as Error).message}`)
    } finally {
      setIsSeeding(false)
    }
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 pb-32">
      {error && (
        <div className="glass p-4 rounded-2xl border border-red-500/20 text-red-400 font-bold uppercase tracking-widest text-xs text-center">
          {error}
        </div>
      )}
      
      {/* Step 1: Experience Level */}
      {step === 'level' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
          <div className="text-center max-w-2xl mx-auto">
            <h2 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6">Define Your <span className="text-gradient">Rank</span></h2>
            <p className="text-muted-foreground text-xl">Level determines baseline volume and intensity protocols.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 px-4">
            {(['Beginner', 'Intermediate', 'Advanced'] as ExperienceLevel[]).map((level) => (
              <motion.div
                key={level}
                whileHover={{ scale: 1.05, y: -10 }}
                onClick={() => handleSelectLevel(level)}
                className="glass p-12 rounded-[3.5rem] border-white/5 cursor-pointer group hover:border-primary/50 transition-all text-center"
              >
                <div className="w-20 h-20 rounded-3xl bg-white/5 flex items-center justify-center text-4xl mb-8 mx-auto group-hover:scale-110 transition-transform">
                  {level === 'Beginner' ? '🌱' : level === 'Intermediate' ? '🔥' : '🏆'}
                </div>
                <h3 className="text-3xl font-bold mb-4">{level}</h3>
                <p className="text-muted-foreground text-sm font-medium leading-relaxed">
                  {level === 'Beginner' ? 'Perfect for building a strong foundation and learning movement patterns.' : 
                   level === 'Intermediate' ? 'Increased volume and complexity for consistent progressive overload.' :
                   'High-intensity protocols for pushing genetic and physical boundaries.'}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Step 2: Split Selection */}
      {step === 'split' && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-12">
          <div className="flex items-center justify-between px-4">
            <button onClick={() => setStep('level')} className="text-muted-foreground hover:text-white flex items-center gap-2 font-bold uppercase tracking-widest text-sm transition-colors">
              <ChevronRight className="w-4 h-4 rotate-180" /> Change Level
            </button>
            <div className="text-right">
              <div className="text-xs font-black text-primary tracking-[0.3em] uppercase mb-1">{experienceLevel}</div>
              <h2 className="text-4xl font-bold tracking-tight">Select Framework</h2>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 px-4">
            {(Object.keys(WORKOUT_TEMPLATES) as SplitType[]).map((split) => (
              <motion.div
                key={split}
                whileHover={{ scale: 1.03 }}
                onClick={() => handleSelectSplit(split)}
                className="glass p-10 rounded-[3rem] border-white/5 cursor-pointer group hover:border-primary/50 transition-all"
              >
                <div className="w-16 h-16 rounded-3xl bg-white/5 flex items-center justify-center text-3xl mb-8 group-hover:scale-110 transition-transform">
                  {split === 'PPL' ? '🔄' : split === 'Upper Lower' ? '⚖️' : split === 'Arnold Split' ? '💪' : split === 'Bro Split' ? '🦍' : split === 'Full Body' ? '🌍' : '⚙️'}
                </div>
                <h3 className="text-3xl font-bold mb-3">{split}</h3>
                <p className="text-muted-foreground text-sm font-medium">
                  {split === 'PPL' ? 'Balanced frequency split for hyper-recovery.' : 
                   split === 'Bro Split' ? 'High-volume isolation targeting.' :
                   split === 'Upper Lower' ? 'Optimal for strength and powerbuilding.' :
                   split === 'Custom' ? 'Architect any system from scratch.' :
                   'Proven methodology for systemic growth.'}
                </p>
              </motion.div>
            ))}
          </div>
        </motion.div>
      )}

      {/* Step 3: Routine Preview & Edit */}
      {step === 'routine' && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="space-y-12 px-4">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              {mode === 'create' && (
                <button onClick={() => setStep('split')} className="text-muted-foreground hover:text-white flex items-center gap-2 font-bold uppercase tracking-widest text-sm transition-colors mb-4">
                  <ChevronRight className="w-4 h-4 rotate-180" /> Change Split
                </button>
              )}
              <h2 className="text-4xl md:text-5xl font-bold tracking-tight">{mode === 'edit' ? 'Edit' : selectedSplit} <span className="text-gradient">Routine</span></h2>
              <p className="text-muted-foreground mt-2 font-medium">Refine your generated protocols before final deployment.</p>
            </div>
            
            <button
              onClick={handleFinalize}
              disabled={isSaving || routine.every(d => d.exercises.length === 0)}
              className="h-16 md:h-20 w-full md:w-auto px-12 rounded-[2rem] bg-primary hover:bg-primary/90 text-white font-black tracking-widest transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-4 text-lg md:text-xl disabled:opacity-50"
            >
              {isSaving ? <Zap className="w-6 h-6 animate-spin" /> : <Check className="w-7 h-7" />}
              {isSaving ? 'DEPLOYING...' : 'FINALIZE SYSTEM'}
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Routine Sidebar / Day List */}
            <div className="lg:col-span-4 space-y-4">
              {routine.map((day) => (
                <div 
                  key={day.id}
                  className={cn(
                    "glass p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] border-white/5 cursor-pointer transition-all group",
                    activeDayId === day.id ? "border-primary/50 bg-primary/5 shadow-lg shadow-primary/5" : "hover:border-white/20"
                  )}
                  onClick={() => setActiveDayId(day.id)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-xl md:text-2xl font-bold group-hover:text-primary transition-colors">{day.name}</h3>
                      <p className="text-[10px] md:text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">{day.exercises.length} Exercises</p>
                    </div>
                    {activeDayId === day.id ? <ChevronRight className="w-6 h-6 text-primary" /> : <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center"><Plus className="w-5 h-5 text-white/20" /></div>}
                  </div>
                </div>
              ))}
              
              {(selectedSplit === 'Custom' || mode === 'edit') && (
                <button 
                  onClick={() => setRoutine([...routine, { id: crypto.randomUUID(), name: `Day ${routine.length + 1}`, exercises: [] }])}
                  className="w-full glass p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] border-white/5 border-dashed border-2 flex items-center justify-center gap-4 text-white/40 hover:text-white hover:border-white/40 transition-all font-bold uppercase tracking-widest text-sm"
                >
                  <Plus className="w-5 h-5" /> Add Training Day
                </button>
              )}
            </div>

            {/* Day Editor */}
            <div className="lg:col-span-8">
              {activeDayId ? (
                <div className="space-y-8">
                  {/* Day Header */}
                  <div className="glass p-8 md:p-10 rounded-3xl md:rounded-[3rem] border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="flex-1">
                      <input 
                        type="text" 
                        value={routine.find(d => d.id === activeDayId)?.name || ''}
                        onChange={(e) => setRoutine(prev => prev.map(d => d.id === activeDayId ? { ...d, name: e.target.value } : d))}
                        className="bg-transparent text-3xl md:text-4xl font-bold outline-none border-b-2 border-transparent focus:border-primary/30 transition-all w-full"
                      />
                      <p className="text-[10px] md:text-xs text-primary uppercase tracking-[0.3em] font-black mt-2 md:mt-3 italic">Active Protocol Configuration</p>
                    </div>
                    <button 
                      onClick={() => handleRemoveDay(activeDayId)}
                      className="p-4 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500/20 transition-all self-end md:self-auto"
                    >
                      <Trash2 className="w-6 h-6" />
                    </button>
                  </div>

                  {/* Grouping Bar */}
                  {selectedForGrouping.length > 0 && (
                    <motion.div 
                      initial={{ y: 50, opacity: 0 }} 
                      animate={{ y: 0, opacity: 1 }}
                      className="fixed bottom-24 md:bottom-10 left-1/2 -translate-x-1/2 glass-dark p-4 md:p-6 rounded-2xl md:rounded-[2rem] border-primary/50 flex flex-col md:flex-row items-center gap-3 md:gap-6 z-50 shadow-2xl shadow-primary/20 w-[90%] md:w-auto"
                    >
                      <span className="text-[10px] md:text-xs font-black uppercase tracking-widest text-white/40 whitespace-nowrap">{selectedForGrouping.length} SELECTED</span>
                      <div className="flex flex-wrap justify-center gap-2">
                        <button onClick={() => groupSelectedExercises('superset')} className="px-3 md:px-4 py-2 bg-primary/20 text-primary rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all flex-1 md:flex-none">Superset</button>
                        <button onClick={() => groupSelectedExercises('circuit')} className="px-3 md:px-4 py-2 bg-primary/20 text-primary rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all flex-1 md:flex-none">Circuit</button>
                        <button onClick={() => setSelectedForGrouping([])} className="px-3 md:px-4 py-2 bg-white/5 text-white/40 rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-white/10 transition-all flex-1 md:flex-none">Cancel</button>
                      </div>
                    </motion.div>
                  )}

                  {/* Exercise List */}
                  <div className="space-y-4">
                    {routine.find(d => d.id === activeDayId)?.exercises.map((ex, idx) => (
                      <motion.div
                        key={ex.instanceId}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className={cn(
                          "glass p-6 md:p-8 rounded-3xl md:rounded-[2.5rem] border-white/5 group relative overflow-hidden transition-all",
                          selectedForGrouping.includes(ex.instanceId) && "border-primary/50 bg-primary/5",
                          ex.group_id && "border-l-4 border-l-primary"
                        )}
                      >
                        <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4 mb-6 md:mb-8">
                          <div className="flex items-center gap-4 md:gap-6">
                            <input 
                              type="checkbox" 
                              checked={selectedForGrouping.includes(ex.instanceId)}
                              onChange={() => toggleExerciseSelection(ex.instanceId)}
                              className="w-5 h-5 rounded border-white/10 bg-white/5 text-primary focus:ring-primary min-w-[20px]"
                            />
                            <div className="flex flex-col gap-1 mr-0 md:mr-2 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                               <button 
                                  onClick={() => moveExercise(activeDayId, ex.instanceId, 'up')}
                                  disabled={idx === 0}
                                  className="p-2 md:p-1 hover:text-primary disabled:opacity-20 flex items-center justify-center min-h-[32px] md:min-h-[auto]"
                               ><ChevronUp className="w-5 h-5 md:w-4 md:h-4" /></button>
                               <button 
                                  onClick={() => moveExercise(activeDayId, ex.instanceId, 'down')}
                                  disabled={idx === (routine.find(d => d.id === activeDayId)?.exercises.length || 0) - 1}
                                  className="p-2 md:p-1 hover:text-primary disabled:opacity-20 flex items-center justify-center min-h-[32px] md:min-h-[auto]"
                               ><ChevronDown className="w-5 h-5 md:w-4 md:h-4" /></button>
                            </div>
                            <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/5 flex items-center justify-center text-sm font-black text-white/20 border border-white/10 shrink-0">
                              {idx + 1}
                            </div>
                            <div className="truncate">
                              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                                <h4 className="font-bold text-lg md:text-2xl truncate">{ex.name}</h4>
                                {ex.group_id && (
                                  <span className="px-2 py-0.5 bg-primary text-white text-[8px] font-black uppercase tracking-widest rounded whitespace-nowrap">
                                    {ex.group_type?.replace('_', ' ')}
                                  </span>
                                )}
                              </div>
                              <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">{ex.primary_muscle}</p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 justify-end mt-2 md:mt-0">
                            {ex.group_id && (
                              <button onClick={() => ungroupExercise(ex.instanceId)} className="min-h-[44px] px-3 text-[8px] font-black uppercase text-white/20 hover:text-white transition-colors">
                                Ungroup
                              </button>
                            )}
                            <button onClick={() => removeExerciseFromDay(activeDayId, ex.instanceId)} className="min-h-[44px] text-white/10 hover:text-red-500 transition-colors p-3">
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white/5 rounded-2xl p-4 md:p-6 border border-white/5">
                            <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mb-1 md:mb-2">Sets</div>
                            <input 
                              type="number" 
                              value={ex.sets ?? 0}
                              onChange={(e) => updateExerciseInDay(activeDayId, ex.instanceId, 'sets', parseInt(e.target.value) || 0)}
                              className="w-full bg-transparent font-bold text-2xl md:text-3xl outline-none" 
                            />
                          </div>
                          <div className="bg-white/5 rounded-2xl p-4 md:p-6 border border-white/5">
                            <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mb-1 md:mb-2">Reps</div>
                            <input 
                              type="text" 
                              value={ex.reps ?? ''}
                              onChange={(e) => updateExerciseInDay(activeDayId, ex.instanceId, 'reps', e.target.value)}
                              className="w-full bg-transparent font-bold text-2xl md:text-3xl outline-none" 
                            />
                          </div>
                        </div>
                      </motion.div>
                    ))}

                    {/* Add Exercise Trigger */}
                    <div className="pt-8 space-y-8">
                       <div className="flex items-center gap-4">
                          <div className="h-px flex-1 bg-white/5" />
                          <span className="text-[10px] font-black text-white/20 uppercase tracking-[0.3em]">Augment Protocol</span>
                          <div className="h-px flex-1 bg-white/5" />
                       </div>

                       {/* Exercise Library in Context */}
                       <div className="space-y-6">
                          <div className="relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-white/20" />
                            <input 
                              type="text"
                              placeholder="Search library to add exercises..."
                              value={searchQuery}
                              onChange={(e) => setSearchQuery(e.target.value)}
                              className="w-full h-14 md:h-16 bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 outline-none focus:border-primary/50 transition-all font-medium text-sm md:text-base"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2">
                             {muscles.slice(0, 8).map(m => (
                                <button 
                                  key={m}
                                  onClick={() => setSelectedMuscle(selectedMuscle === m ? null : m)}
                                  className={cn(
                                    "px-3 md:px-4 py-2 rounded-xl border text-[8px] md:text-[10px] font-black uppercase tracking-widest transition-all min-h-[36px]",
                                    selectedMuscle === m ? "bg-primary/20 border-primary text-primary" : "bg-white/5 border-white/10 text-white/40 hover:text-white"
                                  )}
                                >{m}</button>
                             ))}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                             {isLoading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                  <div key={i} className="h-32 glass rounded-[2rem] animate-pulse border-white/5" />
                                ))
                             ) : filteredExercises.length === 0 ? (
                                <div className="col-span-full py-12 text-center glass rounded-[2rem] border-white/5 border-dashed border-2 flex flex-col items-center justify-center">
                                   <p className="text-white/40 italic font-medium mb-6">No matching exercises found.</p>
                                   {dbCount === 0 && (
                                      <button
                                         onClick={handleSeed}
                                         disabled={isSeeding}
                                         className="px-6 py-3 rounded-xl bg-primary text-white font-bold text-xs flex items-center gap-2 hover:bg-primary/90 transition-all disabled:opacity-50"
                                      >
                                         {isSeeding ? <Zap className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                                         INITIALIZE LIBRARY
                                      </button>
                                   )}
                                </div>
                             ) : (
                                filteredExercises.slice(0, 8).map(ex => (
                                   <div key={ex.id} className="glass p-5 md:p-6 rounded-[2rem] border-white/5 flex flex-col justify-between group hover:border-white/20 transition-all">
                                      <div className="flex items-start justify-between mb-4">
                                         <div className="flex-1">
                                            <h5 className="font-bold text-base md:text-lg leading-tight mb-1 truncate">{ex.name}</h5>
                                            <div className="flex flex-wrap gap-2 mb-2 md:mb-3">
                                               <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-md text-[8px] md:text-[9px] font-black uppercase tracking-widest border border-primary/10">{ex.primary_muscle}</span>
                                            </div>
                                            {ex.secondary_muscles && ex.secondary_muscles.length > 0 && (
                                               <p className="text-[8px] md:text-[9px] text-white/20 font-bold uppercase tracking-widest mb-2 truncate">Secondary: {ex.secondary_muscles.join(', ')}</p>
                                            )}
                                         </div>
                                         <button 
                                            onClick={() => addExerciseToDay(activeDayId, ex)}
                                            className="w-10 h-10 md:w-12 md:h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary transition-all hover:text-white shrink-0 ml-2 md:ml-4"
                                         >
                                            <Plus className="w-5 h-5 md:w-6 md:h-6" />
                                         </button>
                                      </div>
                                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                                         <span className="text-[8px] md:text-[9px] font-bold text-white/20 uppercase tracking-widest">Lvl {ex.difficulty_level}</span>
                                         <span className="text-[8px] md:text-[9px] font-bold text-white/20 uppercase tracking-widest">{ex.category}</span>
                                      </div>
                                   </div>
                                ))
                             )}
                          </div>
                       </div>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="h-full min-h-[400px] md:min-h-[500px] glass rounded-3xl md:rounded-[3rem] border-white/5 border-dashed border-2 flex flex-col items-center justify-center text-center p-8 md:p-12">
                   <div className="w-20 h-20 md:w-24 md:h-24 rounded-2xl md:rounded-[2.5rem] bg-white/5 flex items-center justify-center mb-6 md:mb-8 text-white/10">
                      <Edit2 className="w-8 h-8 md:w-10 md:h-10" />
                   </div>
                   <h3 className="text-2xl md:text-3xl font-bold mb-4">Select a Day to Configure</h3>
                   <p className="text-muted-foreground text-sm md:text-base max-w-sm mx-auto">Click any training session from the list to fine-tune its performance parameters.</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
