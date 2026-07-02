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
  LogOut,
  Dumbbell,
  Beaker,
  ShieldCheck,
  Cpu
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase'

const menuItems = [
  { icon: LayoutDashboard, label: 'DASHBOARD', href: '/dashboard' },
  { icon: Dumbbell, label: 'WORKOUTS', href: '/dashboard/workouts' },
  { icon: Calendar, label: 'HISTORY', href: '/dashboard/history' },
  { icon: BarChart3, label: 'ANALYTICS', href: '/dashboard/analytics' },
  { icon: Beaker, label: 'SUPPLEMENTS', href: '/dashboard/supplements' },
  { icon: Settings, label: 'SETTINGS', href: '/dashboard/settings' },
]

export function Sidebar() {
  const pathname = usePathname()
  const supabase = createClient()

  const handleLogout = async () => {
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  return (
    <aside className="hidden md:flex w-72 border-r border-white/5 bg-matte-black flex-col relative overflow-hidden">
      {/* HUD DECO */}
      <div className="absolute top-0 right-0 w-px h-full bg-gradient-to-b from-transparent via-forest-green/20 to-transparent" />
      
      <div className="p-8">
        <Link href="/dashboard" className="flex items-center gap-4 group">
          <div className="flex items-center justify-center w-10 h-10 rounded-sm bg-forest-green relative">
             <div className="absolute -top-1 -left-1 w-2 h-2 border-t border-l border-white/40" />
             <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b border-r border-white/40" />
             <ShieldCheck className="w-6 h-6 text-white" />
          </div>
          <div className="flex flex-col">
             <span className="text-xl font-heading font-black tracking-tighter text-white uppercase leading-none">GymOS</span>
             <span className="text-[8px] font-black text-white/20 uppercase tracking-[0.4em] mt-1">v3.0.0 Alpha</span>
          </div>
        </Link>
      </div>

      <div className="px-6 py-4">
         <div className="text-[8px] font-black text-white/20 uppercase tracking-[0.5em] mb-6 px-4">Navigation</div>
         <nav className="space-y-1">
           {menuItems.map((item) => {
             const isActive = pathname === item.href
             return (
               <Link key={item.href} href={item.href}>
                 <div className={cn(
                   "flex items-center gap-4 px-5 py-4 transition-all group relative",
                   isActive 
                     ? "bg-white/[0.03] text-white" 
                     : "text-white/40 hover:text-white/80 hover:bg-white/[0.01]"
                 )}>
                   {isActive && (
                      <motion.div
                        layoutId="sidebar-active-indicator"
                        className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-forest-green"
                      />
                   )}
                   <item.icon className={cn(
                     "w-4 h-4 transition-colors",
                     isActive ? "text-forest-green" : "text-white/20 group-hover:text-white/40"
                   )} />
                   <span className="text-[10px] font-black tracking-[0.3em] uppercase">{item.label}</span>
                   
                   {isActive && (
                      <div className="ml-auto flex gap-1">
                         <div className="w-1 h-1 rounded-full bg-forest-green animate-pulse" />
                      </div>
                   )}
                 </div>
               </Link>
             )
           })}
         </nav>
      </div>

      <div className="mt-auto p-8 border-t border-white/5 space-y-8">
        <div className="space-y-4">
           <div className="flex items-center justify-between text-[8px] font-black text-white/20 uppercase tracking-widest">
              <span>Core Sync</span>
              <span className="text-forest-green">ESTABLISHED</span>
           </div>
           <div className="h-0.5 w-full bg-white/5 rounded-full overflow-hidden">
              <motion.div 
                 animate={{ x: ["-100%", "100%"] }}
                 transition={{ duration: 3, repeat: Infinity, ease: "linear" }}
                 className="h-full w-1/3 bg-forest-green/40"
              />
           </div>
        </div>

        <button 
          className="w-full flex items-center gap-4 px-5 py-2 text-white/20 hover:text-red-500 transition-colors group"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4 group-hover:rotate-180 transition-transform duration-500" />
          <span className="text-[10px] font-black tracking-[0.3em] uppercase">Disconnect</span>
        </button>
      </div>
    </aside>
  )
}
