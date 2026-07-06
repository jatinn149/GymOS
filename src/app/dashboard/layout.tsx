import { Sidebar } from '@/components/dashboard/sidebar'
import { MobileNav } from '@/components/dashboard/mobile-nav'
import { AchievementNotification } from '@/components/dashboard/AchievementNotification'

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <div className="flex min-h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto pb-24 md:pb-0 relative">
        {children}
      </main>
      <MobileNav />
      <AchievementNotification />
    </div>
  )
}
