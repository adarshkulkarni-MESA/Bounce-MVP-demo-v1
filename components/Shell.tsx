"use client";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { SweepLink, useSweep } from "./Transition";
import { Ambient } from "./Ambient";
import { CASE_ITEM, CITIES, GLOSSARY_ITEM, NAV, type NavItem } from "./nav-data";

const Icon = ({ d, className = "h-[18px] w-[18px]" }: { d: string; className?: string }) => (
  <svg className={`shrink-0 ${className}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
);

/* ---------------- Command palette (⌘K / Ctrl+K / "/") ---------------- */
type Cmd = { id: string; label: string; hint?: string; icon: string; run: () => void; section: string };

function Palette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { go } = useSweep();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { if (open) { setQ(""); setIdx(0); setTimeout(() => inputRef.current?.focus(), 30); } }, [open]);

  const cmds = useMemo<Cmd[]>(() => {
    const t = q.trim();
    const out: Cmd[] = [];
    const sc = t.match(/^(?:sc)?[-\s]?(\d{1,4})$/i);
    if (sc) { const id = `SC-${sc[1].padStart(4, "0")}`; out.push({ id: "sc", section: "Scooter", label: `Open health card ${id}`, hint: "Enter", icon: "M5 17a3 3 0 106 0 3 3 0 00-6 0zm8 0a3 3 0 106 0 3 3 0 00-6 0zM8 14l3-6h4l2 6", run: () => go(`/scooters/${id}`, "Health card") }); }
    else if (t.length > 1) out.push({ id: "search", section: "Search", label: `Search the fleet for “${t}”`, hint: "rider, area, reg no, risk…", icon: "M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5", run: () => go(`/fleet?q=${encodeURIComponent(t)}`, "Fleet Inventory") });
    const pages: NavItem[] = [...NAV.flatMap((g) => g.items), CASE_ITEM, GLOSSARY_ITEM];
    for (const p of pages) out.push({ id: p.href, section: "Go to", label: p.label, hint: p.desc, icon: p.icon, run: () => go(p.href, p.label) });
    for (const c of CITIES) out.push({ id: `c-${c}`, section: "Cities", label: `${c} fleet`, hint: "filter Fleet Inventory", icon: "M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zm0-8.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z", run: () => go(`/fleet?city=${encodeURIComponent(c)}`, c) });
    out.push({ id: "x1", section: "Export", label: "Download fleet health CSV", icon: "M12 3v12m0 0l-4-4m4 4l4-4M5 21h14", run: () => { window.location.href = "/api/export/fleet"; } });
    out.push({ id: "x2", section: "Export", label: "Download Vehicle P&L CSV", icon: "M12 3v12m0 0l-4-4m4 4l4-4M5 21h14", run: () => { window.location.href = "/api/export/pnl"; } });
    const f = t.toLowerCase();
    return out.filter((c) => c.id === "sc" || c.id === "search" || !f || `${c.label} ${c.hint ?? ""} ${c.section}`.toLowerCase().includes(f));
  }, [q, go]);

  useEffect(() => setIdx(0), [q]);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, cmds.length - 1)); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); }
      else if (e.key === "Enter") { e.preventDefault(); const c = cmds[idx]; if (c) { onClose(); c.run(); } }
    };
    window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k);
  }, [open, cmds, idx, onClose]);
  useEffect(() => { document.querySelector(`[data-cmd="${idx}"]`)?.scrollIntoView({ block: "nearest" }); }, [idx]);

  let last = "";
  return (
    <AnimatePresence>
      {open && (
        <motion.div className="fixed inset-0 z-[80] flex items-start justify-center px-4 pt-[12vh]" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose}>
          <div className="absolute inset-0 bg-black/65 backdrop-blur-sm" />
          <motion.div initial={{ y: -16, scale: 0.97, opacity: 0 }} animate={{ y: 0, scale: 1, opacity: 1 }} exit={{ y: -10, opacity: 0 }} transition={{ type: "spring", stiffness: 360, damping: 30 }}
            className="relative w-full max-w-[640px] overflow-hidden rounded-2xl border border-brand/25 bg-[#100f0c]/95 shadow-[0_30px_120px_-20px_rgba(255,214,10,0.25)]" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 border-b border-line px-4">
              <Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5" className="h-5 w-5 text-brand" />
              <input ref={inputRef} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Jump to a page, a city, or type a scooter number (e.g. 157)…" className="w-full bg-transparent py-4 text-[15px] outline-none placeholder:text-mute/70" />
              <kbd className="rounded border border-line px-1.5 py-0.5 text-[10px] text-mute">esc</kbd>
            </div>
            <div className="max-h-[52vh] overflow-y-auto p-2">
              {cmds.length === 0 && <div className="px-4 py-8 text-center text-sm text-mute">Nothing matches. Try a scooter number like “157”.</div>}
              {cmds.map((c, i) => {
                const head = c.section !== last; last = c.section;
                return (
                  <div key={c.id}>
                    {head && <div className="px-3 pb-1 pt-3 text-[10px] uppercase tracking-[0.22em] text-mute/70">{c.section}</div>}
                    <button data-cmd={i} onMouseMove={() => setIdx(i)} onClick={() => { onClose(); c.run(); }} className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors ${i === idx ? "bg-brand/12 text-white ring-1 ring-brand/30" : "text-[#d6d0c2]"}`}>
                      <span className={`grid h-8 w-8 place-items-center rounded-lg ${i === idx ? "bg-brand text-ink" : "bg-white/[0.05] text-brand"}`}><Icon d={c.icon} className="h-4 w-4" /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] font-medium">{c.label}</span>{c.hint && <span className="block truncate text-[11.5px] text-mute">{c.hint}</span>}</span>
                      {i === idx && <span className="text-[11px] text-brand">↵</span>}
                    </button>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center gap-4 border-t border-line px-4 py-2 text-[10.5px] text-mute"><span>↑↓ navigate</span><span>↵ open</span><span>esc close</span></div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/* ---------------- Top navigation ---------------- */
