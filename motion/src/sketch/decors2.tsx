// Décors ILLUSTRÉS du style 2D (Alexy 28/11 : « il faut des fonds détaillés suivant la situation, pas juste un fond bleu » ;
// référence : la grille de miniatures qu'il a envoyée — cuisine avec fuite, réception, salon le soir, chantier).
// 1080 x 1920, dessin plat soigné : ombres douces, détails, petites animations (plante, vapeur, écran, horloge, lumière).
// Le sol commence à y = 1640 ; les personnages se placent pieds vers y = 1880-1960.
import React from "react";

export type Decor2 = "bureau" | "chantier" | "cuisine" | "salon_nuit";

const Sol: React.FC<{ c1: string; c2: string; lames?: boolean; carreaux?: boolean }> = ({ c1, c2, lames, carreaux }) => (
  <g>
    <rect y="1640" width="1080" height="280" fill={c1} />
    <rect y="1640" width="1080" height="18" fill={c2} opacity="0.6" />
    {lames && [0, 1, 2, 3].map((k) => <line key={k} x1="0" y1={1700 + k * 60} x2="1080" y2={1700 + k * 60} stroke={c2} strokeWidth="4" opacity="0.5" />)}
    {lames && [0, 1, 2, 3, 4, 5, 6].map((k) => <line key={`v${k}`} x1={k * 170 + (k % 2) * 60} y1={1700 + (k % 4) * 60} x2={k * 170 + (k % 2) * 60} y2={1760 + (k % 4) * 60} stroke={c2} strokeWidth="4" opacity="0.5" />)}
    {carreaux && Array.from({ length: 9 }, (_, k) => <line key={k} x1={540 + (k - 4) * 70} y1="1640" x2={540 + (k - 4) * 260} y2="1920" stroke={c2} strokeWidth="4" opacity="0.5" />)}
    {carreaux && [1700, 1775, 1865].map((y) => <line key={y} x1="0" y1={y} x2="1080" y2={y} stroke={c2} strokeWidth="4" opacity="0.5" />)}
  </g>
);

