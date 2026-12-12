// Les décors 3D de la niche (chantier, cuisine, bureau de nuit, rue + camion, atelier) et leur lumière.
// Chaque décor a un "sol" à y=0 ; les personnages se placent dessus en x/z (mètres). La caméra regarde vers -z.
import React from "react";
import * as THREE from "three";
import { Box, CityWindows, Flakes, Gem, Laptop, Mat, rng } from "./kit";

export type SetId = "bureau_nuit" | "chantier" | "cuisine" | "rue" | "atelier" | "salon" | "appart_nuit" | "nuit_modele";

export const SET_LOOK: Record<SetId, { bg: string; fog: [string, number, number] }> = {
  bureau_nuit: { bg: "#070B18", fog: ["#0A1024", 6, 16] },
  appart_nuit: { bg: "#050A1C", fog: ["#071030", 8, 24] },
  nuit_modele: { bg: "#02030A", fog: ["#03050F", 7, 20] },
  chantier: { bg: "#C9C2B4", fog: ["#BFB6A6", 7, 18] },
  cuisine: { bg: "#F1E3CF", fog: ["#EAD9C1", 7, 18] },
  rue: { bg: "#8EC5F0", fog: ["#BFDDF3", 12, 40] },
  atelier: { bg: "#2A2220", fog: ["#2A2220", 6, 16] },
  salon: { bg: "#4A4070", fog: ["#4A4070", 7, 18] },
};

// Les AMBIANCES du décor de nuit (Alexy 12/12 : « améliorer le fond, quelques changements d'ambiance, proprement »).
// Un plan peut choisir la sienne ("ambiance" dans reel.json) ; sinon le film suit l'histoire : nuit (le problème),
// heure bleue (on comprend), aube (la solution et le CTA). Voir motion/docs/catalogue.md > Ambiances.
export type Ambiance = "nuit" | "heure_bleue" | "aube" | "neon" | "lampe";
export type AmbianceLook = {
  bg: string; fog: [string, number, number];
  ciel: [string, string, string];          // haut, milieu, horizon
  amb: [number, string];                    // lumière d'ambiance
  rim: [number, string];                    // contre-jour (détache les persos du fond)
  key: [number, string];                    // lumière de face
  fenetres: [string, string];               // fenêtres de la ville
  lampe: number;                            // force de la lampe de table
  halo: string;                             // halo de lumière posé sur l'image (étalonnage)
};
export const AMBIANCES: Record<Ambiance, AmbianceLook> = {
  nuit:        { bg: "#03050F", fog: ["#050A1E", 8, 24], ciel: ["#02040E", "#071234", "#16245C"], amb: [0.22, "#3346B8"], rim: [1.6, "#6E8DFF"], key: [1.2, "#FFC890"], fenetres: ["#F0B868", "#8FC1FF"], lampe: 3.2, halo: "rgba(80,120,255,0.18)" },
  heure_bleue: { bg: "#0A1436", fog: ["#13214F", 9, 26], ciel: ["#0B1640", "#2A3F8F", "#7D86C9"], amb: [0.38, "#5A6FE0"], rim: [1.9, "#9FB8FF"], key: [1.3, "#FFD6A8"], fenetres: ["#FFD08A", "#BFD8FF"], lampe: 2.6, halo: "rgba(140,160,255,0.22)" },
  aube:        { bg: "#1A0F1C", fog: ["#3A2234", 9, 26], ciel: ["#1C1838", "#7A3E5C", "#FF9A5A"], amb: [0.42, "#C98A9A"], rim: [2.2, "#FFB070"], key: [1.4, "#FFE0B8"], fenetres: ["#FFDDA0", "#FFC6A0"], lampe: 1.8, halo: "rgba(255,150,80,0.22)" },
  neon:        { bg: "#0A0418", fog: ["#1A0B33", 8, 22], ciel: ["#07031A", "#2A0F5A", "#5A1E8F"], amb: [0.3, "#7A3DFF"], rim: [2.2, "#3DE0FF"], key: [1.15, "#FFB8E0"], fenetres: ["#FF6AD5", "#4DE3FF"], lampe: 2.4, halo: "rgba(180,80,255,0.2)" },
  lampe:       { bg: "#050304", fog: ["#0C0806", 6, 16], ciel: ["#030205", "#0A0A1C", "#1A1830"], amb: [0.12, "#6A4A3A"], rim: [1.2, "#FFB060"], key: [1.0, "#FFB878"], fenetres: ["#C99050", "#6A88C0"], lampe: 4.2, halo: "rgba(255,170,90,0.16)" },
};
export const ambianceDuPlan = (choisie: string | undefined, index: number, total: number): Ambiance => {
  if (choisie && choisie in AMBIANCES) return choisie as Ambiance;
  const p = total > 1 ? index / (total - 1) : 0;
  return p < 0.34 ? "nuit" : p < 0.7 ? "heure_bleue" : "aube";
};

