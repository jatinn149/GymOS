'use client'

import { useQuery } from '@tanstack/react-query'
import { Brain, Loader2 } from 'lucide-react'
import { AIRecommendation } from '@/types/schemas'

export function AIRecommendationView({ exerciseId, exerciseName }: { exerciseId: string, exerciseName: string }) {
  const { data, isLoading, error } = useQuery<AIRecommendation>({
    queryKey: ['ai-recommendation', exerciseId],
    queryFn: async () => {
      const res = await fetch(`/api/ai/recommendation/${exerciseId}?name=${encodeURIComponent(exerciseName)}`)
      if (!res.ok) throw new Error('Failed to fetch AI insight')
      return res.json()
    },
    staleTime: 1000 * 60 * 30, // 30 mins
  })

  if (isLoading) return (
    <div className="hud-border glass-dark p-6 rounded-3xl space-y-4">
      <div className="flex items-center gap-2">
        <Loader2 className="w-4 h-4 text-forest-green animate-spin" />
        <span className="text-[10px] font-black uppercase tracking-widest text-forest-green">Real-time Inference</span>
      </div>
      <p className="text-xs font-medium text-white/50 leading-relaxed uppercase tracking-tight italic">
        Analyzing history and physiological load...
      </p>
    </div>
  )

  if (error || !data) return (
    <div className="hud-border glass-dark p-6 rounded-3xl space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[10px] font-black uppercase tracking-widest text-red-500">Inference Offline</span>
      </div>
      <p className="text-xs font-medium text-white/50 leading-relaxed uppercase tracking-tight italic">
        Unable to reach AI subsystem.
      </p>
    </div>
  )

  return (
    <div className="hud-border glass-dark p-6 rounded-3xl space-y-4 relative overflow-hidden">
      <div className="absolute top-0 right-0 p-4 opacity-[0.02] pointer-events-none">
        <Brain className="w-24 h-24" />
      </div>

      <div className="flex items-center justify-between border-b border-white/5 pb-4 relative z-10">
        <div className="flex items-center gap-3">
          <Brain className="w-4 h-4 text-forest-green" />
          <h3 className="text-[10px] font-black uppercase tracking-[0.3em] text-white/40">AI Target & Progression Intel</h3>
        </div>
        <span className="text-[8px] font-black uppercase tracking-widest text-forest-green px-2.5 py-1 border border-forest-green/20 bg-forest-green/10 rounded">
          {data.overload_type} overload
        </span>
      </div>
      
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4 relative z-10">
         <div className="space-y-1">
            <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Recommended Loading</div>
            <div className="text-2xl font-heading font-black text-white">
              {data.recommendation[0]?.weight}kg × {data.recommendation[0]?.reps} reps
            </div>
         </div>
         <div className="space-y-1">
            <div className="text-[8px] font-black text-white/20 uppercase tracking-widest text-left">Physiological Reasoning</div>
            <p className="text-[10px] font-bold text-white/70 leading-relaxed uppercase tracking-tight italic">
              &quot;{data.reasoning}&quot;
            </p>
         </div>
      </div>
    </div>
  )
}
