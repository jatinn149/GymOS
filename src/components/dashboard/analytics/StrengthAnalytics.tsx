
'use client'

import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts'
import { Trophy, ArrowUp } from 'lucide-react'

export function StrengthAnalytics({ analytics, progression }: { analytics: any[], progression: any[] }) {
  return (
    <div className="space-y-8">
      {/* Top Progression Rates */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {progression.slice(0, 2).map((p, i) => (
           <div key={p.exerciseName} className="glass p-6 rounded-3xl border-white/5 flex items-center justify-between">
              <div className="space-y-1">
                 <div className="text-[10px] font-black text-muted-foreground uppercase tracking-widest">Strength Leader</div>
                 <h4 className="text-xl font-black text-white uppercase tracking-tighter">{p.exerciseName}</h4>
                 <div className="flex items-center gap-2 text-xs">
                    <span className="text-muted-foreground line-through opacity-40">{p.previousBest}</span>
                    <span className="text-forest-green font-bold">{p.currentBest}</span>
                 </div>
              </div>
              <div className="text-right">
                 <div className="inline-flex items-center gap-1 text-forest-green font-black text-2xl tracking-tighter">
                    <ArrowUp className="w-5 h-5" />
                    {p.percentageIncrease}%
                 </div>
                 <div className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">Progression Rate</div>
              </div>
           </div>
        ))}
      </div>

      {/* 1RM Trend Charts */}
      <div className="grid grid-cols-1 gap-6">
        {analytics.slice(0, 3).map((item, i) => (
          <div key={item.exerciseName} className="glass p-8 rounded-[2.5rem] border-white/5 overflow-hidden flex flex-col h-[400px]">
             <div className="flex items-center justify-between mb-8">
                <div>
                  <h4 className="text-2xl font-black text-white uppercase tracking-tighter">{item.exerciseName}</h4>
                  <p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Estimated 1RM Trend (Epley Formula)</p>
                </div>
                <div className="text-right">
                  <div className="text-3xl font-black text-white tracking-tighter">{item.currentE1RM}KG</div>
                  <div className={`text-xs font-bold ${item.change30Day >= 0 ? 'text-forest-green' : 'text-red-500'}`}>
                    {item.change30Day >= 0 ? '+' : ''}{item.change30Day}KG (30D)
                  </div>
                </div>
             </div>

             <div className="flex-1 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={item.dataPoints}>
                    <defs>
                      <linearGradient id={`colorE1RM-${i}`} x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                    <XAxis dataKey="date" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                    <YAxis domain={['dataMin - 10', 'dataMax + 10']} stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '12px' }}
                      itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                    />
                    <Area type="monotone" dataKey="e1RM" stroke="#10b981" fillOpacity={1} fill={`url(#colorE1RM-${i})`} strokeWidth={3} />
                  </AreaChart>
                </ResponsiveContainer>
             </div>
          </div>
        ))}
      </div>
    </div>
  )
}
