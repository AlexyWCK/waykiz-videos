// Personnages "cartoon doux" : grosse tête ronde, grands yeux brillants, joues roses, formes lisses (pas de facettes).
// Même squelette que l'ancien Person (épaules à 1.4, hanches à 0.86) pour que Shot.tsx ne change pas.
import React from "react";
import * as THREE from "three";
import { type Arms, type Look, type Pose, POSES } from "./kit";

const S: React.FC<{ c: string; r?: number; e?: string; ei?: number; o?: number }> = ({ c, r = 0.55, e, ei = 1, o }) => (
  <meshStandardMaterial color={c} roughness={r} metalness={0} flatShading emissive={e ?? "#000000"} emissiveIntensity={e ? ei : 0}
    transparent={o !== undefined} opacity={o ?? 1} />
);
type V3 = [number, number, number];
const Ball: React.FC<{ r: number; p?: V3; s?: V3; rot?: V3; c: string; rough?: number; o?: number; shadow?: boolean; e?: string; ei?: number; seg?: [number, number] }> =
  ({ r, p = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0], c, rough, o, shadow = true, e, ei, seg = [12, 9] }) => (
    <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
      <sphereGeometry args={[r, seg[0], seg[1]]} />
      <S c={c} r={rough} o={o} e={e} ei={ei} />
    </mesh>
  );
/** capsule verticale centrée en p */
const Cap: React.FC<{ r: number; l: number; p?: V3; s?: V3; rot?: V3; c: string; shadow?: boolean }> = ({ r, l, p = [0, 0, 0], s = [1, 1, 1], rot = [0, 0, 0], c, shadow = true }) => (
  <mesh position={p} scale={s} rotation={rot} castShadow={shadow} receiveShadow>
    <capsuleGeometry args={[r, l, 3, 8]} />
    <S c={c} />
  </mesh>
);

// l'éclair de l'écusson d'électricien (contour fermé, pointe en bas)
const ECLAIR = (() => {
  const sh = new THREE.Shape();
  const pts: [number, number][] = [[0.012, 0.04], [-0.022, -0.002], [-0.002, -0.002], [-0.014, -0.04], [0.024, 0.008], [0.004, 0.008], [0.016, 0.04]];
  sh.moveTo(pts[0][0] - 0.001, pts[0][1]);
  pts.forEach(([x, y]) => sh.lineTo(x - 0.001, y));
  return sh;
})();

const darker = (hex: string, k = 0.82) => {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return "#" + [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => ch(v).toString(16).padStart(2, "0")).join("");
};

const Arm: React.FC<{ side: 1 | -1; look: Look; a: V3; phone?: boolean }> = ({ side, look, a, phone }) => {
  const sleeve = look.vest ?? look.top;
  return (
    <group position={[0.26 * side, 1.38, 0]} rotation={[-a[0], 0, a[1] * side]}>
      <Cap r={0.068} l={0.2} p={[0, -0.15, 0]} c={look.top} />
      {sleeve !== look.top && <Ball r={0.09} p={[0, -0.02, 0]} c={sleeve} />}
      <group position={[0, -0.3, 0]} rotation={[-a[2], 0, 0]}>
        <Cap r={0.062} l={0.17} p={[0, -0.12, 0]} c={look.top} />
        <Ball r={0.072} p={[0, -0.29, 0.005]} c={look.skin} />
        {phone && (
          <mesh position={[-0.045 * side, -0.34, 0.06]} castShadow>
            <boxGeometry args={[0.04, 0.17, 0.09]} />
            <S c="#101418" e="#3B82F6" ei={0.7} r={0.3} />
          </mesh>
        )}
      </group>
    </group>
  );
};

