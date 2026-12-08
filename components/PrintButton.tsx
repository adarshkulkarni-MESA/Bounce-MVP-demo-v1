"use client";
export function PrintButton({ label = "Print / save as PDF" }: { label?: string }) {
  return <button onClick={() => window.print()} className="no-print rounded-full border border-line px-4 py-2 text-[13px] text-[#ece6d8] hover:border-brand/50">{label}</button>;
}
