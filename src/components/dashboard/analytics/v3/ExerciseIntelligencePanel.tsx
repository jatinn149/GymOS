
'use client'

import { motion } from 'framer-motion'
import { X, Activity, Sparkles, Trophy } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { ExercisePerformanceV3 } from '@/services/analytics-service'

export function ExerciseIntelligencePanel({ exercise, onClose }: { exercise: ExercisePerformanceV3, onClose: () => void }) {
  const chartData = exercise.history.map(h => ({
    date: new Date(h.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    e1RM: h.e1RM,
    volume: h.weight * h.reps
  })).slice(-10)

  const milestones = exercise.history
    .filter((h, i, arr) => i === 0 || h.e1RM > Math.max(...arr.slice(0, i).map(x => x.e1RM)))
    .reverse()

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-xl">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        className="glass rounded-[2rem] sm:rounded-[3rem] border-white/10 w-full max-w-5xl max-h-[95vh] sm:max-h-[90vh] overflow-hidden flex flex-col shadow-2xl"
      >
        {/* HEADER */}
        <div className="p-6 sm:p-8 border-b border-white/5 flex justify-between items-start shrink-0">
          <div>
            <div className="flex items-center gap-3 mb-2">
               <div className="px-3 py-1 rounded-full bg-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">Exercise Intelligence</div>
               {exercise.progressionTrend === 'Improving' && (
                 <div className="px-3 py-1 rounded-full bg-green-500/10 text-green-400 text-[10px] font-black uppercase tracking-widest">Performance Peak</div>
               )}
            </div>
            <h3 className="text-3xl sm:text-4xl font-black tracking-tighter">{exercise.name}</h3>
          </div>
          <button onClick={onClose} className="w-11 h-11 flex items-center justify-center hover:bg-white/5 rounded-full transition-colors" aria-label="Close panel">
            <X className="w-6 h-6 text-muted-foreground" />
          </button>
        </div>

        {/* CONTENT */}
        <div className="p-6 sm:p-8 overflow-y-auto space-y-8 sm:space-y-12 scrollbar-hide">
          {/* TOP METRICS */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-8">
            <div className="glass rounded-3xl p-6 border-white/5 bg-white/[0.02]">
              <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-2">Current e1RM</p>
              <div className="flex items-end gap-3">
                <h4 className="text-4xl sm:text-5xl font-black">{exercise.currentE1RM}</h4>
                <span className="text-lg font-bold text-muted-foreground mb-1">kg</span>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 border-white/5 bg-white/[0.02]">
              <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-2">Lifetime PR</p>
              <div className="flex items-end gap-3">
                <h4 className="text-4xl sm:text-5xl font-black text-yellow-400">{exercise.bestWeightEver}</h4>
                <span className="text-lg font-bold text-muted-foreground mb-1">kg</span>
              </div>
            </div>
            <div className="glass rounded-3xl p-6 border-white/5 bg-white/[0.02]">
              <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-2">Strength Trend</p>
              <div className="flex items-end gap-3">
                <h4 className={`text-4xl sm:text-5xl font-black ${exercise.change30Day >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                  {exercise.change30Day > 0 ? '+' : ''}{exercise.currentE1RM > 0 ? Math.round((exercise.change30Day / (exercise.currentE1RM - exercise.change30Day)) * 100) : 0}%
                </h4>
                <span className="text-sm font-bold text-muted-foreground mb-2 uppercase tracking-widest">30 Days</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 sm:gap-12">
            {/* VOLUME TREND CHART */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <Activity className="w-5 h-5 text-purple-400" />
                <h5 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Performance Progression</h5>
              </div>
              <div className="h-[250px] sm:h-[300px] w-full glass rounded-3xl p-4 sm:p-6 border-white/5">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="rgba(255,255,255,0.3)" 
                      fontSize={10}
                      tickLine={false}
                      axisLine={false}
                    />
                    <YAxis 
                      hide
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#000', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '1rem' }}
                      itemStyle={{ color: '#fff' }}
                      labelStyle={{ color: 'rgba(255,255,255,0.5)', marginBottom: '4px' }}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="e1RM" 
                      stroke="#fff" 
                      strokeWidth={4} 
                      dot={{ fill: '#fff', strokeWidth: 0, r: 4 }}
                      activeDot={{ r: 6, strokeWidth: 0 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* PR TIMELINE */}
            <div className="space-y-6">
              <div className="flex items-center gap-3">
                <Trophy className="w-5 h-5 text-yellow-400" />
                <h5 className="text-xs font-black uppercase tracking-widest text-muted-foreground">Milestones</h5>
              </div>
              <div className="space-y-4 max-h-[250px] sm:max-h-[300px] overflow-y-auto pr-2 scrollbar-hide">
                {milestones.length > 0 ? milestones.map((pr, idx) => (
                  <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-white/5 border border-white/5">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-yellow-400/10 flex items-center justify-center">
                        <Trophy className="w-5 h-5 text-yellow-400" />
                      </div>
                      <div>
                        <p className="font-bold">{pr.weight}kg × {pr.reps}</p>
                        <p className="text-[10px] text-muted-foreground uppercase font-black">{new Date(pr.date).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-xs font-black uppercase tracking-widest text-muted-foreground">New Peak</p>
                      <p className="text-lg font-black">{pr.e1RM}kg</p>
                    </div>
                  </div>
                )) : (
                  <p className="text-muted-foreground text-sm italic">No significant milestones logged yet.</p>
                )}
              </div>
            </div>
          </div>

          {/* AI ANALYSIS PANEL */}
          <div className="glass rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent">
             <div className="max-w-3xl space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                  <Sparkles className="w-3 h-3 text-blue-400" />
                  Neural Performance Analysis
                </div>
                <h4 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
                  {exercise.progressionTrend === 'Improving' 
                    ? `${exercise.name} has improved steadily. Your neuromuscular adaptation for this movement pattern is currently optimal.`
                    : `${exercise.name} output is stable. No signs of regression detected, but consider introducing a minor variation if stagnation persists.`}
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
                  <div className="p-6 rounded-3xl bg-white/5 space-y-2">
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Recovery Insight</p>
                    <p className="text-lg font-bold">Recovery appears adequate. Performance data suggests readiness for continued high intensity.</p>
                  </div>
                  <div className="p-6 rounded-3xl bg-white/5 space-y-2 border border-blue-500/20 bg-blue-500/5">
                    <p className="text-xs font-black text-blue-400 uppercase tracking-widest">Recommended Target</p>
                    <p className="text-lg font-bold">Aim for {exercise.bestSet.weight + 2.5}kg × {exercise.bestSet.reps} in the next session to maintain stimulus.</p>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}
