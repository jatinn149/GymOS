import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { redirect } from 'next/navigation'
import { OnboardingFlow } from '@/components/dashboard/OnboardingFlow'
import { MissionControl } from '@/components/dashboard/MissionControl'
import { WorkoutService } from '@/services/workout-service'
import { RecoveryService } from '@/services/recovery-service'

export default async function DashboardPage() {
  const supabase = await createClient()
  const adminClient = await createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Fetch full user profile
  const { data: userProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  if (!userProfile?.onboarding_completed) {
    return <OnboardingFlow user={user} />
  }

  // Fetch All Real Data Metrics in Parallel
  const [
    streak,
    consistency7D,
    consistency30D,
    consistency90D,
    recentPRs,
    hydration,
    creatineLogged,
    bodyweight,
    nextWorkout,
    readiness,
    { data: aiInsights },
    heatmap
  ] = await Promise.all([
    WorkoutService.getWorkoutStreak(supabase, user.id),
    WorkoutService.getConsistencyScore(supabase, user.id, 7),
    WorkoutService.getConsistencyScore(supabase, user.id, 30),
    WorkoutService.getConsistencyScore(supabase, user.id, 90),
    WorkoutService.getRecentPRs(adminClient, user.id),
    WorkoutService.getHydrationToday(supabase, user.id),
    WorkoutService.getSupplementLoggedToday(supabase, user.id, 'creatine'),
    WorkoutService.getBodyweightTrend(supabase, user.id),
    WorkoutService.getNextWorkout(adminClient, user.id, userProfile.preferred_split),

    RecoveryService.getReadinessScore(supabase, user.id),
    adminClient
      .from('ai_recommendations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    RecoveryService.getMuscleRecovery(adminClient, user.id)
  ])

  // Check if they have logged any workouts
  const { count } = await supabase
    .from('workout_logs')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', user.id)

  const hasWorkouts = (count || 0) > 0

  const dashboardData = {
    streak,
    consistency: {
      d7: consistency7D,
      d30: consistency30D,
      d90: consistency90D
    },
    recentPRs,
    hydration,
    creatineLogged,
    bodyweight,
    nextWorkout,
    readiness,
    aiInsight: aiInsights?.recommendation_json || null,
    hasWorkouts,
    heatmap
  }

  return (
    <div className="p-8 pt-6 max-w-[1600px] mx-auto min-h-screen">
      <MissionControl 
        userProfile={userProfile} 
        data={dashboardData}
      />
    </div>
  )
}
