// Low-poly 3D kit: people, the Volt mascot, props. Flat-shaded, faceted, warm/cool lighting friendly.
// Everything is a pure function of the frame: no clocks, no randomness (seeded only).
import React, { useMemo } from "react";
import * as THREE from "three";

export const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

export const Mat: React.FC<{ c: string; e?: string; ei?: number; r?: number; m?: number; o?: number }> = ({ c, e, ei = 1, r = 0.85, m = 0, o }) => (
  <meshStandardMaterial color={c} flatShading roughness={r} metalness={m} emissive={e ?? "#000000"} emissiveIntensity={e ? ei : 0}
    transparent={o !== undefined} opacity={o ?? 1} />
);

export const Box: React.FC<{ s: [number, number, number]; p?: [number, number, number]; r?: [number, number, number]; c: string; e?: string; ei?: number; shadow?: boolean }> =
  ({ s, p = [0, 0, 0], r = [0, 0, 0], c, e, ei, shadow = true }) => (
    <mesh position={p} rotation={r} castShadow={shadow} receiveShadow>
      <boxGeometry args={s} />
      <Mat c={c} e={e} ei={ei} />
    </mesh>
  );

/** a faceted ball (low-poly) */
export const Gem: React.FC<{ r: number; p?: [number, number, number]; s?: [number, number, number]; c: string; detail?: number; rot?: [number, number, number] }> =
  ({ r, p = [0, 0, 0], s = [1, 1, 1], c, detail = 1, rot = [0, 0, 0] }) => (
    <mesh position={p} scale={s} rotation={rot} castShadow receiveShadow>
      <icosahedronGeometry args={[r, detail]} />
      <Mat c={c} />
    </mesh>
  );

// ------------------------------------------------------------------ people
export type Look = {
  skin: string; hair: string; hairStyle: "court" | "boucles" | "chignon" | "long" | "chauve" | "meches";
  top: string; pants: string; helmet?: string; vest?: string; beard?: string; glasses?: boolean; shoes?: string;
  /** petit logo brodé sur la poitrine (couleur du badge) et liseré d'épaule discret */
  logo?: string; trim?: string;
  /** style des vidéos modèles d'Alexy (27/11) : tête à grosses facettes, petits yeux sombres, pas de joues, pull uni */
  sobre?: boolean;
  /** détails du métier, sans cliché (Alexy 27/11) : "electricien" = testeur de tension dans la poche, petit éclair brodé */
  metier?: "electricien";
};

export const LOOKS: Record<string, Look> = {
  // l'artisan (le spectateur) : un gars normal en veste de travail marine, petit logo sur la poitrine, liseré orange discret.
  // Pas de casque, pas de gilet fluo, pas de moustache : il faut que l'artisan qui regarde se reconnaisse (consigne d'Alexy, 22/11/2026).
  artisan: { skin: "#E9B48C", hair: "#3B2A20", hairStyle: "meches", top: "#34507F", pants: "#2A3142", logo: "#2F6BFF", trim: "#FF8A3D" },
  // l'ancien électricien caricatural (casque jaune, gilet fluo), gardé pour les anciens films
  electricien_casque: { skin: "#E9B48C", hair: "#4A2E1C", hairStyle: "meches", top: "#2D4F8C", pants: "#2A3142", helmet: "#FFC62E", vest: "#FF8A1F", beard: "#4A2E1C" },
  // son concurrent
  concurrent: { skin: "#D9A07A", hair: "#1E1A18", hairStyle: "court", top: "#7A2D2D", pants: "#2B2B30", helmet: "#F2F2F2" },
  cliente: { skin: "#F0C4A2", hair: "#2B1B14", hairStyle: "chignon", top: "#E06A4F", pants: "#3B4A6B" },
  client: { skin: "#C98E68", hair: "#9A9A9A", hairStyle: "court", top: "#3E6E5A", pants: "#2D3340", glasses: true },
  // l'artisan au style des vidéos modèles (27/11) : pull bleu marine uni, mèches en pointes, visage sobre à facettes
  artisan_sobre: { skin: "#E8A878", hair: "#3A2418", hairStyle: "meches", top: "#1E2A6E", pants: "#1A1F3A", sobre: true, metier: "electricien" },
  patron: { skin: "#EDBE9A", hair: "#6B4A2E", hairStyle: "boucles", top: "#34406A", pants: "#262A36" },
};

