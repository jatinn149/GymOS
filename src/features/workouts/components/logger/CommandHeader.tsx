'use client'

import { motion } from 'framer-motion'
import { Activity, Clock, ChevronRight } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CommandHeaderProps {
  exerciseName: string
  currentSet: number
  totalSets: number
  exerciseProgress: number
  workoutProgress: number
  restTime: number
  duration: number
  isResting: boolean
  formatTime: (s: number) => string
  onAbort: () => void
  onFinish: () => void
}

export function CommandHeader({ 
  exerciseName, 
  currentSet, 
  totalSets, 
  exerciseProgress, 
  workoutProgress, 
  restTime,
  duration,
  isResting,
  formatTime,
  onAbort,
  onFinish
}: CommandHeaderProps) {
  return (
    <header className="sticky top-0 z-40 glass-dark border-b border-white/10 px-3 md:px-8 py-3 md:py-6 shadow-2xl">
      <div className="max-w-[1800px] mx-auto flex items-center justify-between gap-2 md:gap-6">
        
        {/* EXERCISE INTEL */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 md:gap-3 mb-1">
            <span className="px-2 py-0.5 bg-forest-green text-white text-[8px] font-black uppercase tracking-[0.2em] rounded-sm shrink-0">
              SET {currentSet} / {totalSets}
            </span>
            <div className="h-1 w-24 bg-white/5 rounded-full overflow-hidden hidden sm:block">
              <motion.div 
                initial={{ width: 0 }}
                animate={{ width: `${exerciseProgress}%` }}
                className="h-full bg-forest-green"
              />
            </div>
            <button 
              onClick={onAbort}
              className="px-2 md:px-3 py-1 bg-red-500/10 border border-red-500/20 text-red-500 text-[8px] font-black uppercase tracking-widest rounded-sm hover:bg-red-500/20 transition-all ml-2 md:ml-4"
            >
              Abort
            </button>
          </div>
          <h1 className="text-lg md:text-3xl font-heading font-black text-white uppercase truncate tracking-tight leading-none">
            {exerciseName}
          </h1>
        </div>

        {/* WORKOUT PROGRESS PILL */}
        <div className="hidden md:flex flex-col items-end gap-1 shrink-0 px-6 border-l border-r border-white/5">
           <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Session Progress</div>
           <div className="flex items-center gap-3">
              <span className="text-sm font-black text-white tabular-nums">{workoutProgress}%</span>
              <div className="w-32 h-1 bg-white/5 rounded-full overflow-hidden">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${workoutProgress}%` }}
                    className="h-full bg-forest-green shadow-[0_0_10px_rgba(34,197,94,0.5)]"
                 />
              </div>
           </div>
        </div>

        {/* TACTICAL CLOCK (TIMER) & FINISH */}
        <div className="flex items-center gap-2 md:gap-4">
          <div className={cn(
            "shrink-0 flex flex-col items-center justify-center px-2.5 md:px-8 py-2 rounded-2xl border transition-all duration-500",
            isResting ? "bg-forest-green/10 border-forest-green/40 shadow-[0_0_30px_rgba(34,197,94,0.1)]" : "bg-white/5 border-white/10"
          )}>
            <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-[0.3em] mb-1 flex items-center gap-1">
               <Clock className={cn("w-2.5 h-2.5", isResting && "text-forest-green animate-pulse")} />
               {isResting ? 'Rest' : 'Active'}
            </div>
            <div className={cn(
              "text-xl md:text-4xl font-heading font-black tabular-nums leading-none tracking-tighter",
              isResting ? "text-forest-green" : "text-white"
            )}>
              {formatTime(isResting ? restTime : duration)}
            </div>
          </div>
          
          <button 
            onClick={onFinish}
            className="h-12 md:h-20 px-4 md:px-10 bg-forest-green hover:bg-emerald-green text-white font-black uppercase tracking-widest text-[10px] md:text-xs rounded-2xl transition-all premium-shadow flex items-center gap-2 md:gap-3"
          >
            Finish <ChevronRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </header>
  )
}