/** ciel en dégradé (texture faite une fois par ambiance) */
const cielCache: Record<string, THREE.CanvasTexture> = {};
const CielDegrade: React.FC<{ c: [string, string, string] }> = ({ c }) => {
  const k = c.join();
  if (!cielCache[k]) {
    const cv = document.createElement("canvas"); cv.width = 4; cv.height = 256;
    const g = cv.getContext("2d")!; const gr = g.createLinearGradient(0, 0, 0, 256);
    gr.addColorStop(0, c[0]); gr.addColorStop(0.55, c[1]); gr.addColorStop(1, c[2]);
    g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
    cielCache[k] = new THREE.CanvasTexture(cv); cielCache[k].colorSpace = THREE.SRGBColorSpace;
  }
  return <mesh position={[0, 2, -4.2]}><planeGeometry args={[14, 6]} /><meshBasicMaterial map={cielCache[k]} fog={false} /></mesh>;
};

const Room: React.FC<{ wall: string; floor: string; w?: number; d?: number; h?: number; side?: string }> = ({ wall, floor, w = 8, d = 6, h = 3, side }) => (
  <>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[w, d + 6]} /><Mat c={floor} /></mesh>
    <Box s={[w, h, 0.1]} p={[0, h / 2, -d / 2]} c={wall} />
    <Box s={[0.1, h, d + 6]} p={[-w / 2, h / 2, 0]} c={side ?? wall} />
    <Box s={[0.1, h, d + 6]} p={[w / 2, h / 2, 0]} c={side ?? wall} />
  </>
);

