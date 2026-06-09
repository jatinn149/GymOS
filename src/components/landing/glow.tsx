"use client";

import { motion } from "framer-motion";

interface GlowProps {
  className?: string;
  color?: string;
  size?: number;
  opacity?: number;
}

export function Glow({ 
  className = "", 
  color = "bg-forest-green", 
  size = 600, 
  opacity = 0.15 
}: GlowProps) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity }}
      transition={{ duration: 2, ease: "easeOut" }}
      className={`absolute pointer-events-none rounded-full blur-[120px] ${color} ${className}`}
      style={{
        width: size,
        height: size,
      }}
    />
  );
}