export type Pose = "debout" | "assis" | "telephone" | "pointe" | "bras_croises" | "tete_mains" | "bras_leves" | "explique" | "pouce" | "tape_clavier";

// shoulder: [pitch (forward +), roll (out +)], elbow bend (+), for left / right
export type Arms = { l: [number, number, number]; r: [number, number, number] };
export const POSES: Record<Pose, Arms & { sit?: boolean }> = {
  debout: { l: [0.05, 0.08, 0.15], r: [0.05, -0.08, 0.15] },
  assis: { l: [0.9, 0.1, 0.9], r: [0.9, -0.1, 0.9], sit: true },
  tape_clavier: { l: [1.0, 0.15, 1.0], r: [1.0, -0.15, 1.0], sit: true },
  telephone: { l: [0.05, 0.08, 0.15], r: [0.55, -0.35, 2.35] },
  pointe: { l: [0.05, 0.08, 0.15], r: [1.5, -0.2, 0.05] },
  bras_croises: { l: [0.7, -0.5, 1.9], r: [0.7, 0.5, 1.9] },
  tete_mains: { l: [2.2, 0.7, 2.2], r: [2.2, -0.7, 2.2] },
  bras_leves: { l: [2.8, 0.4, 0.2], r: [2.8, -0.4, 0.2] },
  explique: { l: [0.05, 0.08, 0.2], r: [0.9, -0.3, 1.2] },
  pouce: { l: [0.05, 0.08, 0.15], r: [0.6, -0.2, 1.6] },
};

const Arm: React.FC<{ side: 1 | -1; look: Look; a: [number, number, number]; phone?: boolean }> = ({ side, look, a, phone }) => {
  const sleeve = look.vest ?? look.top;
  return (
    <group position={[0.27 * side, 1.4, 0]} rotation={[-a[0], 0, a[1] * side]}>
      <Box s={[0.13, 0.32, 0.13]} p={[0, -0.16, 0]} c={look.top} />
      <group position={[0, -0.32, 0]} rotation={[-a[2], 0, 0]}>
        <Box s={[0.12, 0.28, 0.12]} p={[0, -0.14, 0]} c={look.top} />
        <Gem r={0.075} p={[0, -0.31, 0]} c={look.skin} detail={0} />
        {phone && <Box s={[0.04, 0.16, 0.09]} p={[-0.04 * side, -0.36, 0.05]} c="#101418" e="#3B82F6" ei={0.6} />}
      </group>
      {sleeve !== look.top && <Box s={[0.15, 0.12, 0.15]} p={[0, -0.04, 0]} c={sleeve} />}
    </group>
  );
};

