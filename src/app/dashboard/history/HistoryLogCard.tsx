'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Clock, Activity, Trophy, ChevronDown, ChevronUp } from 'lucide-react'
import { GroupAdapter } from '@/utils/workout/group-adapter'
import { cn } from '@/lib/utils'

export function HistoryLogCard({ log }: { log: any }) {
  const [isExpanded, setIsExpanded] = useState(false)

  const volume = log.set_logs.reduce((acc: number, set: any) => acc + (set.weight * set.reps), 0)
  const prCount = log.set_logs.filter((s: any) => s.is_pr).length
  const date = new Date(log.started_at).toLocaleDateString('en-US', { 
    weekday: 'short', 
    month: 'short', 
    day: 'numeric' 
  })

  // Transform flat set logs into organized groups for display
  const exerciseMap = new Map()
  log.set_logs.forEach((set: any) => {
    const key = set.exercise_id + (set.group_id || '')
    if (!exerciseMap.has(key)) {
      exerciseMap.set(key, {
        exercise_id: set.exercise_id,
        name: set.exercises?.name || 'Unknown',
        primary_muscle: set.exercises?.primary_muscle || 'Unknown',
        group_id: set.group_id,
        group_type: set.group_type,
        group_order: set.group_order,
        sets: []
      })
    }
    exerciseMap.get(key).sets.push(set)
  })

  const flatExercises = Array.from(exerciseMap.values())
  const groups = GroupAdapter.adaptExercisesToGroups(flatExercises)

  return (
    <div 
      className={cn(
        "glass rounded-3xl md:rounded-[3rem] border-white/5 premium-shadow hover:border-white/10 transition-all group overflow-hidden cursor-pointer",
        isExpanded ? "p-6 md:p-10" : "p-6 md:p-8"
      )}
      onClick={() => setIsExpanded(!isExpanded)}
    >
       <div className={cn(
         "flex flex-col lg:flex-row lg:items-center justify-between gap-6 md:gap-8",
         isExpanded && "mb-6 md:mb-10 border-b border-white/5 pb-6 md:pb-10"
       )}>
          <div className="flex items-center gap-4 md:gap-6">
             <div className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0 rounded-xl md:rounded-2xl bg-white/5 flex flex-col items-center justify-center border border-white/5 group-hover:border-primary/30 transition-colors">
                <span className="text-primary font-black text-lg md:text-xl">{new Date(log.started_at).getDate()}</span>
                <span className="text-[8px] md:text-[10px] uppercase font-black text-white/20 tracking-widest">{new Date(log.started_at).toLocaleString('en-US', { month: 'short' })}</span>
             </div>
             <div>
                <h3 className="text-xl md:text-3xl font-bold group-hover:text-primary transition-colors tracking-tight">
                   {log.workouts?.name || 'Quick Session'}
                </h3>
                <div className="flex flex-wrap items-center gap-3 md:gap-4 mt-1 md:mt-2 text-[10px] md:text-xs font-bold text-white/30 uppercase tracking-widest">
                   <span className="flex items-center gap-1.5"><Clock className="w-3 h-3 md:w-3.5 md:h-3.5" /> {date}</span>
                   <span className="flex items-center gap-1.5"><Activity className="w-3 h-3 md:w-3.5 md:h-3.5 text-primary" /> {log.set_logs.length} sets</span>
                </div>
             </div>
          </div>

          <div className="flex items-center justify-between lg:justify-end gap-6 md:gap-10 mt-2 lg:mt-0">
             <div className="text-left lg:text-right">
                <p className="text-[8px] md:text-[10px] uppercase tracking-[0.3em] font-black text-white/20 mb-1 md:mb-2">Total Volume</p>
                <p className="text-xl md:text-3xl font-black font-heading text-white tabular-nums">{volume.toLocaleString()}kg</p>
             </div>
             {prCount > 0 && (
                <div className="flex flex-col items-center p-3 md:p-4 bg-primary/10 rounded-xl md:rounded-2xl border border-primary/20 shadow-[0_0_20px_rgba(15,107,62,0.1)]">
                   <Trophy className="w-4 h-4 md:w-6 md:h-6 text-primary mb-1 md:mb-1.5" />
                   <span className="text-[8px] md:text-[10px] font-black text-primary uppercase tracking-widest">{prCount} PRs</span>
                </div>
             )}
             <div className="text-white/20 group-hover:text-primary transition-colors ml-auto lg:ml-0">
                {isExpanded ? <ChevronUp className="w-5 h-5 md:w-6 md:h-6" /> : <ChevronDown className="w-5 h-5 md:w-6 md:h-6" />}
             </div>
          </div>
       </div>

       <AnimatePresence>
         {isExpanded && (
           <motion.div 
             initial={{ height: 0, opacity: 0 }}
             animate={{ height: 'auto', opacity: 1 }}
             exit={{ height: 0, opacity: 0 }}
             transition={{ duration: 0.3, ease: 'easeInOut' }}
             className="overflow-hidden"
           >
              <div className="space-y-6 md:space-y-8 pt-2 md:pt-4">
                 {groups.map((group, gIdx) => (
                   <div key={group.groupId} className={cn(
                     "p-4 md:p-6 rounded-2xl md:rounded-3xl border transition-all",
                     group.groupType !== 'straight_set' ? "bg-primary/5 border-primary/20" : "bg-white/[0.01] border-white/5"
                   )}>
                      {group.groupType !== 'straight_set' && (
                        <div className="flex items-center gap-2 mb-4 md:mb-6">
                           <span className="px-2 py-0.5 bg-primary text-white text-[8px] font-black uppercase tracking-widest rounded">
                              {group.groupType.replace('_', ' ')}
                           </span>
                        </div>
                      )}
                      <div className="space-y-4 md:space-y-6">
                         {group.exercises.map((ex, exIdx) => (
                           <div key={ex.id || `ex-${exIdx}`} className="space-y-2 md:space-y-3">
                              <div className="flex items-center justify-between">
                                 <h4 className="font-bold text-sm md:text-lg uppercase tracking-tight text-white/80 max-w-[200px] md:max-w-full truncate">{ex.name}</h4>
                                 <span className="text-[8px] md:text-[10px] font-black text-white/20 uppercase tracking-widest">{ex.primary_muscle}</span>
                              </div>
                              <div className="flex flex-wrap gap-2">
                                 {ex.sets.map((set: any, sIdx: number) => (
                                   <div key={set.id || `set-${sIdx}`} className={cn(
                                     "px-2 md:px-3 py-1.5 md:py-2 rounded-lg md:rounded-xl border flex items-center gap-2 md:gap-3",
                                     set.is_pr ? "bg-primary/20 border-primary/40" : "bg-white/5 border-white/10"
                                   )}>
                                      <span className="text-[8px] md:text-[10px] font-black text-white/20 uppercase tracking-tighter">S{set.set_number}</span>
                                      <span className="text-xs md:text-sm font-bold tabular-nums">{set.weight}kg × {set.reps}</span>
                                      {set.is_pr && <Trophy className="w-2.5 h-2.5 md:w-3 md:h-3 text-primary" />}
                                   </div>
                                 ))}
                              </div>
                           </div>
                         ))}
                      </div>
                   </div>
                 ))}
              </div>
           </motion.div>
         )}
       </AnimatePresence>
    </div>
  )
}
