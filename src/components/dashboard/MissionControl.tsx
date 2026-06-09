'use client'

import { useState, useEffect, useTransition } from 'react'
import { motion } from 'framer-motion'
import { Activity, Flame, Droplets, Target, Trophy, Brain, Zap, Scale, Plus, ShieldCheck, ChevronRight, Clock, CheckCircle2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RecoveryMetrics, AIRecommendation } from '@/types/schemas'
import Link from 'next/link'
import { logHydrationAction, logCreatineAction } from '@/app/dashboard/actions'

interface DashboardData {
  streak: number
  consistency: { d7: number, d30: number, d90: number }
  recentPRs: any[]
  hydration: number
  creatineLogged: boolean
  bodyweight: { current: number, change: number }
  nextWorkout: { name: string, split_day: string, exercises: any[] }
  readiness: RecoveryMetrics
  aiInsight: AIRecommendation | null
  hasWorkouts: boolean
  heatmap: Record<string, { status: 'Recovered' | 'Partially Recovered' | 'Fatigued', percentage: number }>
}

function StatusBadge({ label, value, color = 'emerald' }: { label: string, value: string, color?: string }) {
   return (
      <div className="flex flex-col gap-1">
         <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em] leading-none">{label}</span>
         <span className={cn("text-xs font-bold leading-none uppercase tracking-tighter", color === 'emerald' ? "text-forest-green" : "text-white")}>{value}</span>
      </div>
   )
}

function HUDPanel({ title, children, className, icon: Icon }: { title: string, children: React.ReactNode, className?: string, icon?: any }) {
   return (
      <div className={cn("hud-border glass-dark p-6 overflow-hidden flex flex-col gap-4", className)}>
         <div className="flex items-center justify-between border-b border-white/5 pb-4">
            <div className="flex items-center gap-3">
               {Icon && <Icon className="w-4 h-4 text-forest-green" />}
               <h3 className="text-[10px] font-black text-white/40 uppercase tracking-[0.3em] leading-none">{title}</h3>
            </div>
            <div className="flex gap-1">
               <div className="w-1 h-1 rounded-full bg-forest-green/40" />
               <div className="w-1 h-1 rounded-full bg-forest-green" />
            </div>
         </div>
         <div className="flex-1">
            {children}
         </div>
      </div>
   )
}

