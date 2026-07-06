'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { updateProfile } from '@/app/dashboard/settings/actions'
import { Button } from '@/components/ui/button'
import { Loader2, Check, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

export function SettingsForm({ profile }: { profile: any }) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // Tracking Preferences States
  const [trackProtein, setTrackProtein] = useState(profile?.tracking_preferences?.protein ?? false)
  const [trackHydration, setTrackHydration] = useState(profile?.tracking_preferences?.hydration ?? false)
  const [trackSupplements, setTrackSupplements] = useState(profile?.tracking_preferences?.supplements ?? false)
  const [selectedSupplements, setSelectedSupplements] = useState<string[]>(
    profile?.tracking_preferences?.selected_supplements ?? []
  )
  const [customSup, setCustomSup] = useState('')

  const handleToggleSupplement = (sup: string) => {
    setSelectedSupplements(prev =>
      prev.includes(sup) ? prev.filter(s => s !== sup) : [...prev, sup]
    )
  }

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

      {/* Hidden inputs to pass tracking values via standard FormData submit */}
      <input type="hidden" name="track_protein" value={trackProtein ? 'on' : 'off'} />
      <input type="hidden" name="track_hydration" value={trackHydration ? 'on' : 'off'} />
      <input type="hidden" name="track_supplements" value={trackSupplements ? 'on' : 'off'} />
      {selectedSupplements.map(sup => (
        <input key={sup} type="hidden" name="selected_supplements" value={sup} />
      ))}

      {/* Tracking System Configuration */}
      <div className="p-6 bg-white/[0.02] rounded-3xl border border-white/5 space-y-6">
        <div>
          <h4 className="text-lg font-bold text-white">Daily Habit Tracking</h4>
          <p className="text-xs text-muted-foreground mt-0.5">Choose which daily habits you want to track on your dashboard.</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Protein Toggle */}
          <div 
            onClick={() => setTrackProtein(!trackProtein)}
            className={cn(
              "p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between",
              trackProtein ? "bg-forest-green/10 border-emerald-green text-white" : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
            )}
          >
            <span className="text-sm font-bold">Protein Intake</span>
            <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackProtein ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
              {trackProtein && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
          </div>

          {/* Hydration Toggle */}
          <div 
            onClick={() => setTrackHydration(!trackHydration)}
            className={cn(
              "p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between",
              trackHydration ? "bg-forest-green/10 border-emerald-green text-white" : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
            )}
          >
            <span className="text-sm font-bold">Water Intake</span>
            <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackHydration ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
              {trackHydration && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
          </div>

          {/* Supplements Toggle */}
          <div 
            onClick={() => setTrackSupplements(!trackSupplements)}
            className={cn(
              "p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between",
              trackSupplements ? "bg-forest-green/10 border-emerald-green text-white" : "bg-white/5 border-white/5 text-white/40 hover:border-white/20"
            )}
          >
            <span className="text-sm font-bold">Supplements</span>
            <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackSupplements ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
              {trackSupplements && <Check className="w-3.5 h-3.5 stroke-[3]" />}
            </div>
          </div>
        </div>

        {/* Expandable supplements list in settings */}
        {trackSupplements && (
          <div className="p-4 rounded-xl bg-black/40 border border-white/5 space-y-4">
            <label className="text-xs uppercase tracking-widest text-emerald-green font-bold">Configure Supplements</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {[
                'Creatine',
                'Whey Protein',
                'BCAA',
                'Fish Oil',
                'Multivitamin',
                'Pre-workout'
              ].map(sup => {
                const isSelected = selectedSupplements.includes(sup);
                return (
                  <button
                    key={sup}
                    type="button"
                    onClick={() => handleToggleSupplement(sup)}
                    className={cn(
                      "h-10 px-3 rounded-lg border font-bold text-xs flex items-center gap-2 transition-all",
                      isSelected ? "bg-emerald-green/10 border-emerald-green text-emerald-green" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
                    )}
                  >
                    <div className={cn("w-4 h-4 rounded border flex items-center justify-center transition-colors", isSelected ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
                      {isSelected && <Check className="w-3 h-3 stroke-[3]" />}
                    </div>
                    {sup}
                  </button>
                )
              })}
            </div>

            {/* Custom supplement input in settings */}
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Add custom supplement & press Enter..." 
                value={customSup}
                onChange={(e) => setCustomSup(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    const val = customSup.trim();
                    if (val && !selectedSupplements.includes(val)) {
                      setSelectedSupplements(prev => [...prev, val]);
                      setCustomSup('');
                    }
                  }
                }}
                className="flex-1 bg-black/50 border border-white/10 rounded-lg p-2 text-xs font-bold outline-none focus:border-emerald-green transition-all"
              />
              <button 
                type="button"
                onClick={() => {
                  const val = customSup.trim();
                  if (val && !selectedSupplements.includes(val)) {
                    setSelectedSupplements(prev => [...prev, val]);
                    setCustomSup('');
                  }
                }}
                className="px-3 rounded-lg bg-emerald-green text-black font-bold text-xs hover:bg-emerald-green/90 transition-all flex items-center justify-center"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Tags for custom supplements */}
            {selectedSupplements.filter(s => ![
              'Creatine', 'Whey Protein', 'BCAA', 'Fish Oil', 'Multivitamin', 'Pre-workout'
            ].includes(s)).length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {selectedSupplements.filter(s => ![
                  'Creatine', 'Whey Protein', 'BCAA', 'Fish Oil', 'Multivitamin', 'Pre-workout'
                ].includes(s)).map(sup => (
                  <span key={sup} className="px-2.5 py-1 rounded-full bg-emerald-green/10 border border-emerald-green/30 text-[10px] font-bold text-emerald-green flex items-center gap-1.5">
                    {sup}
                    <button type="button" onClick={() => handleToggleSupplement(sup)} className="hover:text-white text-xs font-black">×</button>
                  </span>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <Button type="submit" disabled={isPending} className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-white font-bold tracking-widest uppercase text-sm transition-all flex items-center justify-center gap-2">
        {isPending ? <Loader2 className="w-5 h-5 animate-spin" /> : success ? <Check className="w-5 h-5" /> : 'Save System Parameters'}
      </Button>
    </form>
  )
}
