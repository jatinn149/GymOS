"use client";

import { motion } from "framer-motion";
import { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface PremiumButtonProps {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
}

export function PremiumButton({ children, onClick, className }: PremiumButtonProps) {
  return (
    <motion.button
      onClick={onClick}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={cn(
        "relative group px-12 py-5 rounded-full font-semibold text-lg overflow-hidden transition-all duration-300",
        "bg-white/5 backdrop-blur-md border border-white/10 hover:border-emerald-green/50",
        "text-white shadow-[0_0_0_1px_rgba(255,255,255,0.05)] hover:shadow-[0_0_20px_rgba(34,197,94,0.3)]",
        className
      )}
    >
      {/* Magnetic/Glass inner layer */}
      <div className="absolute inset-0 bg-linear-to-br from-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
      
      {/* Ripple effect placeholder (visual only) */}
      <div className="absolute inset-0 bg-emerald-green/10 scale-0 group-active:scale-100 transition-transform duration-500 rounded-full" />
      
      <span className="relative z-10 flex items-center gap-2 tracking-widest">
        {children}
      </span>
      
      {/* Subtle glow edge */}
      <div className="absolute bottom-0 left-1/2 -translate-x-1/2 w-1/2 h-[1px] bg-gradient-to-r from-transparent via-emerald-green/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.button>
  );
}
