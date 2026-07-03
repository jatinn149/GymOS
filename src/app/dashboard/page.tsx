import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { OnboardingFlow } from '@/components/dashboard/OnboardingFlow'
import { MissionControl } from '@/components/dashboard/MissionControl'
import { WorkoutService } from '@/services/workout-service'
import { RecoveryService } from '@/services/recovery-service'
import { PRService } from '@/services/pr-service'

export default async function DashboardPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()

  // Fetch full user profile
  const { data: dbProfile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const userProfile = {
    ...dbProfile,
    avatar_url: dbProfile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture
  }

  if (!userProfile?.onboarding_completed) {
    return <OnboardingFlow user={user} />
  }

  // Check if they have workouts. If not, and split != 'Custom', trigger auto-assignment.
  const { data: existingWorkouts } = await supabase
    .from('workouts')
    .select('id')
    .eq('user_id', user.id)
    .limit(1)

  if ((!existingWorkouts || existingWorkouts.length === 0) && userProfile.preferred_split && userProfile.preferred_split !== 'Custom') {
    console.log(`[Dashboard] No workouts found for user ${user.id} and split ${userProfile.preferred_split}. Auto-assigning template...`)
    try {
      await WorkoutService.assignDefaultTemplate(
        supabase,
        user.id,
        userProfile.experience_level,
        userProfile.preferred_split
      )
    } catch (err) {
      console.error('[Dashboard] Critical failure during workout template assignment:', err)
    }
  }

  // Fetch All Real Data Metrics in Parallel using user-scoped client
  const [
    streak,
    consistency7D,
    consistency30D,
    consistency90D,
    recentPRs,
    hydration,
    proteinToday,
    creatineLogged,
    nextWorkout,
    nextPR,
    readiness,
    { data: aiInsights },
    heatmap,
    weeklyVolume,
    volumeTargets
  ] = await Promise.all([
    WorkoutService.getWorkoutStreak(supabase, user.id),
    WorkoutService.getConsistencyScore(supabase, user.id, 7),
    WorkoutService.getConsistencyScore(supabase, user.id, 30),
    WorkoutService.getConsistencyScore(supabase, user.id, 90),
    WorkoutService.getRecentPRs(supabase, user.id),
    RecoveryService.getHydrationToday(supabase, user.id),
    RecoveryService.getProteinToday(supabase, user.id),
    WorkoutService.getSupplementLoggedToday(supabase, user.id, 'creatine'),
    WorkoutService.getNextWorkout(supabase, user.id, userProfile.preferred_split),
    PRService.getNextPRTarget(supabase, user.id),
    RecoveryService.getReadinessScore(supabase, user.id),
    supabase
      .from('ai_recommendations')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
    RecoveryService.getMuscleRecovery(supabase, user.id),
    WorkoutService.getWeeklyMuscleVolume(supabase, user.id),
    WorkoutService.getWeeklyVolumeTargets(supabase, user.id)
  ])

  // Calculate Goals using RecoveryService
  const weight = userProfile.current_weight || 80
  const proteinGoal = RecoveryService.calculateProteinGoal(weight, userProfile.protein_multiplier || 1.8)
  const hydrationGoal = RecoveryService.calculateHydrationGoal(
    weight, 
    userProfile.hydration_multiplier || 35,
    'medium',
    userProfile.ai_aggressiveness || 'balanced',
    userProfile.hydration_target
  )

  const dashboardData = {
    streak,
    consistency: {
      d7: consistency7D,
      d30: consistency30D,
      d90: consistency90D
    },
    recentPRs,
    hydration: {
      current: hydration,
      goal: hydrationGoal
    },
    protein: {
      current: proteinToday,
      goal: proteinGoal
    },
    creatineLogged,
    prTarget: nextPR,
    nextWorkout,
    readiness,
    aiInsight: aiInsights?.recommendation_json || null,
    hasWorkouts: !!existingWorkouts && existingWorkouts.length > 0,
    heatmap,
    weeklyVolume,
    volumeTargets,
    bodyweight: userProfile.current_weight || 0
  }

  return (
    <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-[1600px] mx-auto min-h-screen">
      <MissionControl 
        userProfile={userProfile} 
        data={dashboardData}
      />
    </div>
  )
}