const Plante: React.FC<{ x: number; y: number; f: number; s?: number }> = ({ x, y, f, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {[-50, -20, 10, 40, -70, 60].map((a, i) => (
      <ellipse key={i} cx="0" cy="-110" rx="26" ry="110" fill={i % 2 ? "#3F8F5A" : "#2E7A4A"}
        transform={`rotate(${a + Math.sin(f / 30 + i) * 3} 0 0)`} />
    ))}
    <path d="M-60 0 L60 0 L48 110 L-48 110 Z" fill="#D9744A" />
    <rect x="-66" y="-10" width="132" height="22" rx="6" fill="#C4633C" />
  </g>
);

const Fenetre: React.FC<{ x: number; y: number; w: number; h: number; f: number; nuit?: boolean }> = ({ x, y, w, h, f, nuit }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect x="-14" y="-14" width={w + 28} height={h + 28} rx="10" fill="#FFFFFF" />
    <defs>
      <linearGradient id={`ciel${nuit ? "n" : "j"}`} x1="0" y1="0" x2="0" y2="1">
        {nuit ? <><stop offset="0" stopColor="#0E1A4A" /><stop offset="1" stopColor="#2C3F86" /></> : <><stop offset="0" stopColor="#8FD0FF" /><stop offset="1" stopColor="#D8F0FF" /></>}
      </linearGradient>
      <clipPath id={`vitre${x}`}><rect width={w} height={h} /></clipPath>
    </defs>
    <g clipPath={`url(#vitre${x})`}>
      <rect width={w} height={h} fill={`url(#ciel${nuit ? "n" : "j"})`} />
      {nuit && <circle cx={w * 0.75} cy={h * 0.22} r="38" fill="#FFF4C8" />}
      {nuit && Array.from({ length: 14 }, (_, i) => <circle key={i} cx={(i * 97) % w} cy={(i * 53) % (h * 0.5)} r={2 + (i % 2)} fill="#fff" opacity={0.5 + 0.5 * Math.sin(f / 12 + i)} />)}
      {!nuit && [0, 1].map((i) => <ellipse key={i} cx={((i * 260 + f * 0.5) % (w + 200)) - 100} cy={70 + i * 90} rx="70" ry="26" fill="#FFFFFF" opacity="0.9" />)}
      {[[0, 0.55, 0.22], [0.2, 0.42, 0.18], [0.36, 0.6, 0.2], [0.55, 0.35, 0.22], [0.76, 0.5, 0.24]].map(([bx, by, bw], i) => (
        <g key={i}>
          <rect x={bx * w} y={by * h} width={bw * w} height={h} fill={nuit ? "#1B2550" : "#9DB7D6"} />
          {Array.from({ length: 6 }, (_, r) => <rect key={r} x={bx * w + 10} y={by * h + 14 + r * 34} width={bw * w - 20} height="14" fill={nuit ? ((i + r + Math.floor(f / 50)) % 3 ? "#2A3566" : "#FFD98A") : "#C3D5EA"} />)}
        </g>
      ))}
    </g>
    <rect x={w / 2 - 6} width="12" height={h} fill="#FFFFFF" />
    <rect y={h / 2 - 6} width={w} height="12" fill="#FFFFFF" />
  </g>
);

/** le bureau de Volt (réception) : mur clair, grande fenêtre sur la ville, étagère, affiche, bureau avec écran et tasse */
const Bureau: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width="1080" height="1640" fill="#E4ECF6" />
    <rect y="1240" width="1080" height="400" fill="#D3DEEC" />
    <rect y="1232" width="1080" height="14" fill="#C2D0E2" />
    <Fenetre x={70} y={330} w={400} h={640} f={f} />
    {/* étagère avec classeurs, plante, trophée */}
    <rect x="620" y="560" width="400" height="22" rx="6" fill="#B98B5E" />
    {["#2F6BFF", "#E5484D", "#FFB800", "#22C55E", "#7C3AED"].map((c, i) => <rect key={i} x={640 + i * 46} y={420} width="38" height="140" rx="6" fill={c} />)}
    <g transform="translate(930 560)"><rect x="-26" y="-50" width="52" height="50" rx="8" fill="#E8EEF5" /><path d="M0 -110 L10 -86 L36 -84 L16 -68 L22 -42 L0 -56 L-22 -42 L-16 -68 L-36 -84 L-10 -86 Z" fill="#FFD23F" /></g>
    {/* affiche EvoRating */}
    <g transform="translate(640 700)">
      <rect width="300" height="380" rx="14" fill="#FFFFFF" /><rect x="16" y="16" width="268" height="348" rx="10" fill="#0066FF" />
      <path d="M150 80 L172 136 L232 140 L186 178 L200 238 L150 206 L100 238 L114 178 L68 140 L128 136 Z" fill="#FFFFFF" />
      <text x="150" y="310" textAnchor="middle" fontFamily="Poppins" fontWeight="900" fontSize="40" fill="#FFFFFF">EvoRating</text>
    </g>
    {/* horloge */}
    <g transform="translate(560 200)"><circle r="58" fill="#FFFFFF" stroke="#2B2F3A" strokeWidth="8" />
      <line x2="0" y2="-36" stroke="#2B2F3A" strokeWidth="7" strokeLinecap="round" />
      <line x2={34 * Math.sin(f / 30)} y2={-34 * Math.cos(f / 30)} stroke="#E5484D" strokeWidth="5" strokeLinecap="round" /></g>
    {/* lampe au plafond et son cône de lumière */}
    <path d="M540 0 L540 70" stroke="#2B2F3A" strokeWidth="6" /><path d="M480 70 L600 70 L570 110 L510 110 Z" fill="#2B2F3A" />
    <path d="M510 110 L570 110 L760 1240 L320 1240 Z" fill="#FFF6D8" opacity={0.18 + 0.02 * Math.sin(f / 9)} />
    <Sol c1="#C99A6B" c2="#A97C52" lames />
    {/* bureau à droite avec écran (avis Google), clavier, tasse qui fume */}
    <g transform="translate(560 1360)">
      <rect x="0" y="0" width="520" height="34" rx="8" fill="#9B6F47" />
      <rect x="20" y="34" width="40" height="290" fill="#7E5838" /><rect x="460" y="34" width="40" height="290" fill="#7E5838" />
      <rect x="150" y="-250" width="300" height="200" rx="16" fill="#1F2430" />
      <rect x="164" y="-236" width="272" height="172" rx="8" fill="#F7FAFF" />
      {[0, 1, 2, 3, 4].map((i) => <text key={i} x={190 + i * 46} y="-176" fontSize="40" fill="#FBBC04">★</text>)}
      {[0, 1, 2].map((i) => <rect key={i} x="186" y={-150 + i * 26} width={200 - i * 50} height="12" rx="6" fill="#D5DCE8" />)}
      <rect x="285" y="-50" width="30" height="50" fill="#2B2F3A" /><rect x="240" y="-8" width="120" height="10" rx="4" fill="#2B2F3A" />
      <rect x="150" y="-16" width="70" height="12" rx="4" fill="#3A4152" opacity="0.6" />
      <g transform="translate(70 -10)"><rect x="-26" y="-56" width="52" height="56" rx="10" fill="#2F6BFF" />
        {[0, 1].map((i) => <path key={i} d={`M${-8 + i * 16} -64 q-10 -18 0 -34 q10 -16 0 -32`} stroke="#FFFFFF" strokeWidth="5" fill="none" opacity={0.5} transform={`translate(0 ${-((f * 0.7 + i * 20) % 30)})`} />)}</g>
    </g>
    <Plante x={150} y={1500} f={f} s={1.1} />
  </g>
);

