import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { OnboardingFlow } from '@/components/dashboard/OnboardingFlow'
import { MissionControl } from '@/components/dashboard/MissionControl'
import { WorkoutService } from '@/services/workout-service'
import { RecoveryService } from '@/services/recovery-service'
import { PRService } from '@/services/pr-service'
import { seedExercises } from '@/app/dashboard/workouts/seed-action'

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

  const autoLevels = ['beginner', 'intermediate', 'advanced']
  if ((!existingWorkouts || existingWorkouts.length === 0) && 
      userProfile.experience_level && 
      autoLevels.includes(userProfile.experience_level) && 
      userProfile.preferred_split && 
      userProfile.preferred_split !== 'Custom') {
    console.log(`[Dashboard] No workouts found for user ${user.id} and split ${userProfile.preferred_split}. Auto-assigning template...`)
    try {
      await seedExercises()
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

  // Get tracking preferences
  const trackingPrefs = (userProfile?.tracking_preferences as any) || {
    protein: false,
    hydration: false,
    supplements: false,
    selected_supplements: []
  }

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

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
    volumeTargets,
    loggedSupplementsData
  ] = await Promise.all([
    WorkoutService.getWorkoutStreak(supabase, user.id),
    WorkoutService.getConsistencyScore(supabase, user.id, 7),
    WorkoutService.getConsistencyScore(supabase, user.id, 30),
    WorkoutService.getConsistencyScore(supabase, user.id, 90),
    WorkoutService.getRecentPRs(supabase, user.id),
    
    // Hydration Today (Conditional)
    trackingPrefs.hydration
      ? RecoveryService.getHydrationToday(supabase, user.id)
      : Promise.resolve(0),
      
    // Protein Today (Conditional)
    trackingPrefs.protein
      ? RecoveryService.getProteinToday(supabase, user.id)
      : Promise.resolve(0),
      
    // Creatine Logged (Conditional)
    (trackingPrefs.supplements && trackingPrefs.selected_supplements.map((s: string) => s.toLowerCase()).includes('creatine'))
      ? WorkoutService.getSupplementLoggedToday(supabase, user.id, 'creatine')
      : Promise.resolve(false),
      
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
    WorkoutService.getWeeklyVolumeTargets(supabase, user.id),
    
    // Today's supplement logs (Conditional)
    trackingPrefs.supplements
      ? supabase
          .from('supplement_logs')
          .select('type')
          .eq('user_id', user.id)
          .gte('logged_at', todayStart.toISOString())
      : Promise.resolve({ data: [] })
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

  const loggedSupplementsToday = loggedSupplementsData?.data ? loggedSupplementsData.data.map((s: any) => s.type) : []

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
    bodyweight: userProfile.current_weight || 0,
    loggedSupplementsToday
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
