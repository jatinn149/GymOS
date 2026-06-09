"use client";

import { motion } from "framer-motion";
import { PremiumButton } from "./premium-button";

export function FinalCTAV3() {
  return (
    <section className="relative py-60 bg-matte-black overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(15,107,62,0.1)_0%,transparent_70%)]" />
      
      <div className="max-w-7xl mx-auto px-6 text-center relative z-10">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1 }}
          className="space-y-12"
        >
          <div className="inline-flex items-center gap-2 px-6 py-2 rounded-full glass border-white/5 text-[10px] font-black tracking-widest text-forest-green uppercase">
             Ready for synchronization
          </div>
          
          <h2 className="text-7xl md:text-9xl font-heading font-black tracking-tighter text-white uppercase leading-[0.8]">
             THE FUTURE <br />
             IS MEASURED
          </h2>
          
          <p className="text-xl md:text-2xl text-white/40 max-w-2xl mx-auto font-medium tracking-tight">
             Join the elite tier of athletes who leave nothing to chance. <br className="hidden md:block" />
             Initialize your physical operating system today.
          </p>

          <div className="pt-12">
            <PremiumButton onClick={() => window.location.href = '/login'}>
               INITIALIZE SYSTEM
            </PremiumButton>
          </div>
          
          <div className="mt-32 grid grid-cols-2 md:grid-cols-4 gap-8 opacity-20">
             <div className="space-y-1">
                <div className="text-[10px] font-black uppercase tracking-widest">Weight Logged</div>
                <div className="text-2xl font-heading font-black">2.4M KG</div>
             </div>
             <div className="space-y-1">
                <div className="text-[10px] font-black uppercase tracking-widest">PRs Tracked</div>
                <div className="text-2xl font-heading font-black">154,209</div>
             </div>
             <div className="space-y-1">
                <div className="text-[10px] font-black uppercase tracking-widest">Success Rate</div>
                <div className="text-2xl font-heading font-black">94.2%</div>
             </div>
             <div className="space-y-1">
                <div className="text-[10px] font-black uppercase tracking-widest">System Status</div>
                <div className="text-2xl font-heading font-black text-forest-green">OPTIMAL</div>
             </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
