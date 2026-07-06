'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, Calculator } from 'lucide-react'
import { cn } from '@/lib/utils'

export function PlateCalculatorPanel({ 
  targetWeight, 
  onClose 
}: { 
  targetWeight: number, 
  onClose: () => void 
}) {
  const [barWeight, setBarWeight] = useState(20)
  const [localWeight, setLocalWeight] = useState(targetWeight)
  
  const calculatePlates = (target: number, bar: number) => {
    let remaining = (target - bar) / 2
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
  }

  const plateStack = calculatePlates(localWeight, barWeight)

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-black/80 backdrop-blur-md"
      />
      
      <motion.div 
        initial={{ y: 100, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 100, opacity: 0 }}
        className="glass-dark w-full max-w-xl rounded-[3rem] border border-white/10 p-8 md:p-12 relative z-10 shadow-[0_20px_80px_rgba(0,0,0,0.8)]"
      >
        <button onClick={onClose} className="absolute top-8 right-8 w-11 h-11 flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 transition-colors" aria-label="Close calculator">
          <X className="w-5 h-5 text-white/40" />
        </button>

        <div className="space-y-10">
          <div className="flex items-center gap-4">
             <div className="w-12 h-12 rounded-2xl bg-forest-green/10 flex items-center justify-center border border-forest-green/20">
                <Calculator className="w-6 h-6 text-forest-green" />
             </div>
             <div>
                <h3 className="text-2xl font-black uppercase tracking-tighter text-white">Plate Architect</h3>
                <p className="text-[10px] font-bold text-white/20 uppercase tracking-widest">No-Math Calibration System</p>
             </div>
          </div>

          <div className="grid grid-cols-2 gap-8 items-center bg-white/[0.02] p-8 rounded-3xl border border-white/5">
             <div className="text-center space-y-2">
                <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Target Load (KG)</div>
                <input 
                   type="number"
                   value={localWeight || ''}
                   onChange={(e) => setLocalWeight(parseFloat(e.target.value) || 0)}
                   className="w-full bg-transparent text-center text-4xl font-heading font-black text-white outline-none border-b border-white/10 focus:border-forest-green transition-all"
                   placeholder="0"
                />
             </div>
             <div className="space-y-4">
                <div className="text-[8px] font-black text-white/20 uppercase tracking-widest text-center">Bar Config</div>
                <div className="flex gap-2 justify-center">
                   {[15, 20, 25].map(w => (
                      <button 
                        key={w} 
                        onClick={() => setBarWeight(w)}
                        className={cn(
                          "w-12 h-12 rounded-xl border text-[10px] font-black transition-all",
                          barWeight === w ? "bg-forest-green border-forest-green text-white" : "bg-white/5 border-white/10 text-white/40"
                        )}
                      >{w}kg</button>
                   ))}
                </div>
             </div>
          </div>

          {/* VISUAL PLATE STACK */}
          <div className="space-y-6">
             <div className="flex justify-between items-center px-2">
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Left Side</span>
                <span className="text-[10px] font-black text-white/40 uppercase tracking-[0.4em]">Right Side</span>
             </div>
             
             <div className="flex items-center justify-center gap-1 min-h-[120px]">
                {plateStack.length > 0 ? (
                   <>
                      {/* Visual Barbell */}
                      <div className="flex gap-1.5 items-center justify-end flex-1">
                         {plateStack.slice().reverse().map((p, i) => (
                            <PlateGraphic key={`left-${i}`} weight={p} side="left" />
                         ))}
                      </div>
                      <div className="w-4 h-24 bg-white/10 rounded-sm border border-white/10 animate-pulse" />
                      <div className="flex gap-1.5 items-center justify-start flex-1">
                         {plateStack.map((p, i) => (
                            <PlateGraphic key={`right-${i}`} weight={p} side="right" />
                         ))}
                      </div>
                   </>
                ) : (
                   <div className="text-[10px] font-black uppercase text-white/20 tracking-[0.2em] select-none text-center py-10">
                      Bar Only / No Plates Required
                   </div>
                )}
             </div>

             <div className="flex flex-wrap justify-center gap-4 pt-6 border-t border-white/5">
                {Array.from(new Set(plateStack)).map(p => (
                   <div key={p} className="flex items-center gap-2">
                      <div className={cn("w-2 h-2 rounded-full", getPlateColor(p))} />
                      <span className="text-[10px] font-black text-white/60 uppercase">{plateStack.filter(x => x === p).length} × {p}kg</span>
                   </div>
                ))}
             </div>
          </div>

        </div>
      </motion.div>
    </div>
  )
}

function PlateGraphic({ weight, side }: { weight: number, side: 'left' | 'right' }) {
   const height = weight === 25 ? 'h-24' : weight === 20 ? 'h-20' : weight === 15 ? 'h-16' : weight === 10 ? 'h-12' : 'h-8'
   const width = weight >= 10 ? 'w-4' : 'w-2.5'
   const color = getPlateColor(weight)
   
   return (
      <motion.div 
         initial={{ scaleY: 0 }} 
         animate={{ scaleY: 1 }} 
         className={cn(height, width, color, "rounded-sm border border-black/20 shadow-xl")} 
      />
   )
}

function getPlateColor(weight: number) {
   if (weight === 25) return 'bg-red-600'
   if (weight === 20) return 'bg-blue-600'
   if (weight === 15) return 'bg-yellow-500'
   if (weight === 10) return 'bg-green-600'
   if (weight === 5) return 'bg-white/40'
   return 'bg-white/10'
}
