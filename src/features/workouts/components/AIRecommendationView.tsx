'use client'

import { useQuery } from '@tanstack/react-query'
import { Sparkles, Loader2 } from 'lucide-react'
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
    <div className="flex items-center gap-2 text-xs text-muted-foreground animate-pulse">
      <Loader2 className="w-3 h-3 animate-spin" />
      AI analyzing history...
    </div>
  )

  if (error || !data) return null

  return (
    <div className="flex flex-col gap-1 p-3 bg-primary/5 border border-primary/10 rounded-xl">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles className="w-3 h-3 text-primary" />
        <span className="text-[10px] font-bold uppercase tracking-widest text-primary">AI Target</span>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-lg font-bold font-mono text-white">
          {data.recommendation[0]?.weight}kg × {data.recommendation[0]?.reps}
        </span>
        <span className="text-[10px] text-muted-foreground uppercase">{data.overload_type} overload</span>
      </div>
      <p className="text-[11px] text-muted-foreground leading-tight mt-1 italic">
        "{data.reasoning}"
      </p>
    </div>
  )
}
