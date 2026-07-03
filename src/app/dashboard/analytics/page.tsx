import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { AnalyticsService } from '@/services/analytics-service'
import { AnalyticsDashboardV3 } from '@/components/dashboard/analytics/AnalyticsDashboardV3'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()
  
  let analyticsData = null
  let fetchError = null
  try {
    analyticsData = await AnalyticsService.getAnalyticsV3Data(supabase, user.id)
  } catch (err: any) {
    console.error('[AnalyticsPage] Error loading performance analytics:', err)
    fetchError = err.message || 'Failed to retrieve performance analytics.'
  }

  if (fetchError) {
    return (
      <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto text-center space-y-4">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gradient">Performance Analytics</h2>
        <div className="py-20 glass rounded-[2.5rem] border-white/5 space-y-4">
          <p className="text-red-400 font-bold">Failed to Load Intelligence Feed</p>
          <p className="text-muted-foreground text-sm max-w-md mx-auto">{fetchError}</p>
          <p className="text-muted-foreground text-xs">Please contact support or verify your database connection if this persists.</p>
        </div>
      </div>
    )
  }

  if (!analyticsData) {
    return (
      <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto text-center space-y-4">
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gradient">Performance Analytics</h2>
        <div className="py-20 glass rounded-[2.5rem] border-white/5">
          <p className="text-muted-foreground">Log more workouts to see your performance intelligence.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gradient">Performance Review</h2>
        <p className="text-muted-foreground mt-2 text-lg">
          Intelligence-driven progression maps and physiological trend analysis.
        </p>
      </div>

      <AnalyticsDashboardV3 data={analyticsData} />
    </div>
  )
}
