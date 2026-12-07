"use client";
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";
import { SweepLink } from "./Transition";

const NAV = [
  { group: "Leadership", items: [
    { href: "/", label: "Command Center", icon: "M3 12l9-8 9 8M5 10v10h14V10" },
    { href: "/reports", label: "Reports & Exports", icon: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h6" },
    { href: "/economics", label: "Vehicle P&L", icon: "M12 3v18M17 7H9.5a3 3 0 000 6h5a3 3 0 010 6H6" },
    { href: "/strategy", label: "Strategy & Gaps", icon: "M4 19V9m6 10V5m6 14v-7m4 7H2" },
  ] },
  { group: "Operations", items: [
    { href: "/fleet", label: "Fleet Inventory", icon: "M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM8 14l3-6h4l2 6M11 8H8" },
    { href: "/ops", label: "Hubs & Mechanics", icon: "M3 21V9l9-6 9 6v12M9 21v-6h6v6" },
    { href: "/parts", label: "Parts & Batches", icon: "M12 2l8 4.5v9L12 20l-8-4.5v-9zM12 11l8-4.5M12 11v9M12 11L4 6.5" },
  ] },
  { group: "Workshop", items: [{ href: "/service", label: "Service Desk · AI Agent", icon: "M14 7l3-3 3 3-3 3M4 20l9-9M12 6l6 6-9 9H3v-6z" }] },
  { group: "Reliability", items: [{ href: "/risk", label: "Risk Radar", icon: "M12 3a9 9 0 100 18 9 9 0 000-18zm0 5a4 4 0 100 8 4 4 0 000-8zm0 4l5-5" }] },
  { group: "Rider", items: [{ href: "/rider", label: "Rider App Preview", icon: "M8 2h8a2 2 0 012 2v16a2 2 0 01-2 2H8a2 2 0 01-2-2V4a2 2 0 012-2zm4 17h.01" }] },
];

const PERSONAS = [
  { id: "leader", label: "Leadership", home: "/" },
  { id: "lead", label: "Exec. Ops Lead", home: "/ops" },
  { id: "mech", label: "Senior Mechanic", home: "/service" },
  { id: "rel", label: "Reliability", home: "/risk" },
];

export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [persona, setPersona] = useState("leader");
  const [open, setOpen] = useState(false);
  useEffect(() => { const p = localStorage.getItem("bhx-persona"); if (p) setPersona(p); }, []);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));
  const cur = PERSONAS.find((p) => p.id === persona)!;

  const Nav = (
    <nav className="flex h-full flex-col gap-5 overflow-y-auto px-4 py-6">
      <SweepLink href="/" label="Command Center" className="flex items-center gap-3 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-lime text-ink font-black">B</span>
        <span className="leading-tight"><span className="block text-[15px] font-semibold">Bounce HealthOS</span><span className="block text-[11px] uppercase tracking-widest text-mute">Demo MVP v1</span></span>
      </SweepLink>
      {NAV.map((g) => (
        <div key={g.group}>
          <div className="px-3 pb-1.5 text-[10px] uppercase tracking-[0.22em] text-mute/70">{g.group}</div>
          {g.items.map((it) => (
            <SweepLink key={it.href} href={it.href} label={it.label} className={`group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13.5px] transition-colors ${active(it.href) ? "text-lime" : "text-[#c5cfdd] hover:text-white"}`}>
              {active(it.href) && <motion.span layoutId="navpill" className="absolute inset-0 rounded-xl border border-lime/30 bg-lime/10" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
              <svg className="relative h-[18px] w-[18px] shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={it.icon} /></svg>
              <span className="relative">{it.label}</span>
              {persona === "mech" && it.href === "/service" && <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-lime" />}
              {persona === "rel" && it.href === "/risk" && <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-lime" />}
              {persona === "lead" && it.href === "/ops" && <span className="relative ml-auto h-1.5 w-1.5 rounded-full bg-lime" />}
            </SweepLink>
          ))}
        </div>
      ))}
      <div className="mt-auto rounded-2xl border border-line bg-white/[0.03] p-3 text-[11px] leading-relaxed text-mute">
        <b className="text-[#dfe7f2]">Synthetic data.</b> 200 scooters · 9 hubs · 4 cities · ~2 yrs of invented service history. Concept demo for a case study – not affiliated with Bounce.
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:pl-[272px]">
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-[272px] border-r border-line bg-[#080b11]/80 backdrop-blur-xl lg:block">{Nav}</aside>
      <header className="no-print sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-[#06080c]/80 px-4 py-3 backdrop-blur-xl lg:px-8">
        <button className="grid h-9 w-9 place-items-center rounded-lg border border-line lg:hidden" onClick={() => setOpen(true)} aria-label="Menu">
          <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
        <div className="hidden text-xs text-mute sm:block">Direct-link demo · no login · demo clock frozen at 7 Dec 2026</div>
        <div className="ml-auto flex items-center gap-1 rounded-full border border-line bg-white/[0.03] p-1 text-xs">
          <span className="hidden px-2 text-mute md:inline">View as</span>
          {PERSONAS.map((p) => (
            <button key={p.id} onClick={() => { setPersona(p.id); localStorage.setItem("bhx-persona", p.id); }} className={`rounded-full px-3 py-1.5 transition-colors ${persona === p.id ? "bg-lime text-ink font-semibold" : "text-[#c5cfdd] hover:text-white"}`}>{p.label}</button>
          ))}
        </div>
        <SweepLink href={cur.home} label={cur.label} className="hidden rounded-full border border-lime/40 px-3 py-1.5 text-xs text-lime hover:bg-lime/10 md:block">Open my workspace →</SweepLink>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/60" />
          <div className="absolute inset-y-0 left-0 w-[290px] bg-[#080b11]" onClick={(e) => e.stopPropagation()}>{Nav}</div>
        </div>
      )}
      <main className="px-4 pb-24 pt-6 lg:px-8">{children}</main>
    </div>
  );
}
