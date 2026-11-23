// Décors 2D (1080 x 1920). Chaque décor a deux couches : "fond" (derrière les personnages) et "devant" (le bureau,
// qui cache le bas du corps de l'artisan). FLAT_SPOTS donne la place par défaut de l'artisan (centre de la tête)
// et de Volt (le bas de ses pattes, posé sur le bureau).
import React from "react";

export type FlatSetId = "flat_bureau" | "flat_camion";
type SetProps = { f: number; layer: "fond" | "devant" };

export const FLAT_SPOTS: Record<FlatSetId, { artisan: { x: number; y: number }; volt: { x: number; y: number }; desk: number }> = {
  flat_bureau: { artisan: { x: 330, y: 1110 }, volt: { x: 770, y: 1512 }, desk: 1500 },
  flat_camion: { artisan: { x: 360, y: 1110 }, volt: { x: 790, y: 1512 }, desk: 1500 },
};

const Desk: React.FC<{ f: number; mug?: boolean }> = ({ f, mug = true }) => (
  <g>
    {/* plateau */}
    <rect x="-20" y="1500" width="1120" height="34" rx="6" fill="#8A6447" />
    <rect x="-20" y="1500" width="1120" height="8" fill="#A47A58" />
    <rect x="-20" y="1534" width="1120" height="420" fill="url(#deskFront)" />
    <rect x="-20" y="1534" width="1120" height="10" fill="rgba(0,0,0,0.25)" />
    {/* papiers + téléphone posé */}
    <g transform="translate(470 1484) rotate(-4)">
      <rect width="170" height="22" rx="4" fill="#E9EDF5" />
      <rect x="10" y="-6" width="150" height="10" rx="3" fill="#D5DBE8" />
    </g>
    {mug && (
      <g transform="translate(990 1430)">
        <rect x="-34" y="0" width="68" height="72" rx="12" fill="#2F6BFF" />
        <path d="M34 18 q26 4 22 24 q-4 18 -22 16" fill="none" stroke="#2F6BFF" strokeWidth="10" />
        {/* vapeur */}
        {[0, 1].map((i) => (
          <path key={i} d={`M${-12 + i * 22} -10 q-12 -24 0 -44 q12 -20 0 -40`} fill="none" stroke="rgba(255,255,255,0.22)" strokeWidth="6" strokeLinecap="round"
            transform={`translate(0 ${-((f * 0.6 + i * 30) % 40)})`} opacity={0.6} />
        ))}
      </g>
    )}
  </g>
);

const Defs: React.FC = () => (
  <defs>
    <linearGradient id="wall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#202B4D" /><stop offset="1" stopColor="#151C36" /></linearGradient>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2B3A75" /><stop offset="0.55" stopColor="#7A5CC7" /><stop offset="1" stopColor="#FF9A62" /></linearGradient>
    <linearGradient id="deskFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4A3528" /><stop offset="1" stopColor="#2A1E17" /></linearGradient>
    <radialGradient id="lampGlow" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor="rgba(255,196,120,0.55)" /><stop offset="1" stopColor="rgba(255,196,120,0)" /></radialGradient>
    <radialGradient id="vignette" cx="0.5" cy="0.45" r="0.75"><stop offset="0.6" stopColor="rgba(0,0,0,0)" /><stop offset="1" stopColor="rgba(0,0,0,0.55)" /></radialGradient>
  </defs>
);

/** le petit bureau de l'artisan, en fin de journée : fenêtre au crépuscule, étagère de classeurs, casque, lampe chaude */
const Bureau: React.FC<SetProps> = ({ f, layer }) => {
  if (layer === "devant") return (<g><Desk f={f} /><rect x="0" y="0" width="1080" height="1920" fill="url(#vignette)" /></g>);
  return (
    <g>
      <Defs />
      <rect x="0" y="0" width="1080" height="1920" fill="url(#wall)" />
      {/* fenêtre */}
      <rect x="600" y="330" width="420" height="640" rx="18" fill="#0F1527" />
      <rect x="616" y="346" width="388" height="608" rx="10" fill="url(#dusk)" />
      <g fill="#24204A" opacity="0.9" transform="translate(0 180)">
        <rect x="616" y="610" width="70" height="164" /><rect x="690" y="560" width="54" height="214" /><rect x="748" y="640" width="90" height="134" />
        <rect x="842" y="590" width="60" height="184" /><rect x="906" y="650" width="98" height="124" />
      </g>
      <g fill="#FFD27A" opacity="0.8" transform="translate(0 180)">
        {[[700, 590], [712, 620], [770, 670], [860, 610], [872, 650], [930, 690], [640, 640]].map(([x, y], i) => <rect key={i} x={x} y={y} width="10" height="14" rx="2" />)}
      </g>
      <rect x="806" y="346" width="8" height="608" fill="#0F1527" />
      <rect x="616" y="640" width="388" height="8" fill="#0F1527" />
      {/* étagère */}
      <rect x="40" y="640" width="430" height="16" rx="4" fill="#3B4A70" />
      {[["#2F6BFF", 60, 92], ["#FF8A3D", 104, 84], ["#E9EDF5", 140, 96], ["#2F6BFF", 184, 80], ["#34D399", 220, 90]].map(([c, x, h], i) => (
        <rect key={i} x={x as number} y={640 - (h as number)} width="34" height={h as number} rx="4" fill={c as string} opacity="0.9" />
      ))}
      {/* casque de chantier */}
      <g transform="translate(360 610)">
        <path d="M-56 30 q0 -66 56 -66 q56 0 56 66 z" fill="#FFC93C" />
        <rect x="-70" y="24" width="140" height="12" rx="6" fill="#F2B21F" />
        <rect x="-6" y="-36" width="12" height="40" rx="4" fill="#F2B21F" />
      </g>
      {/* calendrier */}
      <g transform="translate(90 720)">
        <rect width="150" height="170" rx="10" fill="#E9EDF5" />
        <rect width="150" height="40" rx="10" fill="#FF5A5F" />
        {[0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => <rect key={`${r}${c}`} x={14 + c * 32} y={56 + r * 26} width="22" height="16" rx="3" fill="#C9D1E3" />))}
      </g>
      {/* lampe de bureau et halo chaud */}
      <circle cx="930" cy="1300" r="420" fill="url(#lampGlow)" opacity={0.85 + 0.05 * Math.sin(f / 23)} />
    </g>
  );
};

/** variante : la cabine du camion (garé, fin de chantier) */
const Camion: React.FC<SetProps> = ({ f, layer }) => {
  if (layer === "devant") return (<g><Desk f={f} mug={false} /><rect x="0" y="0" width="1080" height="1920" fill="url(#vignette)" /></g>);
  return (
    <g>
      <Defs />
      <rect x="0" y="0" width="1080" height="1920" fill="#1A2140" />
      <path d="M60 220 H1020 L980 900 H100 Z" fill="url(#dusk)" />
      <path d="M60 220 H1020 L980 900 H100 Z" fill="none" stroke="#0F1527" strokeWidth="26" />
      <rect x="100" y="760" width="880" height="140" fill="#2A2650" opacity="0.8" />
      <circle cx="930" cy="1300" r="380" fill="url(#lampGlow)" opacity="0.5" />
    </g>
  );
};

export const FLAT_SETS: Record<FlatSetId, React.FC<SetProps>> = { flat_bureau: Bureau, flat_camion: Camion };
