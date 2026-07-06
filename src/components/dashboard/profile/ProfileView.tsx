'use client'

import { useState, useTransition } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  Trophy, 
  Activity, 
  Target, 
  Zap, 
  Flame, 
  ShieldCheck, 
  Calendar, 
  TrendingUp, 
  Clock, 
  Settings, 
  LogOut,
  Brain,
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
    <div className="space-y-8 w-full">

      {/* ═══════ ROW 1: ATHLETE IDENTITY + KEY STATS ═══════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* ATHLETE IDENTITY CARD */}
        <section className="lg:col-span-4 hud-border glass-dark p-8 rounded-3xl overflow-hidden relative">
          <div className="absolute top-0 right-0 p-4 opacity-[0.015] pointer-events-none">
            <ShieldCheck className="w-56 h-56" />
          </div>

          <div className="relative z-10 flex flex-col items-center text-center">
            {/* Avatar */}
            <div className="relative p-1.5 rounded-full border-2 border-forest-green shadow-[0_0_30px_rgba(34,197,94,0.25)] mb-5">
              <div className="w-24 h-24 md:w-28 md:h-28 rounded-full overflow-hidden bg-matte-black border-4 border-matte-black shadow-2xl">
                {profile.avatar_url ? (
                  <img src={profile.avatar_url} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-4xl font-black text-forest-green uppercase bg-white/5">
                    {profile.name?.[0] || 'A'}
                  </div>
                )}
              </div>
              <div className="absolute bottom-1 right-1 w-7 h-7 bg-forest-green rounded-full border-2 border-matte-black flex items-center justify-center shadow-lg">
                <Zap className="w-4 h-4 text-white fill-white" />
              </div>
            </div>

            {/* Name & Level */}
            <h2 className="text-2xl md:text-3xl font-black text-white uppercase tracking-tight">{profile.name}</h2>
            <span className="text-forest-green font-black uppercase tracking-[0.25em] text-[11px] mt-2 px-4 py-1.5 bg-forest-green/10 rounded-full border border-forest-green/20 italic">
              {displayLevel} Athlete
            </span>

            {/* Profile Details */}
            <div className="mt-6 pt-5 border-t border-white/5 w-full space-y-3.5">
              <ProfileDetail icon={Calendar} label="Member Since" value={memberSince} />
              <ProfileDetail icon={Target} label="Current Goal" value={displayGoal} />
              <ProfileDetail icon={Layers} label="Active Split" value={profile.preferred_split} />
              <ProfileDetail icon={Brain} label="AI Mode" value={activeAI} />
            </div>
          </div>
        </section>

        {/* KEY PERFORMANCE STATS — 6 prominent cards */}
        <div className="lg:col-span-8 space-y-4">
          <h3 className="text-[11px] font-black tracking-[0.3em] text-white/30 uppercase ml-1">Performance Overview</h3>

          {/* Primary Stats — large, dominant */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <StatCard
              icon={Activity} label="Total Sessions" 
              value={stats.totalWorkouts} 
              accent="default"
            />
            <StatCard
              icon={Flame} label="Current Streak" 
              value={`${stats.currentStreak}D`} 
              accent="orange"
            />
            <StatCard
              icon={Trophy} label="Personal Records" 
              value={stats.totalPRs} 
              accent="green"
            />
          </div>

          {/* Secondary Stats — still prominent but visually lighter */}
          <div className="grid grid-cols-3 gap-4">
            <StatCardCompact icon={TrendingUp} label="Total Tonnage" value={`${(stats.totalVolume / 1000).toFixed(1)}T`} />
            <StatCardCompact icon={Clock} label="Avg Duration" value={`${stats.avgDuration}m`} />
            <StatCardCompact icon={ShieldCheck} label="Consistency" value={`${stats.consistency}%`} />
          </div>

          {/* Tertiary Info — inline row */}
          <div className="grid grid-cols-2 gap-4">
            <div className="glass rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-forest-green" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[11px] font-bold text-white/35 uppercase tracking-widest">Most Improved Lift</div>
                {stats.mostImprovedLift ? (
                  <div className="flex items-baseline justify-between gap-2 mt-0.5 min-w-0">
                    <div className="text-sm font-black text-white uppercase tracking-tight truncate flex-1" title={stats.mostImprovedLift.name}>
                      {stats.mostImprovedLift.name}
                    </div>
                    <div className="text-xs font-black text-forest-green shrink-0">
                      +{stats.mostImprovedLift.improvement}kg
                    </div>
                  </div>
                ) : (
                  <div className="text-[9px] font-bold text-white/20 uppercase tracking-tight leading-none mt-1.5">
                    No improvement data yet
                  </div>
                )}
              </div>
            </div>
            <div className="glass rounded-2xl p-5 flex items-center gap-4">
              <div className="w-10 h-10 shrink-0 rounded-xl bg-white/5 border border-white/5 flex items-center justify-center">
                <Dumbbell className="w-5 h-5 text-white/30" />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-white/30 uppercase tracking-widest">Primary Focus</div>
                <div className="text-base font-black text-white uppercase tracking-tight truncate mt-0.5">{stats.mostTrainedMuscle}</div>
              </div>
            </div>
          </div>
        </div>
      </div>


      {/* ═══════ ROW 3: AI ENGINE + ACHIEVEMENTS (side-by-side) ═══════ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">

        {/* AI OPTIMIZATION CORE */}
        <section className="lg:col-span-5 hud-border glass-dark p-6 md:p-8 rounded-3xl relative overflow-hidden flex flex-col gap-5">
          <div className="absolute top-0 right-0 p-4 opacity-[0.015] pointer-events-none">
            <Brain className="w-40 h-40" />
          </div>
          
          <div className="relative z-10">
            <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-white/40">AI Overload Engine</h3>
            <p className="text-white/20 text-xs font-medium mt-1.5 leading-relaxed">
              Calibrate progressive overload aggressiveness for your training cycle.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-3 relative z-10">
            <AIModeButton mode="conservative" current={activeAI} onClick={() => handleAIUpdate('conservative')} label="Safety" desc="Form-focused maintenance" />
            <AIModeButton mode="balanced" current={activeAI} onClick={() => handleAIUpdate('balanced')} label="Standard" desc="Adaptive optimal curve" />
            <AIModeButton mode="aggressive" current={activeAI} onClick={() => handleAIUpdate('aggressive')} label="Neural" desc="Aggressive overload push" />
          </div>

          {isPending && (
            <div className="flex items-center gap-2.5 text-[10px] font-black text-forest-green uppercase tracking-widest animate-pulse relative z-10">
              <Zap className="w-3.5 h-3.5" /> Synchronizing Overload Engine...
            </div>
          )}
        </section>

        {/* ACHIEVEMENTS */}
        <section className="lg:col-span-7 hud-border glass-dark p-6 md:p-8 rounded-3xl flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-forest-green" />
            <h3 className="text-[11px] font-black uppercase tracking-[0.3em] text-white/40">Achievements Unlocked</h3>
            <span className="text-[11px] font-black text-forest-green ml-auto">
              {achievements.filter(a => a.unlocked).length}/{achievements.length}
            </span>
          </div>
          
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3">
            {achievements.map((ach) => (
              <motion.div 
                key={ach.id}
                whileHover={{ y: -3, scale: 1.03 }}
                className={cn(
                  "aspect-square rounded-2xl border flex flex-col items-center justify-center text-center p-2.5 transition-all group relative cursor-default",
                  ach.unlocked 
                    ? "bg-forest-green/10 border-forest-green/30 hover:border-forest-green/50" 
                    : "bg-white/[0.01] border-white/5 opacity-30 grayscale"
                )}
              >
                <span className="text-2xl md:text-3xl mb-1.5 group-hover:scale-110 transition-transform">{ach.icon}</span>
                <span className="text-[9px] font-black uppercase tracking-tight leading-tight text-white/80 line-clamp-2">{ach.title}</span>
                
                {/* Hover tooltip */}
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-matte-black/95 rounded-2xl p-3 z-10 pointer-events-none border border-white/10">
                  <div className="text-center">
                    <span className="text-2xl block mb-1.5">{ach.icon}</span>
                    <p className="text-[10px] font-black text-white uppercase">{ach.title}</p>
                    <p className="text-[9px] font-medium text-white/40 mt-1 leading-relaxed">{ach.description}</p>
                  </div>
                </div>
                
                {ach.unlocked && (
                  <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-forest-green/20 flex items-center justify-center border border-forest-green/40">
                    <Check className="w-2.5 h-2.5 text-forest-green" />
                  </div>
                )}
              </motion.div>
            ))}
          </div>
        </section>
      </div>

      {/* ═══════ ROW 4: ACCOUNT MANAGEMENT ═══════ */}
      <section className="glass rounded-3xl p-6 md:p-8 space-y-5">
        <div className="text-[11px] font-black uppercase tracking-[0.3em] text-white/30">Account Management</div>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <AccountAction icon={Settings} label="Edit OS Parameters" onClick={() => router.push('/dashboard/settings')} />
          <AccountAction icon={Target} label="Recalibrate Goal" onClick={() => router.push('/dashboard/settings')} />
          <AccountAction icon={LogOut} label="Sign Out" onClick={handleSignOut} danger />
        </div>
        
        <div className="pt-4 border-t border-white/5 text-center">
          <p className="text-[10px] font-bold text-white/10 uppercase tracking-[0.4em]">Connected via Google Neural Link</p>
        </div>
      </section>
    </div>
  )
}


