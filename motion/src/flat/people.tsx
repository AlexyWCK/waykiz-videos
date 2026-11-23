// Personnages 2D. L'artisan est un gars normal en veste de travail (petit logo sur la poitrine), pas une caricature :
// le spectateur doit se reconnaître. Origine = centre de la tête ; le bureau (y + 390) cache le bas du corps.
// Volt = la mascotte EvoRating (bloc bleu à petites pattes, yeux rectangulaires, petite étoile blanche) ; origine = bas des pattes.
import React from "react";
import type { Mood } from "../three/Shot";

/** l'allure d'un personnage : reel.json > cast[] > "look" (tout est facultatif) */
export type Look = {
  peau?: string; cheveux?: string; coupe?: "court" | "rase" | "long"; barbe?: boolean;
  veste?: string; liseré?: string; logo?: string; tshirt?: string;
};
const DEF: Required<Look> = { peau: "#E2AE8A", cheveux: "#3B2A20", coupe: "court", barbe: true, veste: "#24324F", liseré: "#FF8A3D", logo: "#2F6BFF", tshirt: "#3A4152" };

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

type ArtisanProps = {
  f: number; look?: Look; speak: number; talk: number; blink: number; mood: Mood; lookX: number;
  pose?: string; nod?: number; shake?: number; lean?: number; tilt?: number;
};

