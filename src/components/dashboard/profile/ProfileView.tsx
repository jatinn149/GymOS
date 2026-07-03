'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, 
  Activity, 
  Target, 
  Zap, 
  Scale, 
  Flame, 
  ShieldCheck, 
  Calendar, 
  TrendingUp, 
  Clock, 
  Settings, 
  LogOut,
  Brain,
  Droplets,
  Dumbbell,
  Check,
  ChevronRight,
  User,
  Heart,
  Layers
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase'
import { updateAIAggressiveness } from '@/app/dashboard/profile/actions'

interface ProfileProps {
  profile: any
  stats: any
  physique: any
  recovery: any
  achievements: any[]
}

export function ProfileView({ profile, stats, physique, recovery, achievements }: ProfileProps) {
  const router = useRouter()
  const [activeAI, setActiveAI] = useState(profile.ai_aggressiveness || 'balanced')
  const [isPending, startTransition] = useTransition()

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/login')
  }

  const handleAIUpdate = async (mode: string) => {
    setActiveAI(mode)
    startTransition(async () => {
      await updateAIAggressiveness(mode)
    })
  }

  const memberSince = new Date(profile.created_at).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })

  const GOAL_DISPLAY_MAP: Record<string, string> = {
    hypertrophy: 'Muscle Gain',
    endurance: 'Fat Loss',
    strength: 'Strength',
    maintenance: 'Maintenance'
  }

  const LEVEL_DISPLAY_MAP: Record<string, string> = {
    beginner: 'Beginner',
    intermediate: 'Intermediate',
    advanced: 'Advanced',
    elite: 'Elite'
  }

  const displayLevel = LEVEL_DISPLAY_MAP[profile.experience_level?.toLowerCase()] || profile.experience_level || 'Intermediate'
  const displayGoal = GOAL_DISPLAY_MAP[profile.goal?.toLowerCase()] || profile.goal || 'Muscle Gain'

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
       
       {/* PROFILE HEADER & ACCOUNT */}
       <div className="lg:col-span-4 space-y-8">
          <section className="glass-dark p-10 rounded-[3rem] border-white/5 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-[0.03]">
                <ShieldCheck className="w-48 h-48" />
             </div>
             
             <div className="relative z-10 flex flex-col items-center text-center">
                <div className="relative p-2 rounded-full border-2 border-forest-green shadow-[0_0_40px_rgba(34,197,94,0.2)] mb-8">
                   <div className="w-24 h-24 md:w-32 md:h-32 rounded-full overflow-hidden bg-matte-black border-4 border-matte-black shadow-2xl">
                      {profile.avatar_url ? (
                         <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                      ) : (
                         <div className="w-full h-full flex items-center justify-center text-5xl font-black text-forest-green uppercase bg-white/5">
                            {profile.name?.[0] || 'A'}
                         </div>
                      )}
                   </div>
                   <div className="absolute bottom-2 right-2 w-8 h-8 bg-forest-green rounded-full border-4 border-matte-black flex items-center justify-center shadow-lg">
                      <Zap className="w-4 h-4 text-white fill-white" />
                   </div>
                </div>

                <h2 className="text-3xl font-black text-white uppercase tracking-tighter">{profile.name}</h2>
                <p className="text-forest-green font-black uppercase tracking-[0.3em] text-[10px] mt-2 italic">{displayLevel} Athlete</p>
                <div className="mt-8 pt-8 border-t border-white/5 w-full space-y-4">
                   <HeaderStat label="Member Since" value={memberSince} icon={Calendar} />
                   <HeaderStat label="Current Goal" value={displayGoal} icon={Target} />
                   <HeaderStat label="Active Split" value={profile.preferred_split} icon={Layers} />
                   <HeaderStat label="AI Intensity" value={activeAI} icon={Brain} />
                </div>
             </div>
          </section>

          {/* ACCOUNT SETTINGS */}
          <section className="glass p-8 rounded-[2.5rem] border-white/5 space-y-6">
             <div className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40 mb-2">Account Management</div>
             <div className="space-y-4">
                <AccountAction icon={Settings} label="Edit OS Parameters" onClick={() => router.push('/dashboard/settings')} />
                <AccountAction icon={Target} label="Recalibrate Core Goal" onClick={() => router.push('/dashboard/settings')} />
                <AccountAction icon={LogOut} label="Emergency Disconnect" onClick={handleSignOut} danger />
             </div>
             <div className="pt-6 border-t border-white/5">
                <p className="text-[8px] font-bold text-white/10 uppercase text-center tracking-[0.4em]">Connected via Google Neural Link</p>
             </div>
          </section>
       </div>

       {/* CORE STATS GRID */}
       <div className="lg:col-span-8 space-y-8">
          
          {/* SECTION 1 — TRAINING STATS */}
          <section className="grid grid-cols-2 md:grid-cols-4 gap-4">
             <StatCard label="Total Sessions" value={stats.totalWorkouts} icon={Activity} />
             <StatCard label="Current Streak" value={`${stats.currentStreak}D`} icon={Flame} color="orange" />
             <StatCard label="Best PR Count" value={stats.totalPRs} icon={Trophy} color="emerald" />
             <StatCard label="Avg Duration" value={`${stats.avgDuration}m`} icon={Clock} />
             <StatCard label="Total Tonnage" value={`${(stats.totalVolume / 1000).toFixed(1)}T`} icon={TrendingUp} />
             <StatCard label="Fav Exercise" value={stats.favoriteExercise} icon={Target} small />
             <StatCard label="Primary Focus" value={stats.mostTrainedMuscle} icon={Dumbbell} />
             <StatCard label="Consistency" value="92%" icon={ShieldCheck} />
          </section>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
             {/* SECTION 2 — PHYSIQUE TRACKING */}
             <section className="glass p-8 md:p-10 rounded-[2.5rem] border-white/5 space-y-8 relative overflow-hidden">
                <div className="flex items-center justify-between">
                   <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center">
                         <Scale className="w-5 h-5 text-forest-green" />
                      </div>
                      <h3 className="text-xl font-bold uppercase tracking-widest">Physique Status</h3>
                   </div>
                   {!physique.hasData && <span className="text-[8px] font-black text-red-500 uppercase tracking-widest animate-pulse">Offline</span>}
                </div>

                {physique.hasData ? (
                   <div className="space-y-8">
                      <div className="grid grid-cols-2 gap-8">
                         <div className="space-y-1">
                            <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">Current Mass</div>
                            <div className="text-4xl font-black text-white tabular-nums">{physique.currentWeight}kg</div>
                         </div>
                         <div className="space-y-1">
                            <div className="text-[10px] font-black text-white/20 uppercase tracking-widest">Delta Change</div>
                            <div className={cn("text-2xl font-black tabular-nums", physique.weightChange > 0 ? "text-orange-500" : "text-forest-green")}>
                               {physique.weightChange > 0 ? '+' : ''}{physique.weightChange}kg
                            </div>
                         </div>
                      </div>
                      <div className="pt-6 border-t border-white/5 flex items-center justify-between">
                         <span className="text-[8px] font-black text-white/20 uppercase tracking-widest italic">Last Check-in: {new Date(physique.lastCheckIn).toLocaleDateString()}</span>
                         <div className="px-3 py-1 bg-white/5 rounded text-[8px] font-black uppercase">Trend: {physique.trend}</div>
                      </div>
                   </div>
                ) : (
                   <div className="py-8 text-center space-y-6">
                      <p className="text-white/20 text-xs font-bold uppercase tracking-widest leading-relaxed">Mass telemetry not initialized.<br/>Connect hardware or log manually.</p>
                      <Button onClick={() => router.push('/dashboard/supplements')} className="w-full bg-forest-green text-white font-black uppercase text-[10px] tracking-widest h-14 rounded-2xl">Log System Weight</Button>
                   </div>
                )}
             </section>

             {/* SECTION 3 — RECOVERY PROFILE */}
             <section className="glass p-8 md:p-10 rounded-[2.5rem] border-white/5 space-y-8">
                <div className="flex items-center gap-4">
                   <div className="w-10 h-10 rounded-xl bg-forest-green/10 flex items-center justify-center border border-forest-green/20">
                      <Zap className="w-5 h-5 text-forest-green" />
                   </div>
                   <h3 className="text-xl font-bold uppercase tracking-widest">Neural Recovery</h3>
                </div>

                <div className="space-y-6">
                   <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-white/40 uppercase">Global Score</span>
                      <span className="text-2xl font-black text-forest-green">{recovery.currentScore}%</span>
                   </div>
                   <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                      <motion.div initial={{ width: 0 }} animate={{ width: `${recovery.currentScore}%` }} className="h-full bg-forest-green shadow-[0_0_10px_rgba(34,197,94,0.5)]" />
                   </div>
                   
                   <div className="grid grid-cols-2 gap-4 pt-4">
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                         <div className="text-[7px] font-black text-white/20 uppercase tracking-widest">Most Fatigued</div>
                         <div className="text-[10px] font-bold text-red-500 uppercase truncate">{recovery.mostFatiguedMuscle}</div>
                      </div>
                      <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-1">
                         <div className="text-[7px] font-black text-white/20 uppercase tracking-widest">Optimized</div>
                         <div className="text-[10px] font-bold text-forest-green uppercase truncate">{recovery.mostRecoveredMuscle}</div>
                      </div>
                   </div>

                   <div className="space-y-4 pt-4">
                      <ComplianceBar label="Hydration Compliance" pct={recovery.hydrationCompliance} icon={Droplets} color="blue-500" />
                      <ComplianceBar label="Creatine Consistency" pct={recovery.creatineCompliance} icon={Activity} color="forest-green" />
                   </div>
                </div>
             </section>
          </div>

          {/* SECTION 4 — AI SETTINGS */}
          <section className="glass-dark p-10 rounded-[3rem] border-white/5 space-y-10 relative overflow-hidden">
             <div className="absolute top-0 right-0 p-8 opacity-[0.02]">
                <Brain className="w-48 h-48" />
             </div>
             
             <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter mb-2">AI Optimization Core</h3>
                <p className="text-white/40 text-[10px] font-bold uppercase tracking-widest">Adjust the aggressiveness of progressive overload intelligence.</p>
             </div>

             <div className="grid grid-cols-1 md:grid-cols-3 gap-4 relative z-10">
                <AIModeButton mode="conservative" current={activeAI} onClick={() => handleAIUpdate('conservative')} label="Maintenance" desc="Focus on form and safety." />
                <AIModeButton mode="balanced" current={activeAI} onClick={() => handleAIUpdate('balanced')} label="Standard" desc="Optimal performance curve." />
                <AIModeButton mode="aggressive" current={activeAI} onClick={() => handleAIUpdate('aggressive')} label="Neural Push" desc="Aggressive overload spikes." />
             </div>

             {isPending && (
                <div className="flex items-center gap-3 text-[10px] font-black text-forest-green uppercase tracking-[0.3em] animate-pulse">
                   <Zap className="w-3 h-3" /> System Synchronizing...
                </div>
             )}
          </section>

          {/* SECTION 6 — ACHIEVEMENTS */}
          <section className="space-y-8">
             <div className="flex items-center gap-4">
                <div className="h-px flex-1 bg-white/5" />
                <h3 className="text-[10px] font-black text-white/20 uppercase tracking-[0.4em]">Athlete Achievements</h3>
                <div className="h-px flex-1 bg-white/5" />
             </div>

             <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
                {achievements.map((ach) => (
                   <motion.div 
                     key={ach.id}
                     whileHover={{ y: -5 }}
                     className={cn(
                       "aspect-square rounded-3xl border flex flex-col items-center justify-center text-center p-4 transition-all group relative",
                       ach.unlocked ? "bg-forest-green/10 border-forest-green/30" : "bg-white/[0.01] border-white/5 opacity-40 grayscale"
                     )}
                   >
                      <span className="text-2xl mb-2 group-hover:scale-110 transition-transform">{ach.icon}</span>
                      <span className="text-[8px] font-black uppercase tracking-tighter leading-tight text-white">{ach.title}</span>
                      {ach.unlocked && (
                         <div className="absolute top-2 right-2">
                            <Check className="w-2.5 h-2.5 text-forest-green" />
                         </div>
                      )}
                      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-matte-black/90 rounded-3xl p-4">
                         <p className="text-[7px] font-bold text-white uppercase leading-relaxed">{ach.description}</p>
                      </div>
                   </motion.div>
                ))}
             </div>
          </section>
       </div>
    </div>
  )
}

