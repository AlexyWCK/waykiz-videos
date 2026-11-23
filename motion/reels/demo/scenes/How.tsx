// how: "Ils écoutent le bruit, puis ils fabriquent un deuxième son, à l'envers, qui l'efface :"
// The red noise wave runs alone at the top; "fabriquent": a blue wave draws itself under it, the same shape;
// "l'envers,": it flips upside down; "l'efface": the two slide onto each other and the sum goes flat and green.
import React from "react";
import { useScene } from "../../../src/context";
import { between, ease, prog } from "../../../src/motion";
import { ANTI, Label, NOISE, QUIET, Wave, wavePath } from "./parts";

export const How: React.FC = () => {
  const { f, cue, s } = useScene();
  const ecoutent = cue("écoutent");
  const fabriquent = cue("fabriquent");
  const envers = cue("l'envers,");
  const efface = cue("l'efface");
  const phase = f * 0.3;
  const W = 760;
  const x0 = (960 - W) / 2;
  const draw = prog(f, fabriquent, s(0.5), ease.out); // the second wave draws itself
  const flip = prog(f, envers, s(0.35), ease.inOut); // then flips
  const merge = prog(f, efface, s(0.45), ease.inOut); // then the two meet
  const yNoise = between(f, efface, efface + s(0.45), 250, 420);
  const yAnti = between(f, efface, efface + s(0.45), 600, 420);
  const amp = 70 * (1 - merge);
  const flat = prog(f, efface + s(0.3), s(0.3));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <Label x={x0} y={150} color={NOISE} opacity={prog(f, ecoutent, 6) * (1 - merge)}>le bruit</Label>
      <Wave x={x0} y={yNoise} w={W} amp={amp} phase={phase} color={NOISE} opacity={prog(f, ecoutent, 6)} />
      <Label x={x0} y={500} color={ANTI} opacity={draw * (1 - merge)}>le deuxième son, à l'envers</Label>
      <svg style={{ position: "absolute", left: x0, top: yAnti, overflow: "visible" }} width={W} height={1}>
        <path d={wavePath(W, 70 * (1 - merge), 3, phase, false)} fill="none" stroke={ANTI} strokeWidth={10} strokeLinecap="round"
          strokeDasharray={2000} strokeDashoffset={2000 * (1 - draw)} transform={`scale(1 ${(1 - 2 * flip).toFixed(3)})`} />
      </svg>
      <svg style={{ position: "absolute", left: x0, top: 420, overflow: "visible", opacity: flat }} width={W} height={1}>
        <path d={`M0 0 L${W} 0`} stroke={QUIET} strokeWidth={12} strokeLinecap="round" />
      </svg>
      <Label x={x0} y={470} color={QUIET} opacity={flat}>= silence</Label>
    </div>
  );
};
