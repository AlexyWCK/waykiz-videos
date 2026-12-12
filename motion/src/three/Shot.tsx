// Un plan 3D piloté par des données (reel.json > shots > <id de scène>) : décor, personnages, jeu d'acteur,
// accessoires, caméra, textes chocs, transition, carte. Écrire un plan = écrire du JSON, pas du code.
import React from "react";
import { ThreeCanvas } from "@remotion/three";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useReel, useScene, norm } from "../context";
import { Box, LOOKS, Mat, POSES, Volt, type Arms, type Pose } from "./kit";
import { SoftPerson as Person } from "./person";
import { GlbPerson, type BonePose } from "./Glb";
import { POSES_GLB } from "./glbPoses";

// qui joue qui : personnages 3D Quaternius (public/persos/, CC0). Un "modele" dans le cast remplace ce choix.
export const CAST_GLB: Record<string, string> = {
  artisan: "marc-ouvrier.glb", cliente: "femme-robe.glb", client: "homme-chapeau.glb",
  concurrent: "homme-barbe.glb", patron: "homme-costume.glb", ouvriere: "femme-ouvriere.glb", cliente2: "femme-blonde.glb", client2: "homme-tshirt.glb",
};
// par défaut : les personnages ronds à facettes (person.tsx). Un modèle 3D Quaternius seulement si "modele" est donné.
export const glbOf = (m: { who: string; modele?: string }) => (m.who === "volt" ? undefined : m.modele);
import { AMBIANCES, SETS, SET_LOOK, ambianceDuPlan, type SetId } from "./sets";
import { Card, HoloCtx, type CardSpec } from "../ui/Cards";
import { FinPlein, SmsPlein } from "../ui/Plein";
import { BRAND } from "../theme";

export type Mood = "neutre" | "content" | "triste" | "surpris" | "fache";
export type Reaction = "sursaut" | "hoche" | "non" | "soupir" | "rit" | "tremble";
export type Action = { quand: string; pose?: Pose; mood?: Mood; reaction?: Reaction; emote?: string; regarde?: string };
export type CastMember = {
  id: string; who: string; x: number; z: number; /** hauteur (Volt posé sur une table : 0.75) */ y?: number; /** modèle 3D Quaternius (public/persos/) au lieu du personnage rond */ modele?: string; rot?: number; pose?: Pose; mood?: Mood;
  actions?: Action[]; regarde?: string;
  /** entre dans le champ en marchant au début du plan */ entre?: "gauche" | "droite" | "fond";
  /** se déplace (en marchant) vers x/z à partir d'un mot */ va?: { x: number; z: number; quand: string; duree?: number };
};
export type Move = "avance" | "recule" | "gauche" | "droite" | "orbite" | "monte" | "descend" | "fixe";
export type Cam = {
  on?: string | string[]; cadre?: "gros_plan" | "plan_taille" | "large" | "deux" | "plongee";
  angle?: number; hauteur?: number; move?: Move;
  /** mot sur lequel la caméra pousse d'un coup vers le visage */ punch?: string;
};
export type Objet = { type: "telephone"; x: number; y: number; z: number; sonne?: [string, string?] } | { type: "lumiere"; x: number; y: number; z: number; couleur?: string; quand?: string };
export type Texte = { texte: string; quand?: string; style?: "impact" | "tampon" | "etiquette" | "lieu"; y?: number; couleur?: string };
export type Transition = "coupe" | "flash" | "fouet" | "zoom" | "noir" | "rembobine";
export type ShotSpec = {
  set: SetId; cast?: CastMember[]; cam?: Cam; card?: CardSpec; flou?: number;
  objets?: Objet[]; textes?: Texte[]; transition?: Transition;
  ambiance?: string; // nuit | heure_bleue | aube | neon | lampe (décor nuit_modele) ; sinon suit l'histoire
};

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
const isSit = (p?: Pose) => p === "assis" || p === "tape_clavier";
const headY = (who: string, pose?: Pose, y = 0, modele?: string) => y + (who === "volt" ? 0.26 : modele ? 1.6 : isSit(pose) ? 1.38 : 1.8);
export const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x)); // 0 -> 1 -> 0
const lerpArms = (a: Arms, b: Arms, k: number): Arms => ({
  l: a.l.map((v, i) => v + (b.l[i] - v) * k) as Arms["l"],
  r: a.r.map((v, i) => v + (b.r[i] - v) * k) as Arms["r"],
});

