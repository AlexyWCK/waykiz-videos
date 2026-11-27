// Décors du style 2D « saynète » (1080 x 1920), couleurs claires et franches comme les vidéos modèles d'Alexy.
// Deux couches : "fond" (derrière les personnages) et "devant" (le comptoir qui cache le bas de Volt).
// SK_PLACES : où se tient chaque personnage par défaut (x = centre, y = sol sous ses pieds ; pour Volt, le haut du comptoir).
import React from "react";

export type SkSetId = "sk_maison" | "sk_chantier" | "sk_comptoir";
type P = { f: number; layer: "fond" | "devant"; nuit?: boolean; enseigne?: string };

export const SK_PLACES: Record<SkSetId, { sol: number; x: number; volt?: { x: number; y: number } }> = {
  sk_maison: { sol: 1620, x: 560 },
  sk_chantier: { sol: 1640, x: 420 },
  sk_comptoir: { sol: 1700, x: 540, volt: { x: 540, y: 1330 } },
};

/** le salon de la cliente : mur beige, fenêtre, lampe, canapé ; "nuit" = la panne de courant (tout s'éteint) */
const Maison: React.FC<P> = ({ f, layer, nuit }) => {
  if (layer === "devant") return nuit ? <rect width="1080" height="1920" fill="#0B1030" opacity="0.38" /> : null;
  return (
    <g>
      <rect width="1080" height="1920" fill="#EFE2CF" />
      <rect y="1560" width="1080" height="360" fill="#C9A27A" />
      <rect y="1548" width="1080" height="18" fill="#B08A64" />
      {/* frise bleue */}
      <rect y="560" width="1080" height="26" fill="#2F6BFF" opacity="0.85" />
      {/* fenêtre */}
      <rect x="640" y="700" width="330" height="430" rx="18" fill="#FFFFFF" />
      <rect x="658" y="718" width="294" height="394" rx="10" fill={nuit ? "#20285A" : "#BFE3FF"} />
      <rect x="800" y="718" width="10" height="394" fill="#FFFFFF" />
      <rect x="658" y="910" width="294" height="10" fill="#FFFFFF" />
      {/* cadre au mur, horloge */}
      <rect x="120" y="760" width="200" height="150" rx="10" fill="#FFFFFF" />
      <rect x="134" y="774" width="172" height="122" rx="6" fill="#9CC79A" />
      <circle cx="420" cy="420" r="70" fill="#FFFFFF" stroke="#2B2B2B" strokeWidth="8" />
      <line x1="420" y1="420" x2="420" y2="370" stroke="#2B2B2B" strokeWidth="8" strokeLinecap="round" />
      <line x1="420" y1="420" x2={420 + 40 * Math.cos(f / 40)} y2={420 + 40 * Math.sin(f / 40)} stroke="#2B2B2B" strokeWidth="6" strokeLinecap="round" />
      {/* lampe sur pied (éteinte la nuit) */}
      <rect x="128" y="1080" width="12" height="480" fill="#6B5B4B" />
      <path d="M70 1080 L198 1080 L170 990 L98 990 Z" fill={nuit ? "#8A8070" : "#FFD98A"} />
      {!nuit && <ellipse cx="134" cy="1120" rx="120" ry="40" fill="#FFE7A8" opacity="0.35" />}
      {/* canapé */}
      <rect x="640" y="1300" width="400" height="200" rx="40" fill="#5C7CBF" />
      <rect x="620" y="1380" width="440" height="140" rx="40" fill="#4C6BAA" />
      <rect x="650" y="1520" width="24" height="40" fill="#3A2A22" /><rect x="1006" y="1520" width="24" height="40" fill="#3A2A22" />
    </g>
  );
};

