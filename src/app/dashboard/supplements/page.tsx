import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { RecoveryService } from '@/services/recovery-service'
import { RecoveryCommandCenter } from '@/components/dashboard/RecoveryCommandCenter'

export default async function SupplementsPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()

  // Fetch all necessary data for the Recovery Command Center
  const [
    profile,
    creatineLogged,
    creatineStreak,
    proteinToday,
    hydrationToday,
    latestInsight,
    readiness
  ] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    supabase.from('supplement_logs').select('id, logged_at, amount').eq('user_id', user.id).eq('type', 'creatine').gte('logged_at', new Date().toISOString().split('T')[0]).limit(1).maybeSingle(),
    RecoveryService.getCreatineStreak(supabase, user.id),
    RecoveryService.getProteinToday(supabase, user.id),
    RecoveryService.getHydrationToday(supabase, user.id),
    RecoveryService.getLatestRecoveryInsight(supabase, user.id),
    RecoveryService.getReadinessScore(supabase, user.id)
  ])

  const userProfile = profile.data
  
  // Calculate Targets
  const weight = userProfile?.current_weight || 80
  const proteinGoal = RecoveryService.calculateProteinGoal(weight, userProfile?.protein_multiplier || 1.8)
  const hydrationGoal = RecoveryService.calculateHydrationGoal(
    weight, 
    userProfile?.hydration_multiplier || 35,
    'medium', // Fallback training load
    userProfile?.ai_aggressiveness || 'balanced',
    userProfile?.hydration_target
  )

  const proteinPct = Math.round((proteinToday / proteinGoal) * 100)
  const hydrationPct = Math.round((hydrationToday / hydrationGoal) * 100)
  const recoveryScore = RecoveryService.calculateRecoveryAdherenceScore(proteinPct, hydrationPct, !!creatineLogged.data)

  return (
    <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-[1600px] mx-auto space-y-8 md:space-y-12 pb-32">
      <header>
        <h1 className="text-4xl md:text-6xl font-black tracking-tighter text-gradient leading-[0.9]">Recovery <br />Command</h1>
        <p className="text-white/40 mt-4 font-bold uppercase tracking-[0.3em] text-xs">Mission Control for Physical Restoration</p>
      </header>

      <RecoveryCommandCenter 
        initialData={{
          user: userProfile,
          creatine: {
            isLogged: !!creatineLogged.data,
            logTime: creatineLogged.data?.logged_at,
            amount: creatineLogged.data?.amount || 0,
            streak: creatineStreak
          },
          protein: {
            current: proteinToday,
            goal: proteinGoal,
            percentage: proteinPct
          },
          hydration: {
            current: hydrationToday,
            goal: hydrationGoal,
            percentage: hydrationPct
          },
          status: {
            score: recoveryScore,
            readiness: readiness.readiness_score
          },
          insight: latestInsight?.insight_text
        }}
      />
    </div>
  )
}
