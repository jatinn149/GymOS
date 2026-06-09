
'use client'

import { motion } from 'framer-motion'
import { Sparkles, ArrowUpRight, AlertCircle } from 'lucide-react'

export function KeyInsights({ insights }: { insights: any[] }) {
  if (insights.length === 0) {
    return (
      <div className="glass p-12 rounded-[2.5rem] border-white/5 text-center">
        <p className="text-muted-foreground italic">Continue training to generate intelligence insights.</p>
      </div>
    )
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {insights.map((insight, i) => (
        <motion.div
          key={i}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: i * 0.1 }}
          className="glass p-6 rounded-[2rem] border-white/5 premium-shadow group hover:border-forest-green/20 transition-all"
        >
          <div className="flex items-start justify-between mb-4">
            <div className={`p-2 rounded-xl ${insight.type === 'strength' ? 'bg-forest-green/10 text-forest-green' : 'bg-white/5 text-white'}`}>
              <Sparkles className="w-4 h-4" />
            </div>
            <ArrowUpRight className="w-4 h-4 text-white/10 group-hover:text-forest-green transition-colors" />
          </div>
          <h4 className="text-lg font-bold text-white mb-2 leading-tight uppercase tracking-tighter">{insight.message}</h4>
          <p className="text-xs text-muted-foreground leading-relaxed uppercase tracking-widest opacity-60">
            {insight.detail}
          </p>
        </motion.div>
      ))}
    </div>
  )
}