/** A low-poly person. Faces +z. speak: 0..1 mouth opening; blink: 0..1 eyelid; lookX/lookY: head turn (rad). */
export const Person: React.FC<{
  look: Look; pose?: Pose; speak?: number; blink?: number; lookX?: number; lookY?: number; breathe?: number;
  mood?: "neutre" | "content" | "triste" | "surpris" | "fache";
  /** bras déjà calculés (transition douce entre deux poses) */ arms?: Arms;
  /** 0..1 : gestes de la main en parlant ; f = image courante */ gesture?: number; f?: number;
  /** 0..1 : marche ; hop : saut (m) ; tilt : tête penchée (rad) ; leanExtra : buste (rad) */ walk?: number; hop?: number; tilt?: number; leanExtra?: number;
}> = ({ look, pose = "debout", speak = 0, blink = 0, lookX = 0, lookY = 0, breathe = 0, mood = "neutre", arms, gesture = 0, f = 0, walk = 0, hop = 0, tilt = 0, leanExtra = 0 }) => {
  const base = arms ?? POSES[pose];
  const sit = !!POSES[pose].sit;
  const g = gesture;
  const P: Arms = {
    l: [base.l[0] + g * 0.12 * Math.sin(f / 9 + 1), base.l[1], base.l[2] + g * 0.15 * Math.sin(f / 8)],
    r: [base.r[0] + g * 0.3 * Math.sin(f / 6), base.r[1] - g * 0.1 * Math.sin(f / 11), base.r[2] + g * 0.35 * Math.sin(f / 7 + 0.5)],
  };
  const brow = { neutre: [0, 0], content: [0.04, 0], triste: [-0.02, 0.35], surpris: [0.07, 0], fache: [-0.03, -0.4] }[mood];
  const smile = mood === "content" ? 1 : mood === "triste" ? -1 : 0;
  // marche : jambes et bras en balancier
  const ph = f / 4.2;
  const sw = walk * Math.sin(ph);
  if (walk > 0) { P.l[0] += 0.45 * sw; P.r[0] -= 0.45 * sw; }
  // posture selon l'humeur : on lit l'émotion de loin (dos voûté, tête basse, buste en avant...)
  const lean = { neutre: 0, content: -0.03, triste: 0.12, surpris: -0.08, fache: 0.08 }[mood] + leanExtra;
  const headDown = { neutre: 0, content: -0.04, triste: 0.22, surpris: -0.12, fache: 0.06 }[mood];
  return (
    <group position={[0, (sit ? -0.42 : 0) + hop + walk * Math.abs(Math.sin(ph)) * 0.03, 0]}>
      {/* legs */}
      {[-1, 1].map((s) => (
        <group key={s} position={[0.11 * s, 0.86, 0]} rotation={[sit ? -1.5 : sw * 0.55 * s, 0, 0]}>
          <Box s={[0.17, 0.44, 0.19]} p={[0, -0.22, 0]} c={look.pants} />
          <group position={[0, -0.44, 0]} rotation={[sit ? 1.5 : Math.max(0, -sw * s) * 0.6, 0, 0]}>
            <Box s={[0.16, 0.4, 0.18]} p={[0, -0.2, 0]} c={look.pants} />
            <Box s={[0.17, 0.09, 0.28]} p={[0, -0.42, 0.05]} c={look.shoes ?? "#1A1C22"} />
          </group>
        </group>
      ))}
      {/* torso (penché selon l'humeur, pivot aux hanches) */}
      <group position={[0, 0.86, 0]} rotation={[lean, 0, 0]}><group position={[0, -0.86, 0]}>
      <group scale={[1, 1 + breathe * 0.015, 1]}>
        <Box s={[0.46, 0.6, 0.27]} p={[0, 1.16, 0]} c={look.top} />
        {look.vest && (
          <>
            <Box s={[0.48, 0.5, 0.29]} p={[0, 1.13, 0]} c={look.vest} />
            <Box s={[0.49, 0.04, 0.3]} p={[0, 1.05, 0]} c="#E8EEF5" e="#FFFFFF" ei={0.25} />
            <Box s={[0.49, 0.04, 0.3]} p={[0, 1.2, 0]} c="#E8EEF5" e="#FFFFFF" ei={0.25} />
          </>
        )}
        <Box s={[0.12, 0.08, 0.12]} p={[0, 1.49, 0]} c={look.skin} />
      </group>
      <Arm side={-1} look={look} a={P.l} />
      <Arm side={1} look={look} a={P.r} phone={pose === "telephone"} />
      {/* head */}
      <group position={[0, 1.72, 0]} rotation={[lookY + headDown, lookX, tilt]}>
        <Gem r={0.24} s={[0.92, 1.05, 0.95]} c={look.skin} />
        <Gem r={0.05} p={[-0.225, 0, 0]} c={look.skin} detail={0} />
        <Gem r={0.05} p={[0.225, 0, 0]} c={look.skin} detail={0} />
        <mesh position={[0, -0.01, 0.235]} rotation={[0.25, 0, 0]} castShadow>
          <coneGeometry args={[0.035, 0.07, 4]} />
          <Mat c={look.skin} />
        </mesh>
        {/* eyes + lids */}
        {[-1, 1].map((s) => (
          <group key={s} position={[0.085 * s, 0.04, 0.21]}>
            <Box s={[0.045, 0.06 * (1 - blink * 0.9) * (mood === "surpris" ? 1.3 : 1), 0.02]} c="#15171C" shadow={false} />
            <Box s={[0.012, 0.012, 0.01]} p={[0.01, 0.012, 0.012]} c="#FFFFFF" shadow={false} />
            <group position={[0, 0.07 + brow[0], 0.005]} rotation={[0, 0, brow[1] * s]}>
              <Box s={[0.08, 0.018, 0.02]} c={look.hair === "#9A9A9A" ? "#6B6B6B" : look.hair} shadow={false} />
            </group>
          </group>
        ))}
        {/* bouche : forme selon l'humeur + ouverture quand il parle */}
        <group position={[0, -0.1, 0.212]}>
          <Box s={[mood === "surpris" ? 0.05 : 0.085 + smile * 0.02, (mood === "surpris" ? 0.05 : 0.016) + speak * 0.055, 0.03]} c="#4A1414" shadow={false} />
          {smile !== 0 && [-1, 1].map((s) => (
            <Box key={s} s={[0.025, 0.016, 0.03]} p={[(0.052 + smile * 0.008) * s, 0.012 * smile, 0]} r={[0, 0, 0.6 * smile * s]} c="#4A1414" shadow={false} />
          ))}
        </group>
        {look.beard && (
          <>
            <Box s={[0.34, 0.1, 0.12]} p={[0, -0.18, 0.11]} c={look.beard} />
            <Box s={[0.12, 0.025, 0.03]} p={[0, -0.075, 0.215]} c={look.beard} shadow={false} />
          </>
        )}
        {look.glasses && (
          <>
            <Box s={[0.08, 0.05, 0.01]} p={[-0.085, 0.04, 0.235]} c="#111" shadow={false} />
            <Box s={[0.08, 0.05, 0.01]} p={[0.085, 0.04, 0.235]} c="#111" shadow={false} />
          </>
        )}
        <Hair look={look} />
        {look.helmet && (
          <group position={[0, 0.12, 0]}>
            <mesh castShadow position={[0, 0.03, 0]}>
              <sphereGeometry args={[0.26, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2]} />
              <Mat c={look.helmet} r={0.5} />
            </mesh>
            <mesh position={[0, 0.03, 0.04]} castShadow>
              <cylinderGeometry args={[0.3, 0.3, 0.025, 10]} />
              <Mat c={look.helmet} r={0.5} />
            </mesh>
            <Box s={[0.06, 0.2, 0.5]} p={[0, 0.16, 0]} c={look.helmet} />
          </group>
        )}
      </group>
      </group></group>
    </group>
  );
};

