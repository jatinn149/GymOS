"use client";

import { motion } from "framer-motion";
import { Section } from "./section";
import { Glow } from "./glow";

export function OverloadSection() {
  return (
    <Section className="bg-graphite/30">
      <Glow className="top-0 left-1/2 -translate-x-1/2" color="bg-emerald-green" opacity={0.05} size={800} />
      
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-24">
          <h2 className="text-4xl md:text-7xl font-bold tracking-tighter mb-6">
            Progressive Overload <br className="hidden md:block" />
            <span className="text-white/40 italic">Intelligence.</span>
          </h2>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            The system calculates your next session based on yesterday's wins. 
            No more guessing what weight to put on the bar.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* Last Week Card */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-10 rounded-[2.5rem] bg-charcoal/50 border border-white/5 relative overflow-hidden group"
          >
            <div className="absolute top-0 right-0 p-8 text-xs font-bold tracking-widest text-white/20">LAST SESSION</div>
            <div className="text-sm text-forest-green font-bold mb-4">INCLINE DB PRESS</div>
            <div className="flex items-baseline gap-3">
              <span className="text-7xl font-black">32.5</span>
              <span className="text-2xl text-muted-foreground italic">kg</span>
            </div>
            <div className="text-2xl font-medium mt-2">12 reps × 4 sets</div>
            
            <div className="mt-12 h-1 w-full bg-white/5 rounded-full" />
          </motion.div>

          {/* This Week Card */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="p-10 rounded-[2.5rem] bg-forest-green/10 border border-emerald-green/20 relative overflow-hidden group shadow-[0_0_50px_rgba(15,107,62,0.1)]"
          >
            <div className="absolute top-0 right-0 p-8 text-xs font-bold tracking-widest text-emerald-green">UPCOMING SESSION</div>
            <div className="text-sm text-emerald-green font-bold mb-4">INCLINE DB PRESS</div>
            <div className="flex items-baseline gap-3">
              <span className="text-7xl font-black text-white">35</span>
              <span className="text-2xl text-emerald-green italic">kg</span>
            </div>
            <div className="text-2xl font-medium mt-2 text-white">10 reps × 4 sets</div>
            
            <div className="mt-12 h-1 w-full bg-emerald-green/20 rounded-full overflow-hidden">
              <motion.div 
                initial={{ width: 0 }}
                whileInView={{ width: "100%" }}
                transition={{ duration: 1.5, ease: "easeInOut" }}
                className="h-full bg-emerald-green glow-green" 
              />
            </div>
            
            <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-emerald-green/20 blur-[60px] rounded-full" />
          </motion.div>
        </div>
      </div>
    </Section>
  );
}