const CameraRig: React.FC<{ cam: THREE.PerspectiveCamera }> = ({ cam }) => {
  const { camera } = useThree();
  camera.position.copy(cam.position);
  camera.quaternion.copy(cam.quaternion);
  (camera as THREE.PerspectiveCamera).fov = cam.fov;
  (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  return null;
};

/** téléphone posé qui sonne : il vibre et s'allume */
const RingingPhone: React.FC<{ on: boolean; f: number }> = ({ on, f }) => (
  <group rotation={[0, 0.4, on ? Math.sin(f * 2.2) * 0.06 : 0]} position={[on ? Math.sin(f * 3.1) * 0.006 : 0, 0, 0]}>
    <Box s={[0.09, 0.012, 0.17]} c="#111418" />
    <mesh position={[0, 0.0075, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[0.08, 0.155]} />
      <Mat c={on ? "#6EA8FF" : "#1A1F2B"} e={on ? "#6EA8FF" : undefined} ei={on ? 1.4 : 0} />
    </mesh>
    {on && <pointLight color="#6EA8FF" intensity={0.8} distance={0.9} position={[0, 0.08, 0]} />}
  </group>
);

/** surcharge d'un plan (la miniature recadre un plan sans toucher au film) : { cam?, cast?, card? } */
export const ShotOverride = React.createContext<Partial<ShotSpec> | null>(null);

export const Shot: React.FC<{ spec: ShotSpec }> = ({ spec: spec0 }) => {
  const over = React.useContext(ShotOverride);
  const spec: ShotSpec = over ? { ...spec0, ...over, cam: { ...(spec0.cam ?? {}), ...(over.cam ?? {}) } } : spec0;
  const { reel } = useReel();
  const { f, cue, length, index, s } = useScene();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const cast = spec.cast ?? [];
  const A = spec.set === "nuit_modele" ? AMBIANCES[ambianceDuPlan(spec.ambiance, index, reel.words.scenes.length)] : undefined;
  const look = A ? { bg: A.bg, fog: A.fog } : SET_LOOK[spec.set];
  const SetC = SETS[spec.set];
  const safeCue = (w?: string) => { if (!w) return -1; try { return cue(w); } catch { return -1; } };

  // ---------------- qui parle (mot en cours) et énergie de sa voix
  let spk: string | undefined;
  for (const w of reel.words.words) if (w.start - 0.05 <= t && t <= w.end + 0.15) spk = w.spk;
  const mouth = reel.config.mouth;
  const env = (id: string, ff: number) => {
    if (!mouth) return 0;
    const arr = mouth.data[id] ?? mouth.data[norm(id)];
    return arr ? arr[Math.max(0, Math.min(arr.length - 1, Math.round((ff / fps) * mouth.fps)))] ?? 0 : 0;
  };
  const speaking = (id: string) => !!spk && norm(spk) === norm(id);
  const speakOf = (id: string) => (speaking(id) ? Math.min(1, env(id, frame) * 1.4) : 0);
  const talkOf = (id: string) => {
    if (!speaking(id)) return 0;
    let sum = 0;
    for (let k = -6; k <= 6; k++) sum += env(id, frame + k);
    return Math.min(1, (sum / 13) * 1.6);
  };

  // ---------------- état de chaque personnage : position (marche), pose, humeur, réactions, emotes
  const stateAt = (f: number) => cast.map((m) => {
    const p0 = (m.pose ?? "debout") as Pose;
    let pose = p0, prev = p0, since = 999;
    let mood: Mood = m.mood ?? "neutre";
    let regarde = m.regarde;
    let hop = 0, nod = 0, shake = 0, leanX = 0, tilt = 0, jitter = 0;
    let emote: { icon: string; k: number } | undefined;
    let sursautDt = 999;
    for (const a of m.actions ?? []) {
      const at = safeCue(a.quand);
      if (at < 0 || f < at) continue;
      const dt = f - at;
      if (a.pose) { prev = pose; pose = a.pose; since = dt; }
      if (a.mood) mood = a.mood;
      if (a.regarde) regarde = a.regarde;
      const k = dt / 14;
      if (a.reaction === "sursaut") { hop += 0.12 * bump(dt / 10); sursautDt = dt; }
      if (a.reaction === "hoche") nod += 0.16 * Math.sin(k * Math.PI * 4) * (k < 1 ? 1 : 0);
      if (a.reaction === "non") shake += 0.3 * Math.sin(k * Math.PI * 4) * (k < 1 ? 1 : 0);
      if (a.reaction === "soupir") leanX += 0.14 * bump(dt / 24);
      if (a.reaction === "rit") { hop += 0.03 * Math.abs(Math.sin(dt / 2.5)) * (dt < 30 ? 1 : 0); tilt += 0.1 * bump(dt / 30); }
      if (a.reaction === "tremble") jitter = dt < 20 ? 1 : 0;
      if (a.emote && dt < s(1.6)) emote = { icon: a.emote, k: dt };
    }
    // marche : entrée dans le champ, puis déplacement "va"
    let x = m.x, z = m.z, walk = 0, heading: number | undefined;
    if (m.entre) {
      const dur = s(1.1);
      const k = smooth(f / dur);
      const from = m.entre === "gauche" ? [x - 2.6, z] : m.entre === "droite" ? [x + 2.6, z] : [x, z - 2.4];
      x = from[0] + (m.x - from[0]) * k; z = from[1] + (m.z - from[1]) * k;
      if (f < dur) { walk = 1; heading = Math.atan2(m.x - from[0], m.z - from[1]); }
    }
    if (m.va) {
      const at = safeCue(m.va.quand);
      if (at >= 0 && f >= at) {
        const dur = s(m.va.duree ?? 1.2);
        const k = smooth((f - at) / dur);
        const sx = x, sz = z;
        x = sx + (m.va.x - sx) * k; z = sz + (m.va.z - sz) * k;
        if (f - at < dur) { walk = 1; heading = Math.atan2(m.va.x - sx, m.va.z - sz); }
      }
    }
    const arms = lerpArms(POSES[prev], POSES[pose], smooth(since / 8));
    return { m, pose, mood, arms, x, z, walk, heading, hop, nod, shake, leanX, tilt, jitter, emote, regarde, sursautDt, since };
  });
  const state = stateAt(f);
  // animation de base d'un personnage à un instant (pour fondre les changements au lieu de couper)
  type Q = ReturnType<typeof stateAt>[number];
  const animOf = (q: Q) => (q.walk > 0 ? "Walk" : q.sursautDt < 16 ? "HitRecieve" : q.pose === "pointe" || q.pose === "tape_clavier" ? "Interact"
    : (q.pose === "bras_leves" || q.pose === "pouce") && q.since < 42 ? "Wave" : "Idle");  // un salut = un geste court, puis la main retombe
  const FONDU = 10;
  const past = Array.from({ length: FONDU }, (_, k) => stateAt(f - k - 1));
  const blendOf = (i: number) => {
    const cur = animOf(state[i]);
    for (let k = 0; k < FONDU; k++) {
      if (f - k - 1 < 0) break;
      const a = animOf(past[k][i]);
      if (a !== cur) { const w = 1 - (k + 1) / (FONDU + 1); return { prev: a, w: w * w * (3 - 2 * w), since: k + 1 }; }
    }
    return undefined;
  };
  const posOf = (id: string) => state.find((q) => q.m.id === id);

  // ---------------- caméra
  const cam = spec.cam ?? {};
  const ons = (Array.isArray(cam.on) ? cam.on : [cam.on ?? cast[0]?.id]).filter(Boolean) as string[];
  const targets = state.filter((q) => ons.includes(q.m.id));
  const tgt = new THREE.Vector3(0, 1.2, 0);
  if (targets.length) {
    tgt.set(0, 0, 0);
    targets.forEach((q) => tgt.add(new THREE.Vector3(q.x, headY(q.m.who, q.pose, q.m.y, q.m.modele), q.z)));
    tgt.multiplyScalar(1 / targets.length);
  }
  const cadre = cam.cadre ?? (targets.length > 1 ? "deux" : "plan_taille");
  const D = { gros_plan: 2.9, plan_taille: 4.0, large: 6.5, deux: 4.6, plongee: 5.0 }[cadre];
  const fov = { gros_plan: 32, plan_taille: 36, large: 44, deux: 38, plongee: 42 }[cadre];
  const focus = tgt.clone();
  if (cadre === "gros_plan") tgt.y += 0.0;
  if (cadre === "plan_taille") tgt.y -= 0.22;
  if (cadre === "large" || cadre === "deux") tgt.y -= 0.25;
  // "visee" : on vise plus haut (+) pour faire descendre les personnages dans l'image (sous une fenêtre ou une carte)
  tgt.y += (cam as any).visee ?? 0;
  let auto = 0;
  if (targets.length === 1 && targets[0].m.who !== "volt") {
    const q = targets[0];
    const otherId = q.regarde ?? cast.find((c) => c.id !== q.m.id)?.id;
    const o = otherId ? posOf(otherId) : undefined;
    const face = THREE.MathUtils.degToRad(q.m.rot ?? 0);
    const lk = o ? face + THREE.MathUtils.clamp(Math.atan2(o.x - q.x, o.z - q.z) - face, -0.7, 0.7) : face;
    auto = THREE.MathUtils.radToDeg(lk) * 0.75;
  } else if (targets.length === 1) auto = targets[0].m.rot ?? 0;

  const p = smooth(f / Math.max(1, length));
  const settle = 1 - smooth(f / 14);
  const move: Move = cam.move ?? (["avance", "orbite", "gauche", "monte", "droite", "avance"] as Move[])[index % 6];
  let dist = D, yawOff = 0, rise = 0;
  if (move === "avance") dist *= 1.08 - 0.14 * p; // poussée lente, comme les vidéos modèles (27/11) : le rythme vient des coupes
  if (move === "recule") dist *= 0.92 + 0.16 * p;
  if (move === "gauche") yawOff = -10 * p;
  if (move === "droite") yawOff = 10 * p;
  if (move === "orbite") { yawOff = -14 + 28 * p; dist *= 1.02 - 0.05 * p; }
  if (move === "monte") rise = -0.18 + 0.36 * p;
  if (move === "descend") rise = 0.22 - 0.36 * p;
  dist *= 1 + 0.06 * settle;
  const pAt = safeCue(cam.punch);
  if (pAt >= 0) dist *= 1 - 0.16 * smooth((f - pAt) / 6);
  const yaw = THREE.MathUtils.degToRad(auto + (cam.angle ?? 0) + yawOff);
  const up = (cadre === "plongee" ? 1.8 : cadre === "large" ? 0.7 : cadre === "gros_plan" ? -0.2 : 0.06) + (cam.hauteur ?? 0) + rise;
  const hh = (k: number) => Math.sin(frame / (17 + k)) * 0.6 + Math.sin(frame / (7.3 + k)) * 0.25;
  // secousse de caméra sur un tampon / un texte choc
  let shakeCam = 0;
  for (const tx of spec.textes ?? []) { const at = safeCue(tx.quand); if (at >= 0 && (tx.style === "tampon" || tx.style === "impact")) shakeCam += bump((f - at) / 8); }
  const camObj = new THREE.PerspectiveCamera(fov, width / height, 0.05, 80);
  camObj.position.set(tgt.x + Math.sin(yaw) * dist, tgt.y + up, tgt.z + Math.cos(yaw) * dist)
    .add(new THREE.Vector3(hh(0) * 0.012 + shakeCam * Math.sin(f * 2.7) * 0.03, hh(3) * 0.01 + shakeCam * Math.cos(f * 3.3) * 0.02, 0));
  camObj.lookAt(tgt);
  camObj.rotateZ(hh(5) * 0.004);
  camObj.updateMatrixWorld();
  const toScreen = (v: THREE.Vector3) => { const q = v.clone().project(camObj); return { x: (q.x + 1) / 2 * width, y: (1 - q.y) / 2 * height, front: q.z < 1 }; };

  const fogNear = { gros_plan: 0.7, plan_taille: 0.85, deux: 0.95, large: 1, plongee: 1 }[cadre];
  const fogArgs: [string, number, number] = [look.fog[0], camObj.position.distanceTo(focus) + (look.fog[1] - 2) * fogNear * 0.5, look.fog[2] * (fogNear < 1 ? 0.7 : 1)];

  // ---------------- transition d'entrée (les 8 à 24 premières images du plan)
  const tr = spec.transition ?? "coupe";
  const tk = f / 8;
  let wrap: React.CSSProperties = {};
  if (tr === "fouet" && tk < 1) wrap = { transform: `translateX(${(1 - smooth(tk)) * 35}%)`, filter: `blur(${(1 - tk) * 28}px)` };
  if (tr === "zoom" && tk < 1) wrap = { transform: `scale(${1 + (1 - smooth(tk)) * 0.25})`, filter: `blur(${(1 - tk) * 14}px)` };
  const rew = tr === "rembobine" && f < 24;
  if (rew) wrap = { transform: `translate(${Math.sin(f * 7) * 8}px, ${Math.cos(f * 5) * 4}px)`, filter: `hue-rotate(${f * 9}deg) saturate(1.6) contrast(1.2)` };

  return (
    <div style={{ position: "absolute", inset: 0, background: look.bg, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, ...wrap }}>
        <ThreeCanvas width={width} height={height} shadows gl={{ antialias: true, preserveDrawingBuffer: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.05 }}
          camera={{ fov, near: 0.05, far: 80, position: [camObj.position.x, camObj.position.y, camObj.position.z] }}>
          <color attach="background" args={[look.bg]} />
          <fog attach="fog" args={fogArgs} />
          <CameraRig cam={camObj} />
          <SetC f={frame} amb={A ? ambianceDuPlan(spec.ambiance, index, reel.words.scenes.length) : undefined} />
          <directionalLight position={[tgt.x - Math.sin(yaw) * 3, tgt.y + 2.5, tgt.z - Math.cos(yaw) * 3]} intensity={A ? A.rim[0] : 0.9} color={A ? A.rim[1] : "#9DB4FF"} />
          {/* lumière de face (key) qui suit la caméra : les visages sont toujours lisibles */}
          <directionalLight position={[camObj.position.x + Math.cos(yaw) * 1.2, camObj.position.y + 1.2, camObj.position.z - Math.sin(yaw) * 1.2]} intensity={A ? A.key[0] : 1.6} color={A ? A.key[1] : "#FFE8D2"} />
          <pointLight position={[camObj.position.x, camObj.position.y, camObj.position.z]} intensity={spec.set === "nuit_modele" ? 0.35 : 1.2} distance={6} color="#FFFFFF" />
          {(spec.objets ?? []).map((o, k) => {
            if (o.type === "telephone") {
              const a = safeCue(o.sonne?.[0]); const b = o.sonne?.[1] ? safeCue(o.sonne[1]) : 1e9;
              const on = a >= 0 && f >= a && f < (b < 0 ? 1e9 : b);
              return <group key={k} position={[o.x, o.y, o.z]}><RingingPhone on={on} f={frame} /></group>;
            }
            const a = safeCue(o.quand);
            const on = !o.quand || (a >= 0 && f >= a);
            return on ? <pointLight key={k} position={[o.x, o.y, o.z]} color={o.couleur ?? "#6EA8FF"} intensity={2 * smooth((f - Math.max(0, a)) / 8)} distance={4} /> : null;
          })}
          {state.map((q) => {
            const { m } = q;
            const otherId = q.regarde ?? cast.find((c) => c.id !== m.id)?.id;
            const o = otherId ? posOf(otherId) : undefined;
            const face = q.heading ?? THREE.MathUtils.degToRad(m.rot ?? 0);
            let lookX = 0;
            if (o && q.heading === undefined) lookX = THREE.MathUtils.clamp(Math.atan2(o.x - q.x, o.z - q.z) - face, -0.7, 0.7);
            const blink = ((frame + hash(m.id) * 5) % 101) < 4 ? 1 : 0;
            const speak = speakOf(m.id);
            const talk = talkOf(m.id);
            const listen = !talk && spk ? Math.sin((frame + hash(m.id)) / 11) * 0.025 : 0;
            const jx = q.jitter ? Math.sin(frame * 3) * 0.015 : 0;
            return (
              <group key={m.id} position={[q.x + jx, m.y ?? 0, q.z]} rotation={[0, face + Math.sin((frame + hash(m.id)) / 70) * 0.03, 0]}>
                {m.who === "volt"
                  ? <group position={[0, q.hop, 0]}><Volt f={frame} speak={speak} blink={blink} mood={q.mood === "fache" ? "neutre" : q.mood} /></group>
                  : glbOf(m) ? (() => {
                      // personnage 3D : animation de base + os retouchés (téléphone, tête, humeur, réactions)
                      const tt = (frame + hash(m.id) * 7) / 30;
                      const anim = animOf(q);
                      const at = anim === "HitRecieve" ? q.sursautDt / 30 + 0.15 : anim === "Wave" ? q.since / 30 + 0.1 : tt;
                      const bl = blendOf(state.indexOf(q));
                      const b: BonePose = {};
                      const add = (src?: BonePose, k = 1) => { for (const [n, r] of Object.entries(src ?? {})) { const c = b[n] ?? [0, 0, 0]; b[n] = [c[0] + r[0] * k, c[1] + r[1] * k, c[2] + r[2] * k]; } };
                      // téléphone porté à l'oreille : la main monte avec une courbe douce (accélère puis ralentit, petit dépassement)
                      if (q.pose === "telephone") { const u = Math.min(1, q.since / 12); add(POSES_GLB.telephone, u < 1 ? (1 - Math.pow(1 - u, 3)) * (1 + 0.06 * Math.sin(u * Math.PI)) : 1); }
                      // gestes de parole : la main libre accompagne la voix (amplitude = énergie de la parole, mouvement lent et irrégulier)
                      if (talk > 0.05 && anim === "Idle") {
                        const gp = (frame + hash(m.id) * 19) / 30;
                        const w1 = 0.5 + 0.5 * Math.sin(gp * 2.3) * Math.sin(gp * 0.9 + 1.3);
                        const w2 = 0.5 + 0.5 * Math.sin(gp * 1.7 + 2.1);
                        const side = q.pose === "telephone" ? "L" : (hash(m.id) % 2 ? "R" : "L");
                        const sg = side === "R" ? 1 : -1;
                        add({ [`UpperArm.${side}`]: [-0.25 * talk * w2, 0, sg * talk * (0.25 + 0.35 * w1)], [`LowerArm.${side}`]: [0, 0, sg * talk * (0.7 + 0.6 * w1)] });
                      }
                      // balancement du corps (transfert de poids), très lent
                      add({ Hips: [0, 0.03 * Math.sin((frame + hash(m.id) * 11) / 47), 0.015 * Math.sin((frame + hash(m.id) * 11) / 63)] });
                      if (q.mood === "triste") add(POSES_GLB.triste);
                      if (q.mood === "fache") add({ Chest: [0.05, 0, 0] });
                      if (q.mood === "surpris") add({ Chest: [-0.06, 0, 0], Neck: [-0.06, 0, 0] });
                      // tête : mouvements LENTS et petits (un vrai acteur ne hoche pas à chaque syllabe), regard vers l'autre ou la caméra
                      const ph = (frame + hash(m.id) * 13) / 30;
                      const headX = 0.025 * Math.sin(ph * 0.55) + talk * 0.03 * Math.sin(ph * 1.7) + listen * 0.5 + q.nod * 0.7 - 0.03;
                      const headY2 = lookX * 0.6 + q.shake * 0.7 + 0.04 * Math.sin(ph * 0.4) + talk * 0.025 * Math.sin(ph * 1.1 + 1);
                      add({ Head: [headX, headY2, q.tilt * 0.6 + talk * 0.02 * Math.sin(ph * 0.9)], Chest: [q.leanX * 0.7, 0, 0] });
                      const clignement = ((frame + hash(m.id) * 37) % 107) < 4 ? 1 : 0;
                      return <group position={[0, q.hop, 0]}><GlbPerson file={glbOf(m)!} anim={anim} t={at} prev={bl?.prev} prevT={tt} blend={bl?.w ?? 0} bones={b} phone={q.pose === "telephone"} lit={q.pose === "telephone" ? 0.6 : 0}
                        face={{ speak, mood: q.mood as any, blink: clignement }} headFromAnim={anim === "Walk" || anim === "HitRecieve" ? 0.5 : 0.15} /></group>;
                    })()
                  : <Person look={LOOKS[m.who] ?? LOOKS.artisan} pose={q.pose} arms={q.arms} speak={speak} blink={blink} mood={q.mood}
                      gesture={q.pose === "tape_clavier" ? talk * 0.3 : talk} f={frame + hash(m.id)} walk={q.walk} hop={q.hop} tilt={q.tilt} leanExtra={q.leanX}
                      lookX={lookX + q.shake + Math.sin((frame + hash(m.id)) / 45) * 0.05}
                      lookY={Math.sin((frame + hash(m.id)) / 60) * 0.03 + talk * 0.05 * Math.sin(frame / 5) + listen + q.nod}
                      breathe={Math.sin((frame + hash(m.id)) / 20)} />}
              </group>
            );
          })}
        </ThreeCanvas>
      </div>
      {/* étalonnage : halo de l'ambiance (lumière douce venue du haut), vignette, grain */}
      {A && <div style={{ position: "absolute", inset: 0, mixBlendMode: "screen", background: `radial-gradient(ellipse 90% 55% at 70% 8%, ${A.halo}, transparent 70%)` }} />}
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 42%, transparent 42%, rgba(0,0,0,0.6) 100%)" }} />
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", opacity: 0.07, mixBlendMode: "overlay" }}>
        <filter id={`grain${frame}`}><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={frame % 97} /></filter>
        <rect width="100%" height="100%" filter={`url(#grain${frame})`} />
      </svg>
      {/* emotes au-dessus des têtes (projetées depuis la 3D) */}
      {state.filter((q) => q.emote).map((q) => {
        // à côté de la tête (côté écran le plus libre), jamais sous le sous-titre
        const hp = toScreen(new THREE.Vector3(q.x, headY(q.m.who, q.pose, q.m.y, q.m.modele) + 0.15, q.z));
        const side = hp.x < width / 2 ? 1 : -1;
        const pt = { x: Math.min(width - 110, Math.max(110, hp.x + side * 260)), y: Math.max(560, Math.min(1300, hp.y + 60)), front: hp.front };
        const k = q.emote!.k;
        const sc = k < 8 ? 0.4 + 0.6 * smooth(k / 6) * (1 + 0.25 * bump(k / 8)) : 1;
        const op = k > s(1.3) ? 1 - (k - s(1.3)) / s(0.3) : 1;
        return pt.front ? (
          <div key={q.m.id} style={{ position: "absolute", left: pt.x - 70, top: pt.y - 150 + Math.sin(frame / 6) * 6, width: 140, height: 140, borderRadius: 999,
            background: "rgba(14,14,23,0.9)", border: `3px solid ${BRAND.blueLight}`, display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 76, transform: `scale(${sc})`, opacity: op, boxShadow: `0 10px 40px rgba(0,102,255,0.35)` }}>{q.emote!.icon}</div>
        ) : null;
      })}
      {spec.card && !(spec.card as any).holo && <div style={{ position: "absolute", inset: 0, background: `rgba(5,8,18,${spec.flou ?? 0.55})` }} />}
      {spec.card && (spec.card as any).holo && (() => {
        // hologramme : un faisceau cyan monte du projecteur (sur la table) jusqu'au bas de la carte
        const pr = (spec.card as any).projecteur ?? [0, 0.74, -1.1];
        const sp = toScreen(new THREE.Vector3(pr[0], pr[1], pr[2]));
        const k = smooth(f / 10);
        const topY = 430 + 520, l = 150, r = width - 150;
        return (
          <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", mixBlendMode: "screen" }}>
            <defs><linearGradient id="beam" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stopColor="#7FD8FF" stopOpacity={0.75} /><stop offset="1" stopColor="#7FD8FF" stopOpacity={0.05} /></linearGradient></defs>
            <polygon points={`${sp.x - 10},${sp.y} ${sp.x + 10},${sp.y} ${sp.x + (r - sp.x) * k},${sp.y + (topY - sp.y) * k} ${sp.x + (l - sp.x) * k},${sp.y + (topY - sp.y) * k}`} fill="url(#beam)" opacity={0.55 + 0.1 * Math.sin(frame / 3)} />
            <ellipse cx={sp.x} cy={sp.y} rx={60} ry={16} fill="#9BE3FF" opacity={0.6} />
          </svg>
        );
      })()}
      {spec.card && (spec.card.type === "fin" ? <FinPlein spec={spec.card} /> : spec.card.type === "sms" && (spec.card as any).plein ? <SmsPlein spec={spec.card} />
        : <HoloCtx.Provider value={!!(spec.card as any).holo}><Card spec={spec.card} /></HoloCtx.Provider>)}
      {(spec.textes ?? []).map((tx, k) => <TextOverlay key={k} tx={tx} at={tx.quand ? safeCue(tx.quand) : 0} f={f} />)}
      {/* transitions par-dessus */}
      {tr === "flash" && f < 8 && <div style={{ position: "absolute", inset: 0, background: "#FFFFFF", opacity: 1 - f / 8 }} />}
      {tr === "noir" && f < 12 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: 1 - smooth(f / 12) }} />}
      {rew && (
        <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(255,255,255,0.08) 0 2px, transparent 2px 6px)" }}>
          <div style={{ position: "absolute", top: 820, left: 0, right: 0, textAlign: "center", fontFamily: BRAND.font, fontWeight: 800, fontSize: 92, color: "#fff",
            textShadow: "4px 0 #ff2d55, -4px 0 #00e5ff", opacity: f % 6 < 4 ? 1 : 0.4 }}>◀◀ ON REMBOBINE</div>
        </div>
      )}
    </div>
  );
};