export const BureauNuit: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <ambientLight intensity={0.42} color="#5B6CFF" />
    <directionalLight position={[-3, 4, -2]} intensity={0.55} color="#6F86FF" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.02} />
    <pointLight position={[-0.5, 1.3, -0.75]} intensity={2.4} distance={4} color="#FFB45A" castShadow />
    <pointLight position={[0.6, 1.9, 1.2]} intensity={0.5} distance={5} color="#7A8CFF" />
    <Room wall="#1A2140" floor="#141A30" side="#161C36" />
    {/* grande baie vitrée avec la ville */}
    <Box s={[5.2, 2.3, 0.05]} p={[0, 1.55, -2.94]} c="#0B1330" e="#0E1840" ei={0.4} />
    {[-2.6, -1.3, 0, 1.3, 2.6].map((x) => <Box key={x} s={[0.06, 2.3, 0.08]} p={[x, 1.55, -2.9]} c="#0C0F1A" />)}
    <Box s={[5.3, 0.08, 0.1]} p={[0, 2.7, -2.9]} c="#0C0F1A" />
    {[-2.2, -1.5, -0.7, 0.3, 1.1, 1.9].map((x, i) => (
      <Box key={x} s={[0.7, 1.2 + (i % 3) * 0.5, 0.3]} p={[x, 0.9 + (i % 3) * 0.25, -3.4]} c="#0F1530" shadow={false} />
    ))}
    <CityWindows seed={3} n={90} area={[-2.5, 0.6, 2.5, 2.2]} z={-3.24} />
    <Flakes f={f} n={260} box={[5, 2.4, 0.4]} center={[0, 1.6, -2.75]} speed={0.006} size={0.025} />
    {/* bureau face caméra : la personne s'assoit derrière (z = -1.15), l'écran du portable l'éclaire */}
    <Box s={[1.6, 0.05, 0.75]} p={[0, 0.76, -0.7]} c="#3A2A20" />
    <Box s={[0.05, 0.74, 0.7]} p={[-0.75, 0.37, -0.7]} c="#2A1F18" />
    <Box s={[0.05, 0.74, 0.7]} p={[0.75, 0.37, -0.7]} c="#2A1F18" />
    <Box s={[1.5, 0.6, 0.04]} p={[0, 0.45, -0.36]} c="#2E2119" />
    <group position={[0, 0.79, -0.72]} rotation={[0, Math.PI, 0]}><Laptop /></group>
    <group position={[-0.55, 0.79, -0.85]}>
      <Box s={[0.12, 0.02, 0.12]} c="#222" />
      <Box s={[0.02, 0.45, 0.02]} p={[0, 0.22, 0]} r={[0, 0, 0.2]} c="#222" />
      <mesh position={[0.06, 0.45, 0.05]} rotation={[0.6, 0, -0.5]}><coneGeometry args={[0.09, 0.12, 8, 1, true]} /><Mat c="#333" /></mesh>
      <Gem r={0.03} p={[0.07, 0.42, 0.07]} c="#FFE2A8" />
    </group>
    <mesh position={[0.5, 0.84, -0.55]}><cylinderGeometry args={[0.045, 0.04, 0.1, 8]} /><Mat c="#E8E2D6" /></mesh>
    {/* pile de devis */}
    {[0, 1, 2, 3].map((k) => <Box key={k} s={[0.22, 0.012, 0.3]} p={[-0.45 + k * 0.01, 0.8 + k * 0.013, -0.5]} r={[0, k * 0.12, 0]} c="#F2EFE8" />)}
    {/* fléchettes au mur */}
    <mesh position={[-2.1, 1.7, -2.92]}><cylinderGeometry args={[0.28, 0.28, 0.04, 16]} /><Mat c="#1B1B1B" /></mesh>
    <mesh position={[-2.1, 1.7, -2.89]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.18, 0.18, 0.01, 16]} /><Mat c="#C0392B" /></mesh>
    {/* chaise derrière le bureau */}
    <Box s={[0.5, 0.06, 0.5]} p={[0, 0.46, -1.2]} c="#22262F" />
    <Box s={[0.5, 0.75, 0.06]} p={[0, 0.85, -1.47]} c="#22262F" />
  </group>
);

export const Chantier: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <hemisphereLight args={["#FFF4E0", "#7A6A55", 0.7]} />
    <directionalLight position={[3, 5, 3]} intensity={1.1} color="#FFE7C2" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.02} />
    <pointLight position={[-1.2, 2.2, 0.5]} intensity={1.2} distance={5} color="#FFFFFF" />
    <Room wall="#D8D2C6" floor="#9B7B5A" side="#CFC8BA" />
    {/* plâtre non fini */}
    {[-3, -1.6, 0.8, 2.4].map((x, i) => <Box key={x} s={[1.2, 0.9, 0.02]} p={[x, 0.8 + (i % 2) * 1.1, -2.94]} c="#E7E2D8" shadow={false} />)}
    {/* tableau électrique ouvert */}
    <group position={[1.4, 1.5, -2.9]}>
      <Box s={[0.8, 1.0, 0.12]} c="#F4F4F4" />
      <Box s={[0.7, 0.9, 0.02]} p={[0, 0, 0.07]} c="#DADDE2" />
      {[0, 1, 2, 3].map((row) => Array.from({ length: 8 }, (_, k) => (
        <Box key={`${row}-${k}`} s={[0.07, 0.14, 0.05]} p={[-0.28 + k * 0.08, 0.3 - row * 0.2, 0.09]} c={k === 5 && row === 1 ? "#E53935" : "#FAFAFA"} />
      )))}
      <Box s={[0.82, 1.02, 0.03]} p={[0.55, 0, 0.35]} r={[0, -1.1, 0]} c="#ECECEC" />
      {/* câbles qui pendent */}
      {[-0.2, 0, 0.15].map((x, i) => <Box key={x} s={[0.02, 0.5 + i * 0.15, 0.02]} p={[x, -0.75 - i * 0.07, 0.08]} c={["#1E88E5", "#8D6E63", "#FDD835"][i]} />)}
    </group>
    {/* échelle */}
    <group position={[-1.1, 0, -2.4]} rotation={[0.18, 0.3, 0]}>
      {[-0.25, 0.25].map((x) => <Box key={x} s={[0.06, 2.6, 0.06]} p={[x, 1.3, 0]} c="#C0392B" />)}
      {Array.from({ length: 7 }, (_, k) => <Box key={k} s={[0.5, 0.04, 0.05]} p={[0, 0.3 + k * 0.33, 0]} c="#E0E0E0" />)}
    </group>
    {/* caisse à outils + rouleau de câble + baladeuse */}
    <Box s={[0.6, 0.3, 0.3]} p={[-2.2, 0.15, -1.2]} c="#D32F2F" />
    <Box s={[0.5, 0.05, 0.05]} p={[-2.2, 0.34, -1.2]} c="#212121" />
    <mesh position={[2.3, 0.18, -1.4]} rotation={[Math.PI / 2, 0, 0]}><torusGeometry args={[0.18, 0.08, 6, 12]} /><Mat c="#FB8C00" /></mesh>
    <Gem r={0.08} p={[-1.2, 2.25, 0.5]} c="#FFF6D0" />
    <Flakes f={f} n={120} box={[6, 2.6, 3]} center={[0, 1.4, -1]} speed={0.002} color="#FFF8E7" size={0.012} />
  </group>
);

