"use client";
import { useState } from "react";
export function ReportActions({ summary }: { summary: string }) {
  const [to, setTo] = useState("");
  const [copied, setCopied] = useState(false);
  const mail = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent("Bounce HealthOS – fleet health summary")}&body=${encodeURIComponent(summary)}`;
  return (
    <div className="glass p-5">
      <div className="mb-3 text-[12px] uppercase tracking-[0.14em] text-[#d6d0c2]">Send to leadership</div>
      <pre className="whitespace-pre-wrap rounded-xl border border-line bg-black/30 p-4 text-[12.5px] leading-relaxed text-[#cfd8e6]">{summary}</pre>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input value={to} onChange={(e) => setTo(e.target.value)} placeholder="leadership@company.com" className="w-72 rounded-lg border border-line bg-[#121110] px-3 py-2 text-[13px] outline-none focus:border-brand/50" />
        <a href={mail} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-ink">Open email draft →</a>
        <button onClick={() => { navigator.clipboard.writeText(summary); setCopied(true); setTimeout(() => setCopied(false), 1500); }} className="rounded-full border border-line px-5 py-2.5 text-sm">{copied ? "Copied ✓" : "Copy summary"}</button>
        <span className="text-[11.5px] text-mute">Attach the CSVs above. One-click automated send = v2 (SMTP / Slack).</span>
      </div>
    </div>
  );
}
