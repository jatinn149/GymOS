"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";

export function ProblemSectionV3() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start end", "end start"],
  });

  const items = [
    "THEIR REPS",
    "THEIR WEIGHTS",
    "THEIR PROGRESS",
    "THEIR HYDRATION",
    "THEIR RECOVERY"
  ];

  return (
    <section ref={containerRef} className="relative py-40 bg-matte-black overflow-hidden">
      <div className="max-w-7xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
          <div className="space-y-12">
            <h2 className="text-5xl md:text-7xl font-heading font-black tracking-tighter leading-none text-white uppercase">
              MOST PEOPLE <br />
              <span className="text-white/20">FORGET</span>
            </h2>
            
            <div className="space-y-4">
              {items.map((item, index) => {
                // Individual scroll triggers for each line
                return (
                  <motion.div
                    key={item}
                    initial={{ opacity: 1, filter: "blur(0px)" }}
                    whileInView={{ opacity: 0.1, filter: "blur(10px)" }}
                    viewport={{ margin: "-20% 0px -40% 0px" }}
                    transition={{ duration: 1, delay: index * 0.1 }}
                    className="text-3xl md:text-5xl font-heading font-bold tracking-tighter text-white uppercase border-b border-white/5 pb-4"
                  >
                    {item}
                  </motion.div>
                );
              })}
            </div>
          </div>

          <motion.div 
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            transition={{ duration: 1.5, ease: "easeOut" }}
            className="glass p-12 rounded-[3rem] border-white/5 relative group"
          >
            <div className="absolute -top-10 -right-10 w-40 h-40 bg-forest-green/20 blur-[60px] rounded-full group-hover:bg-forest-green/40 transition-colors" />
            
            <div className="space-y-8 relative z-10">
               <div className="w-12 h-12 rounded-2xl bg-forest-green flex items-center justify-center text-white">
                  <div className="w-6 h-6 border-2 border-white rounded-full border-t-transparent animate-spin-slow" />
               </div>
               
               <h3 className="text-4xl font-heading font-black tracking-tight text-white uppercase">
                 GYMOS REMEMBERS <br />
                 EVERYTHING.
               </h3>
               
               <p className="text-lg text-white/40 font-medium leading-relaxed">
                 Every gram of protein. Every liter of water. Every set taken to failure. <br /><br />
                 GymOS captures the raw data of your evolution and transforms it into tactical intelligence.
               </p>

               <div className="pt-8 border-t border-white/10 flex gap-4">
                  <div className="space-y-1">
                     <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Active Capture</div>
                     <div className="text-xs font-bold text-forest-green">ENCRYPTED</div>
                  </div>
                  <div className="space-y-1">
                     <div className="text-[8px] font-black text-white/20 uppercase tracking-widest">Logic Engine</div>
                     <div className="text-xs font-bold text-forest-green">NEURAL</div>
                  </div>
               </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
