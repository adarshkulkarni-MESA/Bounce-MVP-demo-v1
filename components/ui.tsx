import type { ReactNode } from "react";
import { CountUp } from "./CountUp";

export const cx = (...a: (string | false | null | undefined)[]) => a.filter(Boolean).join(" ");

export function PageHead({ eyebrow, title, sub, right }: { eyebrow: string; title: ReactNode; sub?: ReactNode; right?: ReactNode }) {
  return (
    <div className="rise mb-7 flex flex-wrap items-end justify-between gap-4">
      <div className="max-w-3xl">
        <div className="mb-2 text-[11px] uppercase tracking-[0.3em] text-brand/90">{eyebrow}</div>
        <h1 className="text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">{title}</h1>
        {sub && <p className="mt-3 text-[15px] leading-relaxed text-mute">{sub}</p>}
      </div>
      {right}
    </div>
  );
}

export function Card({ children, className = "", hover = false }: { children: ReactNode; className?: string; hover?: boolean }) {
  return <div className={cx("glass p-5", hover && "glass-hover", className)}>{children}</div>;
}

export function CardTitle({ children, hint }: { children: ReactNode; hint?: ReactNode }) {
  return (
    <div className="mb-4 flex items-baseline justify-between gap-3">
      <h3 className="text-[13px] font-medium uppercase tracking-[0.14em] text-[#d6d0c2]">{children}</h3>
      {hint && <span className="text-[11px] text-mute">{hint}</span>}
    </div>
  );
}

export function Kpi({ label, value, sub, tone = "default", delay = 0 }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "default" | "good" | "warn" | "bad"; delay?: number }) {
  const c = { default: "text-white", good: "text-mint", warn: "text-amber", bad: "text-red" }[tone];
  return (
    <div className="glass tilt rise p-4" style={{ animationDelay: `${delay}ms` }}>
      <div className="text-[11px] uppercase tracking-[0.14em] text-mute">{label}</div>
      <div className={cx("num mt-2 text-[28px] font-semibold leading-none tracking-tight", c)}><CountUp>{value}</CountUp></div>
      {sub && <div className="mt-2 text-[12px] leading-snug text-mute">{sub}</div>}
    </div>
  );
}

const gradeTone = { A: "text-mint border-mint/40 bg-mint/10", B: "text-brand border-brand/40 bg-brand/10", C: "text-amber border-amber/40 bg-amber/10", D: "text-red border-red/40 bg-red/10" } as const;
export const GradeBadge = ({ g, score }: { g: "A" | "B" | "C" | "D"; score?: number }) => (
  <span className={cx("num inline-flex items-center gap-1.5 rounded-lg border px-2 py-0.5 text-xs font-semibold", gradeTone[g])}>{g}{score !== undefined && <span className="font-normal opacity-80">{score}</span>}</span>
);
const gateTone = { READY: "text-mint border-mint/40 bg-mint/10", CHECK: "text-amber border-amber/40 bg-amber/10", HOLD: "text-red border-red/40 bg-red/10" } as const;
export const GateBadge = ({ g }: { g: "READY" | "CHECK" | "HOLD" }) => (
  <span className={cx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide", gateTone[g])}><span className="h-1.5 w-1.5 rounded-full bg-current" />{g}</span>
);
const statusTone: Record<string, string> = { rented: "text-cyan border-cyan/30 bg-cyan/10", ready: "text-mint border-mint/30 bg-mint/10", in_service: "text-amber border-amber/30 bg-amber/10", awaiting_parts: "text-red border-red/30 bg-red/10" };
const statusLabel: Record<string, string> = { rented: "On rent", ready: "Ready", in_service: "In workshop", awaiting_parts: "Awaiting parts" };
export const StatusBadge = ({ s }: { s: string }) => <span className={cx("inline-block rounded-full border px-2.5 py-0.5 text-[11px]", statusTone[s])}>{statusLabel[s] ?? s}</span>;
export const Pill = ({ children, tone = "default" }: { children: ReactNode; tone?: "default" | "warn" | "bad" | "good" | "info" }) => (
  <span className={cx("inline-block rounded-md border px-1.5 py-0.5 text-[11px]", { default: "border-line text-[#d6d0c2]", warn: "border-amber/40 text-amber bg-amber/10", bad: "border-red/40 text-red bg-red/10", good: "border-mint/40 text-mint bg-mint/10", info: "border-cyan/40 text-cyan bg-cyan/10" }[tone])}>{children}</span>
);

export function Ring({ value, size = 96, stroke = 9, label, color }: { value: number; size?: number; stroke?: number; label?: ReactNode; color?: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const col = color ?? (value >= 85 ? "#34f5a0" : value >= 70 ? "#ffd60a" : value >= 55 ? "#ff8f3a" : "#ff4d5e");
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,.08)" strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={col} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(100, value)) / 100)} style={{ filter: `drop-shadow(0 0 6px ${col}88)` }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center"><div><div className="num text-2xl font-semibold leading-none">{Math.round(value)}</div>{label && <div className="mt-1 text-[10px] uppercase tracking-widest text-mute">{label}</div>}</div></div>
    </div>
  );
}

