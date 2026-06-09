import { createClient } from '@/utils/supabase/server'
import { createAdminClient } from '@/utils/supabase/admin'
import { redirect } from 'next/navigation'
import { Calendar, TrendingUp, Clock, Activity, Trophy } from 'lucide-react'

export const dynamic = 'force-dynamic'

export default async function HistoryPage() {
  const supabase = await createClient()
  const adminClient = await createAdminClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: logs } = await adminClient
    .from('workout_logs')
    .select(`
      *,
      workouts (name),
      set_logs (
        weight,
        reps,
        is_pr
      )
    `)
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })

  const calculateTotalVolume = (sets: any[]) => {
    return sets.reduce((acc, set) => acc + (set.weight * set.reps), 0)
  }

  return (
    <div className="flex-1 space-y-8 p-8 pt-6 max-w-7xl mx-auto">
      <div>
        <h2 className="text-4xl font-bold tracking-tight text-gradient">Training History</h2>
        <p className="text-muted-foreground mt-1">Review your past performance and consistency trends.</p>
      </div>

      <div className="space-y-6">
        {logs?.map((log) => {
          const volume = calculateTotalVolume(log.set_logs)
          const prCount = log.set_logs.filter((s: any) => s.is_pr).length
          const date = new Date(log.started_at).toLocaleDateString('en-US', { 
            weekday: 'long', 
            month: 'short', 
            day: 'numeric' 
          })

          return (
            <div key={log.id} className="glass p-8 rounded-3xl border-white/5 premium-shadow hover:border-white/10 transition-all group relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 opacity-5">
                <Calendar className="w-24 h-24" />
              </div>
              
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div className="flex items-center gap-6">
                  <div className="w-16 h-16 rounded-2xl bg-white/5 flex flex-col items-center justify-center border border-white/5">
                    <span className="text-primary font-bold">{new Date(log.started_at).getDate()}</span>
                    <span className="text-[10px] uppercase text-muted-foreground">{new Date(log.started_at).toLocaleString('en-US', { month: 'short' })}</span>
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold group-hover:text-primary transition-colors">
                      {log.workouts?.name || 'Quick Session'}
                    </h3>
                    <div className="flex items-center gap-4 mt-1 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {date}</span>
                      <span className="flex items-center gap-1"><Activity className="w-3 h-3" /> {log.set_logs.length} sets</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Volume</p>
                    <p className="text-xl font-bold font-mono text-white">{volume.toLocaleString()}kg</p>
                  </div>
                  {prCount > 0 && (
                    <div className="flex flex-col items-center p-3 bg-primary/10 rounded-2xl border border-primary/20">
                      <Trophy className="w-5 h-5 text-primary mb-1" />
                      <span className="text-[10px] font-bold text-primary">{prCount} PRs</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )
        })}

        {logs?.length === 0 && (
          <div className="py-20 text-center glass rounded-3xl border-white/5 border-2 border-dashed">
            <Calendar className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-xl font-bold">No sessions logged yet</h3>
            <p className="text-muted-foreground mt-2">Your training legacy starts with the first set.</p>
          </div>
        )}
      </div>
    </div>
  )
}
