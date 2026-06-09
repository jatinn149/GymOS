
'use client'

import { motion } from 'framer-motion'
import { Activity } from 'lucide-react'

export function RecoveryHeatmap({ data }: { data: any }) {
  if (!data) return null
  
  const muscles = Object.entries(data).map(([name, status]: [string, any]) => ({
    name,
    status: status.status,
    percentage: status.percentage
  }))

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Recovered': return 'bg-forest-green'
      case 'Partially Recovered': return 'bg-yellow-500'
      case 'Fatigued': return 'bg-red-500'
      default: return 'bg-white/10'
    }
  }

  return (
    <div className="glass p-8 rounded-[2rem] border-white/5 space-y-6">
      <div className="flex items-center gap-3">
         <div className="p-2 rounded-xl bg-white/5 text-white">
            <Activity className="w-4 h-4" />
         </div>
         <h4 className="text-sm font-black text-white uppercase tracking-tighter">System Recovery Heatmap</h4>
      </div>

      <div className="space-y-4">
        {muscles.map((m) => (
          <div key={m.name} className="flex items-center justify-between gap-4">
            <span className="text-[10px] font-black text-muted-foreground uppercase tracking-widest w-20">{m.name}</span>
            <div className="flex-1 h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div 
                className={`h-full ${getStatusColor(m.status)} opacity-50`} 
                style={{ width: `${m.percentage}%` }}
              />
            </div>
            <span className={`text-[8px] font-bold uppercase tracking-tighter ${m.status === 'Recovered' ? 'text-forest-green' : m.status === 'Fatigued' ? 'text-red-500' : 'text-yellow-500'}`}>
              {m.status}
            </span>
          </div>
        ))}
      </div>

      <p className="text-[10px] text-muted-foreground leading-relaxed italic text-center pt-2">
        Based on intensity, volume, and time elapsed since last session.
      </p>
    </div>
  )
}
