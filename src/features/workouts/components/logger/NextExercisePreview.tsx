'use client'

import { ArrowRight, Layers } from 'lucide-react'
import { cn } from '@/lib/utils'

interface NextExercisePreviewProps {
  nextExercise?: any
  totalRemaining: number
}

export function NextExercisePreview({ nextExercise, totalRemaining }: NextExercisePreviewProps) {
  if (!nextExercise) {
    return (
      <div className="glass rounded-[2rem] border-white/5 p-6 border-dashed border-2 flex items-center justify-center text-white/10 italic text-xs uppercase tracking-widest">
        Final Objective In Progress
      </div>
    )
  }

  return (
    <div className="glass p-6 md:p-8 rounded-[2rem] border-white/5 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-6 opacity-[0.02] group-hover:scale-110 transition-transform">
        <ArrowRight className="w-24 h-24" />
      </div>
      
      <div className="relative z-10 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="w-3 h-3 text-forest-green" />
            <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">Up Next</span>
          </div>
          <span className="text-[8px] font-bold text-white/20 uppercase tracking-widest">{totalRemaining} Exercises Left</span>
        </div>

        <div>
          <h4 className="text-xl md:text-2xl font-bold uppercase truncate">{nextExercise.name}</h4>
          <p className="text-[10px] font-black text-forest-green uppercase tracking-widest mt-1">
             {nextExercise.sets.length} Sets • {nextExercise.primary_muscle} Focused
          </p>
        </div>
      </div>
    </div>
  )
}
