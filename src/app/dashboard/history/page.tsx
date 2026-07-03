import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Calendar } from 'lucide-react'
import { HistoryLogCard } from './HistoryLogCard'

export const dynamic = 'force-dynamic'

export default async function HistoryPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()

  const { data: logs } = await supabase
    .from('workout_logs')
    .select(`
      *,
      workouts (name),
      set_logs (
        id,
        exercise_id,
        set_number,
        weight,
        reps,
        is_pr,
        rpe,
        rir,
        set_type,
        group_id,
        group_type,
        group_order,
        exercises (name, primary_muscle)
      )
    `)
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })

  return (
    <div className="flex-1 space-y-8 md:space-y-12 p-4 md:p-8 pt-4 md:pt-6 max-w-7xl mx-auto pb-32">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div>
          <div className="text-xs font-black text-primary tracking-[0.4em] uppercase mb-3">Training Legacy</div>
          <h2 className="text-4xl md:text-6xl font-bold tracking-tighter text-gradient leading-[0.9]">Session <br />Archive</h2>
        </div>
      </div>

      <div className="space-y-8">
        {logs?.map((log) => (
          <HistoryLogCard key={log.id} log={log} />
        ))}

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
