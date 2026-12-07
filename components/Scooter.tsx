import type { CSSProperties } from "react";

/** Hand-drawn EV scooter (side view, facing left so it rides right → left). */
export function Scooter({ className = "", spin = true, beam = true, style }: { className?: string; spin?: boolean; beam?: boolean; style?: CSSProperties }) {
  const spokes = [0, 72, 144, 216, 288];
  const Wheel = ({ cx }: { cx: number }) => (
    <g>
      <circle cx={cx} cy={260} r={55} fill="#090b10" stroke="#05070a" strokeWidth={16} />
      <circle cx={cx} cy={260} r={62} fill="none" stroke="#161b26" strokeWidth={2} />
      <circle cx={cx} cy={260} r={44} fill="#0f131b" stroke="url(#rim)" strokeWidth={4} />
      <g className={spin ? "bx-spin" : ""} style={{ transformOrigin: `${cx}px 260px` }}>
        {spokes.map((a) => (
          <line key={a} x1={cx} y1={260} x2={cx + 42 * Math.cos((a * Math.PI) / 180)} y2={260 + 42 * Math.sin((a * Math.PI) / 180)} stroke="#6b7689" strokeWidth={3.5} strokeLinecap="round" />
        ))}
        <circle cx={cx} cy={260} r={8} fill="#c8ff2e" />
        <circle cx={cx + 30} cy={260} r={3} fill="#c8ff2e" opacity={0.7} />
      </g>
    </g>
  );
  return (
    <svg viewBox="0 0 700 360" className={className} style={style} role="img" aria-label="Electric scooter" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="body" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#d9ff55" />
          <stop offset="0.45" stopColor="#a7e11c" />
          <stop offset="1" stopColor="#4c7a0b" />
        </linearGradient>
        <linearGradient id="shade" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.35" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0" />
          <stop offset="1" stopColor="#000" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#c8ff2e" />
          <stop offset="1" stopColor="#3a5a08" />
        </linearGradient>
        <linearGradient id="beamg" x1="1" y1="0.5" x2="0" y2="0.5">
          <stop offset="0" stopColor="#e9ffa8" stopOpacity="0.85" />
          <stop offset="1" stopColor="#c8ff2e" stopOpacity="0" />
        </linearGradient>
        <radialGradient id="glowR" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff4d5e" stopOpacity="0.9" />
          <stop offset="1" stopColor="#ff4d5e" stopOpacity="0" />
        </radialGradient>
        <filter id="blur6"><feGaussianBlur stdDeviation="6" /></filter>
      </defs>
      <ellipse cx={340} cy={326} rx={290} ry={11} fill="#000" opacity={0.55} filter="url(#blur6)" />
      {beam && <polygon className="bx-beam" points="196,128 -40,70 -40,230 196,140" fill="url(#beamg)" />}
      <Wheel cx={135} />
      <Wheel cx={545} />
      {/* rear swing arm + hub motor */}
      <path d="M470 232 L545 260" stroke="#232a38" strokeWidth={12} strokeLinecap="round" />
      <circle cx={545} cy={260} r={20} fill="#10141c" stroke="#c8ff2e" strokeWidth={2} opacity={0.9} />
      {/* front fork */}
      <line x1={135} y1={260} x2={214} y2={98} stroke="#232a38" strokeWidth={12} strokeLinecap="round" />
      <line x1={135} y1={260} x2={214} y2={98} stroke="#4a5568" strokeWidth={3} strokeLinecap="round" />
      <path d="M78 228 C98 180 176 178 196 226" fill="#141a26" stroke="#2a3446" strokeWidth={2} />
      {/* body: leg shield, floorboard, rear cowl */}
      <path d="M214 96 C238 98 252 118 266 154 L304 232 L270 236 C248 204 228 160 212 124 Z" fill="url(#body)" />
      <path d="M214 96 C238 98 252 118 266 154 L304 232 L270 236 C248 204 228 160 212 124 Z" fill="url(#shade)" />
      <rect x={262} y={226} width={206} height={14} rx={7} fill="#0f141d" stroke="#2a3446" strokeWidth={1.5} />
      <rect x={270} y={228} width={190} height={3} rx={1.5} fill="#c8ff2e" opacity={0.95} />
      <path id="rear" d="M352 226 L470 226 C500 226 520 216 540 202 C566 184 590 168 596 146 L598 128 C598 116 588 108 574 108 L478 112 C428 116 386 128 360 152 C346 168 346 200 352 226 Z" fill="url(#body)" />
      <path d="M352 226 L470 226 C500 226 520 216 540 202 C566 184 590 168 596 146 L598 128 C598 116 588 108 574 108 L478 112 C428 116 386 128 360 152 C346 168 346 200 352 226 Z" fill="url(#shade)" />
      <path d="M372 150 C400 134 440 126 480 124" stroke="#0b0e14" strokeOpacity={0.3} strokeWidth={2.5} fill="none" />
      {/* seat */}
      <path d="M352 130 C404 104 478 98 578 101 C598 103 602 118 586 124 C524 120 426 124 356 146 Z" fill="#0c1017" stroke="#222a39" strokeWidth={1.5} />
      {/* battery pack window */}
      <rect x={322} y={246} width={128} height={22} rx={9} fill="#080b10" stroke="#222a39" />
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <rect key={i} className="bx-cell" style={{ animationDelay: `${i * 0.18}s` }} x={330 + i * 19.5} y={250} width={14} height={14} rx={3} fill="#c8ff2e" />
      ))}
      {/* handlebar + display + mirror */}
      <path d="M214 98 L228 84 L272 78" stroke="#1a2130" strokeWidth={9} strokeLinecap="round" fill="none" />
      <path d="M214 98 L228 84 L272 78" stroke="#47536a" strokeWidth={2} strokeLinecap="round" fill="none" />
      <circle cx={276} cy={77} r={6} fill="#0c1017" />
      <rect x={226} y={60} width={34} height={18} rx={5} fill="#0a0e14" stroke="#2a3446" />
      <rect x={231} y={65} width={24} height={4} rx={2} fill="#3de0ff" opacity={0.9} />
      <rect x={231} y={71} width={14} height={3} rx={1.5} fill="#c8ff2e" opacity={0.9} />
      <path d="M250 60 L242 38" stroke="#47536a" strokeWidth={2.5} strokeLinecap="round" />
      <ellipse cx={240} cy={34} rx={11} ry={7} fill="#0c1017" stroke="#47536a" strokeWidth={1.5} />
      {/* headlight + tail light */}
      <path d="M214 112 C202 112 192 118 192 128 C192 138 204 142 218 138 Z" fill="#f4ffd0" />
      <ellipse cx={197} cy={128} rx={22} ry={16} fill="#e9ffa8" opacity={0.35} filter="url(#blur6)" />
      <rect x={596} y={118} width={14} height={30} rx={6} fill="#ff4d5e" />
      <circle cx={612} cy={133} r={28} fill="url(#glowR)" />
      <path d="M300 226 L452 226" stroke="#c8ff2e" strokeWidth={2.5} strokeLinecap="round" opacity={0.9} />
    </svg>
  );
}
