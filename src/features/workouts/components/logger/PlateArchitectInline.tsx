'use client'

import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { Calculator } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PlateArchitectInline({ targetWeight }: { targetWeight: number }) {
  const [barWeight, setBarWeight] = useState(20)
  
  const plateStack = useMemo(() => {
    let remaining = (targetWeight - barWeight) / 2
    const plates = [25, 20, 15, 10, 5, 2.5, 1.25]
    const result: number[] = []

    plates.forEach(p => {
      // Use epsilon tolerance to avoid floating-point rounding issues
      while (remaining >= p - 0.01) {
        result.push(p)
        remaining -= p
      }
    })
    return result
  }, [targetWeight, barWeight])

  if (targetWeight <= barWeight) return null

  return (
    <div className="hud-border bg-white/[0.02] p-4 md:p-6 rounded-3xl border border-white/5 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Calculator className="w-4 h-4 text-forest-green" />
          <span className="text-[10px] font-black uppercase tracking-widest text-white/40">Plate Architect</span>
        </div>
        <div className="flex gap-1.5">
           {[15, 20, 25].map(w => (
              <button 
                key={w} 
                onClick={() => setBarWeight(w)}
                className={cn(
                  "px-2 py-1 rounded-md border text-[8px] font-black transition-all",
                  barWeight === w ? "bg-forest-green border-forest-green text-white" : "bg-white/5 border-white/10 text-white/20"
                )}
              >{w}kg</button>
           ))}
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <div className="flex-1 flex gap-1 justify-end items-center h-12">
          {plateStack.slice().reverse().map((p, i) => (
            <div key={`l-${i}`} className={cn("w-1.5 rounded-sm border border-black/20", getPlateHeight(p), getPlateColor(p))} />
          ))}
        </div>
        <div className="w-2 h-16 bg-white/10 rounded-sm border border-white/10" />
        <div className="flex-1 flex gap-1 justify-start items-center h-12">
          {plateStack.map((p, i) => (
            <div key={`r-${i}`} className={cn("w-1.5 rounded-sm border border-black/20", getPlateHeight(p), getPlateColor(p))} />
          ))}
        </div>
      </div>

      <div className="flex flex-wrap justify-center gap-3 opacity-60">
        {Array.from(new Set(plateStack)).map(p => (
           <div key={p} className="flex items-center gap-1.5">
              <div className={cn("w-1.5 h-1.5 rounded-full", getPlateColor(p))} />
              <span className="text-[8px] font-black text-white uppercase">{plateStack.filter(x => x === p).length}×{p}kg</span>
           </div>
        ))}
      </div>
    </div>
  )
}

function getPlateHeight(weight: number) {
  if (weight === 25) return 'h-12'
  if (weight === 20) return 'h-10'
  if (weight === 15) return 'h-8'
  if (weight === 10) return 'h-7'
  return 'h-5'
}

function getPlateColor(weight: number) {
  if (weight === 25) return 'bg-red-600'
  if (weight === 20) return 'bg-blue-600'
  if (weight === 15) return 'bg-yellow-500'
  if (weight === 10) return 'bg-green-600'
  if (weight === 5) return 'bg-white/40'
  return 'bg-white/10'
}