export const Cuisine: React.FC<{ f: number }> = () => (
  <group>
    <hemisphereLight args={["#FFF1DD", "#9C7C5C", 0.8]} />
    <directionalLight position={[-2, 4, 2]} intensity={1.0} color="#FFE4BC" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.02} />
    <Room wall="#F3DCC0" floor="#C9A27A" side="#EBCFAE" />
    {/* fenêtre lumineuse */}
    <Box s={[1.4, 1.1, 0.04]} p={[-0.6, 1.75, -2.93]} c="#CFEAFF" e="#CFEAFF" ei={0.8} />
    <Box s={[1.5, 0.06, 0.1]} p={[-0.6, 1.2, -2.88]} c="#FFFFFF" />
    <Box s={[0.05, 1.1, 0.08]} p={[-0.6, 1.75, -2.9]} c="#FFFFFF" />
    {/* plan de travail + placards */}
    <Box s={[4.4, 0.9, 0.65]} p={[0, 0.45, -2.6]} c="#B5835A" />
    <Box s={[4.5, 0.05, 0.7]} p={[0, 0.92, -2.6]} c="#EFEFEF" />
    {[-1.8, -0.9, 0.9, 1.8].map((x) => <Box key={x} s={[0.85, 0.7, 0.35]} p={[x, 2.2, -2.75]} c="#C99469" />)}
    {[-1.6, -0.6, 0.4, 1.4].map((x) => <Box key={x} s={[0.04, 0.12, 0.02]} p={[x, 0.7, -2.26]} c="#5D4037" />)}
    {/* frigo */}
    <Box s={[0.8, 1.9, 0.7]} p={[2.6, 0.95, -2.4]} c="#E9EEF2" />
    {/* plantes, bouilloire */}
    <Gem r={0.18} p={[-1.3, 1.15, -2.6]} c="#2E8B57" />
    <mesh position={[-1.3, 1.0, -2.6]}><cylinderGeometry args={[0.1, 0.08, 0.15, 8]} /><Mat c="#C0623A" /></mesh>
    <Gem r={0.12} p={[0.9, 1.05, -2.6]} s={[1, 1.1, 1]} c="#3FA7A0" />
    {/* table + chaise */}
    <Box s={[1.2, 0.05, 0.8]} p={[1.2, 0.75, -0.2]} c="#8D6748" />
    {[[-0.55, -0.35], [0.55, -0.35], [-0.55, 0.35], [0.55, 0.35]].map(([x, z]) => <Box key={`${x}${z}`} s={[0.05, 0.74, 0.05]} p={[1.2 + x, 0.37, -0.2 + z]} c="#6D4C34" />)}
  </group>
);