function HeaderStat({ label, value, icon: Icon }: any) {
   return (
      <div className="flex items-center justify-between group/stat">
         <div className="flex items-center gap-3">
            <Icon className="w-3.5 h-3.5 text-white/20 group-hover/stat:text-forest-green transition-colors" />
            <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">{label}</span>
         </div>
         <span className="text-[11px] font-black text-white uppercase tracking-tight">{value}</span>
      </div>
   )
}

function AccountAction({ icon: Icon, label, onClick, danger }: any) {
   return (
      <button 
         onClick={onClick}
         className={cn(
            "w-full h-14 flex items-center justify-between px-6 rounded-2xl border transition-all active:scale-95 group",
            danger ? "border-red-500/10 bg-red-500/5 hover:bg-red-500/10 text-red-500" : "border-white/5 bg-white/[0.02] hover:bg-white/[0.05] text-white/80 hover:text-white"
         )}
      >
         <div className="flex items-center gap-4">
            <Icon className="w-5 h-5" />
            <span className="text-[10px] font-black uppercase tracking-widest">{label}</span>
         </div>
         <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
      </button>
   )
}

function StatCard({ label, value, icon: Icon, color = 'white', small }: any) {
   return (
      <div className="glass p-5 md:p-6 rounded-[2rem] border-white/5 flex flex-col justify-between h-32 hover:border-white/20 transition-all cursor-default">
         <Icon className={cn("w-5 h-5", color === 'orange' ? 'text-orange-500' : color === 'emerald' ? 'text-forest-green' : 'text-white/20')} />
         <div>
            <div className={cn("font-black tracking-tighter leading-none uppercase truncate", small ? "text-sm" : "text-2xl")} title={value}>{value}</div>
            <div className="text-[8px] font-black text-white/20 uppercase tracking-[0.2em] mt-1 truncate" title={label}>{label}</div>
         </div>
      </div>
   )
}

