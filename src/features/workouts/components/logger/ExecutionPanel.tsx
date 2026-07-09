'use client'

import { motion, AnimatePresence } from 'framer-motion'
import { Check, Flame, Target, Activity, AlertCircle, ChevronUp, ChevronDown, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { PlateArchitectInline } from './PlateArchitectInline'

interface ExecutionPanelProps {
  currentSet: any
  currentExercise: any
  activeSetIndex: number
  prevPerformance?: any
  aiTarget?: any
  plateauRisk: number | string
  prPotential: number | string
  onUpdateSet: (updates: any) => void
  onAdjustMetric: (metric: 'weight' | 'reps', delta: number, isAbsolute?: boolean) => void
  onCompleteSet: () => void
  onMatchPrevious: () => void
  onSelectSet: (index: number) => void
  onAddSet: () => void
  onRemoveSet: (index: number) => void
  onToggleSkipSet: () => void
}

export function ExecutionPanel({
  currentSet,
  currentExercise,
  activeSetIndex,
  prevPerformance,
  aiTarget,
  plateauRisk,
  prPotential,
  onUpdateSet,
  onAdjustMetric,
  onCompleteSet,
  onMatchPrevious,
  onSelectSet,
  onAddSet,
  onRemoveSet,
  onToggleSkipSet
}: ExecutionPanelProps) {
  const isBarbell = currentExercise?.exercise_type === 'barbell' || currentExercise?.name?.toLowerCase().includes('barbell')

  if (currentExercise?.is_skipped) {
    return (
      <div className="glass-dark p-10 rounded-[2.5rem] border border-amber-500/20 bg-amber-500/5 text-center space-y-6">
        <div className="w-16 h-16 rounded-full bg-amber-500/10 text-amber-500 flex items-center justify-center mx-auto border border-amber-500/20">
          <AlertCircle className="w-8 h-8" />
        </div>
        <div className="space-y-2">
          <h3 className="text-xl font-bold uppercase tracking-widest text-white">Exercise Skipped</h3>
          <p className="text-xs text-white/60 max-w-sm mx-auto leading-relaxed">
            This exercise is skipped for today's session only. It will return in your next scheduled workout. No history will be recorded.
          </p>
          {currentExercise.skip_reason && (
            <div className="inline-block px-3 py-1 bg-white/5 border border-white/10 rounded-xl text-[10px] font-black uppercase text-white/40 tracking-wider">
              Reason: {currentExercise.skip_reason}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleSkipSet}
          className="px-6 py-3 bg-white/5 hover:bg-white/10 border border-white/10 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all"
        >
          Restore Exercise
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-6 md:space-y-8">
      
      {/* PERFORMANCE CONTEXT */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 md:gap-4">
         <div className="hud-border bg-white/[0.02] p-4 rounded-2xl">
            <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Previous Best</div>
            <div className="text-sm md:text-lg font-bold text-white/60 tabular-nums">
               {prevPerformance ? `${prevPerformance.weight}kg × ${prevPerformance.reps}` : 'N/A'}
            </div>
         </div>
         <div className="hud-border bg-forest-green/5 p-4 rounded-2xl border-forest-green/20 relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-2 opacity-10 group-hover:scale-110 transition-transform"><Target className="w-8 h-8" /></div>
            <div className="text-[7px] md:text-[8px] font-black text-forest-green uppercase tracking-widest mb-1">AI Target</div>
            <div className="text-sm md:text-lg font-bold text-white tabular-nums">
               {aiTarget ? `${aiTarget.weight}kg × ${aiTarget.reps}` : 'Calculating...'}
            </div>
         </div>
         <div className="hud-border bg-white/[0.02] p-4 rounded-2xl flex flex-col justify-center">
            <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Plateau Risk</div>
            <div className={cn(
              "font-bold tabular-nums uppercase",
              typeof plateauRisk === 'number' ? (plateauRisk > 50 ? "text-red-500 text-sm md:text-lg" : "text-forest-green text-sm md:text-lg") : "text-white/40 text-[9px] md:text-[10px] tracking-tight leading-none pt-1"
            )}>
               {typeof plateauRisk === 'number' ? `${plateauRisk}%` : plateauRisk}
            </div>
         </div>
         <div className={cn(
            "hud-border p-4 rounded-2xl border-dashed border-2 flex flex-col justify-center",
            typeof prPotential === 'number' && prPotential > 70 ? "bg-primary/10 border-primary/40 animate-pulse" : "bg-white/[0.01] border-white/5 opacity-40"
         )}>
            <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">PR Potential</div>
            <div className={cn(
              "font-bold tabular-nums uppercase",
              typeof prPotential === 'number' ? (prPotential > 70 ? "text-primary text-sm md:text-lg" : "text-white/60 text-sm md:text-lg") : "text-white/40 text-[9px] md:text-[10px] tracking-tight leading-none pt-1"
            )}>
               {typeof prPotential === 'number' ? `${prPotential}%` : prPotential}
            </div>
         </div>
      </div>

      {/* PLATE ARCHITECT (AUTO-INLINE FOR BARBELL) */}
      <AnimatePresence mode="wait">
         {isBarbell && (
            <motion.div 
               key={`plate-${currentExercise?.id}`}
               initial={{ height: 0, opacity: 0 }} 
               animate={{ height: 'auto', opacity: 1 }} 
               exit={{ height: 0, opacity: 0 }}
               className="overflow-hidden"
            >
               <PlateArchitectInline targetWeight={currentSet?.weight || 0} />
            </motion.div>
         )}
      </AnimatePresence>

      {/* CORE LOGGING CONTROLS */}
      <div className="glass-dark p-6 md:p-10 rounded-[2.5rem] border-white/10 shadow-2xl space-y-8">
         {/* SET SELECTOR TABS & SET MODIFIERS */}
         <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
            <div className="flex flex-wrap gap-2 items-center">
               {currentExercise?.sets.map((set: any, sIdx: number) => {
                  const isActive = sIdx === activeSetIndex
                  const isCompleted = set.is_completed
                  const isSkipped = set.is_skipped
                  return (
                     <button
                        key={sIdx}
                        onClick={() => onSelectSet(sIdx)}
                        className={cn(
                           "px-3.5 py-2 rounded-xl border text-[10px] font-black transition-all flex items-center gap-2 min-h-[36px]",
                           isActive 
                              ? isSkipped
                                ? "bg-amber-500 border-amber-500 text-black shadow-lg shadow-amber-500/20"
                                : "bg-forest-green border-forest-green text-white shadow-lg shadow-forest-green/20" 
                              : isCompleted
                                 ? "bg-forest-green/10 border-forest-green/20 text-forest-green hover:bg-forest-green/20"
                                 : isSkipped
                                    ? "bg-amber-500/10 border-amber-500/20 text-amber-500 hover:bg-amber-500/20"
                                    : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                        )}
                     >
                        SET {sIdx + 1}
                        {isCompleted && <Check className="w-3 h-3 text-forest-green" />}
                        {isSkipped && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                     </button>
                  )
               })}
            </div>
            
            <div className="flex gap-2">
               <button 
                  type="button"
                  onClick={onAddSet}
                  className="px-4 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-[10px] font-black uppercase tracking-widest text-white/60 transition-all min-h-[36px]"
               >
                  + Add Set
               </button>
               {currentExercise?.sets.length > 1 && (
                  <button 
                     type="button"
                     onClick={() => onRemoveSet(activeSetIndex)}
                     className="px-4 py-2 rounded-xl border border-red-500/20 bg-red-500/5 hover:bg-red-500/10 text-[10px] font-black uppercase tracking-widest text-red-500 transition-all min-h-[36px]"
                  >
                     Delete Set
                  </button>
               )}
            </div>
         </div>

         <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 md:gap-12">
            
            {/* WEIGHT INPUT */}
            <div className="space-y-4">
               <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em] ml-2">Load (KG)</label>
               <div className="relative group">
                  <div className="absolute inset-0 bg-forest-green/5 blur-2xl rounded-full opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
                  <input 
                    type="number"
                    value={currentSet?.weight || ''}
                    onChange={(e) => onAdjustMetric('weight', parseFloat(e.target.value) || 0, true)}
                    className="w-full h-20 md:h-32 bg-white/[0.02] border-b-4 border-white/10 focus:border-forest-green outline-none text-center text-5xl md:text-7xl font-heading font-black tabular-nums transition-all relative z-10"
                    placeholder="0"
                  />
                  <div className="flex justify-center gap-2 mt-4 relative z-20">
                     {[-5, -2.5, +2.5, +5].map(v => (
                        <button 
                           key={v} 
                           type="button"
                           onClick={() => onAdjustMetric('weight', v)} 
                           className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black hover:bg-white/10 active:scale-90 transition-all"
                        >
                           {v > 0 ? `+${v}` : v}
                        </button>
                     ))}
                  </div>
               </div>
            </div>

            {/* REPS INPUT */}
            <div className="space-y-4">
               <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em] ml-2">Volume (REPS)</label>
               <div className="relative group">
                  <div className="absolute inset-0 bg-forest-green/5 blur-2xl rounded-full opacity-0 group-focus-within:opacity-100 transition-opacity pointer-events-none" />
                  <input 
                    type="number"
                    value={currentSet?.reps || ''}
                    onChange={(e) => onAdjustMetric('reps', parseInt(e.target.value) || 0, true)}
                    className="w-full h-20 md:h-32 bg-white/[0.02] border-b-4 border-white/10 focus:border-forest-green outline-none text-center text-5xl md:text-7xl font-heading font-black tabular-nums transition-all relative z-10"
                    placeholder="0"
                  />
                  <div className="flex justify-center gap-2 mt-4 relative z-20">
                     {[-1, +1, +2].map(v => (
                        <button 
                           key={v} 
                           type="button"
                           onClick={() => onAdjustMetric('reps', v)} 
                           className="w-11 h-11 md:w-12 md:h-12 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-[10px] font-black hover:bg-white/10 active:scale-90 transition-all"
                        >
                           {v > 0 ? `+${v}` : v}
                        </button>
                     ))}
                  </div>
               </div>
            </div>

         </div>

         {/* RPE SELECTOR */}
         <div className="space-y-4">
            <div className="flex justify-between items-center px-2">
               <label className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Intensity (RPE)</label>
               <span className="text-[8px] font-bold text-white/20 uppercase italic">Scale: 1-10 Efficiency</span>
            </div>
            <div className="flex gap-2">
               {[6, 7, 8, 9, 10].map(r => (
                  <button 
                     key={r} 
                     type="button"
                     onClick={() => {
                        if (currentSet?.rpe === r) {
                           onUpdateSet({ rpe: null, rir: null })
                        } else {
                           onUpdateSet({ rpe: r, rir: 10 - r })
                        }
                     }}
                     className={cn(
                        "flex-1 h-14 md:h-16 rounded-2xl border font-heading font-black text-lg transition-all active:scale-95",
                        currentSet?.rpe === r 
                           ? "bg-forest-green border-forest-green text-white shadow-[0_0_20px_rgba(34,197,94,0.3)]" 
                           : "bg-white/[0.01] border-white/5 text-white/20 hover:border-white/20 hover:text-white/40"
                     )}
                  >
                     {r}
                  </button>
               ))}
            </div>
         </div>

         {/* PRIMARY ACTION BUTTONS */}
         <div className="flex flex-col sm:flex-row gap-4">
             <button 
                type="button"
                onClick={onCompleteSet}
                className="flex-1 h-20 md:h-28 bg-forest-green hover:bg-emerald-green text-white rounded-[2rem] flex flex-col items-center justify-center gap-1 transition-all premium-shadow group overflow-hidden relative"
             >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-active:opacity-100 transition-opacity" />
                <div className="flex items-center gap-3">
                   <Check className="w-6 h-6 md:w-8 md:h-8" />
                   <span className="text-lg md:text-2xl font-black uppercase tracking-[0.3em]">Complete Set</span>
                </div>
                <span className="text-[8px] md:text-[10px] font-black text-white/40 uppercase tracking-widest italic group-hover:text-white/60 transition-colors">Neural Sync Imminent</span>
             </button>

             <button 
                type="button"
                onClick={onToggleSkipSet}
                className={cn(
                  "h-20 md:h-28 px-8 rounded-[2rem] flex flex-col items-center justify-center gap-1 transition-all border shrink-0",
                  currentSet?.is_skipped 
                    ? "bg-amber-500/10 border-amber-500/30 text-amber-500 hover:bg-amber-500/20"
                    : "bg-white/5 border-white/10 text-white/40 hover:bg-white/10"
                )}
             >
                {currentSet?.is_skipped ? (
                  <>
                    <Zap className="w-6 h-6" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Undo Skip</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-6 h-6" />
                    <span className="text-[10px] font-black uppercase tracking-widest">Skip Set</span>
                  </>
                )}
             </button>
         </div>

      </div>

   </div>
  )
}
