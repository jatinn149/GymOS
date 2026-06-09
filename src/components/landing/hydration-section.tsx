"use client";

import { motion } from "framer-motion";
import { Section } from "./section";
import { Glow } from "./glow";

export function HydrationSection() {
  return (
    <Section>
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-24 items-center">
        <div>
          <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-8">
            Beyond the <br />
            <span className="text-muted-foreground italic">Training Floor.</span>
          </h2>
          <p className="text-xl text-muted-foreground leading-relaxed mb-12">
            Recovery happens 24/7. The system tracks your hydration, supplement 
            timing, and daily habits to ensure your body is always ready for the next session.
          </p>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="p-6 rounded-2xl bg-charcoal border border-white/5">
              <div className="text-emerald-green text-sm font-bold mb-1">CREATINE</div>
              <div className="text-2xl font-bold">5g Daily</div>
            </div>
            <div className="p-6 rounded-2xl bg-charcoal border border-white/5">
              <div className="text-emerald-green text-sm font-bold mb-1">WATER</div>
              <div className="text-2xl font-bold">3.5L Target</div>
            </div>
          </div>
        </div>

        <div className="relative">
          <Glow className="top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" opacity={0.15} size={500} />
          
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: 50 }}
                whileInView={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.2 }}
                className="glass p-6 rounded-2xl flex items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-forest-green/20 flex items-center justify-center text-emerald-green">
                    {i === 1 ? "💧" : i === 2 ? "💊" : "⏰"}
                  </div>
                  <div>
                    <div className="font-bold">{i === 1 ? "Hydration Goal" : i === 2 ? "Supplements" : "Recovery Window"}</div>
                    <div className="text-sm text-muted-foreground">{i === 1 ? "85% Completed" : i === 2 ? "Creatine Taken" : "Session Optimized"}</div>
                  </div>
                </div>
                <div className="text-emerald-green font-bold">DONE</div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
