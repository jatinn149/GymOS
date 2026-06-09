
'use client'

import { motion } from 'framer-motion'
import { ArrowUpRight, TrendingUp } from 'lucide-react'

export function VolumeAnalytics({ analytics }: { analytics: any[] }) {
  const maxVolume = Math.max(...analytics.map(a => a.weeklyVolume))

  return (
    <div className="glass p-8 rounded-[2.5rem] border-white/5 space-y-10">
      <div className="flex items-center gap-3">
         <div className="p-2 rounded-xl bg-forest-green/10 text-forest-green">
            <TrendingUp className="w-5 h-5" />
         </div>
         <div>
            <h3 className="text-xl font-bold tracking-tight text-white uppercase tracking-tighter">Muscle Group Load</h3>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Weekly Cumulative Volume (Sets x Weight x Reps)</p>
         </div>
      </div>

      <div className="space-y-6">
        {analytics.filter(a => a.weeklyVolume > 0).sort((a, b) => b.weeklyVolume - a.weeklyVolume).map((item, i) => (
          <div key={item.muscleGroup} className="space-y-2">
            <div className="flex justify-between items-end px-1">
              <div className="flex items-center gap-3">
                <span className="text-sm font-black text-white uppercase tracking-tighter">{item.muscleGroup}</span>
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{item.weeklySets} Sets</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm font-mono text-white/40">{item.weeklyVolume.toLocaleString()}kg</span>
                {item.trend !== 0 && (
                  <span className={`text-[10px] font-bold ${item.trend > 0 ? 'text-forest-green' : 'text-red-500'}`}>
                    {item.trend > 0 ? '+' : ''}{item.trend}%
                  </span>
                )}
              </div>
            </div>
            
            <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${(item.weeklyVolume / maxVolume) * 100}%` }}
                transition={{ duration: 1, delay: i * 0.1 }}
                className="h-full bg-forest-green relative"
              >
                <div className="absolute inset-0 bg-gradient-to-r from-transparent to-white/20" />
              </motion.div>
            </div>
          </div>
        ))}

        {analytics.filter(a => a.weeklyVolume > 0).length === 0 && (
          <div className="py-10 text-center text-muted-foreground italic">
             No volume data recorded in the last 7 days.
          </div>
        )}
      </div>
    </div>
  )
}
