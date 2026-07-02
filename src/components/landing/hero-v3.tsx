"use client";

import { motion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { PremiumButton } from "./premium-button";

export function HeroSectionV3() {
  const containerRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end start"],
  });

  const y = useTransform(scrollYProgress, [0, 1], ["0%", "50%"]);
  const opacity = useTransform(scrollYProgress, [0, 0.5], [1, 0]);
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.9]);

  const words = ["POTENTIAL", "PROGRESS", "STRENGTH", "RECORDS"];
  
  return (
    <section ref={containerRef} className="relative h-[200vh] bg-matte-black overflow-clip">
      <motion.div 
        style={{ y, opacity, scale }}
        className="sticky top-0 h-screen flex flex-col items-center justify-center text-center px-6"
      >
        <div className="absolute inset-0 z-0">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[120vw] h-[120vw] md:w-[800px] md:h-[800px] bg-forest-green/10 blur-[60px] md:blur-[120px] rounded-full will-change-transform" />
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full opacity-[0.02] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:40px_40px] md:[background-size:60px_60px]" />
        </div>

        <div className="relative z-10 space-y-4">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.2 }}
            className="text-[10px] font-black tracking-[0.5em] text-forest-green uppercase"
          >
            System Authorization Required
          </motion.div>
          
          <h1 className="text-[12vw] md:text-[10vw] font-heading font-black leading-[0.8] tracking-tighter text-white uppercase mix-blend-difference">
            YOUR MEMORY <br />
            IS WEAKER <br />
            THAN YOUR <br />
            <div className="relative inline-block overflow-hidden h-[1.1em] align-top">
               <motion.div
                 animate={{ y: ["0%", "-25%", "-50%", "-75%"] }}
                 transition={{ 
                   duration: 8, 
                   repeat: Infinity, 
                   ease: [0.76, 0, 0.24, 1],
                   times: [0, 0.33, 0.66, 1] 
                 }}
                 className="flex flex-col"
               >
                  {words.map((word) => (
                    <span key={word} className="text-forest-green">{word}</span>
                  ))}
               </motion.div>
            </div>
          </h1>
        </div>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1, delay: 1.5 }}
          className="absolute bottom-20 flex flex-col items-center gap-4"
        >
          <div className="w-px h-12 bg-gradient-to-b from-forest-green to-transparent" />
          <span className="text-[8px] font-black tracking-widest text-white/20 uppercase">Initiate Scroll Sequence</span>
        </motion.div>
      </motion.div>
    </section>
  );
}
