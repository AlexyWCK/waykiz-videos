// Personnages 3D animés (Quaternius, CC0) chargés depuis public/persos/*.glb.
// Rendu déterministe pour Remotion : l'animation est posée à un temps exact (mixer.setTime), jamais à l'horloge.
// Le jeu se compose : une animation de base (Idle, Walk, Wave, Interact, HitRecieve…) + des os retouchés
// (bras au téléphone, tête qui regarde, buste qui s'affaisse).
import React, { useEffect, useMemo, useState } from "react";
import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { continueRender, delayRender, staticFile } from "remotion";

const cache = new Map<string, Promise<GLTF>>();
const ready = new Map<string, GLTF>();
export const loadGlb = (file: string) => {
  if (!cache.has(file)) cache.set(file, new GLTFLoader().loadAsync(staticFile(`persos/${file}`)).then((g) => { ready.set(file, g); return g; }));
  return cache.get(file)!;
};

/** À appeler HORS du canevas 3D : bloque le rendu tant que les modèles ne sont pas chargés. Renvoie true quand tout est prêt. */
export function usePreloadGlbs(files: string[]) {
  const key = [...new Set(files)].sort().join("|");
  const [ok, setOk] = useState(() => key.split("|").filter(Boolean).every((f) => ready.has(f)));
  useEffect(() => {
    if (ok) return;
    const h = delayRender(`persos ${key}`);
    Promise.all(key.split("|").filter(Boolean).map(loadGlb)).then(() => { setOk(true); continueRender(h); }).catch((e) => { console.error(e); continueRender(h); });
  }, [key, ok]);
  return ok;
}

// visage de chaque modèle, mesuré dans le repère de l'os "Head" (mètres : x droite, y haut, z avant)
type FaceGeo = { eyeY: number; eyeX: number; eyeZ: number; eyeW: number; eyeH: number; mouthY: number; mouthZ: number; browY: number };
const FACE: Record<string, FaceGeo> = {
  "marc-ouvrier.glb": { eyeY: 0.1045, eyeX: 0.034, eyeZ: 0.111, eyeW: 0.026, eyeH: 0.017, mouthY: 0.012, mouthZ: 0.117, browY: 0.13 },
  "femme-robe.glb": { eyeY: 0.106, eyeX: 0.038, eyeZ: 0.125, eyeW: 0.03, eyeH: 0.022, mouthY: 0.034, mouthZ: 0.127, browY: 0.137 },
  "homme-chapeau.glb": { eyeY: 0.105, eyeX: 0.034, eyeZ: 0.112, eyeW: 0.026, eyeH: 0.017, mouthY: 0.012, mouthZ: 0.118, browY: 0.13 },
};
export type Mood = "neutre" | "content" | "triste" | "surpris" | "fache";
export type FaceState = { speak: number; mood: Mood; blink: number };

export type BonePose = Record<string, [number, number, number]>; // rotations ajoutées (rad), en espace local de l'os

const ANIM = (n: string) => `CharacterArmature|${n}`;

