"use client";

import { motion } from "framer-motion";
import { Section } from "./section";
import { Glow } from "./glow";

export function AssistantSection() {
  return (
    <Section className="overflow-visible">
      <Glow className="bottom-0 right-1/4" opacity={0.1} size={600} />
      
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
        <div className="order-2 lg:order-1 relative h-[500px] flex items-center justify-center">
          {/* Floating UI Mockups */}
          <motion.div
            initial={{ y: 20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8 }}
            className="absolute top-0 left-0 w-72 h-48 glass rounded-3xl p-6 shadow-2xl z-20"
          >
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-forest-green/20 flex items-center justify-center">
                <div className="w-4 h-4 rounded-full bg-emerald-green animate-pulse" />
              </div>
              <div>
                <div className="text-xs text-muted-foreground">AI ANALYZING</div>
                <div className="text-sm font-bold">Current Session</div>
              </div>
            </div>
            <div className="space-y-3">
              <div className="h-2 w-full bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  whileInView={{ width: "70%" }}
                  transition={{ duration: 1, delay: 0.5 }}
                  className="h-full bg-emerald-green" 
                />
              </div>
              <div className="h-2 w-3/4 bg-white/5 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  whileInView={{ width: "45%" }}
                  transition={{ duration: 1, delay: 0.7 }}
                  className="h-full bg-forest-green" 
                />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ y: -20, opacity: 0 }}
            whileInView={{ y: 0, opacity: 1 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="absolute bottom-10 right-0 w-80 h-56 glass-dark rounded-3xl p-8 border-white/10 shadow-2xl z-10"
          >
            <div className="text-forest-green font-bold text-xs tracking-widest mb-2">NEW PR DETECTED</div>
            <div className="text-4xl font-black mb-1 italic">120.5 <span className="text-lg font-normal not-italic text-muted-foreground">kg</span></div>
            <div className="text-sm text-muted-foreground">Bench Press • Top Set</div>
            
            <div className="mt-6 flex gap-1">
              {[1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="h-8 w-1 bg-forest-green/30 rounded-full" />
              ))}
              <div className="h-8 w-1 bg-emerald-green rounded-full glow-green" />
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-8 w-1 bg-white/5 rounded-full" />
              ))}
            </div>
          </motion.div>

          {/* Central Glow Orb */}
          <div className="w-64 h-64 rounded-full bg-forest-green/20 blur-[80px] animate-pulse" />
        </div>

        <div className="order-1 lg:order-2">
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-8">
            The AI <br />
            <span className="text-gradient-green">Assistant.</span>
          </h2>
          <p className="text-xl text-muted-foreground leading-relaxed space-y-4">
            It remembers every set, every rep, and every PR so you don't have to. 
            The system tracks your volume and intensity in real-time, providing 
            instant feedback on your performance.
          </p>
          <ul className="mt-8 space-y-4">
            {["Real-time PR Tracking", "Automatic Volume Analysis", "Intelligent Rest Timers"].map((item, i) => (
              <li key={i} className="flex items-center gap-3 text-lg font-medium text-white/80">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-green" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Section>
  );
}
