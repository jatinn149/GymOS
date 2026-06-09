
import { MuscleGroupAnalyticsV3, ExercisePerformanceV3 } from '@/services/analytics-service'
import { Activity, Battery, TrendingUp, Trophy, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react'
import { ExerciseIntelligencePanel } from './ExerciseIntelligencePanel'
import { useState } from 'react'

export function MuscleGroupTab({ groupName, data }: { groupName: string, data: MuscleGroupAnalyticsV3 }) {
  const [selectedExercise, setSelectedExercise] = useState<ExercisePerformanceV3 | null>(null)

  const stats = [
    {
      label: 'Recovery Status',
      value: data.recoveryStatus,
      sub: `${data.recoveryPercentage}% recovered`,
      icon: Battery,
      color: data.recoveryStatus === 'Recovered' ? 'text-green-400' : 'text-yellow-400'
    },
    {
      label: 'Weekly Volume',
      value: `${data.weeklyVolumeSets} Sets`,
      sub: `${(data.weeklyVolumeKg / 1000).toFixed(1)}t total`,
      icon: Activity,
      color: 'text-purple-400'
    },
    {
      label: 'Strength Trend',
      value: `${data.strengthTrend > 0 ? '+' : ''}${data.strengthTrend}%`,
      sub: 'Last 7 days vs previous',
      icon: TrendingUp,
      color: 'text-blue-400'
    },
    {
      label: 'Recent PRs',
      value: data.recentPRCount,
      sub: 'Last 7 days',
      icon: Trophy,
      color: 'text-yellow-400'
    }
  ]

  return (
    <div className="space-y-12">
      <div className="flex justify-between items-center">
        <h3 className="text-4xl sm:text-5xl font-black uppercase tracking-tighter">{groupName}</h3>
      </div>

      {/* MUSCLE GROUP STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat) => (
          <div key={stat.label} className="glass rounded-3xl p-6 border-white/5 space-y-2">
            <div className="flex items-center gap-3">
              <stat.icon className={`w-5 h-5 ${stat.color}`} />
              <span className="text-xs font-black tracking-widest text-muted-foreground uppercase">{stat.label}</span>
            </div>
            <div>
              <h4 className="text-3xl font-black">{stat.value}</h4>
              <p className="text-sm text-muted-foreground">{stat.sub}</p>
            </div>
          </div>
        ))}
      </div>

      {/* AI COACH PANEL */}
      <section className="space-y-8">
        <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase ml-1">Coach Insights</h3>
        <div className="glass rounded-[2.5rem] p-6 sm:p-10 border-white/5 bg-gradient-to-br from-white/[0.02] to-transparent">
          <div className="max-w-3xl space-y-6">
            <div className="inline-flex items-center gap-2 px-4 py-1 rounded-full bg-white/5 text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              <Activity className="w-3 h-3" />
              Intelligence Feed
            </div>
            <h4 className="text-2xl sm:text-3xl font-black tracking-tight leading-tight">
              {data.coachInsights || `Your ${groupName} volume is healthy. ${data.exercises.length > 0 ? data.exercises[0].name : 'Primary movements'} continue to drive the majority of your hypertrophy stimulus.`}
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
              <div className="p-6 rounded-3xl bg-white/5 space-y-2">
                <p className="text-xs font-black text-muted-foreground uppercase tracking-widest">Key Observation</p>
                <p className="text-lg font-bold">
                  {data.exercises[0]?.progressionTrend === 'Improving' 
                    ? `${data.exercises[0].name} continues to show strong linear progression.`
                    : `${data.exercises[0]?.name || 'Your main lift'} is showing consistent output with stable e1RM.`}
                </p>
              </div>
              <div className="p-6 rounded-3xl bg-white/5 space-y-2 border border-white/5">
                <p className="text-xs font-black text-white uppercase tracking-widest">Next Target</p>
                <p className="text-lg font-bold">
                  {data.exercises[0] 
                    ? `Aim for ${data.exercises[0].bestSet.weight + 2.5}kg on ${data.exercises[0].name} next session.`
                    : 'Maintain current volume for optimal recovery.'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* EXERCISE PERFORMANCE TABLE */}
      <section className="space-y-8">
        <h3 className="text-xs font-black tracking-[0.3em] text-muted-foreground uppercase ml-1">Exercise Performance</h3>
        <div className="grid grid-cols-1 gap-4">
          {data.exercises.map((ex) => (
            <button
              key={ex.name}
              onClick={() => setSelectedExercise(ex)}
              className="glass rounded-[2rem] p-6 sm:p-8 border-white/5 hover:bg-white/[0.02] transition-all text-left group"
            >
              <div className="grid grid-cols-1 md:grid-cols-4 gap-6 sm:gap-8 items-center">
                <div className="md:col-span-1 space-y-1">
                  <h5 className="text-xl font-bold group-hover:text-white transition-colors">{ex.name}</h5>
                  <div className="flex items-center gap-2">
                    <div className="h-1.5 w-12 bg-white/5 rounded-full overflow-hidden">
                       <div className="h-full bg-white" style={{ width: `${ex.volumeContribution}%` }} />
                    </div>
                    <span className="text-[10px] text-muted-foreground uppercase font-black">{ex.volumeContribution}% Contribution</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4 sm:gap-8 md:col-span-2">
                  <div>
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-1">Current e1RM</p>
                    <p className="text-2xl font-black">{ex.currentE1RM}kg</p>
                    <div className="flex items-center gap-1 mt-1">
                      {ex.change30Day > 0 ? (
                        <>
                          <ArrowUpRight className="w-3 h-3 text-green-400" />
                          <span className="text-xs text-green-400 font-bold">+{ex.change30Day}kg</span>
                        </>
                      ) : ex.change30Day < 0 ? (
                        <>
                          <ArrowDownRight className="w-3 h-3 text-red-400" />
                          <span className="text-xs text-red-400 font-bold">{ex.change30Day}kg</span>
                        </>
                      ) : (
                        <>
                          <Minus className="w-3 h-3 text-muted-foreground" />
                          <span className="text-xs text-muted-foreground font-bold">No change</span>
                        </>
                      )}
                      <span className="text-[10px] text-muted-foreground ml-1 uppercase">(30D)</span>
                    </div>
                  </div>
                  <div>
                    <p className="text-xs font-black text-muted-foreground uppercase tracking-widest mb-1">Best Set</p>
                    <p className="text-2xl font-black">{ex.bestSet.weight}kg × {ex.bestSet.reps}</p>
                    <p className="text-xs text-muted-foreground mt-1 uppercase font-black tracking-tighter">Personal Best</p>
                  </div>
                </div>

                <div className="md:text-right">
                  <div className={`
                    inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest
                    ${ex.progressionTrend === 'Improving' ? 'bg-green-500/10 text-green-400' : 
                      ex.progressionTrend === 'Declining' ? 'bg-red-500/10 text-red-400' : 'bg-white/5 text-muted-foreground'}
                  `}>
                    {ex.progressionTrend === 'Improving' && <ArrowUpRight className="w-3 h-3" />}
                    {ex.progressionTrend === 'Declining' && <ArrowDownRight className="w-3 h-3" />}
                    {ex.progressionTrend === 'Stable' && <Minus className="w-3 h-3" />}
                    {ex.progressionTrend}
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {selectedExercise && (
        <ExerciseIntelligencePanel 
          exercise={selectedExercise} 
          onClose={() => setSelectedExercise(null)} 
        />
      )}
    </div>
  )
}
