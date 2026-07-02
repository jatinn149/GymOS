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
