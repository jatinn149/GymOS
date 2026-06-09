import { createClient } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Settings, User, Bell, Shield, Brain, Sliders, LogOut } from 'lucide-react'
import { Button } from '@/components/ui/button'

export default async function SettingsPage() {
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

  return (
    <div className="flex-1 space-y-8 p-8 pt-6 max-w-5xl mx-auto">
      <div>
        <h2 className="text-4xl font-bold tracking-tight text-gradient">System Configuration</h2>
        <p className="text-muted-foreground mt-1">Fine-tune your personal AI fitness operating system.</p>
      </div>

      <div className="grid gap-8">
        {/* AI & Logic Section */}
        <div className="glass p-8 rounded-3xl border-white/5 premium-shadow">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center">
              <Brain className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">AI Intelligence</h3>
              <p className="text-sm text-muted-foreground">Manage how the AI handles your progression.</p>
            </div>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
              <div>
                <p className="font-bold">Overload Mode</p>
                <p className="text-sm text-muted-foreground">Current: {profile?.ai_aggressiveness || 'Balanced'}</p>
              </div>
              <Button variant="outline" className="rounded-xl border-white/10 glass">Adjust</Button>
            </div>
            <div className="flex items-center justify-between p-4 bg-white/5 rounded-2xl border border-white/5">
              <div>
                <p className="font-bold">Primary Goal</p>
                <p className="text-sm text-muted-foreground">{profile?.goal || 'Strength & Hypertrophy'}</p>
              </div>
              <Button variant="outline" className="rounded-xl border-white/10 glass">Update</Button>
            </div>
          </div>
        </div>

        {/* Profile & Units Section */}
        <div className="glass p-8 rounded-3xl border-white/5 premium-shadow">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-violet-accent/20 flex items-center justify-center">
              <User className="w-6 h-6 text-violet-accent" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Personal Profile</h3>
              <p className="text-sm text-muted-foreground">Manage your physical metrics and identity.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
             <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Current Weight</p>
                <p className="text-xl font-bold">{profile?.current_weight || '--'} kg</p>
             </div>
             <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Height</p>
                <p className="text-xl font-bold">{profile?.height || '--'} cm</p>
             </div>
             <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Experience</p>
                <p className="text-xl font-bold capitalize">{profile?.experience_level || 'Intermediate'}</p>
             </div>
             <div className="p-4 bg-white/5 rounded-2xl border border-white/5">
                <p className="text-xs uppercase tracking-widest text-muted-foreground mb-1">Hydration Goal</p>
                <p className="text-xl font-bold">{profile?.hydration_target || 4500} ml</p>
             </div>
          </div>
          
          <Button className="w-full mt-6 h-12 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all font-bold">
            Edit Metrics
          </Button>
        </div>

        {/* Security & Access Section */}
        <div className="glass p-8 rounded-3xl border-white/5 premium-shadow">
           <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
              <Shield className="w-6 h-6 text-destructive" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Security</h3>
              <p className="text-sm text-muted-foreground">Manage your session and account data.</p>
            </div>
          </div>

          <form action="/auth/signout" method="post">
            <Button type="submit" variant="destructive" className="w-full h-14 rounded-2xl font-bold flex items-center justify-center gap-3 premium-shadow">
              <LogOut className="w-6 h-6" /> Sign Out from AI OS
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}
