"use client";

import { motion } from "framer-motion";
import { PremiumButton } from "./premium-button";
import { Section } from "./section";
import { Glow } from "./glow";

export function FinalCTA() {
  return (
    <Section fullHeight className="bg-matte-black">
      <Glow className="top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" opacity={0.1} size={1000} />
      
      <div className="max-w-4xl mx-auto text-center z-10">
        <h2 className="text-5xl md:text-8xl font-bold tracking-tighter mb-10 text-gradient">
          Ready to Train <br />
          <span className="text-gradient-green italic">Smarter?</span>
        </h2>
        
        <p className="text-xl md:text-2xl text-muted-foreground mb-16 leading-relaxed max-w-2xl mx-auto">
          Join the elite few who leave nothing to chance. Start your journey with the ultimate AI gym assistant today.
        </p>
        
        <div className="flex flex-col items-center gap-6">
          <PremiumButton className="scale-125" onClick={() => window.location.href = '/login'}>
            JOIN NOW
          </PremiumButton>
          <p className="text-sm text-white/20 tracking-[0.2em] uppercase mt-8">
            Limited Beta Access
          </p>
        </div>
      </div>
      
      {/* Decorative lines */}
      <div className="absolute bottom-0 left-0 w-full h-[1px] bg-linear-to-r from-transparent via-forest-green/30 to-transparent" />
      <div className="absolute top-0 left-0 w-full h-[1px] bg-linear-to-r from-transparent via-forest-green/30 to-transparent" />
    </Section>
  );
}
