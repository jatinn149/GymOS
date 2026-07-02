import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { ProfileService } from '@/services/profile-service'
import { ProfileView } from '@/components/dashboard/profile/ProfileView'

export default async function ProfilePage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()

  // Fetch all athlete data in parallel
  const [
    { data: profile },
    athleteStats,
    physiqueStats,
    recoveryProfile
  ] = await Promise.all([
    supabase.from('users').select('*').eq('id', user.id).single(),
    ProfileService.getAthleteStats(supabase, user.id),
    ProfileService.getPhysiqueStats(supabase, user.id),
    ProfileService.getRecoveryProfile(supabase, user.id)
  ])

  const achievements = await ProfileService.getAchievements(supabase, user.id, athleteStats)

  // Use avatar from metadata if not in profile
  const finalProfile = {
    ...profile,
    avatar_url: profile?.avatar_url || user.user_metadata?.avatar_url || user.user_metadata?.picture,
    email: user.email,
    created_at: user.created_at,
    last_login: user.last_sign_in_at
  }

  return (
    <div className="p-4 md:p-8 max-w-7xl mx-auto space-y-12 pb-32">
       <header>
          <div className="text-[10px] font-black text-forest-green tracking-[0.5em] uppercase mb-4 flex items-center gap-4">
             <div className="w-2 h-2 rounded-full bg-forest-green animate-pulse" />
             Athlete Command Center
          </div>
          <h1 className="text-4xl md:text-7xl font-heading font-black tracking-tighter text-white uppercase leading-[0.8]">
             Athlete <br/><span className="text-white/20">Profile</span>
          </h1>
       </header>

       <ProfileView 
         profile={finalProfile}
         stats={athleteStats}
         physique={physiqueStats}
         recovery={recoveryProfile}
         achievements={achievements}
       />
    </div>
  )
}
