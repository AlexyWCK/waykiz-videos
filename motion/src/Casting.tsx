// Banc d'essai des personnages (outil, pas un reel) : poses et animations côte à côte.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { GlbPerson, usePreloadGlbs, type BonePose } from "./three/Glb";
import { POSES_GLB } from "./three/glbPoses";

const ESSAIS: { file: string; anim: string; bones?: BonePose; label: string }[] = [
  { file: "marc-ouvrier.glb", anim: "Idle", label: "Idle" },
  { file: "marc-ouvrier.glb", anim: "Idle", bones: POSES_GLB.telephone, label: "telephone" },
  { file: "marc-ouvrier.glb", anim: "Interact", label: "Interact" },
  { file: "marc-ouvrier.glb", anim: "Idle", bones: POSES_GLB.triste, label: "triste" },
  { file: "femme-robe.glb", anim: "Idle", bones: POSES_GLB.telephone, label: "tel F" },
  { file: "homme-chapeau.glb", anim: "Idle", bones: POSES_GLB.bras_croises, label: "croises" },
  { file: "marc-ouvrier.glb", anim: "Idle", bones: POSES_GLB.pouce, label: "pouce" },
];

export const Casting: React.FC = () => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const ok = usePreloadGlbs(ESSAIS.map((e) => e.file));
  if (!ok) return null;
  return (
    <AbsoluteFill style={{ background: "#2A3140" }}>
      <ThreeCanvas width={width} height={height} camera={{ position: [0, 1.2, 7.5], fov: 40 }} gl={{ antialias: true }}>
        <ambientLight intensity={0.9} />
        <directionalLight position={[3, 6, 5]} intensity={2.4} />
        {ESSAIS.map((e, i) => (
          <group key={i} position={[(i - 3) * 1.25, 0, 0]} rotation={[0, i === 1 ? 0.6 : 0, 0]}>
            <GlbPerson file={e.file} anim={e.anim} t={f / 30} bones={e.bones} />
          </group>
        ))}
      </ThreeCanvas>
      {ESSAIS.map((e, i) => (
        <div key={i} style={{ position: "absolute", left: width / 2 + (i - 3) * 1.25 * (width / 7.6) - 40, top: height - 120, color: "#fff", fontSize: 24, fontFamily: "sans-serif" }}>{e.label}</div>
      ))}
    </AbsoluteFill>
  );
};