export function Shell({ children, ticker }: { children: ReactNode; ticker?: ReactNode }) {
  const path = usePathname();
  const [menu, setMenu] = useState<string | null>(null);
  const [mobile, setMobile] = useState(false);
  const [pal, setPal] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const closeT = useRef<ReturnType<typeof setTimeout> | null>(null);
  const active = (h: string) => (h === "/" ? path === "/" : path.startsWith(h));

  useEffect(() => { setMenu(null); setMobile(false); }, [path]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      const typing = ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName) || t.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setPal((p) => !p); }
      else if (e.key === "/" && !typing) { e.preventDefault(); setPal(true); }
      else if (e.key === "Escape") setMenu(null);
    };
    const s = () => setScrolled(window.scrollY > 8);
    window.addEventListener("keydown", k); window.addEventListener("scroll", s, { passive: true }); s();
    return () => { window.removeEventListener("keydown", k); window.removeEventListener("scroll", s); };
  }, []);

  const open = (g: string) => { if (closeT.current) clearTimeout(closeT.current); setMenu(g); };
  const shut = () => { closeT.current = setTimeout(() => setMenu(null), 140); };

  return (
    <div className="app-root min-h-screen">
      <Ambient />
      <header className="no-print fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
        <div className={`mx-auto max-w-[1480px] rounded-[22px] border transition-all duration-300 ${scrolled ? "border-white/15 bg-[#0d0c0a]/85 shadow-[0_18px_60px_-20px_rgba(0,0,0,0.9)]" : "border-white/10 bg-[#0d0c0a]/55"} backdrop-blur-2xl`}>
          <div className="flex h-[58px] items-center gap-2 px-3">
            <SweepLink href="/" label="Command Center" className="mr-2 flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/bounce-logo.png" alt="Bounce Daily" width={40} height={40} className="h-10 w-10 shrink-0 drop-shadow-[0_6px_18px_rgba(226,46,50,0.4)]" />
              <span className="hidden leading-tight sm:block"><span className="block text-[15px] font-semibold tracking-tight">HealthOS</span><span className="block text-[9.5px] uppercase tracking-[0.2em] text-mute">by Bounce · demo</span></span>
            </SweepLink>

            <nav className="hidden items-center gap-0.5 lg:flex" onMouseLeave={shut}>
              {NAV.map((g) => {
                const direct = g.items.length === 1;
                const on = g.items.some((i) => active(i.href));
                const cls = `relative flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-[13.5px] transition-colors ${on ? "font-medium text-brand" : "text-[#d6d0c2] hover:text-white"}`;
                const pill = on && <motion.span layoutId="toppill" className="absolute inset-0 rounded-xl border border-brand/30 bg-brand/10" transition={{ type: "spring", stiffness: 380, damping: 32 }} />;
                return (
                  <div key={g.group} className="relative" onMouseEnter={() => (direct ? setMenu(null) : open(g.group))}>
                    {direct ? (
                      <SweepLink href={g.items[0].href} label={g.items[0].label} className={cls}>{pill}<span className="relative">{g.items[0].label === "Rider App" ? "Riders" : g.group}</span></SweepLink>
                    ) : (
                      <button className={cls} onClick={() => setMenu(menu === g.group ? null : g.group)} aria-expanded={menu === g.group}>
                        {pill}<span className="relative">{g.group}</span>
                        <svg className={`relative h-3 w-3 transition-transform ${menu === g.group ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M6 9l6 6 6-6" /></svg>
                      </button>
                    )}
                    <AnimatePresence>
                      {!direct && menu === g.group && (
                        <motion.div initial={{ opacity: 0, y: 8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: 6, scale: 0.98 }} transition={{ duration: 0.16 }}
                          className="absolute left-0 top-full z-50 w-[360px] pt-3" onMouseEnter={() => open(g.group)}>
                          <div className="rounded-2xl border border-white/12 bg-[#100f0c]/97 p-2 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.95)]">
                            {g.items.map((it) => (
                              <SweepLink key={it.href} href={it.href} label={it.label} className={`group flex items-center gap-3 rounded-xl p-2.5 transition-colors ${active(it.href) ? "bg-brand/10" : "hover:bg-white/[0.05]"}`}>
                                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-brand transition-all group-hover:bg-brand group-hover:text-ink"><Icon d={it.icon} /></span>
                                <span><span className="block text-[13.5px] font-medium">{it.label}</span><span className="block text-[11.5px] text-mute">{it.desc}</span></span>
                              </SweepLink>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </nav>

            <div className="ml-auto flex items-center gap-2">
              <button onClick={() => setPal(true)} className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-[12.5px] text-mute transition hover:border-brand/40 hover:text-white md:flex" aria-label="Search">
                <Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5" className="h-4 w-4" />Search<kbd className="ml-3 rounded border border-line px-1.5 text-[10px]">⌘K</kbd>
              </button>
              <button onClick={() => setPal(true)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 md:hidden" aria-label="Search"><Icon d="M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.5-3.5" /></button>
              <SweepLink href="/service" label="Service Desk" className="flex items-center gap-1.5 rounded-xl bg-brand px-3.5 py-2.5 text-[13px] font-semibold text-ink shadow-[0_8px_30px_-8px_rgba(255,214,10,0.7)] transition hover:brightness-110">
                <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg><span className="hidden sm:inline">Log a service</span><span className="sm:hidden">Log</span>
              </SweepLink>
              <button className="grid h-10 w-10 place-items-center rounded-xl border border-white/10 lg:hidden" onClick={() => setMobile(true)} aria-label="Menu"><svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M4 7h16M4 12h16M4 17h16" /></svg></button>
            </div>
          </div>
          {ticker && <div className="border-t border-white/[0.07]">{ticker}</div>}
        </div>
      </header>

      <AnimatePresence>
        {mobile && (
          <motion.div className="fixed inset-0 z-[70] overflow-y-auto bg-[#0a0908]/97 px-5 pb-10 pt-5 backdrop-blur-xl lg:hidden" initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="mb-5 flex items-center justify-between"><span className="text-[15px] font-semibold">Menu</span><button onClick={() => setMobile(false)} className="grid h-10 w-10 place-items-center rounded-xl border border-white/10" aria-label="Close"><svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8}><path d="M6 6l12 12M18 6L6 18" /></svg></button></div>
            {[...NAV, { group: "More", items: [CASE_ITEM, GLOSSARY_ITEM] }].map((g) => (
              <div key={g.group} className="mb-5">
                <div className="mb-2 text-[10px] uppercase tracking-[0.22em] text-mute/70">{g.group}</div>
                <div className="grid gap-2">
                  {g.items.map((it) => (
                    <SweepLink key={it.href} href={it.href} label={it.label} className={`flex items-center gap-3 rounded-2xl border p-3 ${active(it.href) ? "border-brand/40 bg-brand/10" : "border-white/10 bg-white/[0.03]"}`}>
                      <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/[0.05] text-brand"><Icon d={it.icon} /></span>
                      <span><span className="block text-[14px] font-medium">{it.label}</span><span className="block text-[11.5px] text-mute">{it.desc}</span></span>
                    </SweepLink>
                  ))}
                </div>
              </div>
            ))}
          </motion.div>
        )}
      </AnimatePresence>

      <Palette open={pal} onClose={() => setPal(false)} />

      <main className="relative mx-auto max-w-[1480px] px-4 pb-16 pt-[128px] sm:px-6 lg:px-8 lg:pt-[134px]">{children}</main>
      <footer className="no-print relative mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-6 pb-10 pt-6 text-[11.5px] text-mute lg:px-8">
        <span><b className="text-[#ece6d8]">Synthetic demo data</b> · 200 scooters · 9 hubs · 4 cities · clock frozen at 7 Dec 2026 · not affiliated with Bounce</span>
        <span className="flex items-center gap-4"><SweepLink href="/glossary" label="Glossary" className="hover:text-brand">Glossary: terms in plain English</SweepLink><SweepLink href="/strategy" label="Case & ROI" className="hover:text-brand">Case study · ROI & competitors →</SweepLink><button onClick={() => setPal(true)} className="hover:text-brand">Press <kbd className="rounded border border-line px-1">⌘K</kbd> to jump anywhere</button></span>
      </footer>
    </div>
  );
}
