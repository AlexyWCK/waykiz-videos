// Le style 2D « saynète » (vidéos modèles d'Alexy du 27/11, façon dessin plat très propre) : personnages EN PIED, têtes
// rondes, couleurs franches, pas de contour. Origine = entre les pieds (y = 0), le personnage monte vers le haut (y < 0).
// Hauteur d'un personnage debout : ~880 px (dans le décor de 1080 x 1920).
import React from "react";
import type { Mood } from "../three/Shot";

export type Tenue = {
  peau: string; cheveux: string; coupe: "court" | "boucles" | "long" | "chignon";
  haut: string; bas: string; chaussures: string;
  manteau?: string; tablier?: string; ecusson?: boolean; casque_micro?: boolean; barbe?: boolean; noeud?: string;
};

/** les personnages du style 2D (reel.json > cast[].who) */
export const TENUES: Record<string, Tenue> = {
  // l'électricien : pull marine, pantalon de travail, écusson à éclair, testeur dans la poche (comme le Marc 3D)
  artisan: { peau: "#C98B62", cheveux: "#2A1C14", coupe: "boucles", haut: "#1F2B5C", bas: "#2B3A6E", chaussures: "#E8B21A", ecusson: true },
  // la cliente : manteau rouge, cheveux longs
  cliente: { peau: "#F0C3A0", cheveux: "#3A2418", coupe: "long", haut: "#C9483A", bas: "#2E3550", chaussures: "#3A2A22", manteau: "#C9483A" },
  // le client : chemise verte, cheveux gris
  client: { peau: "#E2AE8A", cheveux: "#8E8E8E", coupe: "court", haut: "#3E7A5E", bas: "#2D3340", chaussures: "#2A2A2A", barbe: true },
};

