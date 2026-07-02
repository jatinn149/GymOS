
import { motion } from 'framer-motion'
import { AnalyticsV3Data } from '@/services/analytics-service'
import { TrendingUp, Activity, Battery, Trophy, Target, History } from 'lucide-react'

export function OverviewTab({ data }: { data: AnalyticsV3Data }) {
  const { overview, relativeDevelopment } = data

  const stats = [
    {
      label: 'Strength Trend',
      value: `${overview.overallStrengthTrend > 0 ? '+' : ''}${overview.overallStrengthTrend}%`,
      icon: TrendingUp,
      color: 'text-blue-400'
    },
    {
      label: 'Weekly Volume',
      value: `${(overview.weeklyVolume / 1000).toFixed(1)}t`,
      icon: Activity,
      color: 'text-purple-400'
    },
    {
      label: 'Recovery Status',
      value: overview.recoveryStatus,
      icon: Battery,
      color: overview.recoveryStatus === 'Good' ? 'text-green-400' : 'text-yellow-400'
    }
  ]

  const highlights = [
    {
      label: 'Most Improved',
      value: overview.mostImprovedMuscle,
      icon: Trophy,
      sub: 'Top progression'
    },
    {
      label: 'Weakest Progressing',
      value: overview.weakestProgressingMuscle,
      icon: Target,
      sub: 'Needs attention'
    }
  ]

  return (
    <div className="space-y-12">
      {/* PRIMARY STATS */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {stats.map((stat) => (
          <div key={stat.label} className="glass rounded-[2.5rem] p-8 border-white/5 space-y-4">
            <stat.icon className={`w-8 h-8 ${stat.color}`} />
            <div>
              <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs">{stat.label}</p>
              <h4 className="text-4xl sm:text-5xl font-black mt-1">{stat.value}</h4>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12">
        {/* RELATIVE DEVELOPMENT */}
        <section className="space-y-6 md:space-y-8">
          <h3 className="text-[10px] md:text-xs font-black tracking-[0.3em] text-muted-foreground uppercase ml-1">Relative Development</h3>
          <div className="glass rounded-[2rem] md:rounded-[2.5rem] p-6 md:p-8 border-white/5 space-y-6 overflow-hidden">
            {relativeDevelopment.map((item) => (
              <div key={item.muscle} className="space-y-2">
                <div className="flex justify-between items-end">
                  <span className="text-base md:text-lg font-bold">{item.muscle}</span>
                  <span className={`font-black text-sm md:text-base ${item.change >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                    {item.change >= 0 ? '+' : ''}{item.change}%
                  </span>
                </div>
                <div className="h-2.5 md:h-3 bg-white/5 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    whileInView={{ width: `${Math.min(100, Math.max(10, 50 + item.change * 2))}%` }}
                    className={`h-full ${item.change >= 0 ? 'bg-white' : 'bg-red-500/50'}`}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* RECENT PRs */}
        <section className="space-y-6 md:space-y-8">
          <h3 className="text-[10px] md:text-xs font-black tracking-[0.3em] text-muted-foreground uppercase ml-1">Recent PRs</h3>
          <div className="space-y-4">
            {overview.recentPRs.map((pr, idx) => (
              <div key={idx} className="glass rounded-2xl md:rounded-3xl p-5 md:p-6 border-white/5 flex items-center justify-between gap-4 overflow-hidden">
                <div className="flex items-center gap-3 md:gap-4 truncate">
                  <div className="w-10 h-10 md:w-12 md:h-12 rounded-xl md:rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                    <History className="w-5 h-5 md:w-6 md:h-6 text-muted-foreground" />
                  </div>
                  <div className="truncate">
                    <h5 className="font-bold text-sm md:text-lg truncate">{pr.exerciseName}</h5>
                    <p className="text-xs md:text-sm text-muted-foreground">{new Date(pr.date).toLocaleDateString()}</p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <p className="text-xl md:text-2xl font-black">{pr.weight}kg</p>
                  <p className="text-xs md:text-sm text-muted-foreground">{pr.reps} reps</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* HIGHLIGHTS */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {highlights.map((h) => (
          <div key={h.label} className="glass rounded-[2.5rem] p-8 border-white/5 flex items-center gap-8">
            <div className="w-20 h-20 rounded-[2rem] bg-white/5 flex items-center justify-center shrink-0">
              <h.icon className="w-10 h-10 text-muted-foreground" />
            </div>
            <div>
              <p className="text-muted-foreground font-medium uppercase tracking-widest text-xs">{h.label}</p>
              <h4 className="text-3xl sm:text-4xl font-black mt-1">{h.value}</h4>
              <p className="text-sm text-muted-foreground mt-1">{h.sub}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
