// hook: "Est-ce que tu t'es déjà demandé comment tes AirPods annulent le bruit ? Laisse-moi t'expliquer."
// The earbud is big in the centre from frame 0; red noise waves rush at it from both sides and grow on "bruit";
// on "annulent" the waves break against a green halo; "expliquer": a question mark pops and the halo settles.
import React from "react";
import { useScene } from "../../../src/context";
import { ease, pop, prog, wobble } from "../../../src/motion";
import { Earbud, Label, NOISE, QUIET, Wave } from "./parts";

export const Hook: React.FC = () => {
  const { f, cue, s } = useScene();
  const demande = cue("demandé");
  const airpods = cue("AirPods");
  const annulent = cue("annulent");
  const bruit = cue("bruit");
  const expliquer = cue("t'expliquer.");
  const arrive = prog(f, 0, s(0.5), ease.back); // the earbud lands at once
  const loud = 0.5 + 0.5 * prog(f, bruit, s(0.3)); // the noise grows on "bruit"
  const shield = prog(f, annulent, s(0.35), ease.out); // the halo on "annulent"
  const budScale = 1.6 * (0.7 + 0.3 * arrive) * (1 + 0.04 * prog(f, airpods, 6, ease.back) * (1 - prog(f, airpods + 6, 8)));
  const phase = f * 0.35;
  const waves = [0, 1, 2].map((i) => ({ y: 330 + i * 70 - 70, amp: (18 + 10 * i) * loud, w: 300 - 40 * i, opacity: 0.9 - i * 0.2 }));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      {/* the noise, from the left and the right, after "demandé" */}
      {waves.map((wv, i) => (
        <React.Fragment key={i}>
          <Wave x={40 + 30 * i} y={wv.y} w={wv.w} amp={wv.amp} phase={phase} color={NOISE} opacity={wv.opacity * prog(f, demande, 8) * (1 - 0.55 * shield)} />
          <Wave x={960 - 40 - 30 * i - wv.w} y={wv.y} w={wv.w} amp={wv.amp} phase={-phase} color={NOISE} opacity={wv.opacity * prog(f, demande, 8) * (1 - 0.55 * shield)} />
        </React.Fragment>
      ))}
      {/* the halo that stops them */}
      <div
        style={{
          position: "absolute", left: 480 - 240, top: 340 - 240, width: 480, height: 480, borderRadius: 999,
          border: `6px solid ${QUIET}`, opacity: 0.85 * shield, transform: `scale(${(0.6 + 0.4 * shield).toFixed(3)})`,
          boxShadow: `0 0 60px ${QUIET}66, inset 0 0 60px ${QUIET}33`,
        }}
      />
      <div style={{ position: "absolute", left: 480 - 90 * budScale, top: 340 - 150 * budScale + wobble(f, 80, 6), transform: `scale(${budScale.toFixed(3)})`, transformOrigin: "0 0" }}>
        <Earbud x={0} y={0} glow={shield} />
      </div>
      <div style={{ position: "absolute", left: 690, top: 120, fontSize: 150, fontWeight: 800, color: QUIET, ...pop(f, expliquer, 10) }}>?</div>
      <Label x={0} y={700} color={NOISE} opacity={prog(f, bruit, 6) * (1 - shield * 0.7)} size={36}>
        <div style={{ width: 960, textAlign: "center" }}>le bruit</div>
      </Label>
    </div>
  );
};
