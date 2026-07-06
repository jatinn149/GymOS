'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { getRecentAchievements } from '@/app/dashboard/profile/actions'
import { Check, Sparkles } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface UnlockedBadge {
  id: string
  title: string
  description: string
  icon: string
  unlocked_at: string
}

export function AchievementNotification() {
  const [queue, setQueue] = useState<UnlockedBadge[]>([])
  const [currentBadge, setCurrentBadge] = useState<UnlockedBadge | null>(null)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    async function checkForNewBadges() {
      try {
        const res = await getRecentAchievements()
        if (res.success && res.achievements && res.achievements.length > 0) {
          const shownRaw = localStorage.getItem('gymos_shown_achievements')
          const shown = shownRaw ? JSON.parse(shownRaw) : []
          const shownSet = new Set<string>(shown)

          // Filter for achievements not shown yet
          const newBadges = res.achievements.filter((ach: UnlockedBadge) => !shownSet.has(ach.id))

          if (newBadges.length > 0) {
            setQueue(prev => {
              // Avoid adding duplicates to the queue
              const currentIds = new Set(prev.map(p => p.id))
              const filteredNew = newBadges.filter((b: UnlockedBadge) => !currentIds.has(b.id))
              return [...prev, ...filteredNew]
            })
          }
        }
      } catch (err) {
        console.error('[AchievementNotification] Error checking achievements:', err)
      }
    }

    // Run check on mount
    checkForNewBadges()

    // Periodically poll for new achievements in the background (every 10 seconds)
    // to capture them immediately after finishing a workout
    const interval = setInterval(checkForNewBadges, 10000)
    return () => clearInterval(interval)
  }, [])

  // Manage queue transition
  useEffect(() => {
    if (!currentBadge && queue.length > 0 && !isVisible) {
      const next = queue[0]
      setCurrentBadge(next)
      setQueue(prev => prev.slice(1))
      setIsVisible(true)
    }
  }, [queue, currentBadge, isVisible])

  const handleDismiss = () => {
    setIsVisible(false)
  }

  const handleExitComplete = () => {
    if (currentBadge) {
      // Mark as shown in localStorage
      const shownRaw = localStorage.getItem('gymos_shown_achievements')
      const shown = shownRaw ? JSON.parse(shownRaw) : []
      if (!shown.includes(currentBadge.id)) {
        shown.push(currentBadge.id)
        localStorage.setItem('gymos_shown_achievements', JSON.stringify(shown))
      }
    }
    // Set currentBadge to null to trigger the next item in the queue
    setCurrentBadge(null)
  }

  return (
    <AnimatePresence onExitComplete={handleExitComplete}>
      {isVisible && currentBadge && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
          
          {/* Backdrop Blur */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleDismiss}
            className="absolute inset-0 bg-matte-black/90 backdrop-blur-md"
          />

          {/* Animated Glow Halo */}
          <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden">
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ 
                scale: [1, 1.3, 1],
                opacity: [0.15, 0.35, 0.15]
              }}
              transition={{ 
                repeat: Infinity, 
                duration: 4, 
                ease: "easeInOut" 
              }}
              className="w-[450px] h-[450px] rounded-full bg-[radial-gradient(circle,rgba(34,197,94,0.3)_0%,rgba(0,0,0,0)_70%)] filter blur-xl"
            />
          </div>

          {/* Core Congrats Card */}
          <motion.div
            initial={{ scale: 0.85, y: 30, opacity: 0 }}
            animate={{ 
              scale: 1, 
              y: 0, 
              opacity: 1,
              transition: { type: "spring", stiffness: 260, damping: 20 }
            }}
            exit={{ scale: 0.9, y: -20, opacity: 0 }}
            className="relative w-full max-w-md bg-zinc-950/80 border border-forest-green/30 rounded-[2.5rem] p-8 text-center shadow-[0_0_50px_rgba(34,197,94,0.15)] overflow-hidden glass"
          >
            
            {/* Sparkle Particles Layer */}
            <div className="absolute inset-0 pointer-events-none">
              {[...Array(12)].map((_, i) => {
                const angle = (i * 360) / 12
                const delay = i * 0.1
                return (
                  <motion.div
                    key={i}
                    initial={{ scale: 0, x: 0, y: 0, opacity: 0 }}
                    animate={{ 
                      scale: [0, 1, 0],
                      x: Math.cos((angle * Math.PI) / 180) * 120,
                      y: Math.sin((angle * Math.PI) / 180) * 120,
                      opacity: [0, 1, 0]
                    }}
                    transition={{
                      duration: 1.5,
                      delay: delay,
                      repeat: Infinity,
                      repeatDelay: 0.8
                    }}
                    className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-forest-green shadow-[0_0_10px_#22c55e]"
                  />
                )
              })}
            </div>

            {/* Glowing Trophy Badge Icon */}
            <div className="relative w-24 h-24 mx-auto mb-6 flex items-center justify-center">
              <motion.div
                initial={{ rotate: -15, scale: 0.5 }}
                animate={{ rotate: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 200, delay: 0.2 }}
                className="w-20 h-20 bg-forest-green/10 border-2 border-forest-green/40 rounded-full flex items-center justify-center shadow-[0_0_30px_rgba(34,197,94,0.2)]"
              >
                <span className="text-5xl select-none filter drop-shadow-[0_4px_10px_rgba(0,0,0,0.5)]">
                  {currentBadge.icon}
                </span>
              </motion.div>
              <div className="absolute -top-1 -right-1 w-6 h-6 bg-forest-green rounded-full flex items-center justify-center shadow-lg border border-zinc-950">
                <Sparkles className="w-3.5 h-3.5 text-white fill-white" />
              </div>
            </div>

            {/* Header Text */}
            <div className="space-y-1 mb-5">
              <span className="text-[10px] font-black uppercase tracking-[0.4em] text-forest-green animate-pulse">
                System Command
              </span>
              <h2 className="text-2xl font-black text-white uppercase tracking-tight">
                Achievement Unlocked
              </h2>
            </div>

            {/* Main Badge Display */}
            <div className="bg-white/[0.02] border border-white/5 rounded-2xl p-5 mb-8">
              <h3 className="text-lg font-black text-white uppercase tracking-wide">
                {currentBadge.title}
              </h3>
              <p className="text-xs text-white/40 font-medium mt-1.5 leading-relaxed">
                {currentBadge.description}
              </p>
            </div>

            {/* Dismiss Button */}
            <Button
              onClick={handleDismiss}
              className="w-full h-12 bg-forest-green hover:bg-forest-green/90 text-white font-black uppercase tracking-widest text-xs rounded-xl shadow-lg shadow-forest-green/20 group active:scale-[0.98] transition-all"
            >
              Confirm Log <Check className="w-4 h-4 ml-2 group-hover:scale-110 transition-transform" />
            </Button>

          </motion.div>

        </div>
      )}
    </AnimatePresence>
  )
}
