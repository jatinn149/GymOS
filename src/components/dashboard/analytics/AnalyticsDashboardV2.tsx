
'use client'

import { motion } from 'framer-motion'
import { PerformanceSummary } from './PerformanceSummary'
import { KeyInsights } from './KeyInsights'
import { StrengthAnalytics } from './StrengthAnalytics'
import { VolumeAnalytics } from './VolumeAnalytics'
import { RecoveryHeatmap } from './RecoveryHeatmap'
import { PlateauTracker } from './PlateauTracker'
import { PRTimeline } from './PRTimeline'

interface AnalyticsDashboardV2Props {
  data: any
}

export function AnalyticsDashboardV2({ data }: AnalyticsDashboardV2Props) {
  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  }

  return (
    <motion.div 
      variants={container}
      initial="hidden"
      animate="show"
      className="space-y-12"
    >
      {/* SECTION 1: PERFORMANCE SUMMARY */}
      <section>
        <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Performance Summary</h3>
        <PerformanceSummary summary={data.summary} />
      </section>

      {/* SECTION 2: KEY INSIGHTS */}
      <section>
        <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Key Insights</h3>
        <KeyInsights insights={data.insights} />
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* SECTION 3: STRENGTH ANALYTICS */}
        <div className="lg:col-span-2 space-y-12">
          <section>
            <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Strength Progression</h3>
            <StrengthAnalytics analytics={data.strengthAnalytics} progression={data.progressionRates} />
          </section>

          {/* SECTION 4: VOLUME ANALYTICS */}
          <section>
            <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Volume Analytics</h3>
            <VolumeAnalytics analytics={data.volumeAnalytics} />
          </section>
        </div>

        {/* SIDEBAR: RECOVERY & PRS */}
        <div className="space-y-12">
          <section>
            <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">System Recovery</h3>
            <RecoveryHeatmap data={data.muscleRecovery} />
          </section>

          <section>
            <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Plateau Detection</h3>
            <PlateauTracker plateaus={data.plateauDetection} />
          </section>

          <section>
            <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase mb-6 ml-1">Recent PRs</h3>
            <PRTimeline prs={data.prs} />
          </section>
        </div>
      </div>
    </motion.div>
  )
}