/* ─────────────────── SUB-COMPONENTS ─────────────────── */

function ProfileDetail({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="flex items-center justify-between group py-0.5">
      <div className="flex items-center gap-3">
        <Icon className="w-4 h-4 text-white/15 group-hover:text-forest-green/60 transition-colors" />
        <span className="text-[11px] font-bold text-white/35 uppercase tracking-widest">{label}</span>
      </div>
      <span className="text-xs font-black text-white uppercase tracking-tight">{value}</span>
    </div>
  )
}

function AccountAction({ icon: Icon, label, onClick, danger }: any) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "w-full h-14 flex items-center justify-between px-5 rounded-2xl border transition-all active:scale-[0.98] group",
        danger 
          ? "border-red-500/10 bg-red-500/5 hover:bg-red-500/10 text-red-500" 
          : "border-white/5 bg-white/[0.02] hover:bg-white/[0.05] text-white/70 hover:text-white"
      )}
    >
      <div className="flex items-center gap-4">
        <Icon className="w-4.5 h-4.5" />
        <span className="text-xs font-black uppercase tracking-wider">{label}</span>
      </div>
      <ChevronRight className="w-4 h-4 opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
    </button>
  )
}

function StatCard({ icon: Icon, label, value, accent }: { icon: any; label: string; value: string | number; accent: 'default' | 'orange' | 'green' }) {
  const accentColor = accent === 'orange' ? 'text-orange-500' : accent === 'green' ? 'text-forest-green' : 'text-white/20'
  return (
    <div className="hud-border glass-dark p-6 rounded-2xl flex flex-col justify-between h-36 hover:border-white/20 transition-all cursor-default overflow-hidden">
      <Icon className={cn("w-6 h-6", accentColor)} />
      <div>
        <div className="text-3xl md:text-4xl font-black text-white tracking-tighter leading-none uppercase truncate" title={String(value)}>
          {value}
        </div>
        <div className="text-[11px] font-bold text-white/25 uppercase tracking-widest mt-2 truncate" title={label}>
          {label}
        </div>
      </div>
    </div>
  )
}

