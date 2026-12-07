"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Scooter } from "./Scooter";

/** First-load splash: scooter pops up, headlight flicks on, then rides off to the left revealing the app. */
export function Intro() {
  const [phase, setPhase] = useState<"off" | "pop" | "ride">("off");
  useEffect(() => {
    if (sessionStorage.getItem("bhx-intro") || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    sessionStorage.setItem("bhx-intro", "1");
    setPhase("pop");
    const t1 = setTimeout(() => setPhase("ride"), 2300);
    const t2 = setTimeout(() => setPhase("off"), 3500);
    return () => { clearTimeout(t1); clearTimeout(t2); };
  }, []);
  return (
    <AnimatePresence>
      {phase !== "off" && (
        <motion.div
          className="fixed inset-0 z-[100] flex cursor-pointer items-center justify-center overflow-hidden bg-[#06080c]"
          initial={{ opacity: 1 }}
          animate={phase === "ride" ? { x: "-120%" } : { x: 0 }}
          transition={phase === "ride" ? { duration: 1.2, ease: [0.66, 0.02, 0.28, 1] } : {}}
          exit={{ opacity: 0 }}
          onClick={() => setPhase("ride")}
        >
          <div className="grid-bg absolute inset-0 opacity-70" />
          <motion.div className="absolute h-[560px] w-[560px] rounded-full" style={{ background: "radial-gradient(circle, rgba(200,255,46,.22), transparent 62%)" }} initial={{ scale: 0.2, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.2 }} />
          <div className="relative flex flex-col items-center">
            <motion.div
              initial={{ scale: 0.3, y: 120, opacity: 0, rotate: -6 }}
              animate={phase === "ride" ? { x: -40, scale: 1.05 } : { scale: 1, y: 0, opacity: 1, rotate: 0 }}
              transition={phase === "ride" ? { duration: 0.4 } : { type: "spring", stiffness: 160, damping: 11, mass: 0.9 }}
            >
              <Scooter className="h-[min(42vw,300px)] w-[min(80vw,560px)] drop-shadow-[0_20px_60px_rgba(200,255,46,0.35)]" />
            </motion.div>
            <motion.h1 className="mt-4 text-center text-4xl font-semibold tracking-tight sm:text-6xl" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7, duration: 0.6 }}>
              Bounce <span className="text-lime text-glow">HealthOS</span>
            </motion.h1>
            <motion.p className="mt-3 text-sm uppercase tracking-[0.35em] text-mute" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.1 }}>
              A health card for every scooter · demo concept
            </motion.p>
            <motion.p className="mt-8 text-xs text-mute/70" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.6 }}>tap to skip</motion.p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
