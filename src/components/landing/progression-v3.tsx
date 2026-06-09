"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export function ProgressionSectionV3() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const weeks = [
    { week: "WEEK 01", weight: 60, reps: 8, label: "BASE" },
    { week: "WEEK 03", weight: 65, reps: 8, label: "ADAPTATION" },
    { week: "WEEK 06", weight: 70, reps: 8, label: "STRENGTH" },
    { week: "WEEK 12", weight: 82.5, reps: 6, label: "ELITE" }
  ];

  return (
    <section ref={containerRef} className="relative h-[400vh] bg-matte-black">
      <div className="sticky top-0 h-screen flex flex-col items-center justify-center overflow-hidden">
        <div className="absolute inset-0 z-0">
           <div className="absolute top-0 left-0 w-full h-px bg-white/5" />
           <div className="absolute bottom-0 left-0 w-full h-px bg-white/5" />
           <div className="absolute left-1/2 top-0 w-px h-full bg-white/5" />
        </div>

        <div className="relative z-10 text-center space-y-20 max-w-4xl px-6 w-full">
           <motion.div
             initial={{ opacity: 0 }}
             whileInView={{ opacity: 1 }}
             className="text-[10px] font-black tracking-[0.6em] text-white/20 uppercase"
           >
              Progression Simulation
           </motion.div>

           <div className="grid grid-cols-1 gap-4">
              {weeks.map((data, index) => {
                 const step = 1 / weeks.length;
                 const start = index * step;
                 const end = (index + 1) * step;
                 
                 const opacity = useTransform(scrollYProgress, [start, start + step * 0.2, end - step * 0.2, end], [0, 1, 1, 0]);
                 const scale = useTransform(scrollYProgress, [start, start + step * 0.5, end], [0.8, 1, 1.2]);
                 const blur = useTransform(scrollYProgress, [start, start + step * 0.2, end - step * 0.2, end], ["10px", "0px", "0px", "10px"]);

                 return (
                    <motion.div
                      key={data.week}
                      style={{ opacity, scale, filter: blur }}
                      className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none"
                    >
                       <div className="space-y-2 mb-8">
                          <div className="text-forest-green font-black text-xs tracking-widest">{data.label} PHASE</div>
                          <h4 className="text-white/40 font-mono text-lg">{data.week}</h4>
                       </div>
                       
                       <div className="flex items-baseline gap-4">
                          <div className="text-[15vw] font-heading font-black text-white leading-none tabular-nums">
                            {data.weight}
                          </div>
                          <div className="text-4xl font-heading font-bold text-forest-green">KG</div>
                       </div>
                       
                       <div className="mt-8 px-10 py-4 glass rounded-full border-white/5 text-xl font-bold tracking-tighter uppercase">
                          Target: {data.reps} Reps @ RPE 9
                       </div>

                       <div className="mt-20 grid grid-cols-3 gap-20 opacity-20">
                          <div className="text-center">
                             <div className="text-[8px] font-bold uppercase tracking-widest mb-1">Volume</div>
                             <div className="text-sm font-mono">{data.weight * data.reps * 3}kg</div>
                          </div>
                          <div className="text-center">
                             <div className="text-[8px] font-bold uppercase tracking-widest mb-1">Velocity</div>
                             <div className="text-sm font-mono">0.{8 - index}m/s</div>
                          </div>
                          <div className="text-center">
                             <div className="text-[8px] font-bold uppercase tracking-widest mb-1">Neural</div>
                             <div className="text-sm font-mono">{80 + (index * 5)}%</div>
                          </div>
                       </div>
                    </motion.div>
                 );
              })}
           </div>
        </div>
        
        {/* Dynamic HUD lines */}
        <div className="absolute top-1/2 left-0 w-full flex justify-between px-10 pointer-events-none">
           <div className="w-40 h-px bg-gradient-to-r from-forest-green to-transparent opacity-20" />
           <div className="w-40 h-px bg-gradient-to-l from-forest-green to-transparent opacity-20" />
        </div>
      </div>
    </section>
  );
}