function StatCardCompact({ icon: Icon, label, value }: { icon: any; label: string; value: string }) {
  return (
    <div className="glass rounded-2xl p-5 flex items-center gap-4 h-20 hover:border-white/20 transition-all cursor-default overflow-hidden">
      <Icon className="w-5 h-5 text-white/20 shrink-0" />
      <div className="min-w-0">
        <div className="text-xl font-black text-white tracking-tighter leading-none uppercase truncate" title={value}>
          {value}
        </div>
        <div className="text-[10px] font-bold text-white/25 uppercase tracking-widest mt-1 truncate" title={label}>
          {label}
        </div>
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
        "p-4 rounded-2xl border transition-all text-left space-y-1.5 group",
        active 
          ? "bg-forest-green border-forest-green text-white shadow-lg shadow-forest-green/20" 
          : "bg-white/[0.02] border-white/5 text-white/40 hover:border-white/20 hover:text-white"
      )}
    >
      <div className="flex items-center justify-between">
        <span className="text-xs font-black uppercase tracking-wider">{label}</span>
        {active && <Check className="w-4 h-4" />}
      </div>
      <p className={cn(
        "text-[10px] font-medium leading-relaxed",
        active ? "text-white/70" : "text-white/20 group-hover:text-white/40"
      )}>
        {desc}
      </p>
    </button>
  )
}

