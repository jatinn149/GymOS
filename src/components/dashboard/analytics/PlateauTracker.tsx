
'use client'

import { motion } from 'framer-motion'
import { AlertTriangle, CheckCircle2 } from 'lucide-react'

export function PlateauTracker({ plateaus }: { plateaus: any[] }) {
  return (
    <div className="glass p-8 rounded-[2rem] border-white/5 space-y-6">
      <div className="flex items-center gap-3">
         <div className="p-2 rounded-xl bg-white/5 text-white">
            <AlertTriangle className="w-4 h-4" />
         </div>
         <h4 className="text-sm font-black text-white uppercase tracking-tighter">Plateau Detection</h4>
      </div>

      <div className="space-y-4">
        {plateaus.map((p) => (
          <div key={p.exerciseName} className="p-4 rounded-2xl bg-red-500/10 border border-red-500/20 space-y-2">
            <div className="flex justify-between items-start">
               <span className="text-xs font-black text-red-500 uppercase tracking-tighter">{p.exerciseName}</span>
               <span className="text-[8px] font-bold text-red-500 uppercase px-2 py-0.5 bg-red-500/10 rounded-full border border-red-500/20">Stagnated</span>
            </div>
            <p className="text-[10px] text-white/60 leading-relaxed uppercase tracking-widest font-bold">
               {p.recommendation}
            </p>
          </div>
        ))}

        {plateaus.length === 0 && (
          <div className="flex flex-col items-center py-4 space-y-3 opacity-40">
            <CheckCircle2 className="w-8 h-8 text-forest-green" />
            <p className="text-[10px] font-bold text-white uppercase tracking-[0.2em]">All Systems Progressing</p>
          </div>
        )}
      </div>
    </div>
  )
}
