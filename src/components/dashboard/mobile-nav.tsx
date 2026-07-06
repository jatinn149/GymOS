'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { 
  Activity, 
  LayoutDashboard, 
  Calendar, 
  BarChart3, 
  Settings, 
  Dumbbell,
  Beaker
} from 'lucide-react'
import { cn } from '@/lib/utils'

const menuItems = [
  { icon: LayoutDashboard, label: 'Dashboard', href: '/dashboard' },
  { icon: Dumbbell, label: 'Workouts', href: '/dashboard/workouts' },
  { icon: Beaker, label: 'Recovery', href: '/dashboard/supplements' },
  { icon: BarChart3, label: 'Progress', href: '/dashboard/analytics' },
  { icon: Calendar, label: 'History', href: '/dashboard/history' },
]

export function MobileNav() {
  const pathname = usePathname()

  // Do not show on settings or active workout to maximize screen real estate
  if (pathname === '/dashboard/settings' || pathname.includes('/active')) {
    return null
  }

  return (
    <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 glass-dark border-t border-white/10 pb-safe">
      <nav className="flex items-center justify-around px-2 h-20">
        {menuItems.map((item) => {
          const isActive = pathname === item.href
          
          return (
            <Link 
              key={item.href} 
              href={item.href}
              className="flex-1 flex flex-col items-center justify-center gap-1.5 h-full relative"
            >
              {isActive && (
                <motion.div
                  layoutId="mobile-nav-indicator"
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-1 rounded-b-full bg-forest-green"
                />
              )}
              
              <div className={cn(
                "w-10 h-10 rounded-xl flex items-center justify-center transition-all",
                isActive ? "bg-forest-green/20" : "bg-transparent"
              )}>
                <item.icon className={cn(
                  "w-6 h-6 transition-colors",
                  isActive ? "text-forest-green" : "text-white/40"
                )} />
              </div>
              
              <span className={cn(
                "text-[9px] font-black uppercase tracking-widest transition-colors",
                isActive ? "text-forest-green" : "text-white/40"
              )}>
                {item.label}
              </span>
            </Link>
          )
        })}
      </nav>
    </div>
  )
}
