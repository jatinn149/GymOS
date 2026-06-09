'use client'

import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Dumbbell, 
  Plus, 
  Trash2, 
  GripVertical, 
  Check, 
  Sparkles, 
  AlertCircle, 
  ChevronRight,
  Search,
  Layout,
  Layers,
  Zap,
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Edit2,
  Save,
  MoreVertical
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { 
  WORKOUT_TEMPLATES, 
  ExperienceLevel, 
  SplitType, 
  TemplateDay, 
  TemplateExercise 
} from '../workout-templates'

const supabase = createClient()

interface WorkoutPlanExercise extends TemplateExercise {
  id: string
  instanceId: string
  primary_muscle: string
  category: string
  difficulty_level: number
}

interface WorkoutPlanDay {
  id: string
  name: string
  exercises: WorkoutPlanExercise[]
}

import { seedExercises } from '@/app/dashboard/workouts/seed-action'
import { getExerciseCount, getExercises } from '@/app/dashboard/workouts/check-db'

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
  const [selectedSplit, setSelectedSplit] = useState<SplitType | null>(null)
  
  const [routine, setRoutine] = useState<WorkoutPlanDay[]>(initialRoutine)
  const [removedWorkoutIds, setRemovedWorkoutIds] = useState<string[]>([])
  const [activeDayId, setActiveDayId] = useState<string | null>(initialRoutine[0]?.id || null)
  
  const [selectedMuscle, setSelectedMuscle] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  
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

  // If in edit mode and no routine, we could fetch here but better to pass it in
  // For simplicity, we'll assume it's passed or we'll handle the empty case
  useEffect(() => {
    if (mode === 'edit' && initialRoutine.length > 0 && routine.length === 0) {
      setRoutine(initialRoutine)
      if (!activeDayId) setActiveDayId(initialRoutine[0].id)
    }
  }, [initialRoutine, mode])

  const muscles = useMemo(() => {
    if (!exercises) return []
    return Array.from(new Set(exercises.map(ex => ex.primary_muscle))).sort()
  }, [exercises])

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
    if (split === 'Custom') {
      setRoutine([{ id: Math.random().toString(36).substr(2, 9), name: 'Day 1', exercises: [] }])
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

    const generatedRoutine: WorkoutPlanDay[] = template.days.map(day => ({
      id: Math.random().toString(36).substr(2, 9),
      name: day.name,
      exercises: day.exercises.map(te => {
        const realEx = exercises.find(ex => ex.name.toLowerCase() === te.name.toLowerCase())
        return {
          ...te,
          id: realEx?.id || '',
          instanceId: Math.random().toString(36).substr(2, 9),
          primary_muscle: realEx?.primary_muscle || 'Unknown',
          category: realEx?.category || 'compound',
          difficulty_level: realEx?.difficulty_level || 1
        }
      }).filter(ex => ex.id !== '') // Only include exercises found in DB
    }))

    setRoutine(generatedRoutine)
    setStep('routine')
  }

  const addExerciseToDay = (dayId: string, exercise: any) => {
    setRoutine(prev => prev.map(day => {
      if (day.id === dayId) {
        return {
          ...day,
          exercises: [...day.exercises, {
            ...exercise,
            instanceId: Math.random().toString(36).substr(2, 9),
            sets: 3,
            reps: '8-12'
          }]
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

  const updateExerciseInDay = (dayId: string, instanceId: string, field: string, value: any) => {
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

      // 1. Delete removed workouts
      if (removedWorkoutIds.length > 0) {
        await supabase.from('workouts').delete().in('id', removedWorkoutIds)
      }

      // 2. Save level
      await supabase.from('users').update({ experience_level: experienceLevel?.toLowerCase() }).eq('id', user.id)

      for (const day of routine) {
        if (day.exercises.length === 0) continue

        let workoutId: string

        if (mode === 'edit' && day.id.length > 20) {
          // Update existing workout record if it's a UUID (from DB)
          workoutId = day.id
          await supabase.from('workouts').update({ name: day.name }).eq('id', workoutId)
          
          // Delete existing exercises to replace them (simplest way to handle reorders/removals)
          await supabase.from('workout_exercises').delete().eq('workout_id', workoutId)
        } else {
          // 1. Create Workout Header
          const { data: workout, error: workoutError } = await supabase
            .from('workouts')
            .insert({
              user_id: user.id,
              name: day.name,
              split_day: selectedSplit
            })
            .select()
            .single()

          if (workoutError) throw workoutError
          workoutId = workout.id
        }

        // 2. Insert Exercises
        const workoutExercises = day.exercises.map((ex, index) => ({
          workout_id: workoutId,
          exercise_id: ex.id,
          order: index,
          default_sets: ex.sets,
          default_reps: ex.reps
        }))

        const { error: exercisesError } = await supabase
          .from('workout_exercises')
          .insert(workoutExercises)

        if (exercisesError) throw exercisesError
      }

      queryClient.invalidateQueries({ queryKey: ['workouts'] })
      if (onComplete) {
        onComplete()
      } else {
        router.push('/dashboard/workouts')
        router.refresh()
      }
    } catch (err: any) {
      setError(err.message)
      setIsSaving(false)
    }
  }

  const handleSeed = async () => {
    setIsSeeding(true)
    try {
      const result = await seedExercises()
      if (result.success) await refetch()
    } catch (err: any) {
      setError(`Seed failed: ${err.message}`)
    } finally {
      setIsSeeding(false)
    }
  }

  return (
    <div className="w-full max-w-7xl mx-auto space-y-8 pb-32">
      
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
              <h2 className="text-5xl font-bold tracking-tight">{mode === 'edit' ? 'Edit' : selectedSplit} <span className="text-gradient">Routine</span></h2>
              <p className="text-muted-foreground mt-2 font-medium">Refine your generated protocols before final deployment.</p>
            </div>
            
            <button
              onClick={handleFinalize}
              disabled={isSaving || routine.every(d => d.exercises.length === 0)}
              className="h-20 px-12 rounded-[2rem] bg-primary hover:bg-primary/90 text-white font-black tracking-widest transition-all shadow-xl shadow-primary/20 flex items-center gap-4 text-xl disabled:opacity-50"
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
                    "glass p-8 rounded-[2.5rem] border-white/5 cursor-pointer transition-all group",
                    activeDayId === day.id ? "border-primary/50 bg-primary/5 shadow-lg shadow-primary/5" : "hover:border-white/20"
                  )}
                  onClick={() => setActiveDayId(day.id)}
                >
                  <div className="flex justify-between items-center">
                    <div>
                      <h3 className="text-2xl font-bold group-hover:text-primary transition-colors">{day.name}</h3>
                      <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest mt-1">{day.exercises.length} Exercises</p>
                    </div>
                    {activeDayId === day.id ? <ChevronRight className="w-6 h-6 text-primary" /> : <div className="w-10 h-10 rounded-2xl bg-white/5 flex items-center justify-center"><Plus className="w-5 h-5 text-white/20" /></div>}
                  </div>
                </div>
              ))}
              
              {(selectedSplit === 'Custom' || mode === 'edit') && (
                <button 
                  onClick={() => setRoutine([...routine, { id: Math.random().toString(36).substr(2, 9), name: `Day ${routine.length + 1}`, exercises: [] }])}
                  className="w-full glass p-8 rounded-[2.5rem] border-white/5 border-dashed border-2 flex items-center justify-center gap-4 text-white/40 hover:text-white hover:border-white/40 transition-all font-bold uppercase tracking-widest text-sm"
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
                  <div className="glass p-10 rounded-[3rem] border-white/5 flex items-center justify-between">
                    <div>
                      <input 
                        type="text" 
                        value={routine.find(d => d.id === activeDayId)?.name || ''}
                        onChange={(e) => setRoutine(prev => prev.map(d => d.id === activeDayId ? { ...d, name: e.target.value } : d))}
                        className="bg-transparent text-4xl font-bold outline-none border-b-2 border-transparent focus:border-primary/30 transition-all w-full"
                      />
                      <p className="text-xs text-primary uppercase tracking-[0.3em] font-black mt-3 italic">Active Protocol Configuration</p>
                    </div>
                    <button 
                      onClick={() => handleRemoveDay(activeDayId)}
                      className="p-4 bg-red-500/10 text-red-500 rounded-2xl hover:bg-red-500/20 transition-all"
                    >
                      <Trash2 className="w-6 h-6" />
                    </button>
                  </div>

                  {/* Exercise List */}
                  <div className="space-y-4">
                    {routine.find(d => d.id === activeDayId)?.exercises.map((ex, idx) => (
                      <motion.div
                        key={ex.instanceId}
                        layout
                        initial={{ opacity: 0, x: 20 }}
                        animate={{ opacity: 1, x: 0 }}
                        className="glass p-8 rounded-[2.5rem] border-white/5 group relative overflow-hidden"
                      >
                        <div className="flex justify-between items-center mb-8">
                          <div className="flex items-center gap-6">
                            <div className="flex flex-col gap-1 mr-2 opacity-0 group-hover:opacity-100 transition-opacity">
                               <button 
                                  onClick={() => moveExercise(activeDayId, ex.instanceId, 'up')}
                                  disabled={idx === 0}
                                  className="p-1 hover:text-primary disabled:opacity-20"
                               ><ChevronUp className="w-4 h-4" /></button>
                               <button 
                                  onClick={() => moveExercise(activeDayId, ex.instanceId, 'down')}
                                  disabled={idx === (routine.find(d => d.id === activeDayId)?.exercises.length || 0) - 1}
                                  className="p-1 hover:text-primary disabled:opacity-20"
                               ><ChevronDown className="w-4 h-4" /></button>
                            </div>
                            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center text-sm font-black text-white/20 border border-white/10">
                              {idx + 1}
                            </div>
                            <div>
                              <h4 className="font-bold text-2xl">{ex.name}</h4>
                              <p className="text-[10px] text-white/30 font-bold uppercase tracking-widest mt-1">{ex.primary_muscle}</p>
                            </div>
                          </div>
                          <button onClick={() => removeExerciseFromDay(activeDayId, ex.instanceId)} className="text-white/10 hover:text-red-500 transition-colors p-3">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-white/5 rounded-2xl p-6 border border-white/5">
                            <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mb-2">Sets</div>
                            <input 
                              type="number" 
                              value={ex.sets ?? 0}
                              onChange={(e) => updateExerciseInDay(activeDayId, ex.instanceId, 'sets', parseInt(e.target.value) || 0)}
                              className="w-full bg-transparent font-bold text-3xl outline-none" 
                            />
                          </div>
                          <div className="bg-white/5 rounded-2xl p-6 border border-white/5">
                            <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mb-2">Reps</div>
                            <input 
                              type="text" 
                              value={ex.reps ?? ''}
                              onChange={(e) => updateExerciseInDay(activeDayId, ex.instanceId, 'reps', e.target.value)}
                              className="w-full bg-transparent font-bold text-3xl outline-none" 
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
                              className="w-full h-16 bg-white/5 border border-white/10 rounded-2xl pl-12 pr-6 outline-none focus:border-primary/50 transition-all font-medium"
                            />
                          </div>

                          <div className="flex flex-wrap gap-2">
                             {muscles.slice(0, 8).map(m => (
                                <button 
                                  key={m}
                                  onClick={() => setSelectedMuscle(selectedMuscle === m ? null : m)}
                                  className={cn(
                                    "px-4 py-2 rounded-xl border text-[10px] font-black uppercase tracking-widest transition-all",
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
                                   <div key={ex.id} className="glass p-6 rounded-[2rem] border-white/5 flex flex-col justify-between group hover:border-white/20 transition-all">
                                      <div className="flex items-start justify-between mb-4">
                                         <div className="flex-1">
                                            <h5 className="font-bold text-lg leading-tight mb-1">{ex.name}</h5>
                                            <div className="flex flex-wrap gap-2 mb-3">
                                               <span className="px-2 py-0.5 bg-primary/10 text-primary rounded-md text-[9px] font-black uppercase tracking-widest border border-primary/10">{ex.primary_muscle}</span>
                                            </div>
                                            {ex.secondary_muscles && ex.secondary_muscles.length > 0 && (
                                               <p className="text-[9px] text-white/20 font-bold uppercase tracking-widest mb-2">Secondary: {ex.secondary_muscles.join(', ')}</p>
                                            )}
                                         </div>
                                         <button 
                                            onClick={() => addExerciseToDay(activeDayId, ex)}
                                            className="w-10 h-10 rounded-xl bg-primary/10 text-primary flex items-center justify-center hover:bg-primary transition-all hover:text-white shrink-0 ml-4"
                                         >
                                            <Plus className="w-5 h-5" />
                                         </button>
                                      </div>
                                      <div className="flex items-center justify-between pt-3 border-t border-white/5">
                                         <span className="text-[9px] font-bold text-white/20 uppercase tracking-widest">Lvl {ex.difficulty_level}</span>
                                         <span className="text-[9px] font-bold text-white/20 uppercase tracking-widest">{ex.category}</span>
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
                <div className="h-full min-h-[500px] glass rounded-[3rem] border-white/5 border-dashed border-2 flex flex-col items-center justify-center text-center p-12">
                   <div className="w-24 h-24 rounded-[2.5rem] bg-white/5 flex items-center justify-center mb-8 text-white/10">
                      <Edit2 className="w-10 h-10" />
                   </div>
                   <h3 className="text-3xl font-bold mb-4">Select a Day to Configure</h3>
                   <p className="text-muted-foreground max-w-sm mx-auto">Click any training session from the left sidebar to fine-tune its performance parameters.</p>
                </div>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  )
}
