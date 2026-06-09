import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Beaker, Droplets, Plus, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { WorkoutService } from '@/services/workout-service'
import { revalidatePath } from 'next/cache'

export default async function SupplementsPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  const hydration = await WorkoutService.getHydrationToday(supabase, user.id)
  const creatineLogged = await WorkoutService.getSupplementLoggedToday(supabase, user.id, 'creatine')

  const hydrationTarget = profile?.hydration_target || 3000
  const hydrationProgress = Math.min(100, (hydration / hydrationTarget) * 100)

  // Server Actions for logging
  async function logHydration(amount: number) {
    'use server'
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('hydration_logs').insert({
      user_id: user.id,
      amount_ml: amount
    })
    revalidatePath('/dashboard/supplements')
    revalidatePath('/dashboard')
  }

  async function logCreatine() {
    'use server'
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    await supabase.from('supplement_logs').insert({
      user_id: user.id,
      type: 'creatine',
      amount: 5
    })
    revalidatePath('/dashboard/supplements')
    revalidatePath('/dashboard')
  }

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div>
        <h1 className="text-4xl font-bold tracking-tight text-gradient">Protocol Tracking</h1>
        <p className="text-muted-foreground mt-2">Manage your daily hydration and specialized supplement intake.</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Hydration Card */}
        <div className="glass p-8 rounded-[2.5rem] border-white/5 premium-shadow relative overflow-hidden">
          <div className="flex items-center gap-4 mb-8">
             <div className="w-14 h-14 rounded-2xl bg-blue-500/10 flex items-center justify-center border border-blue-500/20">
                <Droplets className="w-7 h-7 text-blue-500" />
             </div>
             <div>
                <h3 className="text-2xl font-bold">Hydration</h3>
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
                  System Cooling • {hydrationProgress.toFixed(0)}%
                </p>
             </div>
          </div>
          
          <div className="flex flex-col items-center justify-center py-12">
            <h4 className="text-6xl font-black mb-4 tracking-tighter">
              {hydration / 1000} <span className="text-2xl text-muted-foreground">/ {hydrationTarget / 1000} L</span>
            </h4>
            <div className="w-full bg-white/5 h-3 rounded-full mt-6 overflow-hidden border border-white/5">
               <div 
                className="bg-blue-500 h-full transition-all duration-1000 ease-out shadow-[0_0_15px_rgba(59,130,246,0.5)]" 
                style={{ width: `${hydrationProgress}%` }}
               />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-4">
             {[250, 500, 1000].map(amount => (
                <form key={amount} action={logHydration.bind(null, amount)}>
                  <Button type="submit" variant="outline" className="w-full h-14 rounded-2xl border-white/10 bg-white/5 hover:bg-blue-500/10 hover:border-blue-500/30 transition-all font-bold group">
                    <Plus className="w-4 h-4 mr-1 text-blue-500 group-hover:scale-125 transition-transform" />
                    {amount}ml
                  </Button>
                </form>
             ))}
          </div>
        </div>

        {/* Creatine Card */}
        <div className="glass p-8 rounded-[2.5rem] border-white/5 premium-shadow relative overflow-hidden">
          <div className="flex items-center gap-4 mb-8">
             <div className="w-14 h-14 rounded-2xl bg-emerald-green/10 flex items-center justify-center border border-emerald-green/20">
                <Beaker className="w-7 h-7 text-emerald-green" />
             </div>
             <div>
                <h3 className="text-2xl font-bold">Creatine</h3>
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">
                  Neural Saturation
                </p>
             </div>
          </div>
          
          <div className="flex flex-col items-center justify-center py-16">
            {creatineLogged ? (
              <div className="text-center animate-in zoom-in duration-500">
                <div className="w-20 h-20 rounded-full bg-emerald-green/20 flex items-center justify-center mb-6 border-2 border-emerald-green shadow-[0_0_30px_rgba(34,197,94,0.3)]">
                  <Check className="w-10 h-10 text-emerald-green" />
                </div>
                <h4 className="text-3xl font-bold">Logged for today</h4>
                <p className="text-muted-foreground mt-2 font-medium italic">ATP stores optimized.</p>
              </div>
            ) : (
              <>
                <h4 className="text-2xl font-bold mb-8 text-white/40 italic">Awaiting daily dose...</h4>
                <form action={logCreatine} className="w-full">
                  <Button size="lg" className="w-full h-18 rounded-[1.5rem] text-xl font-bold bg-forest-green hover:bg-emerald-green text-white premium-shadow transition-all hover:scale-[1.02] active:scale-[0.98]">
                    Log 5g Monohydrate
                  </Button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
