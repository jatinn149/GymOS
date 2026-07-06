'use client'

import { useState, useEffect, useTransition } from 'react'
import Image from 'next/image'
import { motion } from 'framer-motion'
import { Activity, Flame, Droplets, Target, Trophy, Brain, Zap, ShieldCheck, ChevronRight, Clock, CheckCircle2, BarChart3, Loader2, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RecoveryMetrics, AIRecommendation } from '@/types/schemas'
import Link from 'next/link'
import { logProteinAction, logHydrationAction, logSupplementAction, logCreatineAction, undoLastProteinAction } from '@/app/dashboard/supplements/actions'

interface RecentPRItem {
  weight: number
  reps: number
  exercises: { name: string } | { name: string }[] | null
}

interface DashboardData {
  streak: number
  consistency: { d7: number, d30: number, d90: number }
  recentPRs: RecentPRItem[]
  hydration: { current: number, goal: number }
  protein: { current: number, goal: number }
  creatineLogged: boolean
  bodyweight: { current: number, change: number }
  nextWorkout: { name: string, split_day: string, exercises: { id: string, name: string }[] }
  readiness: RecoveryMetrics
  aiInsight: AIRecommendation | null
  hasWorkouts: boolean
  heatmap: Record<string, { status: 'Recovered' | 'Partially Recovered' | 'Fatigued', percentage: number }>
  weeklyVolume: Record<string, number>
  volumeTargets?: Record<string, number>
  prTarget: {
    status: 'ready' | 'no_data' | 'insufficient_history'
    exercise_name?: string
    confidence?: number
    potential_gain?: string
    current_performance?: string
    target_performance?: string
  }
  loggedSupplementsToday?: string[]
}

