'use client'

import { Calculator, RefreshCw, StickyNote, History, Zap, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'

interface TacticalToolsProps {
  onOpenCalculator: () => void
  onOpenSwap: () => void
  onOpenNotes: () => void
  onMatchPrevious: () => void
  onAutoWarmup: () => void
}

export function TacticalTools({
  onOpenCalculator,
  onOpenSwap,
  onOpenNotes,
  onMatchPrevious,
  onAutoWarmup
}: TacticalToolsProps) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-3 md:gap-4">
       <ToolButton icon={Calculator} label="Plate Calc" onClick={onOpenCalculator} />
       <ToolButton icon={RefreshCw} label="Swap Ex" onClick={onOpenSwap} />
       <ToolButton icon={StickyNote} label="Notes" onClick={onOpenNotes} />
       <ToolButton icon={History} label="Match Prev" onClick={onMatchPrevious} />
       <ToolButton icon={Zap} label="Warmup" onClick={onAutoWarmup} color="text-forest-green" />
    </div>
  )
}

function ToolButton({ icon: Icon, label, onClick, color = "text-white/40" }: any) {
  return (
    <button 
      onClick={onClick}
      className="flex flex-col items-center justify-center gap-2 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/5 active:scale-95 transition-all group"
    >
       <Icon className={cn("w-5 h-5 group-hover:scale-110 transition-transform", color)} />
       <span className="text-[8px] font-black uppercase tracking-widest text-white/20 group-hover:text-white/40">{label}</span>
    </button>
  )
}
