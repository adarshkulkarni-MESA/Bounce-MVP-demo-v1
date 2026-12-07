"use client";
import { useRef } from "react";
import { motion, useMotionValue, useSpring, useTransform } from "motion/react";
import { Scooter } from "./Scooter";

import type { Hot } from "@/lib/anchors";
const TONE = { good: "#34f5a0", warn: "#ffb020", bad: "#ff4d5e" } as const;

export function Skyline() {
  const layer = (seed: number, hMin: number, hMax: number, color: string, windows: boolean) => {
    let x = 0; const out: React.ReactNode[] = []; let s = seed;
    const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    while (x < 1400) {
      const w = 40 + r() * 70, h = hMin + r() * (hMax - hMin);
      out.push(<rect key={`b${x}`} x={x} y={300 - h} width={w} height={h} fill={color} />);
      if (windows) for (let wy = 300 - h + 10; wy < 292; wy += 16) for (let wx = x + 7; wx < x + w - 8; wx += 12) if (r() > 0.72) out.push(<rect key={`w${x}-${wy}-${wx}`} x={wx} y={wy} width={4} height={6} fill="#c8ff2e" opacity={0.3 + r() * 0.5} />);
      x += w + 2 + r() * 6;
    }
    return out;
  };
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%] overflow-hidden opacity-90 [mask-image:linear-gradient(to_top,#000_40%,transparent)]">
      <div className="bx-ride-slow absolute bottom-0 flex w-[200%]">
        {[0, 1].map((k) => <svg key={k} viewBox="0 0 1400 300" preserveAspectRatio="none" className="h-full w-1/2">{layer(11, 80, 190, "#0d121b", false)}</svg>)}
      </div>
      <div className="bx-ride-med absolute bottom-0 flex w-[200%]">
        {[0, 1].map((k) => <svg key={k} viewBox="0 0 1400 300" preserveAspectRatio="none" className="h-[78%] w-1/2">{layer(7, 50, 150, "#111826", true)}</svg>)}
      </div>
    </div>
  );
}

export function HeroScooter({ hot }: { hot: Hot[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 14 }), sy = useSpring(my, { stiffness: 60, damping: 14 });
  const rx = useTransform(sy, [-1, 1], [5, -5]), ry = useTransform(sx, [-1, 1], [-8, 8]);
  return (
    <div
      ref={ref}
      className="relative mx-auto w-full max-w-[560px] [perspective:1100px]"
      onMouseMove={(e) => { const b = ref.current!.getBoundingClientRect(); mx.set(((e.clientX - b.left) / b.width) * 2 - 1); my.set(((e.clientY - b.top) / b.height) * 2 - 1); }}
      onMouseLeave={() => { mx.set(0); my.set(0); }}
    >
      <motion.div
        initial={{ x: 380, opacity: 0, scale: 0.9 }}
        animate={{ x: 0, opacity: 1, scale: 1 }}
        transition={{ type: "spring", stiffness: 70, damping: 14, delay: 0.15 }}
        style={{ rotateX: rx, rotateY: ry }}
        className="relative"
      >
        <div className="bx-bob"><Scooter className="h-auto w-full drop-shadow-[0_30px_60px_rgba(250,204,21,0.22)]" /></div>
        <div className="absolute inset-0">
          {hot.map((h, i) => (
            <div key={h.key} className="absolute" style={{ left: `${(h.x / 1062) * 100}%`, top: `${(h.y / 886) * 100}%` }}>
              <span className="absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full" style={{ background: TONE[h.tone] }} />
              <span className="bx-ping absolute -left-1.5 -top-1.5 h-3 w-3 rounded-full" style={{ background: TONE[h.tone] }} />
              <motion.div initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.9 + i * 0.12 }}
                className={`absolute left-3 whitespace-nowrap rounded-lg border bg-[#0a0e15]/90 px-2 py-1 text-[10.5px] backdrop-blur ${i % 2 ? "top-3" : "top-[-34px]"}`}
                style={{ borderColor: `${TONE[h.tone]}66` }}>
                <span className="text-mute">{h.label}</span> <b className="num" style={{ color: TONE[h.tone] }}>{h.value}</b>
              </motion.div>
            </div>
          ))}
        </div>
      </motion.div>
    </div>
  );
}
