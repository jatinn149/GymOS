"use client";

import { motion } from "framer-motion";
import { PremiumButton } from "./premium-button";
import { Glow } from "./glow";
import { Section } from "./section";

export function HeroSection() {
  return (
    <Section fullHeight className="text-center">
      <Glow className="top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2" opacity={0.2} size={800} />
      <Glow className="bottom-0 right-0" color="bg-emerald-green" opacity={0.05} size={600} />
      
      <motion.div
        initial={{ opacity: 0, scale: 0.95, filter: "blur(10px)" }}
        animate={{ opacity: 1, scale: 1, filter: "blur(0px)" }}
        transition={{ duration: 1.2, ease: "easeOut" }}
        className="max-w-5xl mx-auto z-10"
      >
        <h1 className="text-6xl md:text-8xl lg:text-9xl font-bold tracking-tighter mb-8 text-gradient">
          Never Forget A <br className="hidden md:block" />
          <span className="text-gradient-green">Workout</span> Again.
        </h1>
        
        <p className="text-xl md:text-2xl text-muted-foreground mb-12 max-w-2xl mx-auto leading-relaxed">
          Your gym memory. Your coach. Your assistant. <br className="hidden md:block" />
          The intelligent operating system for elite performance.
        </p>
        
        <div className="flex justify-center mt-8">
          <PremiumButton onClick={() => window.location.href = '/login'}>
            JOIN NOW
          </PremiumButton>
        </div>
      </motion.div>
      
      {/* Background decoration */}
      <div className="absolute inset-0 z-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-[0.03] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:40px_40px]" />
      </div>
    </Section>
  );
}