export const GlbPerson: React.FC<{
  file: string;
  /** animation de base et son temps (s) */ anim?: string; t?: number;
  /** animation précédente, mélangée avec un poids (1 = tout l'ancienne) pour des transitions douces */ prev?: string; prevT?: number; blend?: number;
  bones?: BonePose; scale?: number; tint?: Record<string, string>;
  /** un téléphone dans la main droite (allumé si lit > 0) */ phone?: boolean; lit?: number;
  /** visage animé : bouche sur la voix, sourcils selon l'humeur, clignements */ face?: FaceState;
  /** 0..1 : part du mouvement de tête/cou de l'animation qu'on GARDE (le reste est piloté par le plan) */ headFromAnim?: number;
}> = ({ file, anim = "Idle", t = 0, prev, prevT = 0, blend = 0, bones, scale = 1, tint, phone, lit = 0, face, headFromAnim = 0.2 }) => {
  const g = ready.get(file) ?? null; // préchargé par usePreloadGlbs
  const rig = useMemo(() => {
    if (!g) return null;
    const root = cloneSkinned(g.scene) as THREE.Object3D;
    root.traverse((o: any) => {
      if (o.isMesh) {
        o.castShadow = true; o.receiveShadow = true;
        o.material = o.material.clone();
        const c = tint?.[o.material.name];
        if (c) o.material.color = new THREE.Color(c);
        o.material.roughness = Math.max(0.55, o.material.roughness ?? 0.8);
        o.frustumCulled = false;
      }
    });
    root.updateMatrixWorld(true);
    // taille normalisée : 1,75 m, pieds au sol (les modèles n'ont pas tous la même unité)
    const box = new THREE.Box3().setFromObject(root);
    const h = box.max.y - box.min.y || 1;
    const k = 1.75 / h;
    root.scale.setScalar(root.scale.x * k);
    root.position.y -= box.min.y * k;
    const holder = new THREE.Group(); holder.add(root);
    const mixer = new THREE.AnimationMixer(root);
    const bonesByName: Record<string, THREE.Object3D> = {};
    root.traverse((o) => { if ((o as any).isBone) bonesByName[o.name] = o; });
    // téléphone accroché au poignet droit (taille en mètres, compensée par l'échelle du modèle)
    const wrist = bonesByName["WristR"] ?? bonesByName["Wrist.R"];
    const phoneMesh = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.008), new THREE.MeshStandardMaterial({ color: "#111318", roughness: 0.3, emissive: new THREE.Color("#3B82F6"), emissiveIntensity: 0 }));
    if (wrist) {
      const ws = new THREE.Vector3(); wrist.getWorldScale(ws);
      phoneMesh.scale.setScalar(1 / (ws.x || 1));
      phoneMesh.position.set(0, 0.09 / (ws.x || 1), 0.03 / (ws.x || 1));
      phoneMesh.visible = false; phoneMesh.castShadow = true;
      wrist.add(phoneMesh);
    }
    // pose de repos de la tête et du cou : l'animation ne doit pas faire plonger la tête
    const rest: Record<string, THREE.Quaternion> = {};
    for (const n of ["Head", "Neck"]) if (bonesByName[n]) rest[n] = bonesByName[n].quaternion.clone();
    // le visage : paupières, sourcils, bouche, accrochés à l'os de la tête
    const head = bonesByName["Head"];
    const fg = FACE[file] ?? FACE["marc-ouvrier.glb"];
    let skin = "#C89A7A";
    root.traverse((o: any) => { if (o.isMesh && o.material?.name === "Skin") skin = "#" + o.material.color.getHexString(); });
    const faceRig = new THREE.Group();
    const dark = new THREE.MeshStandardMaterial({ color: "#2A1414", roughness: 0.6 });
    const skinMat = new THREE.MeshStandardMaterial({ color: skin, roughness: 0.75 });
    const browMat = new THREE.MeshStandardMaterial({ color: "#2B1D14", roughness: 0.8 });
    const sphere = new THREE.SphereGeometry(1, 20, 12);
    const lids = [-1, 1].map((sd) => { const m = new THREE.Mesh(sphere, skinMat); m.position.set(sd * fg.eyeX, fg.eyeY + fg.eyeH * 0.5, fg.eyeZ + 0.002); faceRig.add(m); return m; });
    const brows = [-1, 1].map((sd) => {
      const m = new THREE.Mesh(new THREE.CapsuleGeometry(0.0045, fg.eyeW * 1.1, 4, 8), browMat);
      m.rotation.z = Math.PI / 2; const pv = new THREE.Group(); pv.position.set(sd * fg.eyeX, fg.browY, fg.eyeZ + 0.004); pv.add(m); faceRig.add(pv); return pv;
    });
    const mouth = new THREE.Mesh(sphere, dark); mouth.position.set(0, fg.mouthY, fg.mouthZ); faceRig.add(mouth);
    const smile = new THREE.Mesh(new THREE.TorusGeometry(0.014, 0.0028, 6, 20, Math.PI * 0.8), dark); smile.position.set(0, fg.mouthY, fg.mouthZ); faceRig.add(smile);
    if (head) { const ws = new THREE.Vector3(); head.getWorldScale(ws); faceRig.scale.setScalar(1 / (ws.x || 1)); head.add(faceRig); }
    faceRig.visible = false;
    return { root: holder, mixer, clips: g.animations, bonesByName, phoneMesh, rest, face: { rig: faceRig, lids, brows, mouth, smile, fg } };
  }, [g, tint]);
  if (!rig) return null;
  const { root, mixer, clips, bonesByName, phoneMesh, rest, face: fr } = rig;
  phoneMesh.visible = !!phone;
  (phoneMesh.material as THREE.MeshStandardMaterial).emissiveIntensity = lit * 0.4;
  mixer.stopAllAction();
  const play = (name: string, time: number, w: number) => {
    const clip = clips.find((c) => c.name === ANIM(name)) ?? clips.find((c) => c.name === ANIM("Idle"));
    if (!clip || w <= 0) return;
    const a = mixer.clipAction(clip);
    a.reset(); a.play(); a.setEffectiveWeight(w);
    a.time = time % clip.duration;
  };
  play(anim, t, 1 - blend);
  if (prev && blend > 0) play(prev, prevT, blend);
  mixer.update(0);
  // tête et cou stables : on ne garde qu'une petite part du mouvement de l'animation
  for (const [n, q0] of Object.entries(rest)) bonesByName[n].quaternion.slerp(q0, 1 - headFromAnim);
  // visage
  fr.rig.visible = !!face;
  if (face) {
    const { fg } = fr;
    const open = Math.max(0, Math.min(1, face.speak));
    const m = face.mood;
    // paupières : fermées au clignement, mi-closes si triste, ouvertes si surpris
    const lid = Math.max(face.blink, m === "triste" ? 0.35 : m === "fache" ? 0.25 : 0);
    fr.lids.forEach((l) => {
      const hgt = fg.eyeH * (m === "surpris" ? 0 : lid) * 0.62;
      l.visible = hgt > 0.0005;
      l.scale.set(fg.eyeW * 0.62, Math.max(0.0005, hgt), 0.006);
      l.position.y = fg.eyeY + fg.eyeH * 0.5 - hgt * 0.5;
    });
    // sourcils : hauteur et inclinaison (intérieur levé = triste, froncé = fâché)
    const by = { neutre: 0, content: 0.003, triste: 0.001, surpris: 0.009, fache: -0.004 }[m];
    const tilt = { neutre: 0, content: 0.08, triste: 0.38, surpris: 0.05, fache: -0.42 }[m];
    fr.brows.forEach((b, i) => { const sd = i === 0 ? -1 : 1; b.position.y = fg.browY + by + open * 0.002; b.rotation.z = -tilt * sd; });
    // bouche : ouverte sur la voix (forme selon l'humeur), sourire / moue au repos
    const talking = open > 0.06;
    fr.mouth.visible = talking || m === "surpris";
    fr.mouth.scale.set(m === "surpris" ? 0.009 : 0.013 + open * 0.004, m === "surpris" ? 0.011 : 0.003 + open * 0.012, 0.004);
    fr.smile.visible = !talking && (m === "content" || m === "triste");
    fr.smile.rotation.z = m === "content" ? Math.PI + Math.PI * 0.1 : Math.PI * 0.1;
    fr.smile.position.y = fg.mouthY + (m === "content" ? 0.008 : -0.008);
  }
  if (bones) for (const [name, r] of Object.entries(bones)) {
    const b = bonesByName[name] ?? bonesByName[name.replace(/\./g, "")];
    if (b) { b.rotation.x += r[0]; b.rotation.y += r[1]; b.rotation.z += r[2]; }
  }
  return <primitive object={root} scale={scale} />;
};

/** liste des os et animations d'un modèle (pour le catalogue) */
export const describeGlb = async (file: string) => {
  const g = await loadGlb(file);
  const bones: string[] = [];
  g.scene.traverse((o) => { if ((o as any).isBone) bones.push(o.name); });
  return { bones, anims: g.animations.map((a) => a.name.replace("CharacterArmature|", "")) };
};
