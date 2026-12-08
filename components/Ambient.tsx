"use client";
import { useEffect } from "react";

/**
 * Immersive background layer + pointer-driven effects.
 * - aurora blobs, drifting grid, a lit road lane along the bottom
 * - cursor spotlight (--mx/--my on <html>)
 * - delegated pointermove: every .glass card tracks the cursor for an inner glow (--gx/--gy);
 *   every .tilt card also leans toward the cursor (--rx/--ry)
 * All of it is skipped for reduced-motion users and for touch pointers.
 */
export function Ambient() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    let raf = 0, tx = 0, ty = 0;
    let lastCard: HTMLElement | null = null;
    const move = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      if (!raf) raf = requestAnimationFrame(() => {
        raf = 0;
        root.style.setProperty("--mx", `${tx}px`); root.style.setProperty("--my", `${ty}px`);
        const el = (document.elementFromPoint(tx, ty) as HTMLElement | null)?.closest<HTMLElement>(".glass");
        if (lastCard && lastCard !== el) { lastCard.style.removeProperty("--rx"); lastCard.style.removeProperty("--ry"); lastCard.style.setProperty("--gx", "-400px"); }
        lastCard = el ?? null;
        if (el) {
          const b = el.getBoundingClientRect();
          const px = tx - b.left, py = ty - b.top;
          el.style.setProperty("--gx", `${px}px`); el.style.setProperty("--gy", `${py}px`);
          if (el.classList.contains("tilt")) {
            el.style.setProperty("--rx", `${((0.5 - py / b.height) * 7).toFixed(2)}deg`);
            el.style.setProperty("--ry", `${((px / b.width - 0.5) * 9).toFixed(2)}deg`);
          }
        }
      });
    };
    const leave = () => { if (lastCard) { lastCard.style.removeProperty("--rx"); lastCard.style.removeProperty("--ry"); lastCard.style.setProperty("--gx", "-400px"); lastCard = null; } };
    window.addEventListener("pointermove", move, { passive: true });
    document.addEventListener("pointerleave", leave);
    return () => { window.removeEventListener("pointermove", move); document.removeEventListener("pointerleave", leave); if (raf) cancelAnimationFrame(raf); };
  }, []);

  return (
    <div aria-hidden className="no-print pointer-events-none fixed inset-0 -z-0 overflow-hidden">
      <div className="bx-aurora a1" /><div className="bx-aurora a2" /><div className="bx-aurora a3" />
      <div className="bx-spot" />
      <div className="bx-lane"><i /></div>
    </div>
  );
}
