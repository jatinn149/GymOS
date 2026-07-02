'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateProfile } from '@/app/dashboard/settings/actions'
import { Button } from '@/components/ui/button'
import { Loader2, Check } from 'lucide-react'

export function SettingsForm({ profile }: { profile: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setIsPending(true)
    setError(null)
    setSuccess(false)

    const formData = new FormData(e.currentTarget)
    const result = await updateProfile(formData)

    if (result.error) {
      setError(result.error)
    } else {
      setSuccess(true)
      setTimeout(() => setSuccess(false), 3000)
      router.refresh()
    }
    
    setIsPending(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && <div className="text-red-500 text-sm font-bold bg-red-500/10 p-3 rounded-lg border border-red-500/20">{error}</div>}
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* AI Aggressiveness */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Overload Mode</label>
          <select 
            name="ai_aggressiveness" 
            defaultValue={profile?.ai_aggressiveness || 'balanced'}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          >
            <option value="conservative">Conservative</option>
            <option value="balanced">Balanced</option>
            <option value="aggressive">Aggressive</option>
          </select>
        </div>

        {/* Primary Goal */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Primary Goal</label>
          <select 
            name="goal" 
            defaultValue={profile?.goal || 'hypertrophy'}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          >
            <option value="strength">Strength</option>
            <option value="hypertrophy">Hypertrophy</option>
            <option value="endurance">Endurance</option>
            <option value="maintenance">Maintenance</option>
          </select>
        </div>

        {/* Experience Level */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Experience</label>
          <select 
            name="experience_level" 
            defaultValue={profile?.experience_level || 'intermediate'}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
            <option value="elite">Elite</option>
          </select>
        </div>

        {/* Current Weight */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Current Weight (kg)</label>
          <input 
            type="number"
            step="0.1"
            name="current_weight"
            defaultValue={profile?.current_weight || ''}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          />
        </div>

        {/* Height */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Height (cm)</label>
          <input 
            type="number"
            step="0.1"
            name="height"
            defaultValue={profile?.height || ''}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          />
        </div>

        {/* Hydration Target */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Hydration Goal (ml)</label>
          <input 
            type="number"
            step="100"
            name="hydration_target"
            defaultValue={profile?.hydration_target || 4500}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          />
        </div>

        {/* Protein Multiplier */}
        <div className="p-4 bg-white/5 rounded-2xl border border-white/5 space-y-2">
          <label className="text-xs uppercase tracking-widest text-muted-foreground font-bold">Protein Multiplier (g/kg)</label>
          <select 
            name="protein_multiplier" 
            defaultValue={profile?.protein_multiplier || 1.8}
            className="w-full bg-black/50 border border-white/10 rounded-lg p-2 text-sm font-bold outline-none focus:border-primary transition-all"
          >
            <option value="1.6">1.6 (Maintenance)</option>
            <option value="1.8">1.8 (Standard)</option>
            <option value="2.0">2.0 (High)</option>
            <option value="2.2">2.2 (Elite Recovery)</option>
          </select>
        </div>
      </div>

      <Button type="submit" disabled={isPending} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold tracking-widest uppercase text-sm transition-all flex items-center justify-center gap-2">
        {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : success ? <Check className="w-5 h-5" /> : 'Save System Parameters'}
      </Button>
    </form>
  )
}
