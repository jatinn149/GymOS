"use client";

import { motion } from "framer-motion";
import { Section } from "./section";
import { Glow } from "./glow";

const problems = [
  "Weight progression stalls.",
  "Rep counts are forgotten.",
  "Hydration is neglected.",
  "Supplements are skipped.",
  "Results are left to chance."
];

export function ProblemSection() {
  return (
    <Section className="bg-matte-black border-y border-white/5">
      <Glow className="top-1/2 left-0 -translate-y-1/2" opacity={0.1} size={500} />
      
      <div className="max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-20 items-center">
          <div>
            <h2 className="text-4xl md:text-6xl font-bold tracking-tight mb-8">
              Why most <br />
              <span className="text-muted-foreground">progress stops.</span>
            </h2>
            <p className="text-xl text-muted-foreground max-w-md leading-relaxed">
              Progressive overload is the law of the gym. But without a perfect memory, 
              you're just guessing.
            </p>
          </div>
          
          <div className="space-y-6">
            {problems.map((problem, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, x: 20 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1, duration: 0.5 }}
                className="flex items-center gap-4 group"
              >
                <div className="w-2 h-2 rounded-full bg-forest-green group-hover:bg-emerald-green transition-colors" />
                <span className="text-2xl md:text-3xl font-medium text-white/40 group-hover:text-white transition-colors duration-300">
                  {problem}
                </span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </Section>
  );
}