/** le chantier : mur de carrelage clair, tableau électrique ouvert, escabeau, gaine qui pend */
const Chantier: React.FC<P> = ({ f, layer }) => {
  if (layer === "devant") return null;
  const tiles = [];
  for (let y = 0; y < 1600; y += 80) for (let x = 0; x < 1080; x += 80) tiles.push(<rect key={`${x}-${y}`} x={x + 2} y={y + 2} width="76" height="76" fill="#E4EEF8" />);
  return (
    <g>
      <rect width="1080" height="1920" fill="#CBD9E8" />
      {tiles}
      <rect y="1580" width="1080" height="340" fill="#D7DCE2" />
      <rect y="1570" width="1080" height="16" fill="#B8C0CA" />
      <rect y="300" width="1080" height="30" fill="#2F6BFF" opacity="0.85" />
      {/* tableau électrique ouvert */}
      <g transform="translate(640 660)">
        <rect width="340" height="470" rx="14" fill="#F4F6F8" stroke="#9AA6B2" strokeWidth="8" />
        {[0, 1, 2, 3].map((r) => (
          <g key={r} transform={`translate(26 ${36 + r * 104})`}>
            <rect width="288" height="70" rx="6" fill="#DDE3E9" />
            {[0, 1, 2, 3, 4, 5].map((k) => <rect key={k} x={10 + k * 46} y="10" width="34" height="50" rx="4" fill="#FFFFFF" stroke="#B4BEC8" strokeWidth="3" />)}
            {[0, 1, 2, 3, 4, 5].map((k) => <rect key={`t${k}`} x={21 + k * 46} y={(r + k + Math.floor(f / 60)) % 5 === 0 ? 34 : 18} width="12" height="18" rx="3" fill="#2B2B2B" />)}
          </g>
        ))}
        {/* porte ouverte */}
        <path d="M340 0 L420 40 L420 510 L340 470 Z" fill="#E2E7EC" stroke="#9AA6B2" strokeWidth="6" />
      </g>
      {/* gaines qui pendent */}
      <path d="M700 1130 C700 1250 760 1260 760 1380" stroke="#2F6BFF" strokeWidth="14" fill="none" strokeLinecap="round" />
      <path d="M760 1130 C760 1230 830 1250 840 1360" stroke="#D62828" strokeWidth="14" fill="none" strokeLinecap="round" />
      {/* escabeau */}
      <g transform="translate(140 900)">
        <path d="M0 680 L90 0 L120 0 L30 680 Z" fill="#A8B3BE" />
        <path d="M230 680 L140 0 L110 0 L200 680 Z" fill="#8F9AA6" />
        {[140, 300, 460, 600].map((y) => <rect key={y} x={60 - y * 0.06} y={y} width={110 + y * 0.12} height="16" rx="6" fill="#C2CBD4" />)}
      </g>
      {/* caisse à outils */}
      <g transform="translate(470 1500)">
        <rect width="190" height="90" rx="10" fill="#D62828" />
        <rect x="60" y="-26" width="70" height="30" rx="12" fill="none" stroke="#8F1D1D" strokeWidth="10" />
      </g>
    </g>
  );
};

/** le comptoir de Volt : mur clair, frise bleue, cadres, comptoir blanc avec l'enseigne de l'artisan, téléphone posé */
const Comptoir: React.FC<P> = ({ f, layer, enseigne = "ÉLECTRICITÉ MARC" }) => {
  if (layer === "devant") {
    return (
      <g>
        <rect x="120" y="1330" width="840" height="40" rx="8" fill="#C9A27A" />
        <rect x="150" y="1366" width="780" height="420" fill="#F7F7F4" />
        <rect x="150" y="1420" width="780" height="20" fill="#2F6BFF" />
        <rect x="330" y="1630" width="420" height="96" rx="10" fill="#FFFFFF" stroke="#E2E2DC" strokeWidth="6" />
        <text x="540" y="1698" textAnchor="middle" fontFamily="Oswald, Poppins, sans-serif" fontWeight="700" fontSize="56" fill="#1D1D1F" letterSpacing="2">{enseigne}</text>
        {/* téléphone posé sur le comptoir */}
        <g transform="translate(250 1250)">
          <rect x="-28" y="0" width="56" height="96" rx="12" fill="#1C2230" />
          <rect x="-21" y="9" width="42" height="72" rx="7" fill={Math.floor(f / 8) % 2 ? "#5FD38A" : "#4BC07A"} />
        </g>
      </g>
    );
  }
  return (
    <g>
      <rect width="1080" height="1920" fill="#F1E7D8" />
      <rect y="420" width="1080" height="30" fill="#2F6BFF" opacity="0.85" />
      <rect y="1700" width="1080" height="220" fill="#D9C3A4" />
      {/* cadres au mur */}
      <g transform="translate(860 600)">
        <rect width="150" height="200" rx="10" fill="#FFFFFF" /><rect x="14" y="14" width="122" height="172" rx="6" fill="#F4D9A8" />
        <path d="M75 50 L50 110 L70 110 L60 160 L100 90 L78 90 Z" fill="#F5C518" />
      </g>
      <g transform="translate(70 640)">
        <rect width="170" height="130" rx="10" fill="#FFFFFF" /><rect x="14" y="14" width="142" height="102" rx="6" fill="#BFD7F2" />
      </g>
    </g>
  );
};

export const SK_SETS: Record<SkSetId, React.FC<P>> = { sk_maison: Maison, sk_chantier: Chantier, sk_comptoir: Comptoir };
