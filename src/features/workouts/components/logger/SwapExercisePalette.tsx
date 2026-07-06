'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Search, RefreshCw, Zap, ShieldCheck, Dumbbell } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SwapExercisePalette({ 
  currentExercise,
  allExercises,
  onSwap, 
  onClose 
}: { 
  currentExercise: any,
  allExercises: any[],
  onSwap: (newEx: any) => void,
  onClose: () => void 
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<string | null>(null)

  const recommended = useMemo(() => {
    if (!allExercises || !currentExercise) return []
    return allExercises
      .filter(ex => 
        ex.primary_muscle?.toLowerCase() === currentExercise?.primary_muscle?.toLowerCase() && 
        ex.id !== currentExercise?.exercise_id
      )
      .slice(0, 3)
  }, [allExercises, currentExercise])

  const filtered = useMemo(() => {
    if (!allExercises) return []
    let list = allExercises.filter(ex => ex.id !== currentExercise?.exercise_id)
    if (search) {
       list = list.filter(ex => 
         ex.name.toLowerCase().includes(search.toLowerCase()) || 
         ex.primary_muscle?.toLowerCase().includes(search.toLowerCase())
       )
    }
    if (filter) {
       const fLower = filter.toLowerCase()
       if (fLower === 'bodyweight') {
          list = list.filter(ex => ['pull up', 'dips', 'push up', 'lunge', 'chin up', 'hyperextension'].some(kw => ex.name.toLowerCase().includes(kw)))
       } else if (fLower === 'machine') {
          list = list.filter(ex => ['machine', 'press', 'hack', 'extension', 'curl', 'pulldown', 'fly'].some(kw => ex.name.toLowerCase().includes(kw)) && !ex.name.toLowerCase().includes('barbell') && !ex.name.toLowerCase().includes('dumbbell') && !ex.name.toLowerCase().includes('cable'))
       } else {
          list = list.filter(ex => ex.name.toLowerCase().includes(fLower))
       }
    }
    return list.slice(0, 10)
  }, [allExercises, search, filter, currentExercise])

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/90 backdrop-blur-xl"
      />
      
      <motion.div 
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="glass-dark w-full max-w-2xl rounded-[3rem] border border-white/10 overflow-hidden relative z-10 shadow-[0_20px_100px_rgba(0,0,0,1)]"
      >
        {/* Search Header */}
        <div className="p-6 sm:p-8 border-b border-white/10 bg-white/[0.02] space-y-6">
           <div className="flex items-center gap-4">
              <div className="relative flex-1">
                 <Search className="absolute left-6 top-1/2 -translate-y-1/2 w-5 h-5 text-white/20" />
                 <input 
                   autoFocus
                   type="text"
                   placeholder="Search tactical alternatives..."
                   value={search}
                   onChange={(e) => setSearch(e.target.value)}
                   className="w-full h-16 bg-black border border-white/5 rounded-2xl pl-16 pr-8 text-lg font-bold outline-none focus:border-forest-green transition-all"
                 />
              </div>
              <button 
                onClick={onClose} 
                className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-colors"
                aria-label="Close alternative palette"
              >
                 <X className="w-5 h-5 text-white/40" />
              </button>
           </div>
           
           <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
              {['Barbell', 'Dumbbell', 'Cable', 'Machine', 'Bodyweight'].map(f => (
                 <button 
                  key={f}
                  onClick={() => setFilter(filter === f ? null : f)}
                  className={cn(
                    "px-4 py-2 rounded-xl border text-[8px] font-black uppercase tracking-widest whitespace-nowrap transition-all min-h-[36px]",
                    filter === f ? "bg-forest-green border-forest-green text-white" : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                  )}
                 >{f}</button>
              ))}
           </div>
        </div>

        <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
           
           {/* RECOMMENDATIONS */}
           {!search && !filter && recommended.length > 0 && (
             <section className="space-y-4">
                <div className="flex items-center gap-2 text-forest-green">
                   <Zap className="w-3 h-3 fill-forest-green" />
                   <span className="text-[10px] font-black uppercase tracking-[0.3em]">AI Recommendations</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                   {recommended.map(ex => (
                      <SwapItem key={ex.id} exercise={ex} onSelect={() => onSwap(ex)} recommended />
                   ))}
                </div>
             </section>
           )}

           {/* MAIN LIST */}
           <section className="space-y-4">
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-white/20">System Library</div>
              <div className="grid grid-cols-1 gap-2">
                 {filtered.map(ex => (
                    <SwapItem key={ex.id} exercise={ex} onSelect={() => onSwap(ex)} />
                 ))}
              </div>
           </section>

        </div>
      </motion.div>
    </div>
  )
}

function SwapItem({ exercise, onSelect, recommended }: any) {
  return (
    <button 
      onClick={onSelect}
      className={cn(
        "w-full p-6 rounded-2xl border flex items-center justify-between transition-all group active:scale-[0.98]",
        recommended ? "bg-forest-green/5 border-forest-green/20 hover:bg-forest-green/10" : "bg-white/[0.01] border-white/5 hover:bg-white/5"
      )}
    >
       <div className="flex items-center gap-6">
          <div className="w-12 h-12 rounded-xl bg-black/40 flex items-center justify-center">
             <Dumbbell className={cn("w-6 h-6", recommended ? "text-forest-green" : "text-white/20")} />
          </div>
          <div className="text-left">
             <h5 className="font-bold text-lg text-white group-hover:text-forest-green transition-colors">{exercise.name}</h5>
             <div className="flex items-center gap-3 mt-1">
                <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{exercise.primary_muscle}</span>
                <span className="w-1 h-1 rounded-full bg-white/10" />
                <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">{exercise.category}</span>
             </div>
          </div>
       </div>
       <RefreshCw className="w-5 h-5 text-white/10 group-hover:rotate-180 transition-transform duration-500" />
    </button>
  )
}
