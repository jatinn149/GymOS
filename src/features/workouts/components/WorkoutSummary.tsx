'use client'

import { motion } from 'framer-motion'
import { 
  Trophy, 
  Clock, 
  Zap, 
  TrendingUp, 
  Dumbbell, 
  CheckCircle2, 
  ArrowRight,
  Sparkles,
  Calendar,
  Flame,
  Activity
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface WorkoutSummaryProps {
  data: {
    duration: number
    exercisesCompleted: number
    setsCompleted: number
    volume: number
    prs: number
    analysis: any[]
  }
  onDone: () => void
}

export function WorkoutSummary({ data, onDone }: WorkoutSummaryProps) {
  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const h = Math.floor(mins / 60)
    const m = mins % 60
    return h > 0 ? `${h}h ${m}m` : `${m}m`
  }

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="max-w-4xl mx-auto space-y-12 py-12 px-4"
    >
      <div className="text-center space-y-4">
        <div className="w-24 h-24 rounded-[2.5rem] bg-emerald-green/10 flex items-center justify-center mx-auto border-2 border-emerald-green/20 shadow-[0_0_50px_rgba(34,197,94,0.15)] mb-8">
           <Trophy className="w-12 h-12 text-emerald-green" />
        </div>
        <h1 className="text-6xl font-bold tracking-tighter text-gradient leading-tight">Workout <br />Complete</h1>
        <p className="text-muted-foreground text-xl font-medium">Session protocols fully executed and synchronized.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: 'Duration', value: formatTime(data.duration), icon: Clock, color: 'text-primary' },
          { label: 'Exercises', value: data.exercisesCompleted, icon: Activity, color: 'text-blue-400' },
          { label: 'Volume', value: `${data.volume.toLocaleString()}kg`, icon: TrendingUp, color: 'text-emerald-green' },
          { label: 'PRs Hit', value: data.prs, icon: Flame, color: 'text-orange-400' }
        ].map((stat, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="glass p-8 rounded-[2.5rem] border-white/5 text-center space-y-3"
          >
            <div className="w-12 h-12 rounded-2xl bg-white/5 flex items-center justify-center mx-auto mb-4">
               <stat.icon className={cn("w-6 h-6", stat.color)} />
            </div>
            <div className="text-3xl font-black tracking-tight">{stat.value}</div>
            <div className="text-[10px] font-black uppercase tracking-[0.2em] text-white/20">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-8">
          <div className="glass p-10 rounded-[3rem] border-white/5 space-y-8">
             <div className="flex items-center gap-4">
                <Sparkles className="w-6 h-6 text-primary" />
                <h3 className="text-2xl font-bold tracking-tight">GymOS Initial Analysis</h3>
             </div>

             <div className="space-y-4">
                {data.analysis.map((rec, i) => (
                   <div key={i} className="p-6 rounded-3xl bg-white/5 border border-white/5 flex items-center justify-between group hover:border-primary/30 transition-all">
                      <div className="space-y-1">
                         <div className="text-xs font-black uppercase tracking-widest text-white/20">{rec.exercise_name}</div>
                         <div className="text-lg font-bold">{rec.recommendation}</div>
                         <p className="text-sm text-muted-foreground leading-relaxed max-w-md">{rec.reasoning}</p>
                      </div>
                      <div className="px-4 py-2 rounded-xl bg-primary/10 border border-primary/20 text-primary text-[10px] font-black uppercase tracking-widest">
                         {rec.overload_type}
                      </div>
                   </div>
                ))}
             </div>
          </div>
        </div>

        <div className="lg:col-span-4 space-y-8">
           <div className="glass p-8 rounded-[3rem] border-white/5 space-y-6">
              <div className="flex items-center gap-3">
                 <Zap className="w-5 h-5 text-emerald-green" />
                 <h4 className="font-bold tracking-tight">Recovery Estimate</h4>
              </div>
              <div className="p-6 rounded-2xl bg-emerald-green/5 border border-emerald-green/20">
                 <div className="text-2xl font-black text-emerald-green mb-2">High Readiness</div>
                 <p className="text-xs font-medium text-white/60 leading-relaxed">Central nervous system fatigue is low. You are cleared for high-intensity training within 24 hours.</p>
              </div>
           </div>

           <Button 
             onClick={onDone}
             className="w-full h-20 rounded-[2rem] bg-primary hover:bg-primary/90 text-white font-black tracking-[0.2em] text-lg premium-shadow group"
           >
              BACK TO COMMAND HUB <ArrowRight className="w-6 h-6 ml-3 group-hover:translate-x-2 transition-transform" />
           </Button>
        </div>
      </div>
    </motion.div>
  )
}
