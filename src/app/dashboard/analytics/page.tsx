import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { AnalyticsService } from '@/services/analytics-service'
import { AnalyticsDashboardV3 } from '@/components/dashboard/analytics/AnalyticsDashboardV3'

export const dynamic = 'force-dynamic'

export default async function AnalyticsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const analyticsData = await AnalyticsService.getAnalyticsV3Data(user.id)

  if (!analyticsData) {
    return (
      <div className="p-8 pt-6 max-w-7xl mx-auto text-center space-y-4">
        <h2 className="text-4xl font-bold tracking-tight text-gradient">Performance Analytics</h2>
        <div className="py-20 glass rounded-[2.5rem] border-white/5">
          <p className="text-muted-foreground">Log more workouts to see your performance intelligence.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="p-8 pt-6 max-w-7xl mx-auto space-y-8">
      <div>
        <h2 className="text-4xl font-bold tracking-tight text-gradient">Performance Review</h2>
        <p className="text-muted-foreground mt-2 text-lg">
          Intelligence-driven progression maps and physiological trend analysis.
        </p>
      </div>

      <AnalyticsDashboardV3 data={analyticsData} />
    </div>
  )
}