const Hair: React.FC<{ look: Look }> = ({ look }) => {
  const c = look.hair;
  if (look.hairStyle === "chauve" || look.helmet) return null;
  // calotte qui couvre le haut et l'arrière du crâne, front dégagé
  const cap = (
    <mesh position={[0, 0.0, 0]} rotation={[-0.22, 0, 0]} scale={[1.04, 1.02, 1.0]} castShadow>
      <sphereGeometry args={[0.318, 12, 6, 0, Math.PI * 2, 0, Math.PI * 0.43]} />
      <S c={c} r={0.7} />
    </mesh>
  );
  const back = <Ball r={0.27} p={[0, 0.03, -0.09]} s={[1.08, 1.0, 0.95]} c={c} rough={0.7} />;
  switch (look.hairStyle) {
    case "meches":
      return (<>{cap}{back}
        {[[-0.14, 0.27, 0.06, -0.5], [-0.05, 0.31, 0.1, -0.2], [0.06, 0.31, 0.1, 0.2], [0.15, 0.26, 0.04, 0.5], [0, 0.3, -0.08, 0], [-0.1, 0.27, -0.12, -0.4], [0.1, 0.27, -0.12, 0.4]].map(([x, y, z, rz], i) => (
          <mesh key={i} position={[x, y, z]} rotation={[0.35 + (z < 0 ? -0.6 : 0), 0, rz]} castShadow>
            <coneGeometry args={[0.075, 0.17, 4]} />
            <S c={c} r={0.75} />
          </mesh>
        ))}
        <Ball r={0.11} p={[0.1, 0.24, 0.17]} s={[1.2, 0.7, 0.8]} rot={[0.3, 0, -0.4]} c={c} rough={0.7} />
        <Ball r={0.1} p={[-0.08, 0.26, 0.15]} s={[1.2, 0.7, 0.8]} rot={[0.3, 0, 0.3]} c={c} rough={0.7} /></>);
    case "boucles":
      return (<>{cap}{back}{[0, 1, 2, 3, 4, 5, 6].map((k) => (
        <Ball key={k} r={0.1} p={[Math.cos(k * 0.9) * 0.22, 0.22 + (k % 2) * 0.05, Math.sin(k * 0.9) * 0.16 - 0.04]} c={c} rough={0.75} />))}</>);
    case "chignon":
      return (<>{cap}{back}<Ball r={0.15} p={[0, 0.3, -0.16]} c={c} rough={0.7} /><Ball r={0.1} p={[0.22, 0.12, 0.12]} s={[0.7, 1.3, 0.8]} c={c} rough={0.7} /><Ball r={0.1} p={[-0.22, 0.12, 0.12]} s={[0.7, 1.3, 0.8]} c={c} rough={0.7} /></>);
    case "long":
      return (<>{cap}{back}<Cap r={0.16} l={0.3} p={[0, -0.22, -0.13]} s={[1.6, 1, 0.7]} c={c} /></>);
    default:
      return (<>{cap}{back}</>);
  }
};