/** le chantier : mur en plâtre brut, gaines apparentes, tableau électrique ouvert et détaillé, escabeau, projecteur de chantier */
const Chantier: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width="1080" height="1640" fill="#EBDCC6" />
    {/* plaques de plâtre, joints, saignées avec gaines */}
    {[0, 1, 2, 3].map((k) => <line key={k} x1={k * 300 + 60} y1="0" x2={k * 300 + 60} y2="1640" stroke="#D8C6AC" strokeWidth="6" />)}
    <path d="M0 520 L360 520 L360 980" stroke="#C9B392" strokeWidth="30" fill="none" />
    <path d="M0 520 L360 520 L360 980" stroke="#F28C28" strokeWidth="12" fill="none" />
    <path d="M1080 360 L800 360 L800 600" stroke="#C9B392" strokeWidth="30" fill="none" />
    <path d="M1080 360 L800 360 L800 600" stroke="#2F6BFF" strokeWidth="12" fill="none" />
    {/* fenêtre scotchée */}
    <g transform="translate(90 200)"><rect width="240" height="260" fill="#CFE8FF" stroke="#FFFFFF" strokeWidth="14" />
      <path d="M0 0 L240 260 M240 0 L0 260" stroke="#E9D9A8" strokeWidth="16" opacity="0.9" /></g>
    {/* tableau électrique ouvert */}
    <g transform="translate(600 640)">
      <rect width="380" height="520" rx="16" fill="#F7F8FA" stroke="#9AA6B2" strokeWidth="8" />
      {[0, 1, 2, 3].map((r) => (
        <g key={r} transform={`translate(24 ${40 + r * 118})`}>
          <rect width="332" height="84" rx="8" fill="#E3E8EE" />
          {Array.from({ length: 7 }, (_, k) => (
            <g key={k} transform={`translate(${10 + k * 46} 8)`}>
              <rect width="38" height="68" rx="5" fill="#FFFFFF" stroke="#B4BEC8" strokeWidth="3" />
              <rect x="13" y={(r * 7 + k + Math.floor(f / 40)) % 9 === 0 ? 34 : 14} width="12" height="20" rx="3" fill={k % 3 === 0 ? "#2F6BFF" : "#2B2B2B"} />
            </g>
          ))}
          <rect y="88" width="332" height="16" rx="3" fill="#FFF7C2" />
        </g>
      ))}
      <path d="M380 0 L460 50 L460 570 L380 520 Z" fill="#E4E9EE" stroke="#9AA6B2" strokeWidth="6" />
      <circle cx="180" cy="-30" r="12" fill="#22C55E" opacity={0.5 + 0.5 * Math.sin(f / 6)} />
    </g>
    {/* bobines et fils au sol */}
    <Sol c1="#BFB3A3" c2="#A89C8C" />
    <rect x="0" y="1650" width="1080" height="60" fill="#E7E2DA" opacity="0.6" />
    <g transform="translate(860 1700)"><circle r="70" fill="#E5484D" /><circle r="30" fill="#7A1E22" /></g>
    <g transform="translate(980 1740)"><circle r="54" fill="#2F6BFF" /><circle r="22" fill="#1B3D99" /></g>
    {/* escabeau */}
    <g transform="translate(120 920)">
      <path d="M0 760 L100 0 L134 0 L34 760 Z" fill="#A8B3BE" /><path d="M250 760 L150 0 L116 0 L216 760 Z" fill="#8F9AA6" />
      {[160, 340, 520, 680].map((y) => <rect key={y} x={58 - y * 0.06} y={y} width={130 + y * 0.12} height="18" rx="6" fill="#C2CBD4" />)}
    </g>
    {/* projecteur de chantier sur trépied + lumière */}
    <path d="M1000 260 L640 1640 L1080 1640 L1080 300 Z" fill="#FFF3C4" opacity={0.16 + 0.03 * Math.sin(f / 5)} />
    <g transform="translate(1010 240)"><rect x="-50" y="-40" width="100" height="80" rx="12" fill="#2B2F3A" /><rect x="-40" y="-30" width="80" height="60" rx="8" fill="#FFF3C4" /></g>
    {/* poussière */}
    {Array.from({ length: 18 }, (_, i) => <circle key={i} cx={(i * 151 + f * 0.4) % 1080} cy={(i * 97 + f * 0.2) % 1600} r="3" fill="#FFFFFF" opacity="0.35" />)}
  </g>
);