export const Artisan: React.FC<ArtisanProps> = ({ f, look, speak, talk, blink, mood, lookX, pose, nod = 0, shake = 0, lean = 0, tilt = 0 }) => {
  const L = { ...DEF, ...(look ?? {}) };
  const breathe = Math.sin(f / 22) * 3;
  const phone = pose === "telephone";
  // la tête bouge un peu quand il parle, s'incline vers le téléphone
  const headRot = Math.sin(f / 9) * 2.2 * talk + shake * Math.sin(f / 2) * 0.6 + tilt + (phone ? 6 : 0) + lookX * 3;
  const headY = 22 + nod * Math.sin(f / 2.2) + (phone ? 14 : 0) + lean * 0.4;
  // geste de la main pendant qu'il parle (lent, irrégulier)
  const g = talk * (0.5 + 0.5 * Math.sin(f / 7) * Math.sin(f / 17 + 1.3));
  const eyeOpen = 1 - blink * 0.9;
  const brow = mood === "fache" ? { l: 12, r: -12, y: -6 } : mood === "triste" ? { l: -12, r: 12, y: 2 } : mood === "surpris" ? { l: -4, r: 4, y: -16 } : mood === "content" ? { l: -3, r: 3, y: -8 } : { l: 0, r: 0, y: 0 };
  const px = lookX * 7 + (phone ? 4 : 0), py = phone ? 8 : 0;
  const open = Math.max(0, speak);
  const skinD = shade(L.peau, 0.88);
  return (
    <g transform={`translate(0 ${lean})`}>
      {/* buste : veste de travail */}
      <g transform={`translate(0 ${breathe * 0.4})`}>
        <path d="M-240 560 C-236 330 -170 210 -70 196 L70 196 C170 210 236 330 240 560 Z" fill={L.veste} />
        <path d="M-240 560 C-236 330 -170 210 -70 196 L-40 196 C-120 240 -170 330 -176 560 Z" fill={shade(L.veste, 1.15)} />
        {/* liserés (haute visibilité, discrets) sur les épaules */}
        <path d="M-190 270 C-150 236 -110 222 -72 218" stroke={L.liseré} strokeWidth="10" fill="none" strokeLinecap="round" />
        <path d="M190 270 C150 236 110 222 72 218" stroke={L.liseré} strokeWidth="10" fill="none" strokeLinecap="round" />
        {/* col en V, t-shirt */}
        <path d="M-62 196 L0 286 L62 196 Z" fill={L.tshirt} />
        <path d="M-70 196 L-20 300 L-6 296 L-48 196 Z" fill={shade(L.veste, 0.8)} />
        <path d="M70 196 L20 300 L6 296 L48 196 Z" fill={shade(L.veste, 0.8)} />
        <line x1="0" y1="300" x2="0" y2="560" stroke={shade(L.veste, 0.72)} strokeWidth="5" />
        {/* petit logo brodé sur la poitrine */}
        <g transform="translate(-118 300)">
          <rect x="-30" y="-24" width="60" height="48" rx="12" fill={L.logo} />
          <path d="M4 -16 L-12 4 H0 L-4 18 L12 -4 H0 Z" fill="#fff" />
        </g>
      </g>
      {/* cou */}
      <rect x="-50" y="80" width="100" height="126" rx="34" fill={skinD} />
      {/* tête */}
      <g transform={`translate(0 ${headY.toFixed(2)}) rotate(${headRot.toFixed(2)} 0 90)`}>
        <ellipse cx="-104" cy="10" rx="20" ry="30" fill={skinD} />
        <ellipse cx="104" cy="10" rx="20" ry="30" fill={skinD} />
        <ellipse cx="0" cy="0" rx="108" ry="124" fill={L.peau} />
        <path d="M60 -96 Q112 -40 104 40 Q96 100 50 118 Q96 60 90 -10 Q86 -60 60 -96 Z" fill={skinD} opacity="0.55" />
        {L.barbe && <path d="M-92 30 Q-86 116 0 128 Q86 116 92 30 Q70 96 0 100 Q-70 96 -92 30 Z" fill={shade(L.cheveux, 1.2)} opacity="0.18" />}
        {/* cheveux */}
        {L.coupe !== "rase" && <path d={L.coupe === "long"
          ? "M-112 30 Q-124 -110 0 -130 Q124 -110 112 30 Q104 -40 70 -70 Q0 -96 -70 -70 Q-104 -40 -112 30 Z"
          : "M-106 -24 Q-112 -112 -6 -128 Q100 -134 110 -40 Q106 -6 98 -18 Q84 -80 10 -84 Q-60 -88 -92 -48 Q-100 -30 -106 -24 Z"} fill={L.cheveux} />}
        {/* sourcils */}
        <rect x="-70" y={-46 + brow.y} width="46" height="12" rx="6" fill={L.cheveux} transform={`rotate(${brow.l} -47 ${-40 + brow.y})`} />
        <rect x="24" y={-46 + brow.y} width="46" height="12" rx="6" fill={L.cheveux} transform={`rotate(${brow.r} 47 ${-40 + brow.y})`} />
        {/* yeux */}
        {[-47, 47].map((ex) => (
          <g key={ex} transform={`translate(${ex + px} ${-8 + py}) scale(1 ${eyeOpen})`}>
            <ellipse rx="13" ry={mood === "surpris" ? 18 : 15} fill="#1B1F2A" />
            <circle cx="4" cy="-5" r="4.5" fill="#fff" />
          </g>
        ))}
        {/* nez */}
        <path d="M-4 6 Q-14 38 0 44 Q10 46 16 40" fill="none" stroke={skinD} strokeWidth="7" strokeLinecap="round" />
        {/* bouche */}
        {open > 0.06 ? (
          <g transform="translate(0 74)">
            <ellipse rx={20 + open * 8} ry={5 + open * 20} fill="#5A1E24" />
            {open > 0.35 && <ellipse cy={4 + open * 9} rx={11 + open * 4} ry={3 + open * 6} fill="#E26B72" />}
            <rect x={-(16 + open * 6)} y={-(5 + open * 20)} width={2 * (16 + open * 6)} height="6" rx="3" fill="#fff" opacity="0.9" />
          </g>
        ) : (
          <path d={mood === "content" ? "M-30 66 Q0 92 30 66" : mood === "triste" ? "M-26 82 Q0 66 26 82" : mood === "fache" ? "M-26 76 L26 76" : "M-26 72 Q0 82 26 72"}
            fill="none" stroke="#5A1E24" strokeWidth="8" strokeLinecap="round" />
        )}
      </g>
      {/* bras : avant-bras posés sur le bureau, main droite qui accompagne la parole, ou téléphone en main */}
      <g>
        <path d="M-200 330 C-236 380 -210 372 -120 372" stroke={L.veste} strokeWidth="70" fill="none" strokeLinecap="round" />
        <ellipse cx="-104" cy="372" rx="38" ry="28" fill={L.peau} />
        {phone ? (
          <g>
            <path d="M200 330 C220 380 170 360 120 330" stroke={L.veste} strokeWidth="70" fill="none" strokeLinecap="round" />
            <g transform="translate(96 300) rotate(-12)">
              <rect x="-44" y="-80" width="88" height="160" rx="16" fill="#111418" />
              <rect x="-36" y="-70" width="72" height="140" rx="10" fill="#6EA8FF" opacity={0.85 + 0.15 * Math.sin(f / 5)} />
              <circle cx="0" cy="96" r="34" fill={L.peau} />
            </g>
          </g>
        ) : (
          <g transform={`translate(0 ${-g * 70}) rotate(${-g * 14} 200 330)`}>
            <path d="M200 330 C236 380 210 372 120 372" stroke={L.veste} strokeWidth="70" fill="none" strokeLinecap="round" />
            <ellipse cx="104" cy="372" rx="38" ry="28" fill={L.peau} />
          </g>
        )}
      </g>
    </g>
  );
};

