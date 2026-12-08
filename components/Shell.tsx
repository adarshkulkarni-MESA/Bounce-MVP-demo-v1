"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { SweepLink, useSweep } from "./Transition";

// Grouped by department so people look for "their" area first.
const NAV = [
  { group: "Leadership", items: [
    { href: "/", label: "Command Center", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
    { href: "/economics", label: "Vehicle P&L", icon: "M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6" },
    { href: "/reports", label: "Reports & Exports", icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" },
  ] },
  { group: "Operations", items: [
    { href: "/fleet", label: "Fleet Inventory", icon: "M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM8 14l3-6h4l2 6M11 8H8" },
    { href: "/ops", label: "Cities & Hubs", icon: "M3 21V9l9-6 9 6v12M9 21v-6h6v6" },
  ] },
  { group: "Workshop", items: [
    { href: "/service", label: "Service Desk · AI", icon: "M14 7l3-3 3 3-3 3M4 20l9-9M12 6l6 6-9 9H3v-6z" },
    { href: "/parts", label: "Parts & Suppliers", icon: "M12 2l8 4.5v9L12 20l-8-4.5v-9zM12 11l8-4.5M12 11v9M12 11L4 6.5" },
  ] },
  { group: "Reliability", items: [{ href: "/risk", label: "Risk Radar", icon: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8zm0 4l5-5" }] },
  { group: "Riders", items: [{ href: "/rider", label: "Rider App Preview", icon: "M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm4 17h.01" }] },
];

function Search({ onDone }: { onDone?: () => void }) {
  const { go } = useSweep();
  const ref = useRef<HTMLInputElement>(null);
  const [v, setV] = useState("");
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName)) { e.preventDefault(); ref.current?.focus(); }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, []);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const s = v.trim(); if (!s) return;
    const m = s.match(/^(?:sc)?[-\s]?(\d{1,4})$/i);
    go(m ? `/scooters/SC-${m[1].padStart(4, "0")}` : `/fleet?q=${encodeURIComponent(s)}`, m ? "Health card" : "Fleet Inventory");
    setV(""); ref.current?.blur(); onDone?.();
  };
  return (
    <form onSubmit={submit} className="relative">
      <svg className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mute" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" /></svg>
      <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} placeholder="Find scooter, rider, area…" className="w-full rounded-xl border border-line bg-white/[0.04] py-2.5 pl-9 pr-8 text-[13px] outline-none placeholder:text-mute/80 focus:border-brand/60" />
      <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-line px-1.5 text-[10px] text-mute">/</kbd>
    </form>
  );
}

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  const Nav = (
    <nav className="flex h-full flex-col gap-4 overflow-y-auto px-4 py-5">
      <SweepLink href="/" label="Command Center" className="flex items-center gap-3 px-1">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bounce-logo.png" alt="Bounce Daily" width={48} height={48} className="h-12 w-12 shrink-0 drop-shadow-[0_6px_18px_rgba(226,46,50,0.35)]" />
        <span className="leading-tight"><span className="block text-[15px] font-semibold">Bounce HealthOS</span><span className="block text-[10.5px] uppercase tracking-[0.16em] text-mute">Health card · demo</span></span>
      </SweepLink>
      <SweepLink href="/service" label="Service Desk" className="flex items-center justify-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-[13.5px] font-semibold text-ink transition hover:brightness-110">
        <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>Log a service
      </SweepLink>
      <Search onDone={() => setOpen(false)} />
      <div className="flex flex-col gap-3.5">
        {NAV.map((g) => (
          <div key={g.group}>
            <div className="px-3 pb-1 text-[10px] font-medium uppercase tracking-[0.22em] text-mute/70">{g.group}</div>
            {g.items.map((it) => (
              <SweepLink key={it.href} href={it.href} label={it.label} className={`group relative flex items-center gap-3 rounded-xl px-3 py-2 text-[13.5px] transition-colors ${active(it.href) ? "font-medium text-brand" : "text-[#d6d0c2] hover:bg-white/[0.04] hover:text-white"}`}>
                {active(it.href) && <motion.span layoutId="navpill" className="absolute inset-0 rounded-xl border border-brand/30 bg-brand/10" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
                {active(it.href) && <span className="absolute -left-4 top-2 bottom-2 w-1 rounded-r-full bg-brand" />}
                <svg className="relative h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
                <span className="relative">{it.label}</span>
              </SweepLink>
            ))}
          </div>
        ))}
      </div>
      <div className="mt-auto space-y-2">
        <SweepLink href="/strategy" label="Case & ROI" className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-[12.5px] transition-colors ${active("/strategy") ? "border-brand/40 bg-brand/10 text-brand" : "border-line text-mute hover:text-white"}`}>
          <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d="M4 19V9m6 10V5m6 14v-7m4 7H2" /></svg>Case study · ROI & competitors
        </SweepLink>
        <div className="rounded-xl border border-line bg-white/[0.03] p-3 text-[10.5px] leading-relaxed text-mute">
          <b className="text-[#ece6d8]">Synthetic demo data</b> · 200 scooters, 9 hubs, 4 cities · clock frozen at 7 Dec 2026 · not affiliated with Bounce.
        </div>
      </div>
    </nav>
  );

  return (
    <div className="app-root min-h-screen lg:pl-[264px]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[264px] border-r border-line bg-[#0d0c0a]/85 backdrop-blur-xl lg:block">{Nav}</aside>
      <header className="no-print sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-[#0a0908]/85 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button className="grid h-9 w-9 place-items-center rounded-lg border border-line" onClick={() => setOpen(true)} aria-label="Menu">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/bounce-logo.png" alt="Bounce Daily" width={32} height={32} className="h-8 w-8" />
        <span className="text-[14px] font-semibold">Bounce HealthOS</span>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute inset-y-0 left-0 w-[290px] bg-[#0d0c0a]" onClick={(e) => e.stopPropagation()}>{Nav}</div>
        </div>
      )}
      <main className="px-4 pb-24 pt-6 lg:px-9 lg:pt-8">{children}</main>
    </div>
  );
}
