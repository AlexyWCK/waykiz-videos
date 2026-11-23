// number: "93% du bruit disparaît." A big 93 % counts up and lands on the word, inside a ring that fills;
// a red noise wave under it fades out on "disparaît".
import React from "react";
import { useScene } from "../../../src/context";
import { countTo, ease, prog } from "../../../src/motion";
import { Wave } from "./parts";

export const Number: React.FC = () => {
  const { f, cue, s } = useScene();
  const n93 = cue("93%");
  const disparait = cue("disparaît.");
  const k = prog(f, n93 - s(0.4), s(0.5), ease.out);
  const value = Math.round(countTo(f, n93 - s(0.4), s(0.5), 93));
  const R = 190;
  const C = 2 * Math.PI * R;
  const gone = prog(f, disparait, s(0.4));
  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <svg style={{ position: "absolute", left: 480 - 220, top: 300 - 220 }} width={440} height={440}>
        <circle cx={220} cy={220} r={R} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth={22} />
        <circle cx={220} cy={220} r={R} fill="none" stroke="#3DDC97" strokeWidth={22} strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - 0.93 * k)} transform="rotate(-90 220 220)" />
      </svg>
      <div style={{ position: "absolute", left: 0, width: 960, top: 300 - 80, textAlign: "center", fontSize: 150, fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.03em", opacity: prog(f, n93 - s(0.4), 5) }}>
        {value}%
      </div>
      <Wave x={100} y={700} w={760} amp={40 * (1 - gone)} phase={f * 0.3} color="#FF4D4D" opacity={1 - gone} />
    </div>
  );
};
