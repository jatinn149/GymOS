'use client'

import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Plus, Search, Dumbbell, ChevronRight } from 'lucide-react'
import { Input } from '@/components/ui/input'
import { useQuery } from '@tanstack/react-query'
import { createClient } from '@/lib/supabase'
import { useActiveWorkout } from '@/stores/use-active-workout'

const supabase = createClient()

export function ExerciseSelector({ onSelect }: { onSelect: () => void }) {
  const [search, setSearch] = useState('')
  const addExercise = useActiveWorkout((state) => state.addExercise)

  const { data: exercises, isLoading } = useQuery({
    queryKey: ['exercises'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('exercises')
        .select('*')
        .order('name')
      if (error) throw error
      return data
    }
  })

  const filtered = useMemo(() => {
    if (!exercises) return []
    return exercises.filter(ex => 
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.primary_muscle.toLowerCase().includes(search.toLowerCase())
    )
  }, [exercises, search])

  const grouped = useMemo(() => {
    if (search) return { 'Search Results': filtered }
    return filtered.reduce((acc, ex) => {
      const group = ex.primary_muscle || 'Other'
      if (!acc[group]) acc[group] = []
      acc[group].push(ex)
      return acc
    }, {} as Record<string, typeof exercises>)
  }, [filtered, search])

  const handleSelect = (ex: any) => {
    addExercise(ex.id, ex.name)
    onSelect()
  }

  return (
    <div className="flex flex-col h-[70vh]">
      <div className="p-6 pb-2 shrink-0">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            placeholder="Search exercises or muscles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="h-14 pl-12 bg-white/5 border-white/10 rounded-2xl text-lg focus:ring-primary"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 pb-6 custom-scrollbar space-y-8">
        {isLoading ? (
          <div className="py-20 text-center text-muted-foreground animate-pulse">Loading intelligence...</div>
        ) : (
          Object.entries(grouped).map(([group, groupExercises]: [string, any]) => (
            <div key={group} className="space-y-3">
              <h3 className="text-sm font-bold text-muted-foreground uppercase tracking-widest pl-2 sticky top-0 bg-background/90 backdrop-blur-sm py-2 z-10">
                {group}
              </h3>
              <div className="grid grid-cols-1 gap-2">
                {groupExercises.map((ex: any) => (
                  <button
                    key={ex.id}
                    onClick={() => handleSelect(ex)}
                    className="flex items-center justify-between p-4 glass rounded-2xl border-white/5 hover:border-primary/30 hover:bg-primary/5 transition-all text-left group w-full"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center group-hover:bg-primary/20 transition-colors shrink-0">
                        <Dumbbell className="w-5 h-5 text-muted-foreground group-hover:text-primary" />
                      </div>
                      <div>
                        <p className="font-bold text-lg leading-tight">{ex.name}</p>
                        <p className="text-[11px] text-muted-foreground uppercase tracking-wider mt-0.5">{ex.category}</p>
                      </div>
                    </div>
                    <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-transform group-hover:rotate-90 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