function AIModeButton({ mode, current, onClick, label, desc }: any) {
   const active = mode === current
   return (
      <button 
         onClick={onClick}
         className={cn(
            "p-6 rounded-3xl border transition-all text-left space-y-2 group",
            active ? "bg-forest-green border-forest-green text-white shadow-lg" : "bg-white/[0.02] border-white/5 text-white/40 hover:border-white/20 hover:text-white"
         )}
      >
         <div className="flex items-center justify-between">
            <span className="text-xs font-black uppercase tracking-widest">{label}</span>
            {active && <Check className="w-4 h-4" />}
         </div>
         <p className={cn("text-[8px] font-medium uppercase leading-relaxed", active ? "text-white/80" : "text-white/20 group-hover:text-white/40")}>{desc}</p>
      </button>
   )
}

function ComplianceBar({ label, pct, icon: Icon, color }: any) {
   return (
      <div className="space-y-2">
         <div className="flex justify-between items-center text-[8px] font-black uppercase tracking-widest">
            <div className="flex items-center gap-2 text-white/40">
               <Icon className={cn("w-3 h-3", `text-${color}`)} />
               {label}
            </div>
            <span className={cn(pct > 80 ? "text-forest-green" : "text-white/20")}>{pct}% Compliance</span>
         </div>
         <div className="h-1 w-full bg-white/5 rounded-full overflow-hidden">
            <div className={cn("h-full transition-all", pct > 80 ? "bg-forest-green" : "bg-white/20")} style={{ width: `${pct}%` }} />
         </div>
      </div>
   )
}

