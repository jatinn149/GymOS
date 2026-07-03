import { createClient, getAuthenticatedUser } from '@/utils/supabase/server'
import { redirect } from 'next/navigation'
import { Settings, User, Bell, Shield, Brain, Sliders, LogOut, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { SettingsForm } from '@/components/dashboard/settings/SettingsForm'
import Link from 'next/link'

export default async function SettingsPage() {
  const user = await getAuthenticatedUser()

  if (!user) {
    redirect('/login')
  }

  const supabase = await createClient()

  const { data: profile } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single()

  return (
    <div className="flex-1 space-y-8 p-4 md:p-8 pt-4 md:pt-6 max-w-5xl mx-auto">
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-4 md:hidden">
          <Link href="/dashboard" className="flex items-center gap-2 text-xs font-black text-white/40 uppercase tracking-widest hover:text-white transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to Dashboard
          </Link>
        </div>
        <div>
          <h2 className="text-3xl md:text-4xl font-bold tracking-tight text-gradient">System Configuration</h2>
          <p className="text-muted-foreground mt-1">Fine-tune your personal AI fitness operating system.</p>
        </div>
      </div>

      <div className="grid gap-8">
        
        {/* Unified Profile Form */}
        <div className="glass p-8 rounded-3xl border-white/5 premium-shadow">
          <div className="flex items-center gap-4 mb-8">
            <div className="w-12 h-12 rounded-2xl bg-primary/20 flex items-center justify-center">
              <Sliders className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h3 className="text-2xl font-bold">Personal Profile & AI</h3>
              <p className="text-sm text-muted-foreground">Manage your physical metrics and progression logic.</p>
            </div>
          </div>
          
          <SettingsForm profile={profile} />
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
