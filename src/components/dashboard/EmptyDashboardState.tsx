'use client'

import { Activity, Plus, Dumbbell } from 'lucide-react'
import { Button } from '@/components/ui/button'
import Link from 'next/link'

export function EmptyDashboardState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 text-center">
      <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center mb-6">
        <Dumbbell className="w-12 h-12 text-primary" />
      </div>
      <h3 className="text-2xl font-bold mb-2">No workout data yet</h3>
      <p className="text-muted-foreground mb-8 max-w-md">
        Log your first session to begin AI progression tracking. Our system will analyze your performance and suggest progressive overload.
      </p>
      
      <div className="flex gap-4">
        <Link href="/dashboard/workouts">
          <Button size="lg" className="h-14 px-8 rounded-2xl font-bold bg-primary text-white">
            <Plus className="w-5 h-5 mr-2" />
            Create Workout Split
          </Button>
        </Link>
        <Link href="/dashboard/workouts/active">
          <Button variant="outline" size="lg" className="h-14 px-8 rounded-2xl font-bold">
            <Activity className="w-5 h-5 mr-2" />
            Quick Start Empty Session
          </Button>
        </Link>
      </div>
    </div>
  )
}
