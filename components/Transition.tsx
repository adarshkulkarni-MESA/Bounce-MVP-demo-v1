"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { usePathname, useRouter } from "next/navigation";
import { Scooter } from "./Scooter";

type Ctx = { go: (href: string, label?: string) => void; sweeping: boolean };
const C = createContext<Ctx>({ go: () => {}, sweeping: false });
export const useSweep = () => useContext(C);

/** Route transition: an EV rides right → left across the screen, wiping the old page away. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const path = usePathname();
  const [sweep, setSweep] = useState<{ id: number; label: string } | null>(null);
  const idRef = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const go = useCallback((href: string, label = "") => {
    if (href === path || sweep) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) { router.push(href); return; }
    router.prefetch(href);
    setSweep({ id: ++idRef.current, label });
    timer.current = setTimeout(() => router.push(href), 520);
  }, [path, router, sweep]);

  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);

  return (
    <C.Provider value={{ go, sweeping: !!sweep }}>
      {children}
      <AnimatePresence>
        {sweep && (
          <motion.div
            key={sweep.id}
            className="pointer-events-auto fixed inset-0 z-[90] overflow-hidden"
            initial={{ x: "105%" }}
            animate={{ x: "-125%" }}
            transition={{ duration: 1.25, ease: [0.66, 0.02, 0.28, 1] }}
            onAnimationComplete={() => setSweep(null)}
            aria-hidden
          >
            {/* the wipe panel trailing behind the scooter */}
            <div className="absolute inset-y-0 left-[210px] right-[-40%]" style={{ background: "linear-gradient(90deg, #0b1208 0%, #06080c 22%)" }}>
              <div className="absolute inset-0 grid-bg opacity-60" />
              {[18, 32, 47, 63, 78].map((t, i) => (
                <span key={t} className="absolute h-[2px] rounded-full" style={{ top: `${t}%`, right: `${8 + i * 9}%`, width: `${180 + i * 60}px`, background: "linear-gradient(90deg, transparent, rgba(200,255,46,.7))" }} />
              ))}
              <div className="absolute left-[8vw] top-1/2 -translate-y-1/2 text-[11px] uppercase tracking-[0.35em] text-lime/80">{sweep.label}</div>
            </div>
            <Scooter className="absolute left-[-250px] top-1/2 h-[300px] w-[540px] -translate-y-1/2 drop-shadow-[0_0_40px_rgba(200,255,46,0.35)]" />
          </motion.div>
        )}
      </AnimatePresence>
    </C.Provider>
  );
}

export function SweepLink({ href, label, className, children, onClick }: { href: string; label?: string; className?: string; children: ReactNode; onClick?: () => void }) {
  const { go } = useSweep();
  return (
    <a
      href={href}
      className={className}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
        e.preventDefault(); onClick?.(); go(href, label);
      }}
    >
      {children}
    </a>
  );
}
