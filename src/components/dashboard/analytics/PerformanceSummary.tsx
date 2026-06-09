
'use client'

import { motion } from 'framer-motion'
import { TrendingUp, Activity, CheckCircle2, Zap } from 'lucide-react'

export function PerformanceSummary({ summary }: { summary: any }) {
  const items = [
    { 
      label: 'Strength Trend', 
      value: summary.strengthTrend === 'Improving' ? '↗ Improving' : summary.strengthTrend, 
      icon: TrendingUp,
      color: 'text-forest-green'
    },
    { 
      label: 'Recovery Status', 
      value: summary.recoveryStatus, 
      icon: Zap,
      color: summary.recoveryStatus === 'Good' ? 'text-forest-green' : 'text-yellow-500'
    },
    { 
      label: 'Consistency', 
      value: `${summary.consistency}%`, 
      icon: Activity,
      color: 'text-white'
    },
    { 
      label: 'Overall Progress', 
      value: summary.progressDirection, 
      icon: CheckCircle2,
      color: 'text-forest-green'
    }
  ]

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {items.map((item, i) => (
        <motion.div
          key={item.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.1 }}
          className="glass p-6 rounded-3xl border-white/5 premium-shadow"
        >
          <div className="flex items-center gap-3 mb-3">
             <div className="p-2 rounded-xl bg-white/5">
                <item.icon className="w-4 h-4 text-muted-foreground" />
             </div>
             <span className="text-[10px] font-black tracking-widest text-muted-foreground uppercase">{item.label}</span>
          </div>
          <div className={`text-2xl font-black tracking-tighter ${item.color} uppercase`}>
            {item.value}
          </div>
        </motion.div>
      ))}
    </div>
  )
}
