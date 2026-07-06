'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase'
import { useRouter } from 'next/navigation'
import { Activity, Dumbbell, ArrowRight, Check, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { completeOnboarding } from '@/app/dashboard/actions'

interface OnboardingFlowProps {
  user: any
}

type Step = 'personal' | 'training' | 'tracking' | 'goals' | 'recovery' | 'initializing'

const supabase = createClient()

export function OnboardingFlow({ user }: OnboardingFlowProps) {
  const [step, setStep] = useState<Step>('personal')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formData, setFormData] = useState({
    name: '',
    age: '',
    height: '',
    current_weight: '',
    gender: 'Male',
    experience_level: 'Intermediate',
    training_days_per_week: '4',
    preferred_split: 'PPL',
    goal: 'Muscle Gain',
    creatine_usage: true,
    hydration_target: 4, // Liters
  })
  const [trackingPreferences, setTrackingPreferences] = useState({
    protein: false,
    hydration: false,
    supplements: false,
    selected_supplements: [] as string[]
  })

  const router = useRouter()

  const updateField = (field: string, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleTogglePreference = (key: 'protein' | 'hydration' | 'supplements') => {
    setTrackingPreferences(prev => ({
      ...prev,
      [key]: !prev[key]
    }))
  }

  const handleToggleSupplement = (supplement: string) => {
    setTrackingPreferences(prev => {
      const isSelected = prev.selected_supplements.includes(supplement)
      const nextSupplements = isSelected
        ? prev.selected_supplements.filter(s => s !== supplement)
        : [...prev.selected_supplements, supplement]
      return {
        ...prev,
        selected_supplements: nextSupplements
      }
    })
  }

  const handleComplete = async () => {
    setIsSubmitting(true)
    setError(null)
    setStep('initializing')
    
    try {
      const payload = {
        id: user.id,
        name: formData.name,
        age: parseInt(formData.age) || 25,
        height: parseFloat(formData.height) || 180,
        current_weight: parseFloat(formData.current_weight) || 80,
        experience_level: formData.experience_level.toLowerCase(),
        preferred_split: formData.preferred_split,
        creatine_usage: trackingPreferences.supplements ? trackingPreferences.selected_supplements.map(s => s.toLowerCase()).includes('creatine') : formData.creatine_usage,
        hydration_target: formData.hydration_target * 1000,
        onboarding_completed: true,
        goal: formData.goal.toLowerCase() === 'muscle gain' ? 'hypertrophy' : 
              formData.goal.toLowerCase() === 'fat loss' ? 'endurance' : 
              formData.goal.toLowerCase() === 'strength' ? 'strength' : 'maintenance',
        updated_at: new Date().toISOString(),
        tracking_preferences: trackingPreferences
      }
      
      const result = await completeOnboarding(payload)

      if (result.error) {
        throw new Error(result.error)
      }

      setTimeout(() => {
        router.push('/dashboard')
        router.refresh()
      }, 3500)

    } catch (err: any) {
      console.error('[Onboarding] System Failure:', err)
      setError(err.message)
      setIsSubmitting(false)
      setStep('recovery')
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-matte-black text-white flex items-center justify-center p-4 md:p-6 py-8 md:py-12 overflow-y-auto">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full bg-[radial-gradient(circle_at_center,rgba(15,107,62,0.05)_0%,transparent_70%)]" />
      </div>

      <AnimatePresence mode="wait">
        {step === 'initializing' ? (
          <motion.div
            key="init"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center text-center max-w-xl"
          >
            <div className="relative mb-12">
              <div className="absolute inset-0 bg-forest-green/20 blur-[60px] rounded-full animate-pulse" />
              <Dumbbell className="w-24 h-24 text-emerald-green glow-green relative z-10" />
            </div>
            <h1 className="text-5xl md:text-7xl font-bold tracking-tighter mb-6">
              READY TO <span className="text-emerald-green">TRAIN</span>
            </h1>
            <p className="text-2xl text-muted-foreground tracking-wide font-medium italic">
              GymOS is ready for your first workout.
            </p>
            <div className="mt-12 flex items-center gap-3 text-white/20 uppercase tracking-[0.3em] font-bold text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Preparing your workout splits...
            </div>
          </motion.div>
        ) : (
          <motion.div
            key={step}
            initial={{ opacity: 0, y: 20, filter: 'blur(10px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -20, filter: 'blur(10px)' }}
            className="w-full max-w-2xl"
          >
             <div className="glass p-6 md:p-12 rounded-3xl md:rounded-[3rem] border-white/10 shadow-2xl relative">
              <div className="flex items-center gap-3 mb-6 md:mb-10">
                <div className="w-10 h-10 rounded-xl bg-forest-green/20 flex items-center justify-center border border-forest-green/30">
                  <Activity className="w-5 h-5 text-emerald-green" />
                </div>
                <div className="text-sm font-bold tracking-[0.2em] uppercase text-emerald-green">
                  Setup • Step {step === 'personal' ? 1 : step === 'training' ? 2 : step === 'tracking' ? 3 : step === 'goals' ? 4 : 5} of 5
                </div>
              </div>

              {step === 'personal' && (
                <div className="space-y-6 md:space-y-8">
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight">About You</h2>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Name</label>
                      <Input 
                        value={formData.name} 
                        onChange={(e) => updateField('name', e.target.value)}
                        placeholder="e.g. John Doe"
                        className="h-14 bg-white/5 border-white/10 rounded-xl text-lg"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Age</label>
                      <Input 
                        type="number"
                        value={formData.age} 
                        onChange={(e) => updateField('age', e.target.value)}
                        placeholder="e.g. 28"
                        className="h-14 bg-white/5 border-white/10 rounded-xl text-lg"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Height (cm)</label>
                      <Input 
                        type="number"
                        value={formData.height} 
                        onChange={(e) => updateField('height', e.target.value)}
                        placeholder="e.g. 185"
                        className="h-14 bg-white/5 border-white/10 rounded-xl text-lg"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Current Weight (kg)</label>
                      <Input 
                        type="number"
                        value={formData.current_weight} 
                        onChange={(e) => updateField('current_weight', e.target.value)}
                        placeholder="e.g. 82"
                        className="h-14 bg-white/5 border-white/10 rounded-xl text-lg"
                      />
                    </div>
                  </div>
                  <Button 
                    onClick={() => setStep('training')}
                    className="w-full h-16 rounded-2xl bg-white text-black font-bold text-lg hover:bg-white/90 group"
                  >
                    Continue <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </div>
              )}

              {step === 'training' && (
                <div className="space-y-6 md:space-y-8">
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Workout Plan</h2>
                  <div className="space-y-6">
                    <div className="space-y-3">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Experience Level</label>
                      <div className="grid grid-cols-3 gap-3">
                        {['Beginner', 'Intermediate', 'Advanced'].map(opt => (
                          <button
                            key={opt}
                            onClick={() => updateField('experience_level', opt)}
                            className={cn(
                              "h-12 rounded-xl border font-bold text-sm transition-all",
                              formData.experience_level === opt ? "bg-emerald-green border-emerald-green text-black" : "bg-white/5 border-white/10 text-white/60 hover:border-white/30"
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-3">
                      <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Preferred Split</label>
                      <div className="grid grid-cols-3 gap-3">
                        {['PPL', 'Arnold Split', 'Bro Split', 'Upper Lower', 'Full Body', 'Custom'].map(opt => (
                          <button
                            key={opt}
                            onClick={() => updateField('preferred_split', opt)}
                            className={cn(
                              "h-12 rounded-xl border font-bold text-sm transition-all",
                              formData.preferred_split === opt ? "bg-emerald-green border-emerald-green text-black" : "bg-white/5 border-white/10 text-white/60 hover:border-white/30"
                            )}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <Button variant="outline" onClick={() => setStep('personal')} className="flex-1 h-16 rounded-2xl border-white/10 bg-white/5 text-white font-bold text-lg">Back</Button>
                    <Button onClick={() => setStep('tracking')} className="flex-2 h-16 rounded-2xl bg-white text-black font-bold text-lg hover:bg-white/90 group">Continue <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" /></Button>
                  </div>
                </div>
              )}

              {step === 'tracking' && (
                <div className="space-y-6 md:space-y-8">
                  <div>
                    <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Personalize Your Tracking</h2>
                    <p className="text-muted-foreground mt-1 text-sm">Choose what GymOS should help you track. You can change these anytime.</p>
                  </div>
                  
                  <div className="space-y-4">
                    {/* Protein Intake Option */}
                    <div 
                      onClick={() => handleTogglePreference('protein')}
                      className={cn(
                        "p-5 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all",
                        trackingPreferences.protein ? "bg-forest-green/20 border-emerald-green text-white" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackingPreferences.protein ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
                          {trackingPreferences.protein && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="text-left">
                          <div className="font-bold text-lg text-white">Protein Intake</div>
                          <p className="text-xs text-muted-foreground">Track daily protein goals to optimize muscle recovery.</p>
                        </div>
                      </div>
                    </div>

                    {/* Water Intake Option */}
                    <div 
                      onClick={() => handleTogglePreference('hydration')}
                      className={cn(
                        "p-5 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all",
                        trackingPreferences.hydration ? "bg-forest-green/20 border-emerald-green text-white" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackingPreferences.hydration ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
                          {trackingPreferences.hydration && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="text-left">
                          <div className="font-bold text-lg text-white">Water Intake</div>
                          <p className="text-xs text-muted-foreground">Keep your hydration on target for optimal performance.</p>
                        </div>
                      </div>
                    </div>

                    {/* Supplements Option */}
                    <div 
                      onClick={() => handleTogglePreference('supplements')}
                      className={cn(
                        "p-5 rounded-2xl border-2 flex items-center justify-between cursor-pointer transition-all",
                        trackingPreferences.supplements ? "bg-forest-green/20 border-emerald-green text-white" : "bg-white/5 border-white/10 text-white/60 hover:border-white/20"
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div className={cn("w-5 h-5 rounded-md border flex items-center justify-center transition-colors", trackingPreferences.supplements ? "bg-emerald-green border-emerald-green text-black" : "border-white/30")}>
                          {trackingPreferences.supplements && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                        </div>
                        <div className="text-left">
                          <div className="font-bold text-lg text-white">Supplements</div>
                          <p className="text-xs text-muted-foreground">Log daily intake of creatine, whey, and other performance boosters.</p>
                        </div>
                      </div>
                    </div>

                    {/* Expandable Supplements List */}
                    {trackingPreferences.supplements && (
                      <motion.div 
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        className="pl-4 pr-2 py-4 rounded-2xl bg-white/[0.02] border border-white/5 space-y-3 overflow-hidden"
                      >
                        <div className="text-xs font-bold text-emerald-green uppercase tracking-wider mb-2">Select Supplements to Track:</div>
                        <div className="grid grid-cols-2 gap-2">
                          {[
                            'Creatine',
                            'Whey Protein',
                            'BCAA',
                            'Fish Oil',
                            'Multivitamin',
                            'Pre-workout'
                          ].map(sup => {
                            const isSelected = trackingPreferences.selected_supplements.includes(sup)
                            return (
                              <button
                                key={sup}
                                type="button"
                                onClick={() => handleToggleSupplement(sup)}
                                className={cn(
                                  "h-11 px-4 rounded-xl border font-bold text-xs flex items-center gap-2 transition-all",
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
                        
                        {/* Custom Supplement Input */}
                        <div className="flex gap-2 mt-2">
                          <Input 
                            placeholder="Add custom supplement & press Enter..." 
                            className="h-10 text-xs bg-white/5 border-white/10"
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault()
                                const val = e.currentTarget.value.trim()
                                if (val) {
                                  handleToggleSupplement(val)
                                  e.currentTarget.value = ''
                                }
                              }
                            }}
                          />
                        </div>
                        
                        {/* Custom Supplements Tags List */}
                        {trackingPreferences.selected_supplements.filter(s => ![
                          'Creatine', 'Whey Protein', 'BCAA', 'Fish Oil', 'Multivitamin', 'Pre-workout'
                        ].includes(s)).length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2">
                            {trackingPreferences.selected_supplements.filter(s => ![
                              'Creatine', 'Whey Protein', 'BCAA', 'Fish Oil', 'Multivitamin', 'Pre-workout'
                            ].includes(s)).map(sup => (
                              <span key={sup} className="px-2.5 py-1 rounded-full bg-emerald-green/10 border border-emerald-green/30 text-[10px] font-bold text-emerald-green flex items-center gap-1.5">
                                {sup}
                                <button type="button" onClick={() => handleToggleSupplement(sup)} className="hover:text-white text-xs font-black">×</button>
                              </span>
                            ))}
                          </div>
                        )}
                      </motion.div>
                    )}
                  </div>
                  
                  {/* Skip and Continue controls */}
                  <div className="flex gap-4 pt-4">
                    <Button variant="outline" onClick={() => setStep('training')} className="flex-1 h-16 rounded-2xl border-white/10 bg-white/5 text-white font-bold text-lg">Back</Button>
                    <Button onClick={() => setStep('goals')} className="flex-2 h-16 rounded-2xl bg-white text-black font-bold text-lg hover:bg-white/90 group">Continue <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" /></Button>
                  </div>
                </div>
              )}

              {step === 'goals' && (
                <div className="space-y-6 md:space-y-8">
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Primary Goal</h2>
                  <div className="grid grid-cols-1 gap-4">
                    {['Muscle Gain', 'Fat Loss', 'Recomposition', 'Strength'].map(opt => (
                      <button
                        key={opt}
                        onClick={() => updateField('goal', opt)}
                        className={cn(
                          "h-20 rounded-2xl border-2 flex items-center justify-between px-8 text-xl font-bold transition-all",
                          formData.goal === opt ? "bg-forest-green/20 border-emerald-green text-emerald-green" : "bg-white/5 border-white/10 text-white/40 hover:border-white/30"
                        )}
                      >
                        {opt}
                        {formData.goal === opt && <Check className="w-6 h-6" />}
                      </button>
                    ))}
                  </div>
                  <div className="flex gap-4 pt-4">
                    <Button variant="outline" onClick={() => setStep('tracking')} className="flex-1 h-16 rounded-2xl border-white/10 bg-white/5 text-white font-bold text-lg">Back</Button>
                    <Button onClick={() => setStep('recovery')} className="flex-2 h-16 rounded-2xl bg-white text-black font-bold text-lg hover:bg-white/90 group">Continue <ArrowRight className="ml-2 w-5 h-5 group-hover:translate-x-1 transition-transform" /></Button>
                  </div>
                </div>
              )}

              {step === 'recovery' && (
                <div className="space-y-6 md:space-y-8">
                  <h2 className="text-3xl md:text-4xl font-bold tracking-tight">Recovery & Supplements</h2>
                  <div className="space-y-6 md:space-y-8">
                    <div className="flex items-center justify-between p-6 rounded-2xl bg-white/5 border border-white/10">
                      <div>
                        <div className="font-bold text-lg">Creatine Intake</div>
                        <div className="text-sm text-muted-foreground">Include 5g daily reminder?</div>
                      </div>
                      <button 
                        onClick={() => updateField('creatine_usage', !formData.creatine_usage)}
                        className={cn(
                          "w-16 h-8 rounded-full transition-colors relative",
                          formData.creatine_usage ? "bg-emerald-green" : "bg-white/10"
                        )}
                      >
                        <motion.div 
                          animate={{ x: formData.creatine_usage ? 34 : 4 }}
                          className="w-6 h-6 bg-white rounded-full absolute top-1" 
                        />
                      </button>
                    </div>

                    <div className="space-y-4">
                      <div className="flex justify-between items-end">
                        <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Hydration Target</label>
                        <div className="text-2xl font-bold text-emerald-green">{formData.hydration_target}L <span className="text-sm text-muted-foreground">/ day</span></div>
                      </div>
                      <input 
                        type="range" 
                        min="2" max="8" step="0.5"
                        value={formData.hydration_target}
                        onChange={(e) => updateField('hydration_target', parseFloat(e.target.value))}
                        className="w-full accent-emerald-green h-2 bg-white/10 rounded-full appearance-none cursor-pointer"
                      />
                    </div>

                    {error && (
                      <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm font-medium animate-in fade-in slide-in-from-top-2">
                        Error: {error}
                      </div>
                    )}
                  </div>
                  <div className="flex gap-4 pt-8">
                    <Button variant="outline" onClick={() => setStep('goals')} className="flex-1 h-16 rounded-2xl border-white/10 bg-white/5 text-white font-bold text-lg">Back</Button>
                    <Button onClick={handleComplete} className="flex-2 h-16 rounded-2xl bg-emerald-green text-black font-bold text-lg hover:bg-emerald-green/90 group">Finish Setup</Button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
