'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Scale } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PlateCalculatorProps {
  targetWeight: number
  barWeight?: number
}

export function PlateCalculator({ targetWeight, barWeight: initialBarWeight = 20 }: PlateCalculatorProps) {
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg')
  const [barWeight, setBarWeight] = useState(initialBarWeight)
  
  const kgPlates = [25, 20, 15, 10, 5, 2.5, 1.25]
  const lbsPlates = [45, 35, 25, 10, 5, 2.5]
  
  const calculation = useMemo(() => {
    const plates = unit === 'kg' ? kgPlates : lbsPlates
    const currentTarget = unit === 'kg' ? targetWeight : targetWeight * 2.20462
    const currentBar = unit === 'kg' ? barWeight : (barWeight === 20 ? 45 : 35)
    
    let remaining = (currentTarget - currentBar) / 2
    if (remaining <= 0) return []
    
    const result: number[] = []
    plates.forEach(plate => {
      const count = Math.floor(remaining / plate)
      for (let i = 0; i < count; i++) {
        result.push(plate)
        remaining -= plate
      }
    })
    return result
  }, [targetWeight, barWeight, unit])

  return (
    <div className="bg-black/40 rounded-3xl p-6 border border-white/5 space-y-4">
      <div className="flex items-center justify-between">
         <div className="flex items-center gap-3 text-[10px] font-black uppercase tracking-[0.2em] text-white/20">
            <Scale className="w-4 h-4" /> Plate Calculator
         </div>
         <div className="flex gap-4">
            <div className="flex bg-white/5 p-1 rounded-lg">
               {(['kg', 'lbs'] as const).map(u => (
                  <button
                    key={u}
                    onClick={() => setUnit(u)}
                    className={cn(
                      "px-2 py-0.5 rounded text-[8px] font-black transition-all",
                      unit === u ? "bg-white text-black" : "text-white/40"
                    )}
                  >
                     {u.toUpperCase()}
                  </button>
               ))}
            </div>
            <div className="flex gap-2">
               {[15, 20].map(w => (
                  <button 
                    key={w}
                    onClick={() => setBarWeight(w)}
                    className={cn(
                      "px-2 py-0.5 rounded text-[8px] font-black border transition-all",
                      barWeight === w ? "bg-primary border-primary text-white" : "bg-white/5 border-white/10 text-white/20"
                    )}
                  >
                     {unit === 'kg' ? `${w}KG` : (w === 20 ? '45LB' : '35LB')} BAR
                  </button>
               ))}
            </div>
         </div>
      </div>
      
      <div className="flex flex-wrap gap-2 justify-center">
        {calculation.length > 0 ? (
          <>
            <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-[10px] font-bold border border-white/5">Bar</div>
            {calculation.map((p, i) => (
              <motion.div 
                key={i}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                className="w-10 h-10 rounded-full bg-primary/20 border border-primary/40 flex items-center justify-center text-[10px] font-black text-primary shadow-[0_0_15px_rgba(var(--primary),0.2)]"
              >
                {p}
              </motion.div>
            ))}
            <div className="text-white/20 font-black text-xs self-center px-2">PER SIDE</div>
          </>
        ) : (
          <div className="text-xs font-bold text-white/20 py-2 italic text-center w-full">Bar weight only or below minimum.</div>
        )}
      </div>
    </div>
  )
}