const Hair: React.FC<{ look: Look }> = ({ look }) => {
  const c = look.hair;
  if (look.hairStyle === "chauve" || look.helmet) return look.helmet ? null : null;
  const top = <Gem r={0.25} p={[0, 0.1, -0.02]} s={[0.98, 0.55, 1]} c={c} detail={1} />;
  switch (look.hairStyle) {
    case "meches":
      return (<>{top}<Gem r={0.1} p={[0.08, 0.2, 0.15]} c={c} detail={0} rot={[0.4, 0.3, 0]} /><Gem r={0.09} p={[-0.1, 0.22, 0.12]} c={c} detail={0} /></>);
    case "boucles":
      return (<>{[0, 1, 2, 3, 4, 5].map((k) => <Gem key={k} r={0.11} p={[Math.cos(k) * 0.16, 0.17 + (k % 2) * 0.04, Math.sin(k) * 0.12 - 0.03]} c={c} detail={0} />)}{top}</>);
    case "chignon":
      return (<>{top}<Gem r={0.11} p={[0, 0.27, -0.12]} c={c} detail={0} /><Gem r={0.22} p={[0, 0.02, -0.08]} s={[1, 0.9, 0.8]} c={c} /></>);
    case "long":
      return (<>{top}<Box s={[0.46, 0.4, 0.22]} p={[0, -0.08, -0.12]} c={c} /></>);
    default:
      return top;
  }
};

