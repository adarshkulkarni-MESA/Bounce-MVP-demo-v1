"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";

/** Counts the first number inside a string up from 0 when it scrolls into view. Non-numeric values render as-is. */
export function CountUp({ children }: { children: ReactNode }) {
  const text = typeof children === "string" || typeof children === "number" ? String(children) : null;
  const m = text?.match(/^(\D*)([\d,]*\.?\d+)(.*)$/s);
  const target = m ? parseFloat(m[2].replace(/,/g, "")) : NaN;
  const dec = m && m[2].includes(".") ? m[2].split(".")[1].length : 0;
  const ref = useRef<HTMLSpanElement>(null);
  const [v, setV] = useState(0);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!m || !ref.current) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { setV(target); setOn(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.3 });
    io.observe(ref.current); return () => io.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!on || !m) return;
    const t0 = performance.now(), dur = 900; let raf = 0;
    const tick = (t: number) => { const p = Math.min((t - t0) / dur, 1); setV(target * (1 - Math.pow(1 - p, 3))); if (p < 1) raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on]);
  if (!m) return <>{children}</>;
  const shown = (on ? v : 0).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec });
  return <span ref={ref}>{m[1]}{shown}{m[3]}</span>;
}
