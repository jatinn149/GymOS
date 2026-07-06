'use client'

import { useState, useTransition, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Beaker, 
  Flame, 
  Droplets, 
  Zap, 
  Plus, 
  Check, 
  Brain, 
  Activity, 
  TrendingUp,
  Target,
  AlertCircle,
  ChevronUp,
  ChevronDown
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { 
  logCreatineAction, 
  logProteinAction, 
  logHydrationAction,
  generateRecoveryInsightAction 
} from '@/app/dashboard/supplements/actions'

interface RecoveryData {
  user: any
  creatine: {
    isLogged: boolean
    logTime?: string
    amount: number
    streak: number
  }
  protein: {
    current: number
    goal: number
    percentage: number
  }
  hydration: {
    current: number
    goal: number
    percentage: number
  }
  status: {
    score: number
    readiness: number
  }
  insight?: string
}

export function RecoveryCommandCenter({ initialData }: { initialData: RecoveryData }) {
  const [data, setData] = useState(initialData)
  const [isPending, startTransition] = useTransition()
  const [isGeneratingAI, setIsGeneratingAI] = useState(false)
  const [customProtein, setCustomProtein] = useState('')
  const [showCustomProtein, setShowCustomProtein] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Sync local state with server data on revalidation
  useEffect(() => {
    setData(initialData)
  }, [initialData])

  const handleLogCreatine = async () => {
    setError(null)
    startTransition(async () => {
      try {
        const res = await logCreatineAction(5)
        if (res.success) {
          setData(prev => {
             const updated = {
                ...prev,
                creatine: { 
                   isLogged: true, 
                   logTime: new Date().toISOString(), 
                   amount: 5, 
                   streak: prev.creatine.streak + 1 
                }
             }
             updated.status.score = Math.round((prev.protein.percentage * 0.4) + (prev.hydration.percentage * 0.4) + 20)
             return updated
          })
        } else {
          setError(res.error || "Failed to log creatine. Please try again.")
        }
      } catch (err: any) {
        setError(err.message || "Connection error. Please try again.")
      }
    })
  }

  const handleLogProtein = async (amount: number) => {
    setError(null)
    startTransition(async () => {
      try {
        const res = await logProteinAction(amount)
        if (res.success) {
          setData(prev => {
             const newCurrent = prev.protein.current + amount
             const newPct = Math.round((newCurrent / prev.protein.goal) * 100)
             const updated = {
                ...prev,
                protein: { ...prev.protein, current: newCurrent, percentage: newPct }
             }
             updated.status.score = Math.round((newPct * 0.4) + (prev.hydration.percentage * 0.4) + (prev.creatine.isLogged ? 20 : 0))
             return updated
          })
          setShowCustomProtein(false)
          setCustomProtein('')
        } else {
          setError(res.error || "Failed to log protein. Please try again.")
        }
      } catch (err: any) {
        setError(err.message || "Connection error. Please try again.")
      }
    })
  }

  const handleLogHydration = async (amount: number) => {
    setError(null)
    startTransition(async () => {
      try {
        const res = await logHydrationAction(amount)
        if (res.success) {
          setData(prev => {
             const newCurrent = prev.hydration.current + amount
             const newPct = Math.round((newCurrent / prev.hydration.goal) * 100)
             const updated = {
                ...prev,
                hydration: { ...prev.hydration, current: newCurrent, percentage: newPct }
             }
             updated.status.score = Math.round((prev.protein.percentage * 0.4) + (newPct * 0.4) + (prev.creatine.isLogged ? 20 : 0))
             return updated
          })
        } else {
          setError(res.error || "Failed to log hydration. Please try again.")
        }
      } catch (err: any) {
        setError(err.message || "Connection error. Please try again.")
      }
    })
  }

  const handleGenerateInsight = async () => {
    setIsGeneratingAI(true)
    try {
      const res = await generateRecoveryInsightAction()
      if (res.success) {
        setData(prev => ({ ...prev, insight: res.insight }))
      }
    } finally {
      setIsGeneratingAI(false)
    }
  }

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-forest-green'
    if (score >= 50) return 'text-orange-500'
    return 'text-red-500'
  }

  const getScoreLabel = (score: number) => {
    if (score >= 80) return 'Excellent'
    if (score >= 50) return 'Good'
    return 'Needs Work'
  }

  return (
    <div className="space-y-8 md:space-y-12">
      
      {/* ERROR FEEDBACK */}
      <AnimatePresence>
        {error && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="bg-red-500/10 border border-red-500/20 p-4 md:p-6 rounded-3xl flex items-center gap-4 text-red-500"
          >
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <div className="flex-1 text-xs md:text-sm font-bold uppercase tracking-widest">{error}</div>
            <button onClick={() => setError(null)} className="text-[10px] font-black underline">DISMISS</button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SECTION 1 — TODAY'S RECOVERY PROTOCOL */}
      <section>
        <div className="glass-dark p-6 md:p-12 rounded-[3rem] border-white/5 premium-shadow relative overflow-hidden">
           <div className="absolute top-0 right-0 p-6 md:p-12 opacity-[0.03]">
              <Activity className="w-48 h-48 md:w-64 md:h-64" />
           </div>
           
           <div className="relative z-10 space-y-8 md:space-y-10">
              <div className="flex items-center gap-4">
                 <div className="w-2 h-2 rounded-full bg-forest-green animate-pulse" />
                 <h2 className="text-[10px] font-black uppercase tracking-[0.5em] text-white/40">Today&apos;s Recovery</h2>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 md:gap-12">
                 <ProtocolMetric 
                    label="Creatine" 
                    value={data.creatine.isLogged ? "COMPLETE" : "PENDING"} 
                    subValue={data.creatine.isLogged ? "Done" : "Not Logged"}
                    status={data.creatine.isLogged ? "success" : "pending"}
                    icon={<Beaker className="w-4 h-4 md:w-5 md:h-5" />}
                 />
                 <ProtocolMetric 
                    label="Protein" 
                    value={data.protein.percentage >= 100 ? "COMPLETE" : `${data.protein.percentage}%`} 
                    subValue={`${data.protein.current} / ${data.protein.goal}g`}
                    status={data.protein.percentage >= 100 ? "success" : "pending"}
                    icon={<Flame className="w-4 h-4 md:w-5 md:h-5" />}
                 />
                 <ProtocolMetric 
                    label="Hydration" 
                    value={data.hydration.percentage >= 100 ? "COMPLETE" : `${data.hydration.percentage}%`} 
                    subValue={`${(data.hydration.current / 1000).toFixed(1)} / ${(data.hydration.goal / 1000).toFixed(1)}L`}
                    status={data.hydration.percentage >= 100 ? "success" : "pending"}
                    icon={<Droplets className="w-4 h-4 md:w-5 md:h-5" />}
                 />
                 <ProtocolMetric 
                    label="Recovery Score" 
                    value={`${data.status.score}%`} 
                    subValue={getScoreLabel(data.status.score)}
                    status={data.status.score >= 80 ? "success" : "pending"}
                    icon={<Zap className="w-4 h-4 md:w-5 md:h-5" />}
                 />
              </div>
           </div>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 md:gap-8">
        
        {/* LEFT COLUMN: COMMAND MODULES */}
        <div className="lg:col-span-8 space-y-6 md:space-y-8">
           
           {/* SECTION 2 — CREATINE COMMAND */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 md:gap-10">
              <div className="flex items-center gap-6 md:gap-8 w-full md:w-auto">
                 <div className="w-16 h-16 md:w-20 md:h-20 flex-shrink-0 rounded-3xl bg-forest-green/10 flex items-center justify-center border border-forest-green/20">
                    <Beaker className="w-8 h-8 md:w-10 md:h-10 text-forest-green" />
                 </div>
                 <div className="flex-1">
                    <h3 className="text-2xl md:text-3xl font-bold">Creatine</h3>
                    <div className="flex flex-wrap items-center gap-2 md:gap-4 mt-2">
                       {data.creatine.isLogged ? (
                          <div className="flex items-center gap-2 text-forest-green text-[10px] font-black uppercase tracking-widest">
                             <Check className="w-4 h-4" /> Logged today
                          </div>
                       ) : (
                          <div className="text-white/20 text-[10px] font-black uppercase tracking-widest italic">Not logged today</div>
                       )}
                       <div className="hidden md:block h-4 w-px bg-white/5" />
                       <div className="text-white/40 text-[10px] font-black uppercase tracking-widest">{data.creatine.streak} Day Streak</div>
                    </div>
                 </div>
              </div>

              <Button 
                onClick={handleLogCreatine}
                disabled={data.creatine.isLogged || isPending}
                className={cn(
                  "w-full md:w-auto h-14 md:h-16 px-6 md:px-10 rounded-2xl text-[10px] font-black uppercase tracking-[0.3em] transition-all",
                  data.creatine.isLogged 
                    ? "bg-forest-green/20 text-forest-green border border-forest-green/30 cursor-default" 
                    : "bg-forest-green hover:bg-emerald-green text-white premium-shadow md:hover:scale-105 active:scale-95"
                )}
              >
                 {data.creatine.isLogged ? "✓ CREATINE LOGGED" : "Log 5g Monohydrate"}
              </Button>
           </div>

           {/* SECTION 3 — PROTEIN COMMAND */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 space-y-8 md:space-y-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div className="flex items-center gap-4 md:gap-6">
                    <div className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0 rounded-2xl bg-orange-500/10 flex items-center justify-center border border-orange-500/20">
                       <Flame className="w-6 h-6 md:w-8 md:h-8 text-orange-500" />
                    </div>
                    <div>
                       <h3 className="text-xl md:text-2xl font-bold">Protein Intake</h3>
                       <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mt-1">Target: {data.protein.goal}g (BW × {data.user?.protein_multiplier || 1.8}g)</p>
                    </div>
                 </div>
                 <div className="text-left md:text-right">
                    <div className="text-3xl md:text-4xl font-black tabular-nums">{data.protein.current} <span className="text-lg md:text-2xl text-white/40">/ {data.protein.goal}g</span></div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-orange-500 mt-1">{data.protein.percentage}% Complete</div>
                 </div>
              </div>

              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, data.protein.percentage)}%` }}
                    className="h-full bg-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.4)]"
                 />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                 <QuickLogButton label="+25g Shake" onClick={() => handleLogProtein(25)} />
                 <QuickLogButton label="+30g Whey" onClick={() => handleLogProtein(30)} />
                 <QuickLogButton label="+50g Meal" onClick={() => handleLogProtein(50)} />
                 <button 
                    onClick={() => setShowCustomProtein(!showCustomProtein)}
                    className="min-h-[56px] rounded-2xl border border-dashed border-white/10 bg-white/[0.01] hover:bg-white/5 text-[10px] font-black uppercase tracking-widest transition-all active:bg-white/10"
                 >
                    {showCustomProtein ? "Cancel" : "Custom"}
                 </button>
              </div>

              <AnimatePresence>
                 {showCustomProtein && (
                   <motion.div 
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="flex flex-col md:flex-row gap-4 pt-4 border-t border-white/5"
                   >
                      <input 
                        type="number" 
                        value={customProtein}
                        onChange={(e) => setCustomProtein(e.target.value)}
                        placeholder="Grams..."
                        className="flex-1 bg-black border border-white/10 rounded-xl px-6 h-14 text-sm font-bold focus:border-orange-500 outline-none transition-colors"
                      />
                      <Button 
                        onClick={() => handleLogProtein(parseInt(customProtein))}
                        disabled={!customProtein || isPending}
                        className="bg-orange-500 text-white font-bold h-14 px-8 rounded-xl w-full md:w-auto"
                      >
                         Add Protein
                      </Button>
                   </motion.div>
                 )}
              </AnimatePresence>
           </div>

           {/* SECTION 4 — HYDRATION COMMAND */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 space-y-8 md:space-y-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                 <div className="flex items-center gap-4 md:gap-6">
                    <div className="w-12 h-12 md:w-16 md:h-16 flex-shrink-0 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                       <Droplets className="w-6 h-6 md:w-8 md:h-8 text-blue-500" />
                    </div>
                    <div>
                       <h3 className="text-xl md:text-2xl font-bold">Hydration</h3>
                       <p className="text-[10px] font-black uppercase tracking-widest text-white/20 mt-1">Goal: {(data.hydration.goal / 1000).toFixed(1)}L (Profile Optimized)</p>
                    </div>
                 </div>
                 <div className="text-left md:text-right">
                    <div className="text-3xl md:text-4xl font-black tabular-nums">{(data.hydration.current / 1000).toFixed(1)} <span className="text-lg md:text-2xl text-white/40">/ {(data.hydration.goal / 1000).toFixed(1)}L</span></div>
                    <div className="text-[10px] font-black uppercase tracking-widest text-blue-500 mt-1">{data.hydration.percentage}% Complete</div>
                 </div>
              </div>

              <div className="h-3 w-full bg-white/5 rounded-full overflow-hidden border border-white/5">
                 <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${Math.min(100, data.hydration.percentage)}%` }}
                    className="h-full bg-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.4)]"
                 />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
                 <QuickLogButton label="+250ml" color="blue" onClick={() => handleLogHydration(250)} />
                 <QuickLogButton label="+500ml" color="blue" onClick={() => handleLogHydration(500)} />
                 <QuickLogButton label="+750ml" color="blue" onClick={() => handleLogHydration(750)} />
                 <QuickLogButton label="+1000ml" color="blue" onClick={() => handleLogHydration(1000)} />
              </div>
           </div>

           {/* SECTION 6 — WEEKLY ANALYTICS SECTION */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 space-y-6 md:space-y-10">
              <div className="flex items-center gap-4">
                 <TrendingUp className="w-5 h-5 text-forest-green" />
                 <h3 className="text-lg md:text-xl font-bold uppercase tracking-widest">Weekly Progress</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
                 <AnalyticsMetric 
                    label="Creatine Intake" 
                    value={`${data.creatine.streak} / 30`} 
                    subLabel="Current Streak"
                 />
                 <AnalyticsMetric 
                    label="Protein Intake" 
                    value={`${data.protein.current}g`} 
                    subLabel="Daily Intake"
                 />
                 <AnalyticsMetric 
                    label="Hydration" 
                    value={`${(data.hydration.current / 1000).toFixed(1)}L`} 
                    subLabel="Daily Intake"
                 />
              </div>
           </div>

        </div>

        {/* RIGHT COLUMN: ANALYTICS & AI */}
        <div className="lg:col-span-4 space-y-6 md:space-y-8">
           
           {/* RECOVERY SUPPORT SCORE */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 space-y-8">
              <div className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">Recovery Score</div>
              <div className="flex flex-col items-center justify-center py-4 md:py-6">
                 <div className="relative">
                    <svg className="w-40 h-40 md:w-48 md:h-48 -rotate-90">
                       <circle cx="50%" cy="50%" r="40%" className="stroke-white/5 fill-none stroke-[4]" />
                       <motion.circle 
                          cx="50%" cy="50%" r="40%" 
                          className="stroke-forest-green fill-none stroke-[8]" 
                          style={{ strokeDasharray: "251.2%" }}
                          animate={{ strokeDashoffset: `${251.2 - (251.2 * (data.status.score / 100))}%` }}
                          transition={{ duration: 1.5, ease: 'easeOut' }}
                       />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                       <span className="text-4xl md:text-5xl font-black">{data.status.score}%</span>
                       <span className={cn("text-[8px] md:text-[10px] font-black uppercase tracking-widest mt-1 md:mt-2", getScoreColor(data.status.score))}>
                          {getScoreLabel(data.status.score)}
                       </span>
                    </div>
                 </div>
              </div>
              <div className="space-y-4 pt-4 md:pt-6 border-t border-white/5">
                 <ScoreFactor label="Protein" weight="40%" progress={data.protein.percentage} />
                 <ScoreFactor label="Hydration" weight="40%" progress={data.hydration.percentage} />
                 <ScoreFactor label="Creatine" weight="20%" progress={data.creatine.isLogged ? 100 : 0} />
              </div>
           </div>

           {/* AI RECOVERY COACH */}
           <div className="glass p-6 md:p-10 rounded-[2.5rem] border-white/5 bg-forest-green/[0.02] space-y-6 md:space-y-8">
              <div className="flex items-center justify-between">
                 <div className="flex items-center gap-3">
                    <Brain className="w-4 h-4 md:w-5 md:h-5 text-forest-green" />
                    <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/60">AI Coaching</span>
                 </div>
                 {!data.insight && (
                    <button 
                       onClick={handleGenerateInsight}
                       disabled={isGeneratingAI}
                       className="text-[8px] font-black uppercase tracking-widest text-forest-green hover:text-emerald-green transition-colors disabled:opacity-50"
                    >
                       {isGeneratingAI ? "Processing..." : "Get Insights"}
                    </button>
                 )}
              </div>
              <div className="relative">
                 <div className="absolute -left-4 md:-left-6 top-0 bottom-0 w-1 bg-forest-green/20" />
                 <p className="text-xs md:text-sm font-medium leading-relaxed italic text-white/80 pl-2">
                    {data.insight || "Collecting more data to provide your next recovery intelligence update. Click get insights to analyze today's workout recovery."}
                 </p>
              </div>
              <div className="flex items-center gap-2 text-[8px] font-black uppercase tracking-widest text-white/20">
                 <AlertCircle className="w-3 h-3 flex-shrink-0" /> Updated daily based on workout intensity
              </div>
           </div>
        </div>
      </div>
    </div>
  )
}

function ProtocolMetric({ label, value, subValue, status, icon }: any) {
  return (
    <div className="space-y-2 md:space-y-4">
       <div className="flex items-center gap-2 md:gap-3 text-white/20">
          {icon}
          <span className="text-[8px] font-black uppercase tracking-widest">{label}</span>
       </div>
       <div>
          <div className={cn("text-2xl md:text-3xl font-black tracking-tight", status === 'success' ? "text-white" : "text-white/40")}>{value}</div>
          <div className="text-[8px] md:text-[10px] font-bold text-white/20 uppercase tracking-widest mt-0.5 md:mt-1">{subValue}</div>
       </div>
    </div>
  )
}

function QuickLogButton({ label, onClick, color = "emerald" }: { label: string, onClick: () => void, color?: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "min-h-[56px] rounded-2xl border border-white/5 bg-white/[0.02] text-[10px] font-black uppercase tracking-widest transition-all active:scale-95",
        color === "emerald" ? "hover:bg-forest-green/10 hover:border-forest-green/30 hover:text-forest-green active:bg-forest-green/20" : "hover:bg-blue-500/10 hover:border-blue-500/30 hover:text-blue-500 active:bg-blue-500/20"
      )}
    >
       {label}
    </button>
  )
}

function ScoreFactor({ label, weight, progress }: any) {
  return (
    <div className="flex items-center justify-between">
       <div className="flex flex-col">
          <span className="text-[10px] font-black text-white/60 uppercase">{label}</span>
          <span className="text-[8px] font-bold text-white/20 uppercase">Weight: {weight}</span>
       </div>
       <div className="text-sm font-black tabular-nums">{Math.min(100, progress)}%</div>
    </div>
  )
}

function AnalyticsMetric({ label, value, subLabel }: any) {
  return (
    <div className="bg-white/[0.02] border border-white/5 p-6 rounded-3xl">
       <div className="text-[8px] font-black uppercase tracking-widest text-white/20 mb-3">{label}</div>
       <div className="text-3xl font-black">{value}</div>
       <div className="text-[10px] font-bold text-white/40 uppercase tracking-tight mt-1">{subLabel}</div>
    </div>
  )
}