// ------------------------------------------------------------------ Volt, la mascotte Waykiz (cube jaune qui flotte)
// Volt : la mascotte EvoRating, un bloc bleu à petites pattes (même famille que les mascottes des références),
// deux yeux rectangulaires, des "oreilles" sur les côtés, une petite étoile blanche au-dessus. Il se pose (pas de lévitation).
export const Volt: React.FC<{ f: number; speak?: number; blink?: number; mood?: "neutre" | "content" | "surpris" | "triste" }> = ({ f, speak = 0, blink = 0, mood = "neutre" }) => {
  const breathe = Math.sin(f / 18) * 0.012;
  const talk = speak * 0.025 * Math.abs(Math.sin(f / 3.2));       // il rebondit légèrement quand il parle
  const tilt = Math.sin(f / 31) * 0.05 + (mood === "surpris" ? -0.08 : 0);
  const eyeH = (mood === "surpris" ? 0.15 : mood === "content" ? 0.07 : mood === "triste" ? 0.06 : 0.12) * (1 - blink * 0.92);
  const eyeY = mood === "triste" ? 0.02 : 0.05;
  const W = 0.62, H = 0.46, D = 0.44;
  return (
    <group position={[0, (0.16 + talk) * 0.55, 0]} rotation={[0, 0, tilt * 0.4]} scale={0.55}>
      <pointLight color="#6EA8FF" intensity={0.5} distance={1.6} position={[0, 0.3, 0.6]} />
      {/* pattes */}
      {[-0.21, -0.07, 0.07, 0.21].map((x) => <Box key={x} s={[0.07, 0.16 - talk, 0.1]} p={[x, -0.08, 0.1]} c="#0052CC" />)}
      {[-0.21, 0.21].map((x) => <Box key={x} s={[0.07, 0.16 - talk, 0.1]} p={[x, -0.08, -0.12]} c="#0052CC" />)}
      {/* corps */}
      <group position={[0, H / 2, 0]} scale={[1 + talk * 0.4, 1 + breathe - talk * 0.5, 1 + talk * 0.4]} rotation={[tilt * 0.3, Math.sin(f / 40) * 0.08, 0]}>
        <Box s={[W, H, D]} c="#1F6BFF" />
        <Box s={[W * 0.96, 0.02, D * 0.96]} p={[0, H / 2 + 0.005, 0]} c="#4C8BFF" shadow={false} />
        {/* oreilles */}
        {[-1, 1].map((sd) => <Box key={sd} s={[0.08, 0.16, 0.16]} p={[sd * (W / 2 + 0.035), 0.02, 0]} c="#1A5CE0" />)}
        {/* yeux */}
        {[-1, 1].map((sd) => <Box key={sd} s={[0.07, eyeH, 0.012]} p={[0.12 * sd, eyeY, D / 2 + 0.004]} c="#0A0D14" shadow={false} />)}
        {/* bouche : s'ouvre au rythme de sa voix (speak = enveloppe de la voix), sourire discret au repos s'il est content */}
        {speak > 0.05 ? (
          <group position={[0, -0.075, D / 2 + 0.004]}>
            <Box s={[0.1 + speak * 0.05, 0.022 + speak * 0.1, 0.012]} c="#0A0D14" shadow={false} />
            {speak > 0.35 && <Box s={[0.06 + speak * 0.03, 0.02, 0.014]} p={[0, -0.01 - speak * 0.03, 0]} c="#E2566B" shadow={false} />}
          </group>
        ) : mood === "content" ? (
          <Box s={[0.12, 0.018, 0.012]} p={[0, -0.07, D / 2 + 0.004]} c="#0A0D14" shadow={false} />
        ) : (
          <Box s={[0.08, 0.012, 0.012]} p={[0, -0.07, D / 2 + 0.004]} c="#0A0D14" shadow={false} />
        )}
        {/* étoile EvoRating */}
        <group position={[0, H / 2 + 0.12, 0]} rotation={[0, f / 40, 0]}>
          {[0, 1, 2, 3, 4].map((k) => (
            <mesh key={k} rotation={[0, 0, (k * 2 * Math.PI) / 5]}>
              <coneGeometry args={[0.022, 0.08, 3]} />
              <Mat c="#FFFFFF" e="#9CC8FF" ei={1.2} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
};

// ------------------------------------------------------------------ props
export const Laptop: React.FC<{ screen?: string; glow?: number }> = ({ screen = "#9CC8FF", glow = 0.9 }) => (
  <group>
    <Box s={[0.36, 0.02, 0.25]} c="#9AA3AF" />
    <group position={[0, 0.01, -0.12]} rotation={[-0.25, 0, 0]}>
      <Box s={[0.36, 0.24, 0.015]} p={[0, 0.12, 0]} c="#9AA3AF" />
      <Box s={[0.33, 0.21, 0.005]} p={[0, 0.12, 0.009]} c={screen} e={screen} ei={glow} shadow={false} />
    </group>
    <pointLight color={screen} intensity={0.35 * glow} distance={1.2} position={[0, 0.2, 0.15]} />
  </group>
);

export const Phone: React.FC<{ lit?: number }> = ({ lit = 0 }) => (
  <group rotation={[-Math.PI / 2, 0, 0.3]}>
    <Box s={[0.08, 0.16, 0.012]} c="#111418" e="#3B82F6" ei={lit} />
  </group>
);

/** instanced little lit windows for night city backdrops */
export const CityWindows: React.FC<{ seed: number; n: number; area: [number, number, number, number]; z: number; color?: string; size?: number }> = ({ seed, n, area, z, color = "#FFD58A", size = 1 }) => {
  const mats = useMemo(() => {
    const r = rng(seed);
    const m: THREE.Matrix4[] = [];
    for (let i = 0; i < n; i++) {
      const x = area[0] + r() * (area[2] - area[0]);
      const y = area[1] + r() * (area[3] - area[1]);
      m.push(new THREE.Matrix4().makeTranslation(x, y, z));
    }
    return m;
  }, [seed, n, area, z]);
  return (
    <instancedMesh args={[undefined, undefined, n]} ref={(im) => { if (im) { mats.forEach((m, i) => im.setMatrixAt(i, m)); im.instanceMatrix.needsUpdate = true; } }}>
      <planeGeometry args={[0.12 * size, 0.16 * size]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </instancedMesh>
  );
};

/** snow or dust: points falling as a function of the frame */
export const Flakes: React.FC<{ f: number; n?: number; box: [number, number, number]; center: [number, number, number]; speed?: number; color?: string; size?: number }> =
  ({ f, n = 300, box, center, speed = 0.01, color = "#FFFFFF", size = 0.03 }) => {
    const base = useMemo(() => {
      const r = rng(42);
      return Array.from({ length: n }, () => [r() * box[0], r() * box[1], r() * box[2], 0.5 + r()]);
    }, [n, box]);
    const geo = useMemo(() => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
      return g;
    }, [n]);
    const pos = geo.getAttribute("position") as THREE.BufferAttribute;
    base.forEach(([x, y, z, k], i) => {
      pos.setXYZ(i,
        center[0] - box[0] / 2 + x + Math.sin(f / 40 + i) * 0.05,
        center[1] - box[1] / 2 + ((y - f * speed * k) % box[1] + box[1]) % box[1],
        center[2] - box[2] / 2 + z);
    });
    pos.needsUpdate = true;
    return (
      <points geometry={geo}>
        <pointsMaterial color={color} size={size} sizeAttenuation transparent opacity={0.85} />
      </points>
    );
  };
