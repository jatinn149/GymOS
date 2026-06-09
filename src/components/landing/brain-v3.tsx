"use client";

import { motion } from "framer-motion";
import { Brain, Zap, Activity, Droplets, Scale, Sparkles } from "lucide-react";

export function BrainSectionV3() {
  const nodes = [
    { icon: Activity, label: "WORKOUT DATA" },
    { icon: Brain, label: "RECOVERY DATA" },
    { icon: Droplets, label: "HYDRATION" },
    { icon: Scale, label: "BODY MASS" },
    { icon: Zap, label: "METABOLIC STATUS" },
    { icon: Sparkles, label: "AI INFERENCE" }
  ];

  return (
    <section className="relative py-60 bg-matte-black overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 text-center">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          className="space-y-6 mb-32"
        >
          <div className="text-[10px] font-black tracking-[0.5em] text-forest-green uppercase">Integrated Intelligence</div>
          <h2 className="text-6xl md:text-8xl font-heading font-black tracking-tighter text-white uppercase leading-none">
            THE GYMOS <br />
            <span className="text-white/20">BRAIN</span>
          </h2>
        </motion.div>

        <div className="relative h-[600px] flex items-center justify-center">
           {/* Center Central Hub */}
           <motion.div 
             animate={{ 
               scale: [1, 1.1, 1],
               boxShadow: [
                 "0 0 40px rgba(15, 107, 62, 0.2)",
                 "0 0 80px rgba(15, 107, 62, 0.4)",
                 "0 0 40px rgba(15, 107, 62, 0.2)"
               ]
             }}
             transition={{ duration: 4, repeat: Infinity }}
             className="w-40 h-40 rounded-full bg-forest-green flex items-center justify-center relative z-20"
           >
              <div className="w-32 h-32 rounded-full border-2 border-white/20 border-t-white animate-spin-slow" />
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="text-[10px] font-black text-white">CORE</div>
              </div>
           </motion.div>

           {/* Orbiting Nodes */}
           {nodes.map((node, i) => {
              const angle = (i * 60) * (Math.PI / 180);
              const radius = 250;
              const x = Math.round(Math.cos(angle) * radius * 1000) / 1000;
              const y = Math.round(Math.sin(angle) * radius * 1000) / 1000;

              return (
                 <motion.div
                   key={node.label}
                   initial={{ opacity: 0, scale: 0 }}
                   whileInView={{ opacity: 1, scale: 1 }}
                   transition={{ delay: i * 0.1, duration: 0.5 }}
                   className="absolute z-10 flex flex-col items-center gap-4"
                   style={{ 
                     left: `calc(50% + ${x}px)`, 
                     top: `calc(50% + ${y}px)`,
                     transform: 'translate(-50%, -50%)'
                   }}
                 >
                    <div className="w-16 h-16 rounded-2xl glass border-white/5 flex items-center justify-center text-forest-green">
                       <node.icon className="w-6 h-6" />
                    </div>
                    <div className="text-[8px] font-black text-white/40 tracking-[0.2em] uppercase whitespace-nowrap">
                       {node.label}
                    </div>
                    
                    {/* Connection Line */}
                    <svg className="absolute top-1/2 left-1/2 -z-10 w-[400px] h-[400px] pointer-events-none" style={{ transform: 'translate(-50%, -50%)' }}>
                       <motion.line 
                         x1="200" y1="200" x2={200 + (-x)} y2={200 + (-y)}
                         stroke="rgba(15, 107, 62, 0.2)"
                         strokeWidth="1"
                         initial={{ pathLength: 0 }}
                         whileInView={{ pathLength: 1 }}
                         transition={{ duration: 1.5, delay: 0.5 }}
                       />
                    </svg>
                 </motion.div>
              );
           })}
        </div>
        
        <p className="mt-40 text-xl text-white/40 font-medium max-w-2xl mx-auto leading-relaxed uppercase tracking-tighter">
          GymOS synchronizes every biological signal into a unified training strategy. <br /><br />
          <span className="text-white">Your results are no longer a guessing game.</span>
        </p>
      </div>
    </section>
  );
}
