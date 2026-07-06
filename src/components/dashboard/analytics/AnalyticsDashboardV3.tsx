
'use client'

import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { AnalyticsV3Data } from '@/services/analytics-service'
import { OverviewTab } from './v3/OverviewTab'
import { MuscleGroupTab } from './v3/MuscleGroupTab'

interface AnalyticsDashboardV3Props {
  data: AnalyticsV3Data
}

export function AnalyticsDashboardV3({ data }: AnalyticsDashboardV3Props) {
  const [activeTab, setActiveTab] = useState('Overview')
  
  const muscleGroups = [
    'Chest', 
    'Back', 
    'Shoulders', 
    'Biceps', 
    'Triceps', 
    'Forearms',
    'Core',
    'Legs',
    'Quads',
    'Hamstrings',
    'Calves',
    'Glutes',
    'Traps',
    'Lower Back'
  ]
  // Only show tabs for groups that have data
  const availableGroups = muscleGroups.filter(g => data.muscleGroups[g])
  const tabs = ['Overview', ...availableGroups]

  return (
    <div className="space-y-12">
      {/* TABS NAVIGATION */}
      <div className="flex flex-wrap gap-2 sm:gap-4 pb-2 sm:pb-4 border-b border-white/5 scrollbar-hide overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`
              text-base sm:text-lg font-bold px-4 sm:px-6 py-2 rounded-full transition-all duration-300 whitespace-nowrap
              ${activeTab === tab 
                ? 'bg-white text-black' 
                : 'text-muted-foreground hover:text-white hover:bg-white/5'}
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* TAB CONTENT */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -20 }}
          transition={{ duration: 0.3 }}
        >
          {activeTab === 'Overview' ? (
            <OverviewTab data={data} />
          ) : (
            <MuscleGroupTab 
              groupName={activeTab} 
              data={data.muscleGroups[activeTab]} 
            />
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}
