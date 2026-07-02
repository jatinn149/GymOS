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
    <div className="p-5 border border-white/5 bg-white/[0.01] space-y-4">
      <div className="flex items-center gap-2">
        <Loader2 className="w-3 h-3 text-forest-green animate-spin" />
        <span className="text-[8px] font-black uppercase tracking-widest text-forest-green">Real-time Inference</span>
      </div>
      <p className="text-[11px] font-medium text-white/60 leading-relaxed uppercase tracking-tight italic">
        Analyzing history and physiological load...
      </p>
    </div>
  )

  if (error || !data) return (
    <div className="p-5 border border-white/5 bg-white/[0.01] space-y-4">
      <div className="flex items-center gap-2">
        <div className="w-1 h-1 rounded-full bg-red-500 animate-pulse" />
        <span className="text-[8px] font-black uppercase tracking-widest text-red-500">Inference Failed</span>
      </div>
      <p className="text-[11px] font-medium text-white/60 leading-relaxed uppercase tracking-tight italic">
        Unable to reach AI subsystem.
      </p>
    </div>
  )

  return (
    <div className="p-5 border border-white/5 bg-white/[0.01] space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-1 h-1 rounded-full bg-forest-green animate-pulse" />
          <span className="text-[8px] font-black uppercase tracking-widest text-forest-green">Real-time Inference</span>
        </div>
        <span className="text-[8px] font-black uppercase tracking-widest text-forest-green px-2 py-0.5 border border-forest-green/20 bg-forest-green/10">
          {data.overload_type} overload
        </span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-xl font-heading font-black text-white">
          {data.recommendation[0]?.weight}kg × {data.recommendation[0]?.reps}
        </span>
      </div>
      <p className="text-[11px] font-medium text-white/60 leading-relaxed uppercase tracking-tight italic">
        {data.reasoning}
      </p>
    </div>
  )
}

