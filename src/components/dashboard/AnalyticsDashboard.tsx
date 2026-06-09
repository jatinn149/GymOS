'use client'

import { motion } from 'framer-motion'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area
} from 'recharts'
import { Activity, TrendingUp, Scale, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'

interface AnalyticsDashboardProps {
  volumeData: any[]
  strengthData: any[]
  bodyweightData: any[]
  thresholds: {
    volume: number
    strength: number
    bodyweight: number
  }
  strengthExercise: string
}

export function AnalyticsDashboard({ 
  volumeData, 
  strengthData, 
  bodyweightData,
  thresholds,
  strengthExercise
}: AnalyticsDashboardProps) {
  
  const isVolumeLocked = volumeData.length < thresholds.volume
  const isStrengthLocked = strengthData.length < thresholds.strength
  const isBodyweightLocked = bodyweightData.length < thresholds.bodyweight

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  }

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  }

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        
        {/* Volume Trend Chart */}
        <motion.div variants={item} className="glass p-8 rounded-[2.5rem] border-white/5 premium-shadow relative overflow-hidden h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-emerald-green/10 text-emerald-green">
                <TrendingUp className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold tracking-tight">Volume Progression</h3>
            </div>
            {isVolumeLocked && (
              <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                <Lock className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Locked</span>
              </div>
            )}
          </div>

          <div className="flex-1 w-full relative">
            {isVolumeLocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                 <p className="text-white/20 text-sm italic mb-2">Insufficient training data.</p>
                 <p className="text-xs text-muted-foreground max-w-[200px]">Complete {thresholds.volume} sessions to unlock volume analytics.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={volumeData}>
                  <defs>
                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '12px' }}
                    itemStyle={{ color: '#10b981', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="volume" stroke="#10b981" fillOpacity={1} fill="url(#colorVolume)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Strength Progression Chart */}
        <motion.div variants={item} className="glass p-8 rounded-[2.5rem] border-white/5 premium-shadow relative overflow-hidden h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-violet-accent/10 text-violet-accent">
                <Activity className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold tracking-tight">Strength: {strengthExercise}</h3>
            </div>
            {isStrengthLocked && (
              <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                <Lock className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Locked</span>
              </div>
            )}
          </div>

          <div className="flex-1 w-full relative">
            {isStrengthLocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                 <p className="text-white/20 text-sm italic mb-2">Insufficient history.</p>
                 <p className="text-xs text-muted-foreground max-w-[200px]">Perform this exercise in {thresholds.strength} separate sessions to track progression.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={strengthData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '12px' }}
                    itemStyle={{ color: '#a78bfa', fontWeight: 'bold' }}
                  />
                  <Line type="monotone" dataKey="weight" stroke="#a78bfa" strokeWidth={3} dot={{ fill: '#a78bfa', strokeWidth: 2, r: 4 }} activeDot={{ r: 6, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

        {/* Bodyweight Chart */}
        <motion.div variants={item} className="lg:col-span-2 glass p-8 rounded-[2.5rem] border-white/5 premium-shadow relative overflow-hidden h-[400px] flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-xl bg-white/10 text-white">
                <Scale className="w-5 h-5" />
              </div>
              <h3 className="text-xl font-bold tracking-tight">Body Mass Trend</h3>
            </div>
            {isBodyweightLocked && (
              <div className="flex items-center gap-2 px-3 py-1 bg-white/5 rounded-full border border-white/10">
                <Lock className="w-3 h-3 text-muted-foreground" />
                <span className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Locked</span>
              </div>
            )}
          </div>

          <div className="flex-1 w-full relative">
            {isBodyweightLocked ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-6">
                 <p className="text-white/20 text-sm italic mb-2">Awaiting measurements.</p>
                 <p className="text-xs text-muted-foreground max-w-[200px]">Log your bodyweight at least {thresholds.bodyweight} times to visualize trends.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={bodyweightData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#ffffff05" vertical={false} />
                  <XAxis dataKey="date" stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <YAxis domain={['dataMin - 2', 'dataMax + 2']} stroke="#ffffff20" fontSize={10} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#000', border: '1px solid #ffffff10', borderRadius: '12px' }}
                    itemStyle={{ color: '#fff', fontWeight: 'bold' }}
                  />
                  <Line type="step" dataKey="weight" stroke="#fff" strokeWidth={2} dot={{ fill: '#fff', r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </motion.div>

      </div>
    </motion.div>
  )
}