const shade = (hex: string, k: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`;
};

export type PersoProps = {
  t: Tenue; f: number; speak: number; talk: number; blink: number; mood: Mood; pose?: string;
  regarde?: number; // -1 (vers la gauche) .. 1 (vers la droite)
  nod?: number; shake?: number; hop?: number; sueur?: boolean;
};

// bras : rotation de l'épaule puis du coude, en degrés (sens des aiguilles d'une montre ; 0 = le long du corps).
// g = le bras à gauche de l'écran, d = celui de droite (celui qui tient le téléphone).
const POSES: Record<string, { g: [number, number]; d: [number, number] }> = {
  debout: { g: [8, 4], d: [-8, -4] },
  telephone: { g: [8, 4], d: [-120, -95] },
  occupe: { g: [35, -70], d: [-105, -15] },
  explique: { g: [8, 4], d: [-65, -35] },
  tete: { g: [8, 4], d: [-150, -70] },
  bras_croises: { g: [8, 4], d: [-8, -4] },
  pouce: { g: [8, 4], d: [-40, -100] },
};

export const Perso: React.FC<PersoProps> = ({ t, f, speak, talk, blink, mood, pose = "debout", regarde = 0, nod = 0, shake = 0, hop = 0, sueur }) => {
  const P = POSES[pose] ?? POSES.debout;
  const breathe = Math.sin(f / 20) * 4;
  const geste = talk * Math.sin(f / 7) * 10;
  const headRot = shake * Math.sin(f / 2) * 0.8 + Math.sin(f / 13) * 1.5 * talk + regarde * 4 + (pose === "telephone" ? 7 : 0);
  const headY = -770 + nod * Math.sin(f / 2.2) * 0.8 + breathe * 0.5;
  const eyeOpen = Math.max(0.08, 1 - blink);
  const brow = mood === "fache" ? [10, -6] : mood === "triste" ? [-10, 2] : mood === "surpris" ? [0, -14] : mood === "content" ? [-3, -6] : [0, 0];
  const ex = regarde * 9;
  const haut = t.manteau ?? t.haut;
  const Bras: React.FC<{ s: 1 | -1; a: [number, number] }> = ({ s, a }) => (
    <g transform={`translate(${s * 112} -585) rotate(${a[0] + (s === 1 ? geste * 0.4 : 0)})`}>
      <rect x="-30" y="-10" width="60" height="170" rx="30" fill={shade(haut, 0.92)} />
      <g transform={`translate(0 150) rotate(${a[1]})`}>
        <rect x="-27" y="-10" width="54" height="150" rx="27" fill={shade(haut, 0.92)} />
        <circle cx="0" cy="150" r="30" fill={t.peau} />
        {pose === "telephone" && s === 1 && (
          <g transform="translate(0 150) rotate(-20)">
            <rect x="-22" y="-44" width="44" height="84" rx="10" fill="#1C2230" />
            <rect x="-16" y="-36" width="32" height="62" rx="6" fill="#5FD38A" opacity={0.9} />
          </g>
        )}
        {pose === "occupe" && s === 1 && <rect x="-8" y="150" width="16" height="90" rx="6" fill="#F5C518" />}
      </g>
    </g>
  );
  return (
    <g transform={`translate(0 ${-hop})`}>
      <ellipse cx="0" cy="6" rx="170" ry="22" fill="#000" opacity="0.14" />
      {/* jambes et chaussures */}
      {[-1, 1].map((s) => (
        <g key={s}>
          <rect x={s * 52 - 38} y="-340" width="76" height="320" rx="30" fill={t.bas} />
          <ellipse cx={s * 60} cy="-14" rx="58" ry="26" fill={t.chaussures} />
        </g>
      ))}
      {/* buste */}
      <g transform={`translate(0 ${breathe * 0.3})`}>
        <path d="M-150 -300 C-158 -480 -140 -600 -60 -625 L60 -625 C140 -600 158 -480 150 -300 Z" fill={haut} />
        {t.manteau && <path d="M0 -620 L0 -300" stroke={shade(haut, 0.75)} strokeWidth="6" />}
        {t.manteau && [-1, 1].map((s) => <circle key={s} cx={s * 22} cy={-500 + (s + 1) * 60} r="9" fill={shade(haut, 0.7)} />)}
        {t.manteau && <path d="M-60 -625 L0 -560 L60 -625" fill={shade(haut, 0.85)} />}
        {t.tablier && <path d="M-110 -560 L110 -560 L130 -290 L-130 -290 Z" fill={t.tablier} />}
        {t.ecusson && (
          <g transform="translate(-72 -520)">
            <circle r="34" fill="#F5C518" />
            <circle r="28" fill="#141A3C" />
            <path d="M6 -20 L-12 3 L-1 3 L-7 21 L13 -4 L2 -4 Z" fill="#F5C518" />
          </g>
        )}
        {t.ecusson && (
          <g transform="translate(64 -540) rotate(8)">
            <rect x="-26" y="-6" width="52" height="46" rx="6" fill={shade(haut, 0.78)} />
            <rect x="-6" y="-58" width="12" height="62" rx="5" fill="#F5C518" />
            <rect x="-6" y="-66" width="12" height="14" rx="4" fill="#D62828" />
          </g>
        )}
      </g>
      {/* bras (gauche derrière, droit devant) */}
      <Bras s={-1} a={P.g} />
      {/* cou */}
      <rect x="-36" y="-660" width="72" height="60" rx="20" fill={shade(t.peau, 0.88)} />
      {/* tête */}
      <g transform={`translate(0 ${headY}) rotate(${headRot})`}>
        {(t.coupe === "long" || t.coupe === "chignon") && <path d="M-150 -20 C-160 -150 -90 -200 0 -200 C90 -200 160 -150 150 -20 L160 180 L-160 180 Z" fill={t.cheveux} />}
        <ellipse cx="0" cy="0" rx="138" ry="148" fill={t.peau} />
        {[-1, 1].map((s) => <ellipse key={s} cx={s * 134} cy="16" rx="22" ry="30" fill={shade(t.peau, 0.92)} />)}
        {/* cheveux */}
        {t.coupe === "boucles" && (
          <g fill={t.cheveux}>
            {[-110, -70, -30, 10, 50, 90, 120].map((x, i) => <circle key={x} cx={x} cy={-118 + (i % 2) * 14 - Math.abs(x) * 0.15} r="46" />)}
            <circle cx="-128" cy="-50" r="34" /><circle cx="128" cy="-50" r="34" />
          </g>
        )}
        {t.coupe === "court" && <path d="M-140 -30 C-150 -150 -60 -170 0 -170 C70 -170 150 -150 140 -30 C110 -90 60 -110 0 -112 C-60 -110 -110 -90 -140 -30 Z" fill={t.cheveux} />}
        {(t.coupe === "long" || t.coupe === "chignon") && <path d="M-142 -6 C-150 -130 -80 -172 0 -172 C80 -172 150 -130 142 -6 C120 -70 70 -96 20 -92 C40 -70 30 -60 10 -56 C-10 -88 -60 -96 -142 -6 Z" fill={t.cheveux} />}
        {t.coupe === "chignon" && <circle cx="0" cy="-185" r="48" fill={t.cheveux} />}
        {t.noeud && <path d="M70 -150 l40 -26 l0 52 Z M70 -150 l-40 -26 l0 52 Z" fill={t.noeud} />}
        {t.barbe && <path d="M-118 30 C-110 130 -50 150 0 150 C50 150 110 130 118 30 C90 90 40 100 0 100 C-40 100 -90 90 -118 30 Z" fill={shade(t.cheveux, 0.9)} />}
        {/* sourcils, yeux */}
        {[-1, 1].map((s) => (
          <g key={s}>
            <rect x={s * 52 - 22 + ex} y={-58 + brow[1] + s * 0} width="44" height="11" rx="5" fill={shade(t.cheveux, 0.7)} transform={`rotate(${s * brow[0]} ${s * 52} -52)`} />
            <ellipse cx={s * 52 + ex} cy="-6" rx="17" ry={22 * eyeOpen * (mood === "surpris" ? 1.2 : 1)} fill="#151515" />
            {eyeOpen > 0.5 && <circle cx={s * 52 + ex + 6} cy="-14" r="6" fill="#fff" />}
          </g>
        ))}
        {/* joues */}
        {[-1, 1].map((s) => <ellipse key={s} cx={s * 82} cy="44" rx="22" ry="12" fill="#FF8A8A" opacity="0.45" />)}
        {/* bouche */}
        {speak > 0.06 ? (
          <ellipse cx={ex * 0.6} cy="78" rx={20 + speak * 8} ry={8 + speak * 22} fill="#5A1E22" />
        ) : mood === "content" ? (
          <path d={`M${-26 + ex * 0.6} 70 Q${ex * 0.6} 96 ${26 + ex * 0.6} 70`} stroke="#5A1E22" strokeWidth="8" fill="none" strokeLinecap="round" />
        ) : mood === "triste" || mood === "fache" ? (
          <path d={`M${-22 + ex * 0.6} 88 Q${ex * 0.6} 72 ${22 + ex * 0.6} 88`} stroke="#5A1E22" strokeWidth="8" fill="none" strokeLinecap="round" />
        ) : mood === "surpris" ? (
          <ellipse cx={ex * 0.6} cy="82" rx="16" ry="20" fill="#5A1E22" />
        ) : (
          <rect x={-20 + ex * 0.6} y="74" width="40" height="8" rx="4" fill="#5A1E22" />
        )}
        {sueur && [0, 1].map((i) => (
          <path key={i} d="M0 -14 C8 0 10 8 0 14 C-10 8 -8 0 0 -14 Z" fill="#7FC8FF" transform={`translate(${120 + i * 26} ${-80 + ((f * 2 + i * 20) % 60)})`} opacity={0.9} />
        ))}
      </g>
      <Bras s={1} a={P.d} />
    </g>
  );
};

/** Volt en 2D au comptoir (bloc bleu, yeux rectangulaires, étoile), avec un casque micro de standardiste. Origine = bas du corps. */
export const Volt2DComptoir: React.FC<{ f: number; speak: number; blink: number; mood: Mood; regarde?: number; pattes?: boolean; casque?: boolean }> = ({ f, speak, blink, mood, regarde = 0, pattes = false, casque = true }) => {
  const bounce = speak * 8 * Math.abs(Math.sin(f / 3.2));
  const tilt = Math.sin(f / 31) * 2 + (mood === "surpris" ? -5 : 0) + regarde * -3;
  const eyeH = (mood === "surpris" ? 62 : mood === "content" ? 26 : 50) * Math.max(0.08, 1 - blink);
  const ex = regarde * 10;
  const W = 360, H = 270;
  return (
    <g>
    {pattes && <ellipse cx="0" cy="8" rx="190" ry="22" fill="#000A33" opacity="0.25" />}
    {pattes && [-120, -45, 45, 120].map((x, i) => <rect key={x} x={x - 20} y={-70 + bounce * 0.4} width="40" height={72 - bounce * 0.4} rx="16" fill="#0052CC" transform={`rotate(${(Math.sin(f / 6 + i) * speak * 6).toFixed(2)} ${x} 0)`} />)}
    <g transform={`translate(0 ${(pattes ? -60 : 0) - bounce}) rotate(${tilt} 0 -130)`}>
      {/* oreilles + casque */}
      {[-1, 1].map((s) => <rect key={s} x={s > 0 ? W / 2 - 6 : -W / 2 - 34} y={-H + 80} width="40" height="90" rx="14" fill="#1A5CE0" />)}
      <rect x={-W / 2} y={-H} width={W} height={H} rx="56" fill="#1F6BFF" />
      <rect x={-W / 2 + 20} y={-H + 14} width={W - 40} height="40" rx="20" fill="#4C8BFF" opacity="0.9" />
      {casque && <path d={`M${-W / 2 - 8} ${-H + 120} C${-W / 2 - 10} ${-H - 70} ${W / 2 + 10} ${-H - 70} ${W / 2 + 8} ${-H + 120}`} stroke="#151A28" strokeWidth="22" fill="none" />}
      {casque && [-1, 1].map((s) => <rect key={`e${s}`} x={s > 0 ? W / 2 - 4 : -W / 2 - 50} y={-H + 86} width="54" height="96" rx="20" fill="#151A28" />)}
      {casque && <path d={`M${-W / 2 - 20} ${-H + 160} Q${-W / 2 + 40} ${-H + 250} ${-40} ${-H + 205}`} stroke="#151A28" strokeWidth="12" fill="none" strokeLinecap="round" />}
      {casque && <circle cx="-40" cy={-H + 205} r="14" fill="#151A28" />}
      {/* yeux */}
      {[-1, 1].map((s) => <rect key={s} x={s * 72 - 21 + ex} y={-H / 2 - 20 - eyeH / 2} width="42" height={Math.max(6, eyeH)} rx="14" fill="#0A0D14" />)}
      {mood === "content" && [-1, 1].map((s) => <ellipse key={`j${s}`} cx={s * 116} cy={-H / 2 + 34} rx="24" ry="13" fill="#FF7A93" opacity="0.55" />)}
      {speak > 0.06 ? (
        <rect x={-(30 + speak * 10)} y={-H / 2 + 40 - speak * 18} width={2 * (30 + speak * 10)} height={14 + speak * 40} rx="16" fill="#0A0D14" />
      ) : (
        <path d={mood === "content" ? `M-34 ${-H / 2 + 46} Q0 ${-H / 2 + 74} 34 ${-H / 2 + 46}` : `M-24 ${-H / 2 + 56} L24 ${-H / 2 + 56}`} stroke="#0A0D14" strokeWidth="12" fill="none" strokeLinecap="round" />
      )}
      {/* l'étoile EvoRating au-dessus */}
      <g transform={`translate(0 ${-H - 80 + Math.sin(f / 14) * 6}) scale(2)`}>
        <path d="M0 -14 L4 -4 L14 -3 L6 4 L9 14 L0 8 L-9 14 L-6 4 L-14 -3 L-4 -4 Z" fill="#fff" />
      </g>
      {/* badge prénom sur le corps */}
      <rect x="70" y={-70} width="80" height="34" rx="8" fill="#fff" />
      <text x="110" y={-47} textAnchor="middle" fontSize="18" fontWeight="800" fill="#1F6BFF" fontFamily="Poppins">VOLT</text>
    </g>
    </g>
  );
};
