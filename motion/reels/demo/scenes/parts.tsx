// What the demo's scenes share: the earbud, the waves, the colours of the subject.
import React from "react";

export const NOISE = "#FF4D4D"; // the noise
export const ANTI = "#4DA3FF"; // the second sound, inverted
export const QUIET = "#3DDC97"; // silence, the result

/** a simple earbud, drawn once: stem + bud, white with a soft shade. Width about 180 px at scale 1. */
export const Earbud: React.FC<{ x: number; y: number; scale?: number; glow?: number }> = ({ x, y, scale = 1, glow = 0 }) => (
  <svg style={{ position: "absolute", left: x, top: y, overflow: "visible" }} width={180 * scale} height={300 * scale} viewBox="0 0 180 300">
    {glow > 0 && <ellipse cx={80} cy={110} rx={120} ry={120} fill={QUIET} opacity={0.18 * glow} />}
    <path d="M60 10 C20 10 5 55 20 105 C32 145 70 165 95 150 C120 135 125 95 110 55 C100 25 85 10 60 10 Z" fill="#F4F4F6" stroke="#CFCFD6" strokeWidth={3} />
    <ellipse cx={30} cy={120} rx={30} ry={34} fill="#DADAE0" />
    <rect x={72} y={130} width={44} height={160} rx={22} fill="#F4F4F6" stroke="#CFCFD6" strokeWidth={3} />
    <ellipse cx={94} cy={288} rx={14} ry={8} fill="#2A2A33" />
  </svg>
);

/** a sine wave as a path, phase in radians; invert flips it. */
export const wavePath = (w: number, amp: number, periods: number, phase: number, invert = false) => {
  const pts: string[] = [];
  const n = 80;
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * w;
    const y = (invert ? -1 : 1) * amp * Math.sin((i / n) * periods * 2 * Math.PI + phase);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(" ");
};

export const Wave: React.FC<{ x: number; y: number; w: number; amp: number; periods?: number; phase: number; color: string; width?: number; invert?: boolean; opacity?: number }> = ({ x, y, w, amp, periods = 3, phase, color, width = 10, invert, opacity = 1 }) => (
  <svg style={{ position: "absolute", left: x, top: y, overflow: "visible", opacity }} width={w} height={1}>
    <path d={wavePath(w, amp, periods, phase, invert)} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" />
  </svg>
);

export const Label: React.FC<{ x: number; y: number; color: string; children: React.ReactNode; size?: number; opacity?: number }> = ({ x, y, color, children, size = 40, opacity = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, color, fontSize: size, fontWeight: 700, letterSpacing: "0.02em", opacity, whiteSpace: "nowrap" }}>{children}</div>
);