export const Rue: React.FC<{ f: number }> = () => {
  const r = rng(7);
  const houses = [-6, -3.4, -0.8, 1.8, 4.4, 7].map((x) => ({ x, h: 2.6 + r() * 1.6, c: ["#F2D7B6", "#E8C4A0", "#F5E6CC", "#D9B99B"][Math.floor(r() * 4)] }));
  return (
    <group>
      <hemisphereLight args={["#DFF1FF", "#8A9A6A", 0.9]} />
      <directionalLight position={[5, 8, 4]} intensity={1.3} color="#FFF3DA" castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-8} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow><planeGeometry args={[60, 60]} /><Mat c="#5E6470" /></mesh>
      <Box s={[60, 0.15, 3]} p={[0, 0.075, -4]} c="#B9B4A8" />
      {Array.from({ length: 12 }, (_, k) => <Box key={k} s={[1, 0.01, 0.12]} p={[-11 + k * 2, 0.01, 0.2]} c="#EDEDED" shadow={false} />)}
      {houses.map((h) => (
        <group key={h.x} position={[h.x, 0, -7]}>
          <Box s={[2.4, h.h, 2]} p={[0, h.h / 2, 0]} c={h.c} />
          <mesh position={[0, h.h + 0.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow><coneGeometry args={[1.85, 1, 4]} /><Mat c="#B5523B" /></mesh>
          {[-0.6, 0.6].map((x) => <Box key={x} s={[0.5, 0.6, 0.05]} p={[x, h.h * 0.62, 1.01]} c="#7FB3D5" e="#7FB3D5" ei={0.2} />)}
          <Box s={[0.6, 1.1, 0.05]} p={[0, 0.55, 1.01]} c="#6D4C41" />
        </group>
      ))}
      {/* le camion de l'artisan */}
      <group position={[1.6, 0, -1.6]} rotation={[0, -0.35, 0]}>
        <Box s={[2.4, 1.5, 1.4]} p={[-0.3, 1.0, 0]} c="#F4F6F8" />
        <Box s={[0.9, 1.1, 1.38]} p={[1.35, 0.8, 0]} c="#F4F6F8" />
        <Box s={[0.5, 0.45, 1.4]} p={[1.5, 1.08, 0]} c="#2D3B4E" e="#4A6A8A" ei={0.2} />
        <Box s={[1.6, 0.5, 0.02]} p={[-0.3, 1.1, 0.71]} c="#FFC62E" />
        <Box s={[0.9, 0.12, 0.02]} p={[-0.3, 0.75, 0.71]} c="#2D4F8C" />
        {[[-1.0, 0.7], [-1.0, -0.7], [1.2, 0.7], [1.2, -0.7]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.32, z]} rotation={[Math.PI / 2, 0, 0]} castShadow><cylinderGeometry args={[0.32, 0.32, 0.22, 10]} /><Mat c="#1C1C1C" /></mesh>
        ))}
      </group>
      {/* arbres */}
      {[-4.5, 5.5].map((x) => (
        <group key={x} position={[x, 0, -4.6]}>
          <Box s={[0.18, 1.4, 0.18]} p={[0, 0.7, 0]} c="#6D4C41" />
          <Gem r={0.8} p={[0, 1.9, 0]} c="#4C9A3F" />
        </group>
      ))}
    </group>
  );
};

export const Atelier: React.FC<{ f: number }> = () => (
  <group>
    <ambientLight intensity={0.3} color="#FFD9B0" />
    <pointLight position={[0, 2.6, 0]} intensity={3} distance={7} color="#FFC27A" castShadow />
    <Room wall="#5A4636" floor="#3A2E26" side="#4D3B2E" />
    <Box s={[3.6, 1.6, 0.05]} p={[0, 1.7, -2.93]} c="#B08B5A" />
    {Array.from({ length: 24 }, (_, k) => <Box key={k} s={[0.06, 0.3, 0.06]} p={[-1.6 + (k % 12) * 0.29, 2.1 - Math.floor(k / 12) * 0.6, -2.87]} c={["#E53935", "#FFC62E", "#90A4AE", "#1E88E5"][k % 4]} />)}
    <Box s={[2.6, 0.08, 0.9]} p={[0, 0.9, -2.3]} c="#7B5B3A" />
    {[-1.2, 1.2].map((x) => <Box key={x} s={[0.08, 0.88, 0.8]} p={[x, 0.44, -2.3]} c="#5D4330" />)}
    {[-2.6, 2.6].map((x) => (
      <group key={x}>{[0.6, 1.3, 2.0].map((y) => <Box key={y} s={[0.6, 0.04, 1.6]} p={[x, y, -1.6]} c="#6D4C34" />)}
        {[0.75, 1.45].map((y) => <mesh key={y} position={[x, y, -1.6]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.14, 0.14, 0.2, 10]} /><Mat c={y < 1 ? "#FB8C00" : "#1E88E5"} /></mesh>)}
      </group>
    ))}
  </group>
);