type VoltProps = { f: number; speak: number; blink: number; mood: Mood; lookX: number };

export const Volt2D: React.FC<VoltProps> = ({ f, speak, blink, mood, lookX }) => {
  const breathe = Math.sin(f / 18) * 0.02;
  const bounce = speak * 10 * Math.abs(Math.sin(f / 3.2));
  const tilt = Math.sin(f / 31) * 2 + (mood === "surpris" ? -5 : 0) + lookX * -3;
  const eyeH = (mood === "surpris" ? 46 : mood === "content" ? 22 : mood === "triste" ? 18 : 36) * (1 - blink * 0.92);
  const ex = lookX * -8;
  const W = 250, H = 180;
  return (
    <g>
      <ellipse cx="0" cy="4" rx="150" ry="16" fill="#000" opacity="0.28" />
      {/* pattes */}
      {[-84, -30, 30, 84].map((x) => <rect key={x} x={x - 13} y={-46 + bounce * 0.3} width="26" height={46 - bounce * 0.3} rx="10" fill="#0052CC" />)}
      <g transform={`translate(0 ${-40 - bounce}) rotate(${tilt.toFixed(2)} 0 -90) scale(${1 + speak * 0.03} ${1 + breathe - speak * 0.04})`}>
        {/* oreilles */}
        {[-1, 1].map((sd) => <rect key={sd} x={sd > 0 ? W / 2 - 4 : -W / 2 - 26} y={-H + 50} width="30" height="64" rx="10" fill="#1A5CE0" />)}
        {/* corps */}
        <rect x={-W / 2} y={-H} width={W} height={H} rx="40" fill="#1F6BFF" />
        <rect x={-W / 2 + 14} y={-H + 10} width={W - 28} height="30" rx="15" fill="#4C8BFF" opacity="0.9" />
        {/* yeux */}
        {[-1, 1].map((sd) => (
          <rect key={sd} x={sd * 50 - 15 + ex} y={-H / 2 - 10 - eyeH / 2} width="30" height={Math.max(4, eyeH)} rx="10" fill="#0A0D14" />
        ))}
        {/* joues quand il est content */}
        {mood === "content" && [-1, 1].map((sd) => <ellipse key={sd} cx={sd * 82} cy={-H / 2 + 26} rx="18" ry="10" fill="#FF7A93" opacity="0.55" />)}
        {/* bouche */}
        {speak > 0.06 ? (
          <g transform={`translate(${ex * 0.5} ${-H / 2 + 42})`}>
            <rect x={-(22 + speak * 8)} y={-(5 + speak * 16)} width={2 * (22 + speak * 8)} height={10 + speak * 32} rx="12" fill="#0A0D14" />
            {speak > 0.35 && <rect x={-(12 + speak * 4)} y={speak * 6} width={2 * (12 + speak * 4)} height={6 + speak * 8} rx="6" fill="#E2566B" />}
          </g>
        ) : (
          <path d={mood === "content" ? `M-26 ${-H / 2 + 38} Q0 ${-H / 2 + 58} 26 ${-H / 2 + 38}` : `M-18 ${-H / 2 + 44} L18 ${-H / 2 + 44}`}
            stroke="#0A0D14" strokeWidth="9" fill="none" strokeLinecap="round" />
        )}
      </g>
      {/* petite étoile blanche au-dessus (la marque EvoRating) */}
      <g transform={`translate(0 ${-262 - bounce + Math.sin(f / 14) * 6}) scale(1.6)`}>
        <path d="M0 -14 L4 -4 L14 -3 L6 4 L9 14 L0 8 L-9 14 L-6 4 L-14 -3 L-4 -4 Z" fill="#fff" />
      </g>
    </g>
  );
};