function HUDPanel({ title, children, className, icon: Icon }: { title: string, children: React.ReactNode, className?: string, icon?: React.ComponentType<{ className?: string }> }) {
   return (
      <div className={cn("hud-border glass-dark p-4 md:p-6 overflow-hidden flex flex-col gap-4", className)}>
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

export function MissionControl({ userProfile, data }: { userProfile: { name?: string | null, avatar_url?: string | null } | null | undefined, data: DashboardData }) {
  const [currentTime, setCurrentTime] = useState<string>('')
  const [proteinInput, setProteinInput] = useState('30')
  const [isUndoingProtein, startUndoingProtein] = useTransition()
  
  useEffect(() => {
    setCurrentTime(new Date().toLocaleTimeString())
    const interval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString())
    }, 1000)
    return () => clearInterval(interval)
  }, [])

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

  const hydrationProgress = Math.min(100, (data.hydration.current / data.hydration.goal) * 100)
  const hydrationRemaining = Math.max(0, data.hydration.goal - data.hydration.current)
  const proteinProgress = Math.min(100, (data.protein.current / data.protein.goal) * 100)

  // Tracking Preferences Logic
  const trackingPrefs = (userProfile as any)?.tracking_preferences || {
    protein: false,
    hydration: false,
    supplements: false,
    selected_supplements: []
  }

  const [isLoggingProtein, startLoggingProtein] = useTransition()
  const [isLoggingHydration, startLoggingHydration] = useTransition()
  const [isLoggingSupplement, startLoggingSupplement] = useTransition()

  const handleLogProtein = () => {
    const amount = parseFloat(proteinInput)
    if (isNaN(amount) || amount <= 0) return
    startLoggingProtein(async () => {
      await logProteinAction(amount)
      setProteinInput('30')
    })
  }

  const handleUndoProtein = () => {
    startUndoingProtein(async () => {
      await undoLastProteinAction()
    })
  }

  const handleAddHydration = (amount: number) => {
    startLoggingHydration(async () => {
      await logHydrationAction(amount)
    })
  }

  const handleToggleSupplement = (sup: string) => {
    startLoggingSupplement(async () => {
      const isLogged = data.loggedSupplementsToday?.map((s: string) => s.toLowerCase()).includes(sup.toLowerCase())
      if (!isLogged) {
        if (sup.toLowerCase() === 'creatine') {
          await logCreatineAction()
        } else {
          await logSupplementAction(sup, 1, 'servings')
        }
      }
    })
  }

  const trackers = [
    {
      identifier: 'protein',
      displayName: 'Protein Tracker',
      enabled: trackingPrefs.protein,
      dailyGoal: `${data.protein.goal}g`,
      currentProgress: `${data.protein.current}g`,
      completionStatus: data.protein.current >= data.protein.goal,
      dashboardVisibility: trackingPrefs.protein,
      render: () => (
        <HUDPanel title="Protein Tracker" icon={Flame}>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Daily Progress</span>
              <span className="text-xs font-bold text-white">{data.protein.current} / {data.protein.goal}g</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.3)] transition-all duration-500"
                style={{ width: `${proteinProgress}%` }}
              />
            </div>
            <div className="flex gap-2">
              <input 
                type="number"
                placeholder="Grams..."
                value={proteinInput}
                onChange={(e) => setProteinInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    handleLogProtein()
                  }
                }}
                className="flex-1 bg-black/50 border border-white/10 rounded-lg p-2 text-xs font-bold outline-none focus:border-orange-500 transition-all text-white placeholder-white/30"
              />
              <button
                type="button"
                onClick={handleLogProtein}
                disabled={isLoggingProtein}
                className="px-4 rounded-lg bg-orange-500 text-white font-bold text-xs hover:bg-orange-500/90 transition-all flex items-center justify-center cursor-pointer"
              >
                {isLoggingProtein ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
              </button>
              {data.protein.current > 0 && (
                <button
                  type="button"
                  onClick={handleUndoProtein}
                  disabled={isUndoingProtein}
                  className="px-2.5 rounded-lg border border-white/10 hover:border-white/20 text-white/60 hover:text-white transition-all text-xs font-bold uppercase tracking-wider flex items-center justify-center cursor-pointer"
                  title="Undo last log"
                >
                  {isUndoingProtein ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Undo'}
                </button>
              )}
            </div>
          </div>
        </HUDPanel>
      )
    },
    {
      identifier: 'hydration',
      displayName: 'Hydration Tracker',
      enabled: trackingPrefs.hydration,
      dailyGoal: `${(data.hydration.goal / 1000).toFixed(1)}L`,
      currentProgress: `${(data.hydration.current / 1000).toFixed(1)}L`,
      completionStatus: data.hydration.current >= data.hydration.goal,
      dashboardVisibility: trackingPrefs.hydration,
      render: () => (
        <HUDPanel title="Hydration Tracker" icon={Droplets}>
          <div className="space-y-4">
            <div className="flex justify-between items-end">
              <span className="text-[10px] font-black text-white/40 uppercase tracking-widest">Daily Progress</span>
              <span className="text-xs font-bold text-white">{(data.hydration.current / 1000).toFixed(1)} / {(data.hydration.goal / 1000).toFixed(1)}L</span>
            </div>
            <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
              <div 
                className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)] transition-all duration-500"
                style={{ width: `${hydrationProgress}%` }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[250, 500, 750].map(amount => (
                <button
                  key={amount}
                  onClick={() => handleAddHydration(amount)}
                  disabled={isLoggingHydration}
                  className="h-10 hud-border bg-blue-500/10 border-blue-500/20 hover:bg-blue-500/20 text-blue-450 transition-all text-[8px] font-black uppercase tracking-wider flex items-center justify-center gap-1 cursor-pointer"
                >
                  {isLoggingHydration ? <Loader2 className="w-3 h-3 animate-spin" /> : `+${amount}ml`}
                </button>
              ))}
            </div>
          </div>
        </HUDPanel>
      )
    },
    {
      identifier: 'supplements',
      displayName: 'Supplements Tracker',
      enabled: trackingPrefs.supplements,
      dailyGoal: trackingPrefs.selected_supplements.length,
      currentProgress: trackingPrefs.selected_supplements.filter((s: string) => data.loggedSupplementsToday?.map((x: string) => x.toLowerCase()).includes(s.toLowerCase())).length,
      completionStatus: trackingPrefs.selected_supplements.length > 0 && trackingPrefs.selected_supplements.every((s: string) => data.loggedSupplementsToday?.map((x: string) => x.toLowerCase()).includes(s.toLowerCase())),
      dashboardVisibility: trackingPrefs.supplements,
      render: () => (
        <HUDPanel title="Today's Supplements" icon={ShieldCheck}>
          <div className="space-y-3">
            {trackingPrefs.selected_supplements.length === 0 ? (
              <div className="py-4 text-center text-[10px] font-bold text-white/20 uppercase tracking-widest">No supplements selected. Configure in Settings.</div>
            ) : (
              <div className="space-y-2 max-h-[140px] overflow-y-auto custom-scrollbar pr-1">
                {trackingPrefs.selected_supplements.map((sup: string) => {
                  const isTaken = data.loggedSupplementsToday?.map((s: string) => s.toLowerCase()).includes(sup.toLowerCase())
                  return (
                    <div 
                      key={sup}
                      onClick={() => !isTaken && handleToggleSupplement(sup)}
                      className={cn(
                        "p-3 rounded-lg border flex items-center justify-between transition-all",
                        isTaken 
                          ? "bg-forest-green/10 border-forest-green/30 text-forest-green" 
                          : "bg-white/5 border-white/5 text-white/60 hover:border-white/20 cursor-pointer"
                      )}
                    >
                      <span className="text-xs font-bold uppercase tracking-wider">{sup}</span>
                      <div className="flex items-center gap-2">
                        {isLoggingSupplement ? (
                          <Loader2 className="w-4 h-4 animate-spin text-white/20" />
                        ) : isTaken ? (
                          <span className="text-[9px] font-black uppercase tracking-widest bg-forest-green/20 px-2 py-0.5 rounded text-forest-green flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3 text-forest-green" /> Taken
                          </span>
                        ) : (
                          <div className="w-4 h-4 rounded border border-white/30 flex items-center justify-center" />
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </HUDPanel>
      )
    }
  ]

  const enabledTrackers = trackers.filter(t => t.dashboardVisibility)

  // VOLUME TARGETS
  const volumeTargets: Record<string, number> = data.volumeTargets || {
    'Chest': 12,
    'Back': 12,
    'Quads': 10,
    'Hamstrings': 8,
    'Shoulders': 10,
    'Biceps': 8,
    'Triceps': 8,
    'Abs': 6
  }

  const userInitial = userProfile?.name?.[0] || 'A'
  const avatarUrl = userProfile?.avatar_url // We might need to ensure this is in the DB or passed from Auth

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="w-full h-full flex flex-col pt-2 md:pt-4 gap-4 md:gap-6"
    >
      {/* HEADER HUD */}
      <motion.div variants={item} className="flex flex-col md:flex-row justify-between items-start md:items-center px-2 gap-4 md:gap-6">
        <div className="space-y-1 md:space-y-2">
          <div className="flex items-center gap-3 md:gap-4">
             <div className="w-8 h-8 md:w-10 md:h-10 rounded-lg md:rounded-xl bg-forest-green flex items-center justify-center text-white shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                <ShieldCheck className="w-5 h-5 md:w-6 md:h-6" />
             </div>
             <div>
                <h1 className="text-2xl md:text-4xl font-heading font-black tracking-tighter uppercase leading-none">
                  Dashboard
                </h1>
                <div className="text-[8px] md:text-[10px] font-bold text-white/40 uppercase tracking-[0.4em] mt-0.5 md:mt-1 italic">Athlete: {userProfile?.name || 'Ath-01'}</div>
             </div>
          </div>
        </div>

        {/* Profile Avatar Trigger */}
        <Link href="/dashboard/profile" className="group">
           <motion.div 
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="relative p-1 rounded-full bg-white/5 border border-white/10 group-hover:border-forest-green/50 transition-all duration-500 shadow-[0_0_20px_rgba(0,0,0,0.4)] group-hover:shadow-[0_0_30px_rgba(34,197,94,0.2)]"
           >
               <div className="w-12 h-12 md:w-14 md:h-12 rounded-full overflow-hidden flex items-center justify-center bg-matte-black border border-white/5">
                  {avatarUrl ? (
                     <Image src={avatarUrl} alt="Athlete" className="w-full h-full object-cover" width={56} height={48} unoptimized />
                  ) : (
                     <span className="text-xl font-heading font-black text-forest-green">{userInitial}</span>
                  )}
               </div>
              <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-forest-green rounded-full border-2 border-matte-black animate-pulse shadow-[0_0_10px_rgba(34,197,94,0.8)]" />
           </motion.div>
        </Link>
      </motion.div>

      {/* DASHBOARD GRID */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-6 flex-1">
         
         {/* LEFT COLUMN: PRIMARY INTEL */}
         <motion.div variants={item} className="lg:col-span-8 space-y-4 md:space-y-6">
            
            {/* MORNING BRIEFING HERO */}
            <div className="hud-border glass-dark p-5 md:p-10 relative overflow-hidden group">
               <div className="absolute top-0 right-0 w-64 h-64 bg-forest-green/5 blur-[100px] rounded-full -mr-32 -mt-32 transition-all group-hover:bg-forest-green/10" />
               
               <div className="relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-12 items-center">
                  <div className="space-y-5 md:space-y-8">
                     <div className="space-y-1">
                        <div className="text-[8px] font-black text-forest-green uppercase tracking-[0.4em] flex items-center gap-2">
                           <Zap className="w-2.5 h-3 fill-forest-green" /> 
                           Coaching Feed
                        </div>
                        <h2 className="text-2xl md:text-4xl font-heading font-black tracking-tighter leading-none text-white uppercase">
                           Good Morning, <br/><span className="text-white/40">{userProfile?.name?.split(' ')[0] || 'Athlete'}</span>
                        </h2>
                     </div>
                     
                     <div className="grid grid-cols-2 gap-3 md:gap-4">
                        <div className="space-y-0.5">
                           <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest">Focus</div>
                           <div className="text-xs md:text-sm font-bold text-white uppercase truncate">{data.nextWorkout.exercises[0]?.name || 'Foundation'}</div>
                        </div>
                        <div className="space-y-0.5">
                           <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest">Protocol</div>
                           <div className="text-xs md:text-sm font-bold text-white uppercase truncate">{data.nextWorkout.name}</div>
                        </div>
                     </div>

                     <p className="text-white/40 text-[11px] md:text-sm font-medium leading-relaxed max-w-md uppercase tracking-tight">
                        {data.readiness.readiness_score > 80 
                          ? "Recovery is optimal. Ready for a progressive overload increase on primary lifts today." 
                          : "Fatigue detected. Focus on controlled tempo and form over maximal load today."}
                     </p>

                     <Link href="/dashboard/workouts" className="block">
                        <motion.button
                           whileHover={{ scale: 1.02, boxShadow: '0 0 30px rgba(34,197,94,0.2)' }}
                           whileTap={{ scale: 0.98 }}
                           className="w-full md:w-auto bg-forest-green text-white px-6 md:px-10 py-3 md:py-5 rounded-sm font-black tracking-[0.3em] text-[10px] transition-all flex items-center justify-center gap-3 uppercase hud-border border-forest-green/50"
                        >
                           START WORKOUT <ChevronRight className="w-3 h-3" />
                        </motion.button>
                     </Link>
                  </div>

                  <div className="grid grid-cols-2 gap-2 md:gap-4 h-full">
                     <Link href="/dashboard/supplements" className={cn(
                           "hud-border p-3 md:p-5 flex flex-col justify-center transition-all group relative overflow-hidden min-h-[80px] md:min-h-[100px]",
                           data.creatineLogged ? "bg-forest-green/10 border-forest-green/30" : "bg-white/[0.02] hover:bg-white/[0.05]"
                         )}>
                        <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1 md:mb-2">Supplement</div>
                        <div className={cn("text-xs md:text-lg font-heading font-black transition-colors", data.creatineLogged ? "text-forest-green" : "text-white group-hover:text-forest-green")}>
                           {data.creatineLogged ? "CREATINE LOGGED" : "LOG CREATINE"}
                        </div>
                        {data.creatineLogged && (
                           <CheckCircle2 className="absolute top-2 right-2 w-3 h-3 text-forest-green" />
                        )}
                     </Link>

                     <Link href="/dashboard/supplements" className="hud-border bg-white/[0.02] hover:bg-white/[0.05] p-3 md:p-5 flex flex-col justify-center group relative transition-all min-h-[80px] md:min-h-[100px]">
                        <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1 md:mb-2">Hydration</div>
                        <div className="text-lg md:text-2xl font-heading font-black">{(hydrationRemaining/1000).toFixed(1)}L <span className="text-[7px] md:text-[10px] text-white/20 tracking-widest uppercase">Left</span></div>
                      </Link>

                     <Link href="/dashboard/supplements" className="hud-border bg-white/[0.02] hover:bg-white/[0.05] p-3 md:p-5 flex flex-col justify-center group relative transition-all min-h-[80px] md:min-h-[100px]">
                        <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1 md:mb-2">Protein</div>
                        <div className="text-lg md:text-2xl font-heading font-black text-white">{data.protein.current}g</div>
                     </Link>

                     <div className="hud-border bg-white/[0.02] p-3 md:p-5 flex flex-col justify-center min-h-[80px] md:min-h-[100px]">
                        <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest mb-1 md:mb-2">Recovery</div>
                        <div className={cn("text-lg md:text-2xl font-heading font-black", data.readiness.readiness_score > 70 ? "text-forest-green" : "text-orange-500")}>
                           {data.readiness.readiness_score}%
                        </div>
                     </div>
                  </div>
               </div>
            </div>

            {/* SECONDARY INTEL GRID */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
               <HUDPanel title="AI Coach" icon={Brain}>
                  {!data.aiInsight ? (
                     <div className="py-6 md:py-10 text-center space-y-4">
                        <Zap className="w-6 h-6 md:w-8 md:h-8 text-white/5 mx-auto" />
                        <p className="text-[9px] md:text-[10px] font-bold text-white/20 uppercase tracking-widest">Awaiting Post-Workout Analysis</p>
                     </div>
                  ) : (
                     <div className="space-y-4 md:space-y-6">
                        <div className="space-y-1">
                           <div className="text-[7px] md:text-[8px] font-black text-forest-green uppercase tracking-widest">Target: {data.aiInsight.exercise_name}</div>
                           <p className="text-[11px] md:text-sm font-medium text-white/80 leading-relaxed uppercase tracking-tight italic">&quot;{data.aiInsight.reasoning}&quot;</p>
                        </div>
                        <div className="flex gap-4">
                           <div className="px-3 py-1 bg-forest-green/10 border border-forest-green/20 rounded text-[7px] md:text-[8px] font-black text-forest-green uppercase tracking-widest">
                               Confidence: {data.aiInsight.confidence_score}%
                           </div>
                        </div>
                     </div>
                  )}
               </HUDPanel>

               <HUDPanel title="Next PR Target" icon={Trophy}>
                  {data.prTarget.status === 'no_data' ? (
                     <div className="py-6 md:py-10 text-center space-y-4">
                        <Trophy className="w-6 h-6 md:w-8 md:h-8 text-white/5 mx-auto" />
                        <p className="text-[9px] md:text-[10px] font-bold text-white/20 uppercase tracking-widest leading-relaxed">
                           No performance data available.
                        </p>
                     </div>
                  ) : data.prTarget.status === 'insufficient_history' ? (
                     <div className="py-6 md:py-10 text-center space-y-4">
                        <Activity className="w-6 h-6 md:w-8 md:h-8 text-white/5 mx-auto" />
                        <p className="text-[9px] md:text-[10px] font-bold text-white/20 uppercase tracking-widest leading-relaxed">
                           Need at least 2 completed workouts.
                        </p>
                     </div>
                  ) : (
                     <Link href="/dashboard/analytics" className="block space-y-4 md:space-y-6 group/pr">
                        <div className="space-y-1 md:space-y-2">
                           <div className="flex justify-between items-start md:items-center flex-col md:flex-row gap-1">
                              <h4 className="text-base md:text-xl font-heading font-black text-white group-hover/pr:text-forest-green transition-colors uppercase truncate max-w-full md:max-w-[200px]">
                                 {data.prTarget.exercise_name}
                              </h4>
                           </div>
                           <div className="flex flex-wrap items-center gap-2">
                              <div className="px-2 py-0.5 bg-forest-green/10 border border-forest-green/20 rounded text-[7px] md:text-[8px] font-black text-forest-green uppercase tracking-widest">
                                 Confidence: {data.prTarget.confidence}%
                              </div>
                              <div className="px-2 py-0.5 bg-white/5 border border-white/10 rounded text-[7px] md:text-[8px] font-black text-white/40 uppercase tracking-widest">
                                 Gain: {data.prTarget.potential_gain}
                              </div>
                           </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 md:gap-4 border-t border-white/5 pt-3 md:pt-4">
                           <div className="space-y-0.5">
                              <div className="text-[7px] md:text-[8px] font-black text-white/20 uppercase tracking-widest">Best</div>
                              <div className="text-xs md:text-sm font-bold text-white/60 uppercase tabular-nums">{data.prTarget.current_performance}</div>
                           </div>
                           <div className="space-y-0.5">
                              <div className="text-[7px] md:text-[8px] font-black text-forest-green uppercase tracking-widest">Target</div>
                              <div className="text-xs md:text-sm font-bold text-white uppercase tabular-nums">{data.prTarget.target_performance}</div>
                           </div>
                        </div>
                     </Link>
                  )}
               </HUDPanel>
            </div>

            {/* PHYSIOLOGICAL RECOVERY MATRIX */}
            <HUDPanel title="Muscle Recovery" icon={Target}>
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
         <motion.div variants={item} className="lg:col-span-4 space-y-6">
            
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
                     <div className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em] mt-2">Active Streak</div>
                  </div>
               </div>
            </HUDPanel>

            {enabledTrackers.length > 0 ? (
               enabledTrackers.map(tracker => (
                  <div key={tracker.identifier} className="space-y-6">
                     {tracker.render()}
                  </div>
               ))
            ) : (
               <HUDPanel title="Daily Recovery" icon={Activity}>
                  <div className="space-y-8 py-2">
                     {/* PROTEIN DISPLAY */}
                     <div className="space-y-4">
                        <div className="flex justify-between items-end">
                           <div className="flex items-center gap-2">
                              <Flame className="w-4 h-4 text-orange-500" />
                              <span className="text-xs font-bold uppercase tracking-widest">Protein</span>
                           </div>
                           <div className="text-[10px] font-black text-white/40 uppercase tracking-widest">{data.protein.current} / {data.protein.goal}g</div>
                        </div>
                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                           <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${proteinProgress}%` }}
                              className="h-full bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.3)]"
                           />
                        </div>
                     </div>

                     {/* HYDRATION DISPLAY */}
                     <div className="space-y-4">
                        <div className="flex justify-between items-end">
                           <div className="flex items-center gap-2">
                              <Droplets className="w-4 h-4 text-blue-500" />
                              <span className="text-xs font-bold uppercase tracking-widest">Hydration</span>
                           </div>
                           <div className="text-[10px] font-black text-white/40 uppercase tracking-widest">{(data.hydration.current / 1000).toFixed(1)} / {(data.hydration.goal / 1000).toFixed(1)}L</div>
                        </div>
                        <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                           <motion.div 
                              initial={{ width: 0 }}
                              animate={{ width: `${hydrationProgress}%` }}
                              className="h-full bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]"
                           />
                        </div>
                     </div>

                     <Link href="/dashboard/supplements">
                        <button className="w-full h-12 hud-border bg-white/[0.02] hover:bg-white/[0.05] transition-all text-[8px] font-black uppercase tracking-[0.3em] text-white/40 hover:text-white">
                           Access Recovery Tracker
                        </button>
                     </Link>
                  </div>
               </HUDPanel>
            )}

            <HUDPanel title="Weekly Volume" icon={BarChart3}>
               <div className="space-y-4">
                  {Object.entries(volumeTargets).map(([muscle, target]) => {
                     const current = data.weeklyVolume[muscle] || 0
                     const percent = Math.min(100, (current / target) * 100)
                     return (
                        <div key={muscle} className="space-y-1">
                           <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest">
                              <span className="text-white/40">{muscle}</span>
                              <span className={cn(percent >= 100 ? "text-forest-green" : "text-white/20")}>{current} / {target} Sets</span>
                           </div>
                           <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden flex">
                              <div 
                                 className={cn("h-full transition-all duration-500", percent >= 100 ? "bg-forest-green shadow-[0_0_10px_rgba(34,197,94,0.5)]" : "bg-white/20")} 
                                 style={{ width: `${percent}%` }} 
                              />
                           </div>
                        </div>
                     )
                  })}
               </div>
            </HUDPanel>

            <HUDPanel title="Recent Personal Records" icon={Trophy}>
               <div className="space-y-4">
                  {data.recentPRs.length === 0 ? (
                       <div className="py-4 text-center text-[10px] font-bold text-white/10 uppercase tracking-widest">Awaiting breakthroughs...</div>
                    ) : (
                       data.recentPRs.slice(0, 5).map((pr, i) => {
                          const exercise = Array.isArray(pr.exercises) ? pr.exercises[0] : pr.exercises
                          return (
                             <div key={i} className="flex justify-between items-center hud-border bg-white/[0.01] p-3 transition-colors hover:bg-white/[0.03]">
                                <div className="space-y-0.5">
                                   <div className="text-[8px] font-black text-white/20 uppercase leading-none truncate max-w-[150px]">{exercise?.name || 'Unknown'}</div>
                                   <div className="text-xs font-bold text-white uppercase">{pr.weight}KG x {pr.reps}</div>
                                </div>
                                <div className="text-forest-green">
                                   <Trophy className="w-3 h-3" />
                                 </div>
                             </div>
                          )
                       })
                    )}
               </div>
            </HUDPanel>

         </motion.div>
      </div>

      {/* FOOTER BAR */}
      <motion.div variants={item} className="flex flex-col sm:flex-row justify-between items-center px-4 py-3 gap-3 sm:gap-0 glass-dark hud-border border-t-0 opacity-40">
         <div className="flex flex-col sm:flex-row gap-2 sm:gap-6 items-center">
            <div className="flex items-center gap-2">
               <div className="w-1.5 h-1.5 rounded-full bg-forest-green animate-pulse shadow-[0_0_10px_rgba(34,197,94,1)]" />
               <span className="text-[8px] font-black text-white/40 uppercase tracking-widest">System Synced</span>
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