/** textes à l'écran : "impact" (mot choc au centre), "tampon", "etiquette" (petit cartouche), "lieu" (lieu / heure, façon film) */
export const TextOverlay: React.FC<{ tx: Texte; at: number; f: number }> = ({ tx, at, f }) => {
  if (at < 0 || f < at) return null;
  const k = f - at;
  const html = tx.texte.replace(/\*(.+?)\*/g, `<span style="color:${BRAND.blueLight}">$1</span>`);
  const style = tx.style ?? "impact";
  if (style === "lieu" || style === "etiquette") {
    const op = smooth(k / 8);
    return (
      <div style={{ position: "absolute", left: 60, top: tx.y ?? 420, fontFamily: BRAND.font, opacity: op, transform: `translateX(${(1 - op) * -30}px)` }}>
        <div style={{ display: "inline-flex", alignItems: "center", gap: 14, background: "rgba(8,8,12,0.78)", border: `2px solid ${BRAND.line}`, borderRadius: 16,
          padding: "12px 22px", color: "#fff", fontSize: style === "lieu" ? 34 : 30, fontWeight: 600 }}>
          <span style={{ width: 12, height: 12, borderRadius: 99, background: BRAND.blue, boxShadow: `0 0 12px ${BRAND.blue}` }} />
          <span dangerouslySetInnerHTML={{ __html: html }} />
        </div>
      </div>
    );
  }
  if (style === "tampon") {
    const sc = 2.4 - 1.4 * smooth(k / 5);
    const col = tx.couleur ?? "#FF4D5A";
    return (
      <div style={{ position: "absolute", left: 0, right: 0, top: tx.y ?? 780, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: BRAND.font, fontWeight: 900, fontSize: 96, color: col, border: `10px solid ${col}`, borderRadius: 24, padding: "10px 34px",
          transform: `rotate(-9deg) scale(${sc})`, opacity: smooth(k / 3), background: "rgba(8,8,12,0.55)", letterSpacing: 2 }}
          dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    );
  }
  // impact : le mot claque au centre, puis reste
  const sc = k < 10 ? 1.6 - 0.6 * smooth(k / 7) : 1;
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: tx.y ?? 760, textAlign: "center", fontFamily: BRAND.font, fontWeight: 900, fontSize: 130, lineHeight: 1,
      color: "#fff", textTransform: "uppercase", transform: `scale(${sc})`, opacity: smooth(k / 3), letterSpacing: -2,
      textShadow: "0 10px 40px rgba(0,0,0,0.6)" }} dangerouslySetInnerHTML={{ __html: html }} />
  );
};
