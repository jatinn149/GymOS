'use client'

import { useState, useMemo } from 'react'
import { createClient } from '@/lib/supabase'
import { 
  Activity, 
  Calendar, 
  Plus, 
  Search, 
  Zap, 
  Trophy, 
  TrendingUp, 
  Clock, 
  ChevronRight,
  Settings2,
  Sparkles,
  ArrowUpRight,
  Dumbbell
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useQuery } from '@tanstack/react-query'
import { WorkoutBuilder } from '@/features/workouts/components/WorkoutBuilder'
import Link from 'next/link'
import { getExercises, getUserWorkouts } from './check-db'
import { useActiveWorkout } from '@/stores/use-active-workout'
import { useRouter } from 'next/navigation'

const supabase = createClient()

export default function WorkoutsPage() {
  const router = useRouter()
  const [isEditing, setIsEditing] = useState(false)

  const { data: session } = useQuery({
    queryKey: ['session'],
    queryFn: async () => {
      const { data: { user } } = await supabase.auth.getUser()
      return user
    }
  })

  const userId = session?.id

  // Fetch full routine data via server action to bypass RLS on exercises
  const { data: workouts, isLoading: isLoadingWorkouts, refetch: refetchWorkouts } = useQuery({
    queryKey: ['workouts-full', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await getUserWorkouts(userId!)
      if (error) throw error
      return data
    }
  })

  // Fetch Recent PRs
  const { data: recentPRs } = useQuery({
    queryKey: ['recent-prs', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('set_logs')
        .select(`
          weight,
          reps,
          created_at,
          exercises (name)
        `)
        .eq('is_pr', true)
        // Join with workout_logs to check user_id if needed, but set_logs should have it or be searchable
        .order('created_at', { ascending: false })
        .limit(3)
      
      if (error) return []
      return data
    }
  })

  // Fetch AI Recommendations
  const { data: aiRecs } = useQuery({
    queryKey: ['ai-recs', userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from('ai_recommendations')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(3)
      
      if (error) return []
      return data.map(r => r.recommendation_json)
    }
  })

  // Logic to determine "Next Workout"
  // For now, we'll just take the first one or cycle based on logs
  const nextWorkout = useMemo(() => {
    if (!workouts || workouts.length === 0) return null
    return workouts[0] // Simple for now
  }, [workouts])

  const formattedRoutine = useMemo(() => {
    if (!workouts) return []
    return workouts.map(w => ({
      id: w.id,
      name: w.name,
      exercises: w.workout_exercises.sort((a: any, b: any) => a.order - b.order).map((we: any) => ({
        id: we.exercise_id,
        instanceId: we.id,
        name: we.exercises?.name || 'Unknown',
        primary_muscle: we.exercises?.primary_muscle || 'Unknown',
        category: we.exercises?.category || 'isolation',
        difficulty_level: we.exercises?.difficulty_level || 1,
        sets: we.default_sets,
        reps: we.default_reps
      }))
    }))
  }, [workouts])

  if (isLoadingWorkouts) {
    return <div className="flex-1 flex items-center justify-center">
      <Zap className="w-8 h-8 animate-spin text-primary" />
    </div>
  }

  if (!workouts || workouts.length === 0) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-8 min-h-[80vh]">
        <div className="w-24 h-24 rounded-[2rem] bg-white/5 flex items-center justify-center border border-white/10 text-white/20">
          <Dumbbell className="w-12 h-12" />
        </div>
        <div className="max-w-md space-y-4">
          <h2 className="text-4xl font-bold tracking-tight text-gradient">No Protocol Configured</h2>
          <p className="text-muted-foreground text-lg">Create your specialized training system to unlock AI progression tracking and performance intelligence.</p>
        </div>
        <Link href="/dashboard/workouts/create">
          <Button className="h-16 px-12 rounded-2xl bg-primary hover:bg-primary/90 text-white font-black tracking-widest text-lg premium-shadow">
            INITIALIZE SYSTEM
          </Button>
        </Link>
      </div>
    )
  }

  if (isEditing) {
    return (
      <div className="flex-1 p-8 pt-6 max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
           <button onClick={() => setIsEditing(false)} className="text-muted-foreground hover:text-white flex items-center gap-2 font-bold uppercase tracking-widest text-sm transition-colors">
              <ChevronRight className="w-4 h-4 rotate-180" /> Back to Hub
           </button>
           <h2 className="text-2xl font-black tracking-[0.2em] uppercase italic opacity-20">Protocol Architect</h2>
        </div>
        <WorkoutBuilder 
          mode="edit" 
          initialRoutine={formattedRoutine} 
          onComplete={() => {
            setIsEditing(false)
            refetchWorkouts()
          }}
        />
      </div>
    )
  }

  return (
    <div className="flex-1 space-y-12 p-8 pt-6 max-w-7xl mx-auto pb-32">
      
      {/* Header Area */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="text-xs font-black text-primary tracking-[0.4em] uppercase mb-3">Training Command Center</div>
          <h2 className="text-6xl font-bold tracking-tighter text-gradient leading-[0.9]">Operational <br />Status: <span className="text-primary italic">Ready</span></h2>
        </div>
        
        <button 
          onClick={() => setIsEditing(true)}
          className="glass h-14 px-6 rounded-2xl border-white/5 flex items-center gap-3 hover:border-primary/30 transition-all group"
        >
          <Settings2 className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
          <span className="text-xs font-black uppercase tracking-widest text-muted-foreground group-hover:text-white transition-colors">Manage Split</span>
        </button>
      </div>

      {/* Main Action Area */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Next Workout Primary Panel */}
        <div className="lg:col-span-8 space-y-8">
          <div className="glass p-12 rounded-[3.5rem] border-white/5 premium-shadow relative overflow-hidden group">
             {/* Background Decoration */}
             <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 blur-[100px] -mr-32 -mt-32 rounded-full" />
             
             <div className="relative z-10">
                <div className="flex justify-between items-start mb-12">
                   <div className="space-y-2">
                      <div className="flex items-center gap-2 text-primary font-black uppercase tracking-[0.2em] text-[10px]">
                         <Zap className="w-3 h-3 fill-primary" /> Upcoming Session
                      </div>
                      <h3 className="text-5xl font-bold tracking-tight">{nextWorkout?.name}</h3>
                      <div className="flex items-center gap-6 pt-2">
                         <div className="flex items-center gap-2 text-muted-foreground text-sm font-medium">
                            <Clock className="w-4 h-4" /> ~75 Min
                         </div>
                         <div className="flex items-center gap-2 text-emerald-green text-sm font-bold">
                            <TrendingUp className="w-4 h-4" /> High Recovery
                         </div>
                      </div>
                   </div>
                   
                   <button 
                     onClick={() => {
                        if (nextWorkout) {
                           const initialEx = nextWorkout.workout_exercises.sort((a: any, b: any) => a.order - b.order).map((we: any) => ({
                              id: we.exercise_id,
                              name: we.exercises?.name,
                              primary_muscle: we.exercises?.primary_muscle,
                              sets: we.default_sets,
                              reps: we.default_reps
                           }))
                           useActiveWorkout.getState().startWorkout(nextWorkout.id, userId!, initialEx)
                           router.push('/dashboard/workouts/active')
                        }
                     }}
                     className="h-20 px-12 rounded-[2rem] bg-primary hover:bg-emerald-green text-white font-black tracking-widest text-xl transition-all premium-shadow flex items-center gap-4 group-hover:scale-105 active:scale-95"
                   >
                      BEGIN WORKOUT <ArrowUpRight className="w-6 h-6" />
                   </button>
                </div>

                {/* Exercises List in Card */}
                <div className="space-y-4">
                   {nextWorkout?.workout_exercises.sort((a: any, b: any) => a.order - b.order).map((we: any, idx: number) => (
                      <div key={we.id} className="bg-white/5 border border-white/5 rounded-3xl p-8 flex items-center justify-between hover:bg-white/[0.07] transition-all cursor-default group/item">
                         <div className="flex items-center gap-6">
                            <div className="w-12 h-12 rounded-2xl bg-black/20 flex items-center justify-center text-xs font-black text-white/20 border border-white/5 group-hover/item:text-primary transition-colors">
                               {idx + 1}
                            </div>
                            <div>
                               <h4 className="text-xl font-bold">{we.exercises?.name}</h4>
                               <p className="text-[10px] text-muted-foreground font-bold uppercase tracking-widest mt-1">{we.exercises?.primary_muscle}</p>
                            </div>
                         </div>
                         <div className="flex items-center gap-8">
                            <div className="text-right">
                               <div className="text-[10px] text-white/20 font-black uppercase tracking-widest mb-1">Target</div>
                               <div className="text-xl font-bold">{we.default_sets} × {we.default_reps}</div>
                            </div>
                         </div>
                      </div>
                   ))}
                </div>
             </div>
          </div>
        </div>

        {/* Sidebar: AI & PRs */}
        <div className="lg:col-span-4 space-y-8">
          
          {/* PR Panel */}
          <div className="glass p-8 rounded-[3rem] border-white/5 space-y-8">
             <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                   <Trophy className="w-5 h-5 text-primary" />
                   <h4 className="text-xl font-bold tracking-tight">Recent PRs</h4>
                </div>
                <TrendingUp className="w-4 h-4 text-muted-foreground opacity-20" />
             </div>
             
             <div className="space-y-4">
                {recentPRs && recentPRs.length > 0 ? recentPRs.map((pr: any, i) => (
                   <div key={i} className="bg-black/20 border border-white/5 rounded-2xl p-5 group hover:border-primary/30 transition-all">
                      <div className="text-xs font-bold text-muted-foreground mb-1 uppercase tracking-widest">{pr.exercises?.name}</div>
                      <div className="flex items-end justify-between">
                         <div className="text-2xl font-black tracking-tight">{pr.weight}kg <span className="text-sm font-medium text-white/30">× {pr.reps}</span></div>
                         <div className="text-[10px] font-black text-primary uppercase">New PR</div>
                      </div>
                   </div>
                )) : (
                   <div className="py-8 text-center text-white/10 italic text-sm">Log sessions to track PRs.</div>
                )}
             </div>
          </div>

          {/* AI Coach Panel */}
          <div className="glass p-8 rounded-[3rem] border-white/5 space-y-8 bg-gradient-to-br from-white/[0.02] to-transparent">
             <div className="flex items-center gap-3">
                <Sparkles className="w-5 h-5 text-primary" />
                <h4 className="text-xl font-bold tracking-tight">AI Coach Insights</h4>
             </div>

             <div className="space-y-6">
                {aiRecs && aiRecs.length > 0 ? aiRecs.map((rec, i) => (
                   <div key={i} className="space-y-3">
                      <div className="flex items-center gap-2">
                         <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                         <div className="text-[10px] font-black text-white/40 uppercase tracking-widest">{rec.exercise_name}</div>
                      </div>
                      <p className="text-sm font-medium leading-relaxed text-white/70">{rec.reasoning}</p>
                      <div className="bg-primary/10 border border-primary/20 rounded-xl p-3 flex items-center justify-between">
                         <span className="text-[10px] font-black text-primary uppercase">Strategy</span>
                         <span className="text-xs font-bold text-white uppercase">{rec.overload_type} increase</span>
                      </div>
                   </div>
                )) : (
                   <div className="space-y-6">
                      <div className="space-y-3">
                         <p className="text-sm font-medium text-white/40 italic leading-relaxed">Analyzing your training density. Complete your first session for personalized progressive overload recommendations.</p>
                      </div>
                      <div className="pt-4 border-t border-white/5">
                         <div className="flex items-center gap-4 text-xs font-bold text-white/20">
                            <Clock className="w-4 h-4" /> Next update after session
                         </div>
                      </div>
                   </div>
                )}
             </div>
          </div>
        </div>
      </div>
    </div>
  )
}