/** la cuisine de la cliente : carrelage métro, placards bleus, évier, frigo, fenêtre et plante, casseroles suspendues */
const Cuisine: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width="1080" height="1640" fill="#F3EEE6" />
    {/* carrelage métro */}
    {Array.from({ length: 12 }, (_, r) => Array.from({ length: 9 }, (_, k) => (
      <rect key={`${r}-${k}`} x={k * 130 - (r % 2) * 65} y={760 + r * 46} width="124" height="40" rx="4" fill="#FFFFFF" stroke="#E2DED6" strokeWidth="3" />
    )))}
    {/* placards hauts */}
    {[0, 1, 2].map((i) => <g key={i} transform={`translate(${560 + i * 170} 220)`}><rect width="160" height="400" rx="10" fill="#4C7BD9" /><rect x="14" y="14" width="132" height="372" rx="6" fill="#5A88E3" /><rect x="120" y="180" width="10" height="50" rx="4" fill="#E8EEF5" /></g>)}
    <Fenetre x={110} y={280} w={340} h={380} f={f} />
    <Plante x={300} y={700} f={f} s={0.55} />
    {/* casseroles suspendues */}
    <rect x="80" y="160" width="420" height="10" rx="4" fill="#8A8F99" />
    {[140, 260, 400].map((x, i) => <g key={x} transform={`translate(${x} 170) rotate(${Math.sin(f / 25 + i) * 2})`}><line y2="40" stroke="#8A8F99" strokeWidth="4" /><circle cy="80" r={36 - i * 4} fill="#C0C6D0" /><circle cy="80" r={26 - i * 4} fill="#A9B0BC" /></g>)}
    {/* plan de travail, évier, placards bas */}
    <rect x="0" y="1300" width="1080" height="40" fill="#D9CBB4" />
    <rect x="0" y="1340" width="1080" height="300" fill="#4C7BD9" />
    {[0, 1, 2, 3, 4].map((i) => <g key={i}><rect x={20 + i * 214} y="1360" width="196" height="262" rx="8" fill="#5A88E3" /><rect x={180 + i * 214 - 60} y="1380" width="50" height="10" rx="4" fill="#E8EEF5" /></g>)}
    <rect x="160" y="1290" width="260" height="20" rx="6" fill="#B8BEC8" />
    <path d="M290 1290 L290 1170 Q290 1130 330 1130 L360 1130" stroke="#B8BEC8" strokeWidth="18" fill="none" strokeLinecap="round" />
    {/* frigo */}
    <g transform="translate(860 700)"><rect width="200" height="640" rx="20" fill="#F7F9FC" stroke="#DDE3EA" strokeWidth="6" /><line x1="0" y1="230" x2="200" y2="230" stroke="#DDE3EA" strokeWidth="6" /><rect x="20" y="120" width="12" height="80" rx="5" fill="#B8BEC8" /><rect x="20" y="270" width="12" height="100" rx="5" fill="#B8BEC8" /></g>
    <Sol c1="#E6D7C3" c2="#CDBBA3" carreaux />
  </g>
);

/** le salon le soir : mur bleu nuit, fenêtre avec lune, lampe chaude, canapé, cadres, tapis */
const SalonNuit: React.FC<{ f: number }> = ({ f }) => (
  <g>
    <rect width="1080" height="1640" fill="#2A3A6E" />
    <rect y="1180" width="1080" height="460" fill="#24335F" />
    <Fenetre x={600} y={300} w={380} h={520} f={f} nuit />
    {/* cadres */}
    <g transform="translate(110 420)"><rect width="200" height="150" rx="8" fill="#F3E9D2" /><rect x="14" y="14" width="172" height="122" rx="4" fill="#8FB8A8" /></g>
    <g transform="translate(340 380)"><rect width="140" height="190" rx="8" fill="#F3E9D2" /><rect x="14" y="14" width="112" height="162" rx="4" fill="#E9A37A" /></g>
    {/* lampe et halo chaud */}
    <circle cx="170" cy="980" r="320" fill="#FFC66E" opacity={0.18 + 0.02 * Math.sin(f / 7)} />
    <rect x="164" y="1000" width="12" height="640" fill="#5B4636" />
    <path d="M100 1000 L240 1000 L210 900 L130 900 Z" fill="#FFD98A" />
    {/* canapé */}
    <g transform="translate(330 1260)"><rect width="700" height="240" rx="50" fill="#C9483A" /><rect x="-20" y="120" width="740" height="200" rx="50" fill="#B23B2F" /><rect x="40" y="70" width="180" height="120" rx="30" fill="#E07A5F" /></g>
    <Sol c1="#3B2F4A" c2="#2E2440" lames />
    <ellipse cx="640" cy="1790" rx="440" ry="80" fill="#5C4B7A" opacity="0.8" />
  </g>
);

export const DECORS2: Record<Decor2, React.FC<{ f: number }>> = { bureau: Bureau, chantier: Chantier, cuisine: Cuisine, salon_nuit: SalonNuit };