export const SoftPerson: React.FC<{
  look: Look; pose?: Pose; speak?: number; blink?: number; lookX?: number; lookY?: number; breathe?: number;
  mood?: "neutre" | "content" | "triste" | "surpris" | "fache";
  arms?: Arms; gesture?: number; f?: number; walk?: number; hop?: number; tilt?: number; leanExtra?: number;
}> = ({ look, pose = "debout", speak = 0, blink = 0, lookX = 0, lookY = 0, breathe = 0, mood = "neutre", arms, gesture = 0, f = 0, walk = 0, hop = 0, tilt = 0, leanExtra = 0 }) => {
  const base = arms ?? POSES[pose];
  const sit = !!POSES[pose].sit;
  const g = gesture;
  const P: Arms = {
    l: [base.l[0] + g * 0.12 * Math.sin(f / 9 + 1), base.l[1], base.l[2] + g * 0.15 * Math.sin(f / 8)],
    r: [base.r[0] + g * 0.3 * Math.sin(f / 6), base.r[1] - g * 0.1 * Math.sin(f / 11), base.r[2] + g * 0.35 * Math.sin(f / 7 + 0.5)],
  };
  // sourcils : [hauteur, inclinaison] ; inclinaison + = intérieur relevé (triste), - = froncé (fâché)
  const brow = { neutre: [0, 0], content: [0.02, 0.1], triste: [-0.01, 0.4], surpris: [0.045, 0.05], fache: [-0.02, -0.45] }[mood];
  const ph = f / 4.2;
  const sw = walk * Math.sin(ph);
  if (walk > 0) { P.l[0] += 0.45 * sw; P.r[0] -= 0.45 * sw; }
  const lean = { neutre: 0, content: -0.03, triste: 0.12, surpris: -0.08, fache: 0.08 }[mood] + leanExtra;
  const headDown = { neutre: 0, content: -0.04, triste: 0.1, surpris: -0.1, fache: 0.04 }[mood];
  const talking = speak > 0.04;
  const smileArc = Math.PI * 0.75;
  const browC = look.hair === "#9A9A9A" ? "#6B6B6B" : darker(look.hair, 0.8);
  return (
    <group position={[0, (sit ? -0.42 : 0) + hop + walk * Math.abs(Math.sin(ph)) * 0.03, 0]}>
      {/* jambes */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.11 * s, 0.86, 0]} rotation={[sit ? -1.5 : sw * 0.55 * s, 0, 0]}>
          <Cap r={0.09} l={0.28} p={[0, -0.21, 0]} c={look.pants} />
          <group position={[0, -0.44, 0]} rotation={[sit ? 1.5 : Math.max(0, -sw * s) * 0.6, 0, 0]}>
            <Cap r={0.085} l={0.24} p={[0, -0.19, 0]} c={look.pants} />
            <Ball r={0.11} p={[0, -0.39, 0.05]} s={[0.95, 0.6, 1.4]} c={look.shoes ?? "#1A1C22"} rough={0.45} />
          </group>
        </group>
      ))}
      <group position={[0, 0.86, 0]} rotation={[lean, 0, 0]}><group position={[0, -0.86, 0]}>
        {/* buste arrondi */}
        <group scale={[1, 1 + breathe * 0.015, 1]}>
          <Cap r={0.23} l={0.3} p={[0, 1.15, 0]} s={[1, 1, 0.72]} c={look.top} />
          {look.logo && (
            <>
              {/* col de la veste, fermeture éclair, petit logo brodé sur la poitrine */}
              <mesh position={[0, 1.47, 0]} scale={[1, 1, 0.8]}><cylinderGeometry args={[0.13, 0.17, 0.08, 20]} /><S c={darker(look.top, 0.8)} /></mesh>
              <mesh position={[0, 1.12, 0.168]}><boxGeometry args={[0.012, 0.42, 0.01]} /><S c={darker(look.top, 0.65)} /></mesh>
              <mesh position={[-0.1, 1.28, 0.158]} rotation={[-0.25, -0.35, 0]}><boxGeometry args={[0.08, 0.065, 0.012]} /><S c={look.logo} e={look.logo} ei={0.15} /></mesh>
              <mesh position={[-0.1, 1.28, 0.166]} rotation={[-0.25, -0.35, 0.5]}><boxGeometry args={[0.012, 0.045, 0.006]} /><S c="#FFFFFF" /></mesh>
              {look.trim && [-1, 1].map((sd) => (
                <mesh key={sd} position={[0.17 * sd, 1.38, 0.02]} rotation={[0, 0, -0.75 * sd]}><boxGeometry args={[0.16, 0.018, 0.2]} /><S c={look.trim!} /></mesh>
              ))}
            </>
          )}
          {look.metier === "electricien" && (
            <>
              {/* poche de poitrine + testeur de tension (manche jaune, pointe rouge) */}
              <mesh position={[0.1, 1.26, 0.163]} rotation={[-0.2, 0.3, 0]}><boxGeometry args={[0.1, 0.09, 0.012]} /><S c={darker(look.top, 0.7)} /></mesh>
              <mesh position={[0.085, 1.33, 0.163]} rotation={[-0.2, 0.3, 0.12]}><cylinderGeometry args={[0.011, 0.011, 0.12, 8]} /><S c="#F5C518" /></mesh>
              <mesh position={[0.08, 1.4, 0.165]} rotation={[-0.2, 0.3, 0.12]}><cylinderGeometry args={[0.012, 0.012, 0.03, 8]} /><S c="#D62828" /></mesh>
              {/* écusson rond d'électricien sur la poitrine, côté cœur : un vrai éclair, net et lisible (Alexy, 27/11) */}
              <group position={[-0.105, 1.27, 0.152]} rotation={[-0.12, -0.5, 0]}>
                <mesh position={[0, 0, 0.001]}><circleGeometry args={[0.058, 24]} /><meshStandardMaterial color="#F5C518" roughness={0.6} /></mesh>
                <mesh position={[0, 0, 0.003]}><circleGeometry args={[0.049, 24]} /><meshStandardMaterial color="#14193A" roughness={0.7} /></mesh>
                <mesh position={[0, 0, 0.004]}><extrudeGeometry args={[ECLAIR, { depth: 0.003, bevelEnabled: false }]} /><meshStandardMaterial color="#F5C518" emissive="#F5C518" emissiveIntensity={0.3} roughness={0.5} /></mesh>
              </group>
              {/* ceinture porte-outils : sacoche à la hanche, tournevis et pince qui dépassent */}
              <mesh position={[0, 0.9, 0]} scale={[1, 1, 0.74]}><cylinderGeometry args={[0.238, 0.238, 0.05, 24, 1, true]} /><meshStandardMaterial color="#3A2A1E" roughness={0.8} side={THREE.DoubleSide} /></mesh>
              <mesh position={[0, 0.9, 0.177]}><boxGeometry args={[0.05, 0.04, 0.01]} /><meshStandardMaterial color="#9A9A9A" metalness={0.6} roughness={0.35} /></mesh>
              <group position={[0.2, 0.84, 0.1]} rotation={[0, 0.9, 0]}>
                <mesh><boxGeometry args={[0.12, 0.14, 0.06]} /><meshStandardMaterial color="#4A3324" roughness={0.85} /></mesh>
                <mesh position={[-0.03, 0.1, 0]} rotation={[0, 0, 0.12]}><cylinderGeometry args={[0.013, 0.013, 0.08, 8]} /><meshStandardMaterial color="#F5C518" /></mesh>
                <mesh position={[0, 0.1, 0.005]} rotation={[0, 0, -0.08]}><cylinderGeometry args={[0.013, 0.013, 0.07, 8]} /><meshStandardMaterial color="#D62828" /></mesh>
                {[-1, 1].map((sd) => <mesh key={sd} position={[0.035 + sd * 0.008, 0.1, -0.005]} rotation={[0, 0, sd * 0.15]}><boxGeometry args={[0.012, 0.09, 0.012]} /><meshStandardMaterial color="#C0392B" /></mesh>)}
              </group>
            </>
          )}
          {look.vest && (
            <>
              <Cap r={0.24} l={0.2} p={[0, 1.12, 0]} s={[1.02, 1, 0.76]} c={look.vest} />
              {[1.04, 1.2].map((y) => (
                <mesh key={y} position={[0, y, 0]} scale={[1.04, 1, 0.78]}>
                  <cylinderGeometry args={[0.245, 0.245, 0.035, 32, 1, true]} />
                  <S c="#E8EEF5" e="#FFFFFF" ei={0.35} r={0.3} />
                </mesh>
              ))}
            </>
          )}
        </group>
        <Arm side={-1} look={look} a={P.l} />
        <Arm side={1} look={look} a={P.r} phone={pose === "telephone"} />
        {/* tête : grosse et ronde */}
        <group position={[0, 1.8, 0]} rotation={[lookY + headDown, lookX, tilt]}>
          <Ball r={0.3} s={look.sobre ? [0.98, 1.04, 0.96] : [1, 0.97, 0.95]} c={look.skin} rough={look.sobre ? 0.8 : 0.6} seg={look.sobre ? [7, 5] : [12, 9]} />
          <Ball r={0.065} p={[-0.29, -0.01, 0]} s={[0.6, 1, 1]} c={look.skin} />
          <Ball r={0.065} p={[0.29, -0.01, 0]} s={[0.6, 1, 1]} c={look.skin} />
          <Ball r={0.03} p={[0, -0.045, 0.285]} c={darker(look.skin, 0.93)} shadow={false} />
          {/* joues */}
          {!look.sobre && [-1, 1].map((s) => <Ball key={s} r={0.05} p={[0.165 * s, -0.08, 0.235]} s={[1, 0.65, 0.4]} c="#FF8A8A" o={0.45} shadow={false} />)}
          {/* yeux : blanc, iris, reflet ; clignement = on écrase l'œil */}
          {[-1, 1].map((s) => (
            look.sobre ? (
              <group key={s} position={[0.1 * s, 0.03, 0.27]} scale={[1, Math.max(0.1, (1 - blink * 0.95) * (mood === "surpris" ? 1.25 : 1)), 1]}>
                <mesh><boxGeometry args={[0.032, 0.05, 0.02]} /><S c="#120C0A" r={0.4} /></mesh>
              </group>
            ) : (
            <group key={s} position={[0.105 * s, 0.035, 0.248]} scale={[1, Math.max(0.08, (1 - blink * 0.95) * (mood === "surpris" ? 1.18 : 1)), 1]}>
              <Ball r={0.06} s={[0.9, 1.1, 0.55]} c="#FFFFFF" rough={0.25} shadow={false} />
              <Ball r={0.036} p={[0, -0.004, 0.024]} s={[1, 1.1, 0.6]} c="#2A1C14" rough={0.2} shadow={false} />
              <Ball r={0.012} p={[0.012, 0.016, 0.044]} c="#FFFFFF" e="#FFFFFF" ei={0.6} shadow={false} />
            </group>)
          ))}
          {/* sourcils */}
          {[-1, 1].map((s) => (
            <group key={s} position={[0.105 * s, 0.12 + brow[0], 0.282]} rotation={[0, 0, -brow[1] * s]}>
              <Cap r={0.014} l={0.055} rot={[0, 0, Math.PI / 2]} c={browC} shadow={false} />
            </group>
          ))}
          {/* bouche */}
          <group position={[0, -0.135, 0.27]} rotation={[0.35, 0, 0]}>
            {talking || mood === "surpris" ? (
              <Ball r={0.04} s={[mood === "surpris" ? 0.9 : 1.2, mood === "surpris" ? 1.1 : 0.35 + speak * 1.1, 0.4]} c="#5A1E22" rough={0.4} shadow={false} />
            ) : mood === "content" || mood === "triste" ? (
              <mesh rotation={[0, 0, mood === "content" ? -Math.PI / 2 - smileArc / 2 : Math.PI / 2 - smileArc / 2]} position={[0, mood === "content" ? 0.035 : -0.035, 0]}>
                <torusGeometry args={[0.05, 0.011, 8, 24, smileArc]} />
                <S c="#5A1E22" />
              </mesh>
            ) : (
              <Cap r={0.01} l={mood === "fache" ? 0.045 : 0.06} rot={[0, 0, Math.PI / 2]} c="#5A1E22" shadow={false} />
            )}
          </group>
          {look.beard && (
            <>
              <mesh scale={[1.01, 0.98, 0.96]}>
                <sphereGeometry args={[0.302, 32, 12, 0, Math.PI, Math.PI * 0.73, Math.PI * 0.27]} />
                <S c={look.beard} r={0.85} />
              </mesh>
              <Cap r={0.013} l={0.08} p={[0, -0.098, 0.288]} rot={[0, 0, Math.PI / 2]} c={look.beard} shadow={false} />
            </>
          )}
          {look.glasses && [-1, 1].map((s) => (
            <mesh key={s} position={[0.105 * s, 0.035, 0.29]}>
              <torusGeometry args={[0.068, 0.009, 8, 24]} />
              <S c="#1A1A1A" r={0.3} />
            </mesh>
          ))}
          <Hair look={look} />
          {look.helmet && (
            <group position={[0, 0.13, -0.02]}>
              <mesh castShadow>
                <sphereGeometry args={[0.335, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
                <S c={look.helmet} r={0.3} />
              </mesh>
              <mesh position={[0, 0.0, 0.05]} castShadow>
                <cylinderGeometry args={[0.345, 0.345, 0.03, 32]} />
                <S c={look.helmet} r={0.3} />
              </mesh>
              <Cap r={0.035} l={0.34} p={[0, 0.3, 0]} rot={[Math.PI / 2, 0, 0]} c={darker(look.helmet, 0.92)} />
            </group>
          )}
        </group>
      </group></group>
    </group>
  );
};