export function Bar({ value, max = 100, color = "#ffd60a", h = 6 }: { value: number; max?: number; color?: string; h?: number }) {
  return (
    <div className="w-full overflow-hidden rounded-full bg-white/[0.07]" style={{ height: h }}>
      <div className="h-full rounded-full" style={{ width: `${Math.max(2, Math.min(100, (value / max) * 100))}%`, background: color }} />
    </div>
  );
}

/** Column chart with optional second series line. data: [label, a, b?] */
export function Columns({ data, height = 150, color = "#ffd60a", line, unit = "" }: { data: { label: string; v: number; l?: number }[]; height?: number; color?: string; line?: string; unit?: string }) {
  const w = 600, pad = 24;
  const max = Math.max(1, ...data.map((d) => d.v), ...(line ? data.map((d) => d.l ?? 0) : [0])) * 1.12;
  const bw = (w - pad) / data.length;
  const pts = line ? data.map((d, i) => `${pad + i * bw + bw / 2},${height - 18 - ((d.l ?? 0) / max) * (height - 30)}`).join(" ") : "";
  return (
    <svg viewBox={`0 0 ${w} ${height}`} className="w-full">
      {[0.25, 0.5, 0.75, 1].map((t) => <line key={t} x1={pad} x2={w} y1={height - 18 - t * (height - 30)} y2={height - 18 - t * (height - 30)} stroke="rgba(255,255,255,.06)" />)}
      {data.map((d, i) => {
        const bh = (d.v / max) * (height - 30);
        return <g key={i}><rect x={pad + i * bw + bw * 0.18} y={height - 18 - bh} width={bw * 0.64} height={bh} rx={3} fill={color} opacity={0.85}><title>{`${d.label}: ${d.v}${unit}`}</title></rect>{i % Math.ceil(data.length / 7) === 0 && <text x={pad + i * bw + bw / 2} y={height - 4} textAnchor="middle" fontSize="10" fill="#9b958a">{d.label}</text>}</g>;
      })}
      {line && <polyline points={pts} fill="none" stroke={line} strokeWidth={2.2} strokeLinejoin="round" />}
    </svg>
  );
}

export function HBars({ rows, color = "#ffd60a", fmt = (n: number) => String(n) }: { rows: { label: string; v: number; sub?: string }[]; color?: string; fmt?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.v));
  return (
    <div className="space-y-3">
      {rows.map((r) => (
        <div key={r.label}>
          <div className="mb-1 flex justify-between text-[12.5px]"><span>{r.label}{r.sub && <span className="ml-2 text-mute">{r.sub}</span>}</span><span className="num text-[#ece6d8]">{fmt(r.v)}</span></div>
          <Bar value={r.v} max={max} color={color} />
        </div>
      ))}
    </div>
  );
}

export function Insight({ tone = "info", title, children }: { tone?: "info" | "warn" | "bad" | "good"; title: string; children: ReactNode }) {
  const c = { info: "border-cyan/30", warn: "border-amber/40", bad: "border-red/40", good: "border-mint/40" }[tone];
  const d = { info: "bg-cyan", warn: "bg-amber", bad: "bg-red", good: "bg-mint" }[tone];
  return (
    <div className={cx("rounded-xl border bg-white/[0.025] p-3.5", c)}>
      <div className="flex items-center gap-2 text-[13px] font-medium"><span className={cx("h-2 w-2 rounded-full", d)} />{title}</div>
      <div className="mt-1.5 text-[12.5px] leading-relaxed text-mute">{children}</div>
    </div>
  );
}

export const fmtDate = (d: string | Date) => new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
export const fmtDT = (d: string | Date) => new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata" });
export const ago = (d: string | Date, now: Date) => {
  const h = (now.getTime() - new Date(d).getTime()) / 3600000;
  return h < 1 ? "just now" : h < 48 ? `${Math.round(h)}h ago` : `${Math.round(h / 24)}d ago`;
};
