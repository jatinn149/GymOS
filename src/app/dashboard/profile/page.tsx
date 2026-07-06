import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { ProfileService } from '@/services/profile-service'
import { ProfileView } from '@/components/dashboard/profile/ProfileView'
import { ShieldCheck } from 'lucide-react'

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
    <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-[1400px] mx-auto min-h-screen flex flex-col gap-6 pb-24">
       <header className="flex justify-between items-center border-b border-white/5 pb-4 shrink-0">
          <div className="flex items-center gap-4">
             <div className="w-10 h-10 rounded-xl bg-forest-green flex items-center justify-center text-white shadow-[0_0_20px_rgba(34,197,94,0.3)]">
                <ShieldCheck className="w-6 h-6" />
             </div>
             <div>
                <h1 className="text-3xl md:text-4xl font-heading font-black tracking-tighter uppercase leading-none text-white">
                   Athlete Command Center
                </h1>
                <div className="text-[10px] md:text-xs font-bold text-white/40 uppercase tracking-[0.4em] mt-1.5">GymOS Profile Telemetry</div>
             </div>
          </div>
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