export const Salon: React.FC<{ f: number }> = ({ f }) => (
  <group>
    <ambientLight intensity={0.55} color="#B8AEFF" />
    <pointLight position={[-1.2, 1.6, 0]} intensity={3.2} distance={6} color="#FFB868" castShadow />
    <pointLight position={[0.4, 2.0, 0.6]} intensity={1.6} distance={5} color="#FFE2C0" />
    <Room wall="#5C5088" floor="#4A3F62" side="#54487C" />
    <Box s={[2.2, 0.45, 0.9]} p={[0, 0.22, -2.2]} c="#5A6B9A" />
    <Box s={[2.2, 0.6, 0.25]} p={[0, 0.6, -2.6]} c="#4E5D88" />
    <Box s={[1.5, 0.9, 0.05]} p={[1.7, 1.6, -2.93]} c="#0B1330" e="#16245A" ei={0.5} />
    <Flakes f={f} n={80} box={[1.4, 0.9, 0.1]} center={[1.7, 1.6, -2.88]} speed={0.005} size={0.02} />
    <mesh position={[-1.2, 0.6, -1.8]}><cylinderGeometry args={[0.04, 0.12, 1.2, 6]} /><Mat c="#222" /></mesh>
    <Gem r={0.12} p={[-1.2, 1.3, -1.8]} c="#FFE2A8" />
  </group>
);

// pluie derrière la vitre : de fines traînées qui tombent (déterministe)
const Rain: React.FC<{ f: number; n?: number; area: [number, number, number, number]; z: number }> = ({ f, n = 140, area, z }) => {
  const drops = React.useMemo(() => { const r = rng(11); return Array.from({ length: n }, () => [r(), r(), r()]); }, [n]);
  const [x0, y0, x1, y1] = area; const H = y1 - y0;
  return (
    <group>
      {drops.map(([a, b, c], i) => {
        const y = y1 - ((b * H + f * (0.09 + c * 0.05)) % H);
        return <mesh key={i} position={[x0 + a * (x1 - x0), y, z + c * 0.3]}><boxGeometry args={[0.006, 0.18 + c * 0.12, 0.006]} /><meshBasicMaterial color="#8FB4FF" transparent opacity={0.35 + c * 0.3} /></mesh>;
      })}
    </group>
  );
};