export function MissionControl({ userProfile, data }: { userProfile: any, data: DashboardData }) {
  const [currentTime, setCurrentTime] = useState<string>('')
  const [isPending, startTransition] = useTransition()

  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString())
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

  const handleHydration = (amount: number) => {
    startTransition(async () => {
      await logHydrationAction(amount)
    })
  }

  const handleCreatine = () => {
    if (data.creatineLogged) return
    startTransition(async () => {
      await logCreatineAction()
    })
  }

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.05,
        delayChildren: 0.1
      }
    }
  }

  const item = {
    hidden: { opacity: 0, y: 10 },
    show: { opacity: 1, y: 0 }
  }

  const hydrationTarget = userProfile?.hydration_target || 5000
  const hydrationProgress = Math.min(100, (data.hydration / hydrationTarget) * 100)
  const hydrationRemaining = Math.max(0, hydrationTarget - data.hydration)

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full h-full flex flex-col pt-4 gap-6"
    >
      {/* HEADER HUD */}
      <motion.div variants={item} className="flex flex-col md:flex-row justify-between items-start md:items-end px-2 gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-xl bg-forest-green flex items-center justify-center text-white shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                <ShieldCheck className="w-6 h-6" />
             </div>
             <div>
                <h1 className="text-4xl font-heading font-black tracking-tighter uppercase leading-none">
                  COMMAND <span className="text-white/20">CENTER</span>
                </h1>
                <div className="text-[10px] font-bold text-white/40 uppercase tracking-[0.4em] mt-1 italic">Tactical Operator: {userProfile?.name || 'Ath-01'}</div>
             </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-8 px-8 py-4 glass-dark hud-border rounded-xl">
           <StatusBadge label="System Status" value="Online / Optimal" />
           <StatusBadge label="Authorization" value="Tier 01" />
           <StatusBadge label="Protocol" value="Elite V3" />
           <StatusBadge label="Uptime" value="99.9%" color="white" />
        </div>
      </motion.div>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 flex-1">
         
         {/* LEFT COLUMN: PRIMARY INTEL */}
         <motion.div variants={item} className="md:col-span-8 space-y-6">
            
            {/* MORNING BRIEFING HERO */}
            <div className="hud-border glass-dark p-10 relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-64 h-64 bg-forest-green/5 blur-[100px] rounded-full -mr-32 -mt-32 transition-all group-hover:bg-forest-green/10" />
               
               <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
                  <div className="space-y-8">
                     <div className="space-y-2">
                        <div className="text-[10px] font-black text-forest-green uppercase tracking-[0.4em] flex items-center gap-2">
                           <Zap className="w-3 h-3 fill-forest-green" /> 
                           Live Intelligence Feed
                        </div>
                        <h2 className="text-4xl font-heading font-black tracking-tighter leading-none text-white uppercase">
                          Good Morning, <br/><span className="text-white/40">{userProfile?.name?.split(' ')[0] || 'Athlete'}</span>
                        </h2>
                     </div>
                     
                     <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                           <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Tomorrow&apos;s Focus</div>
                           <div className="text-sm font-bold text-white uppercase truncate">{data.nextWorkout.exercises[0]?.name || 'Foundation'}</div>
                        </div>
                        <div className="space-y-1">
                           <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Scheduled Protocol</div>
                           <div className="text-sm font-bold text-white uppercase truncate">{data.nextWorkout.name}</div>
                        </div>
                     </div>

                     <p className="text-white/40 text-sm font-medium leading-relaxed max-w-md uppercase tracking-tight">
                        {data.readiness.readiness_score > 80 
                          ? "Neural readiness is optimal. Intelligence suggests progressive load increase on primary lifts. PR threshold detected." 
                          : "Fatigue detected. Focus on controlled tempo and form over maximal load today. Prioritize recovery synchronization."}
                     </p>

                     <Link href="/dashboard/workouts">
                        <motion.button
                           whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(34,197,94,0.2)' }}
                           whileTap={{ scale: 0.98 }}
                           className="bg-forest-green text-white px-10 py-5 rounded-sm font-black tracking-[0.3em] text-xs transition-all flex items-center gap-3 uppercase hud-border border-forest-green/50"
                        >
                           INITIALIZE SESSION <ChevronRight className="w-4 h-4" />
                        </motion.button>
                     </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-4 h-full">
                     <button 
                        onClick={handleCreatine}
                        disabled={data.creatineLogged || isPending}
                        className={cn(
                          "hud-border p-5 flex flex-col justify-center transition-all group relative overflow-hidden",
                          data.creatineLogged ? "bg-forest-green/10 border-forest-green/30" : "bg-white/[0.02] hover:bg-white/[0.05]"
                        )}
                     >
                        <div className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-2">Supplement Status</div>
                        <div className={cn("text-lg font-heading font-black transition-colors", data.creatineLogged ? "text-forest-green" : "text-white group-hover:text-forest-green")}>
                           {data.creatineLogged ? "CREATINE LOGGED" : "LOG CREATINE"}
                        </div>
                        {data.creatineLogged && (
                           <CheckCircle2 className="absolute top-2 right-2 w-3 h-3 text-forest-green" />
                        )}
                     </button>
                     <div className="hud-border bg-white/[0.02] p-5 flex flex-col justify-center">
                        <div className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-2">Hydration Delta</div>
                        <div className="text-2xl font-heading font-black">{(hydrationRemaining/1000).toFixed(1)}L <span className="text-[10px] text-white/20 tracking-widest uppercase">Left</span></div>
                     </div>
                     <div className="hud-border bg-white/[0.02] p-5 flex flex-col justify-center">
                        <div className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-2">Daily Consistency</div>
                        <div className="text-2xl font-heading font-black text-white">{data.consistency.d7}%</div>
                     </div>
                     <div className="hud-border bg-white/[0.02] p-5 flex flex-col justify-center">
                        <div className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-2">Recovery Factor</div>
                        <div className={cn("text-2xl font-heading font-black", data.readiness.readiness_score > 70 ? "text-forest-green" : "text-orange-500")}>
                           {data.readiness.readiness_score}%
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            {/* SECONDARY INTEL GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <HUDPanel title="Neural Insight" icon={Brain}>
                  {!data.aiInsight ? (
                     <div className="py-10 text-center space-y-4">
                        <Zap className="w-8 h-8 text-white/5 mx-auto" />
                        <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">Awaiting Post-Session Analysis</p>
                     </div>
                  ) : (
                     <div className="space-y-6">
                        <div className="space-y-1">
                           <div className="text-[8px] font-black text-forest-green uppercase tracking-widest">Target: {data.aiInsight.exercise_name}</div>
                           <p className="text-sm font-medium text-white/80 leading-relaxed uppercase tracking-tight italic">&quot;{data.aiInsight.reasoning}&quot;</p>
                        </div>
                        <div className="flex gap-4">
                           <div className="px-3 py-1 bg-forest-green/10 border border-forest-green/20 rounded text-[8px] font-black text-forest-green uppercase tracking-widest">
                              Confidence: {data.aiInsight.confidence_score}%
                           </div>
                        </div>
                     </div>
                  )}
               </HUDPanel>

               <HUDPanel title="Quick Telemetry" icon={Activity}>
                  <div className="flex flex-col gap-4">
                     <div className="flex justify-between items-center px-4 py-3 hud-border bg-white/[0.01]">
                        <span className="text-[8px] font-black text-white/20 uppercase tracking-widest">Mass Trend</span>
                        <div className="text-right">
                           <span className="text-xl font-heading font-black">{data.bodyweight.current}KG</span>
                           <div className={cn("text-[6px] font-black uppercase tracking-widest", data.bodyweight.change < 0 ? "text-forest-green" : "text-red-500")}>
                              {data.bodyweight.change === 0 ? "STABLE" : `${data.bodyweight.change > 0 ? '+' : ''}${data.bodyweight.change}KG DETECTED`}
                           </div>
                        </div>
                     </div>
                     <div className="flex flex-col gap-3 px-4 py-3 hud-border bg-white/[0.01]">
                        <span className="text-[8px] font-black text-white/20 uppercase tracking-widest mb-1">Operational Consistency</span>
                        <div className="space-y-3">
                           <div className="space-y-1">
                              <div className="flex justify-between text-[8px] font-black text-white/40 uppercase tracking-widest">
                                 <span>7 Day Vector</span>
                                 <span className={data.consistency.d7 > 80 ? "text-forest-green" : "text-white/60"}>{data.consistency.d7}%</span>
                              </div>
                              <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
                                 <div className="h-full bg-forest-green" style={{ width: `${data.consistency.d7}%` }} />
                              </div>
                           </div>
                           <div className="space-y-1">
                              <div className="flex justify-between text-[8px] font-black text-white/40 uppercase tracking-widest">
                                 <span>30 Day Moving Avg</span>
                                 <span className={data.consistency.d30 > 80 ? "text-forest-green" : "text-white/60"}>{data.consistency.d30}%</span>
                              </div>
                              <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
                                 <div className="h-full bg-forest-green" style={{ width: `${data.consistency.d30}%` }} />
                              </div>
                           </div>
                           <div className="space-y-1">
                              <div className="flex justify-between text-[8px] font-black text-white/40 uppercase tracking-widest">
                                 <span>90 Day Macro Trend</span>
                                 <span className={data.consistency.d90 > 80 ? "text-forest-green" : "text-white/60"}>{data.consistency.d90}%</span>
                              </div>
                              <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
                                 <div className="h-full bg-forest-green" style={{ width: `${data.consistency.d90}%` }} />
                              </div>
                           </div>
                        </div>
                     </div>
                  </div>
               </HUDPanel>
            </div>

            {/* MUSCLE HEATMAP */}
            <HUDPanel title="Physiological Recovery Matrix" icon={Target}>
               <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {Object.entries(data.heatmap).map(([muscle, heatData]) => (
                     <div key={muscle} className="hud-border bg-white/[0.01] p-3 space-y-2">
                        <div className="flex justify-between items-center">
                           <span className="text-[8px] font-black text-white/40 uppercase tracking-widest truncate mr-1">{muscle}</span>
                           <span className={cn("text-[8px] font-black uppercase tracking-widest whitespace-nowrap", 
                              heatData.status === 'Recovered' ? 'text-forest-green' : 
                              heatData.status === 'Partially Recovered' ? 'text-orange-500' : 'text-red-500'
                           )}>{heatData.percentage}%</span>
                        </div>
                        <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                           <div className={cn("h-full transition-all duration-1000", 
                              heatData.status === 'Recovered' ? 'bg-forest-green' : 
                              heatData.status === 'Partially Recovered' ? 'bg-orange-500' : 'bg-red-500'
                           )} style={{ width: `${heatData.percentage}%` }} />
                        </div>
                     </div>
                  ))}
               </div>
            </HUDPanel>
         </motion.div>

         {/* RIGHT COLUMN: SYSTEM METRICS */}
         <motion.div variants={item} className="md:col-span-4 space-y-6">
            
            <HUDPanel title="Consistency Streak" icon={Flame}>
               <div className="flex flex-col items-center justify-center py-8 gap-4">
                  <div className="relative">
                     <Flame className="w-16 h-16 text-forest-green fill-forest-green/10" />
                     <motion.div 
                        animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="absolute inset-0 bg-forest-green/20 blur-xl rounded-full"
                     />
                  </div>
                  <div className="text-center">
                     <div className="text-5xl font-heading font-black text-white leading-none">{data.streak}</div>
                     <div className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mt-2">Active Sequence</div>
                  </div>
               </div>
            </HUDPanel>

            <HUDPanel title="Fuel Management: Hydration" icon={Droplets}>
               <div className="space-y-6">
                  <div className="flex justify-between items-end">
                     <div className="text-3xl font-heading font-black text-white">{(data.hydration / 1000).toFixed(1)}<span className="text-sm text-white/20 ml-1">L</span></div>
                     <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">{(hydrationProgress).toFixed(0)}% COMPLETED</div>
                  </div>
                  <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
                     <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${hydrationProgress}%` }}
                        className="h-full bg-forest-green transition-all duration-500"
                     />
                  </div>
                  
                  {/* ONE CLICK LOGGING */}
                  <div className="grid grid-cols-4 gap-2">
                     {[250, 500, 750, 1000].map((amt) => (
                        <button
                           key={amt}
                           onClick={() => handleHydration(amt)}
                           disabled={isPending}
                           className="hud-border bg-white/[0.02] py-2 text-[8px] font-black text-white/40 uppercase tracking-widest hover:bg-forest-green hover:text-white transition-all disabled:opacity-50"
                        >
                           +{amt}ml
                        </button>
                     ))}
                  </div>
               </div>
            </HUDPanel>

            <HUDPanel title="Operational History: Recent PRs" icon={Trophy}>
               <div className="space-y-4">
                  {data.recentPRs.length === 0 ? (
                     <div className="py-4 text-center text-[10px] font-bold text-white/10 uppercase tracking-widest">Awaiting breakthroughs...</div>
                  ) : (
                     data.recentPRs.slice(0, 5).map((pr, i) => (
                        <div key={i} className="flex justify-between items-center hud-border bg-white/[0.01] p-3 transition-colors hover:bg-white/[0.03]">
                           <div className="space-y-0.5">
                              <div className="text-[8px] font-black text-white/20 uppercase leading-none truncate max-w-[150px]">{pr.exercises.name}</div>
                              <div className="text-xs font-bold text-white uppercase">{pr.weight}KG x {pr.reps}</div>
                           </div>
                           <div className="text-forest-green">
                              <Trophy className="w-3 h-3" />
                           </div>
                        </div>
                     ))
                  )}
               </div>
            </HUDPanel>

         </motion.div>
      </div>

      {/* FOOTER BAR */}
      <motion.div variants={item} className="flex justify-between items-center px-4 py-3 glass-dark hud-border border-t-0 opacity-40">
         <div className="flex gap-6 items-center">
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-forest-green animate-pulse shadow-[0_0_10px_rgba(34,197,94,1)]" />
               <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">Neural Link Synchronized</span>
            </div>
            <div className="flex items-center gap-2">
               <Clock className="w-3 h-3" />
               <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">{currentTime}</span>
            </div>
         </div>
         <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">GymOS v3.1.0 — Integrity Core Phase 02</div>
      </motion.div>
    </motion.div>
  )
}
