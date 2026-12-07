import type { CSSProperties } from "react";

/** The real Bounce scooter photo (transparent cut-out), facing left so it rides right → left. */
export const SCOOTER_W = 1062, SCOOTER_H = 886;
export function Scooter({ className = "", style }: { className?: string; spin?: boolean; beam?: boolean; style?: CSSProperties }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/bounce-scooter.png" width={SCOOTER_W} height={SCOOTER_H} alt="Bounce electric scooter" className={`select-none object-contain ${className}`} style={style} draggable={false} />;
}
