// The background of every reel: a deep night-blue gradient, a horizon glow under the stage and a floor grid in
// perspective going to it. Never a flat colour: a flat ground looks unfinished.
import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { Theme } from "./theme";
import { H, W } from "./theme";

export const Ground: React.FC<{ theme: Theme }> = ({ theme }) => {
  const f = useCurrentFrame();
  const horizon = theme.stage.bottom + 60;
  const lines = 13;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(180deg, ${theme.ground} 0%, ${theme.groundLow} ${Math.round((horizon / H) * 100)}%, ${theme.ground} 100%)` }}>
      {/* horizon glow */}
      <div style={{ position: "absolute", left: 0, right: 0, top: horizon - 140, height: 280, background: "radial-gradient(ellipse at 50% 50%, rgba(46,122,234,0.28), transparent 70%)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: horizon, height: 2, background: "linear-gradient(90deg, transparent, rgba(120,170,255,0.45), transparent)" }} />
      {/* floor grid in perspective */}
      <svg width={W} height={H - horizon} style={{ position: "absolute", left: 0, top: horizon }}>
        {Array.from({ length: lines }, (_, i) => {
          const x = (i / (lines - 1)) * W;
          return <line key={`v${i}`} x1={W / 2 + (x - W / 2) * 0.18} y1={0} x2={W / 2 + (x - W / 2) * 2.4} y2={H - horizon} stroke={theme.grid} strokeWidth={1.5} />;
        })}
        {Array.from({ length: 9 }, (_, i) => {
          const k = ((i + ((f / 90) % 1)) / 9) ** 2;
          return <line key={`h${i}`} x1={0} y1={k * (H - horizon)} x2={W} y2={k * (H - horizon)} stroke={theme.grid} strokeWidth={1.5} opacity={0.4 + 0.6 * k} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};