// appartement de nuit (le décor des références) : baie vitrée sur la ville sous la pluie, table ronde et sa lampe chaude,
// un fauteuil. Places : patron assis au fauteuil (-0.75, -1.25) rot 35, pose "assis" ; Volt posé sur la table (0.25, -1.05) y 0.72
// ou par terre à droite (0.9, -0.9) ; projecteur d'hologramme au centre de la table (0, 0.74, -1.1).
export const AppartNuit: React.FC<{ f: number; sobre?: boolean; amb?: Ambiance }> = ({ f, sobre, amb }) => {
  const A = amb ? AMBIANCES[amb] : undefined;
  return (
  <group>
    <ambientLight intensity={A ? A.amb[0] : sobre ? 0.16 : 0.35} color={A ? A.amb[1] : sobre ? "#2A3A9A" : "#4F64FF"} />
    {sobre && <pointLight position={[0.1, 1.45, -0.55]} intensity={2.2} distance={2.6} color="#FFB060" />}
    <directionalLight position={[1.5, 3.5, -4]} intensity={sobre ? 0.55 : 1.1} color="#7C95FF" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0008} shadow-normalBias={0.02} />
    <pointLight position={[0.35, 1.25, -1.05]} intensity={A ? A.lampe : 3.2} distance={3.6} color="#FFB35C" castShadow />
    <pointLight position={[-1.6, 2.2, 0.8]} intensity={0.6} distance={5} color="#9AA8FF" />
    <Room wall="#0E1430" floor="#121731" side="#10162E" d={9.4} />
    {/* baie vitrée : la ville, ses fenêtres allumées et la pluie */}
    <mesh position={[0, 1.45, -2.96]}><boxGeometry args={[6.2, 2.6, 0.02]} /><meshStandardMaterial color="#0B1848" transparent opacity={0.22} roughness={0.1} /></mesh>
    {/* ciel de nuit derrière la ville */}
    {A ? <CielDegrade c={A.ciel} /> : <mesh position={[0, 2, -4.2]}><planeGeometry args={[14, 6]} /><meshBasicMaterial color={sobre ? "#040A26" : "#0A1A5C"} /></mesh>}
    {[-3, -1.5, 0, 1.5, 3].map((x) => <Box key={x} s={[0.07, 2.7, 0.09]} p={[x, 1.45, -2.9]} c="#06080F" />)}
    <Box s={[6.3, 0.09, 0.1]} p={[0, 2.78, -2.9]} c="#06080F" />
    <Box s={[6.3, 0.09, 0.1]} p={[0, 0.14, -2.9]} c="#06080F" />
    {[-2.6, -1.7, -0.9, 0.1, 0.9, 1.8, 2.6].map((x, i) => (
      <Box key={x} s={[0.75, 1.3 + (i % 3) * 0.6, 0.3]} p={[x, 0.9 + (i % 3) * 0.3, -3.6]} c="#0A1028" shadow={false} />
    ))}
    {/* immeubles lointains (plusieurs plans) et leurs fenêtres : petites, nombreuses, lumineuses */}
    {[-3.6, -2.7, -1.9, -1.0, -0.2, 0.7, 1.5, 2.4, 3.3].map((x, i) => (
      <Box key={`b${x}`} s={[0.7, 2.2 + (i * 37 % 5) * 0.35, 0.2]} p={[x, 0.6 + (i * 37 % 5) * 0.17, -4.0]} c="#0B1230" shadow={false} />
    ))}
    <CityWindows seed={7} n={sobre ? 700 : 420} area={[-3.6, 0.3, 3.6, 1.75]} z={-3.88} color={A ? A.fenetres[0] : sobre ? "#E7B56A" : "#D99A45"} size={sobre ? 0.13 : 0.22} />
    <CityWindows seed={9} n={sobre ? 260 : 120} area={[-3.6, 0.4, 3.6, 1.7]} z={-3.89} color={A ? A.fenetres[1] : "#8FC1FF"} size={sobre ? 0.12 : 0.22} />
    <CityWindows seed={13} n={sobre ? 120 : 200} area={[-3.2, 0.3, 3.2, 1.6]} z={-3.41} color="#E0A85A" size={sobre ? 0.16 : 0.28} />
    {!sobre && <Rain f={f} area={[-3, 0.2, 3, 2.8]} z={-3.1} />}
    {/* pile de dossiers sur la table (vidéos modèles) */}
    {/* le métier, sans cliché : un multimètre jaune et une bobine de câble posés sur la table */}
    {sobre && (
      <group position={[-0.2, 0.745, -0.95]} rotation={[0, 0.5, 0]} scale={1.35}>
        <Box s={[0.1, 0.03, 0.16]} p={[0, 0.015, 0]} c="#F2B705" />
        <Box s={[0.07, 0.005, 0.05]} p={[0, 0.032, -0.035]} c="#1B2A1E" e="#7CFF9A" ei={0.25} />
        <mesh position={[0, 0.034, 0.03]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.022, 0.022, 0.006, 12]} /><Mat c="#222" /></mesh>
        <Box s={[0.004, 0.004, 0.22]} p={[0.025, 0.006, 0.18]} r={[0, 0.3, 0]} c="#C62828" />
        <Box s={[0.004, 0.004, 0.22]} p={[-0.02, 0.006, 0.18]} r={[0, -0.2, 0]} c="#151515" />
      </group>
    )}
    {sobre && (
      <group position={[-0.25, 0, -0.62]} rotation={[0, 0.4, 0]}>
        {/* caisse à outils au pied du fauteuil, bobine de câble électrique dessus */}
        <Box s={[0.42, 0.2, 0.2]} p={[0, 0.1, 0]} c="#2B2F38" />
        <Box s={[0.3, 0.03, 0.04]} p={[0, 0.23, 0]} c="#F2B705" />
        <group position={[0.02, 0.33, 0]}>
          <mesh><torusGeometry args={[0.08, 0.03, 8, 20]} /><Mat c="#E0A010" /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.05, 0.05, 0.05, 12]} /><Mat c="#1A1A1A" /></mesh>
        </group>
      </group>
    )}
    {sobre && Array.from({ length: 14 }, (_, k) => <Box key={`d${k}`} s={[0.24, 0.016, 0.17]} p={[-0.2 + Math.sin(k * 1.7) * 0.006, 0.75 + k * 0.017, -1.28]} r={[0, Math.sin(k * 2.3) * 0.08, 0]} c={k % 3 ? "#E9E3D6" : "#C9C2B4"} />)}
    {/* table ronde + lampe + tasse + carnet */}
    <mesh position={[0, 0.72, -1.1]} castShadow receiveShadow><cylinderGeometry args={[0.42, 0.42, 0.04, 14]} /><Mat c="#3B2A22" /></mesh>
    <mesh position={[0, 0.36, -1.1]} castShadow><cylinderGeometry args={[0.04, 0.06, 0.7, 8]} /><Mat c="#1C1512" /></mesh>
    <mesh position={[0, 0.02, -1.1]}><cylinderGeometry args={[0.22, 0.22, 0.03, 12]} /><Mat c="#1C1512" /></mesh>
    <group position={[0.3, 0.74, -1.25]}>
      <mesh position={[0, 0.16, 0]}><cylinderGeometry args={[0.012, 0.02, 0.32, 6]} /><Mat c="#C9A24A" /></mesh>
      <mesh position={[0, 0.36, 0]}><coneGeometry args={[0.11, 0.12, 10, 1, true]} /><Mat c="#F2D9A6" e="#FFB35C" ei={0.8} /></mesh>
    </group>
    <mesh position={[-0.18, 0.79, -1.0]} castShadow><cylinderGeometry args={[0.04, 0.035, 0.09, 10]} /><Mat c="#E8E2D6" /></mesh>
    <Box s={[0.2, 0.012, 0.14]} p={[0.05, 0.745, -0.92]} r={[0, 0.3, 0]} c="#EDE7DA" />
    {/* fauteuil du patron */}
    <group position={[-0.78, 0, -1.3]} rotation={[0, 0.6, 0]}>
      <Box s={[0.72, 0.42, 0.66]} p={[0, 0.21, 0]} c="#5A2E22" />
      <Box s={[0.72, 0.62, 0.16]} p={[0, 0.62, -0.28]} c="#5A2E22" />
      {[-1, 1].map((sd) => <Box key={sd} s={[0.14, 0.24, 0.62]} p={[sd * 0.36, 0.5, 0]} c="#4C261C" />)}
    </group>
    {/* plantes et étagère dans l'ombre */}
    <group position={[1.9, 0, -2.2]}>
      <mesh position={[0, 0.2, 0]}><cylinderGeometry args={[0.16, 0.12, 0.4, 8]} /><Mat c="#2A2E3A" /></mesh>
      {Array.from({ length: 7 }, (_, k) => <Gem key={k} r={0.16} p={[Math.cos(k) * 0.14, 0.55 + (k % 3) * 0.14, Math.sin(k) * 0.12]} c="#1F4A3A" />)}
    </group>
    <Box s={[0.9, 1.6, 0.3]} p={[-2.6, 0.8, -2.5]} c="#15192C" />
    {[0.45, 0.9, 1.35].map((y) => <Box key={y} s={[0.8, 0.03, 0.28]} p={[-2.6, y, -2.4]} c="#20253A" />)}
  </group>
  );
};

export const SETS: Record<SetId, React.FC<{ f: number; amb?: Ambiance }>> = {
  appart_nuit: AppartNuit, nuit_modele: ({ f, amb }) => <AppartNuit f={f} sobre amb={amb} />, bureau_nuit: BureauNuit, chantier: Chantier, cuisine: Cuisine, rue: Rue, atelier: Atelier, salon: Salon,
};
