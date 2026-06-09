
'use client'

import { motion } from 'framer-motion'
import { Trophy } from 'lucide-react'

export function PRTimeline({ prs }: { prs: any[] }) {
  return (
    <div className="glass p-8 rounded-[2rem] border-white/5 space-y-6">
      <div className="flex items-center gap-3">
         <div className="p-2 rounded-xl bg-forest-green/10 text-forest-green">
            <Trophy className="w-4 h-4" />
         </div>
         <h4 className="text-sm font-black text-white uppercase tracking-tighter">PR Milestone Log</h4>
      </div>

      <div className="space-y-6 relative">
        <div className="absolute left-4 top-2 bottom-2 w-px bg-white/5" />
        
        {prs.map((pr, i) => (
          <div key={i} className="flex gap-4 relative">
            <div className="w-8 h-8 rounded-full bg-matte-black border border-white/5 flex items-center justify-center shrink-0 z-10">
               <div className="w-2 h-2 rounded-full bg-forest-green" />
            </div>
            <div className="space-y-1">
               <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                  {new Date(pr.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
               </div>
               <div className="text-xs font-black text-white uppercase tracking-tighter">
                  {pr.exerciseName}
               </div>
               <div className="text-[10px] font-bold text-forest-green uppercase">
                  {pr.weight}KG x {pr.reps}
               </div>
            </div>
          </div>
        ))}

        {prs.length === 0 && (
          <div className="text-center py-6">
            <p className="text-[10px] text-muted-foreground uppercase tracking-widest">No PRs recorded yet.</p>
          </div>
        )}
      </div>
    </div>
  )
}
