// Le style 2D « EvoRating pop » (v2, Alexy 28/11 : « différencie-toi, viral, presque aussi fluide qu'un dessin animé ») :
// fond bleu EvoRating qui vit (formes qui flottent), personnages et objets en AUTOCOLLANTS (détourés de blanc, ombre portée),
// grands éléments d'interface (téléphone et avis Google, écran VS, liste qui se coche), tout entre avec un ressort.
import React from "react";
import { spring, useCurrentFrame, useVideoConfig } from "remotion";

export const JAUNE = "#FFD23F";
export const BLEU = "#0066FF";
export const NUIT = "#0A1B4D";

/** un ressort qui part à l'image `at` (0 -> 1, avec un léger dépassement) */
export const useRessort = () => {
  const { fps } = useVideoConfig();
  return (f: number, at: number, raide = 170, amorti = 13) => (f < at ? 0 : spring({ frame: f - at, fps, config: { stiffness: raide, damping: amorti, mass: 0.9 } }));
};

/** filtre SVG « autocollant » : contour blanc épais + ombre douce (à mettre dans un <svg>) */
export const StickerDefs: React.FC = () => (
  <defs>
    <filter id="sticker" x="-20%" y="-20%" width="140%" height="140%">
      <feMorphology in="SourceAlpha" operator="dilate" radius="9" result="d" />
      <feFlood floodColor="#FFFFFF" result="w" />
      <feComposite in="w" in2="d" operator="in" result="contour" />
      <feGaussianBlur in="d" stdDeviation="10" result="b" />
      <feOffset in="b" dy="14" result="o" />
      <feFlood floodColor="#000A33" floodOpacity="0.35" />
      <feComposite in2="o" operator="in" result="ombre" />
      <feMerge><feMergeNode in="ombre" /><feMergeNode in="contour" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <filter id="ombreDouce" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="12" /><feOffset dy="16" result="o" />
      <feFlood floodColor="#000A33" floodOpacity="0.3" /><feComposite in2="o" operator="in" result="ombre" />
      <feMerge><feMergeNode in="ombre" /><feMergeNode in="SourceGraphic" /></feMerge>
    </filter>
    <radialGradient id="studioFond" cx="0.5" cy="0.38" r="0.85">
      <stop offset="0" stopColor="#2F86FF" /><stop offset="0.55" stopColor="#0066FF" /><stop offset="1" stopColor="#0A3BB8" />
    </radialGradient>
    <radialGradient id="studioJaune" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#FFE680" /><stop offset="1" stopColor="#FFB800" /></radialGradient>
    <radialGradient id="studioRouge" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#FF6B6B" /><stop offset="1" stopColor="#D62839" /></radialGradient>
    <radialGradient id="studioNuit" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#1E3A8A" /><stop offset="1" stopColor="#081235" /></radialGradient>
  </defs>
);

// palettes du fond v2 : [haut, milieu, bas, lueur, lignes]
const PAL: Record<string, [string, string, string, string, string]> = {
  bleu: ["#0B2A8F", "#0066FF", "#071A5C", "#5FB4FF", "rgba(140,200,255,0.55)"],
  jaune: ["#B86E00", "#FFB800", "#7A3D00", "#FFF0A8", "rgba(255,240,180,0.6)"],
  rouge: ["#7A0F1E", "#E5484D", "#3D0710", "#FFB0B0", "rgba(255,190,190,0.55)"],
  nuit: ["#050B26", "#14286B", "#03061A", "#6E8BFF", "rgba(120,150,255,0.5)"],
};

/** une icône « verre » qui flotte en profondeur (étoile, éclair, téléphone, coche, G, bulle) */
const Icone: React.FC<{ kind: string; x: number; y: number; s: number; f: number; i: number; prof: number }> = ({ kind, x, y, s, f, i, prof }) => {
  const dx = Math.sin(f / (70 + i * 7) + i) * 26 * prof, dy = Math.cos(f / (60 + i * 5) + i * 2) * 34 * prof;
  const rot = Math.sin(f / (90 + i * 9) + i) * 14;
  return (
    <g transform={`translate(${(x + dx).toFixed(1)} ${(y + dy).toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${s})`} opacity={0.35 + 0.65 * prof} filter={prof < 0.5 ? "url(#flouLoin)" : undefined}>
      <rect x="-60" y="-60" width="120" height="120" rx="32" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.45)" strokeWidth="3" />
      {kind === "etoile" && <path d="M0 -34 L10 -10 L35 -8 L16 8 L22 33 L0 20 L-22 33 L-16 8 L-35 -8 L-10 -10 Z" fill="#FFD23F" />}
      {kind === "eclair" && <path d="M8 -36 L-20 6 L-2 6 L-10 36 L22 -8 L4 -8 Z" fill="#FFD23F" />}
      {kind === "tel" && <g><rect x="-20" y="-34" width="40" height="68" rx="9" fill="#fff" /><rect x="-14" y="-26" width="28" height="46" rx="4" fill="#5FD38A" /></g>}
      {kind === "coche" && <path d="M-24 2 L-6 20 L26 -16" stroke="#5FD38A" strokeWidth="13" fill="none" strokeLinecap="round" strokeLinejoin="round" />}
      {kind === "G" && <text x="0" y="22" textAnchor="middle" fontFamily="Poppins" fontWeight="900" fontSize="64" fill="#fff">G</text>}
      {kind === "bulle" && <g><rect x="-34" y="-26" width="68" height="44" rx="14" fill="#fff" /><path d="M-14 18 L-22 32 L0 18 Z" fill="#fff" /></g>}
    </g>
  );
};

/** silhouettes de fond selon la scène, en aplats clairs (profondeur, sans voler la vedette) */
const Silhouette: React.FC<{ decor: string; f: number; c: string }> = ({ decor, f, c }) => {
  const off = Math.sin(f / 120) * 12;
  if (decor === "chantier") return (
    <g transform={`translate(${off.toFixed(1)} 0)`} fill={c}>
      <rect x="60" y="760" width="16" height="560" /><rect x="60" y="760" width="520" height="16" /><rect x="540" y="776" width="4" height={120 + Math.sin(f / 20) * 10} />
      <rect x="520" y={896 + Math.sin(f / 20) * 10} width="44" height="30" />
      <rect x="640" y="980" width="320" height="340" /><rect x="660" y="1000" width="80" height="80" fill="rgba(0,0,0,0.12)" /><rect x="760" y="1000" width="80" height="80" fill="rgba(0,0,0,0.12)" />
      {[0, 1, 2, 3].map((k) => <rect key={k} x={640} y={1000 + k * 80} width="320" height="6" fill="rgba(0,0,0,0.1)" />)}
    </g>
  );
  if (decor === "maison") return (
    <g transform={`translate(${off.toFixed(1)} 0)`} fill={c}>
      <path d="M120 1320 L120 1040 L330 860 L540 1040 L540 1320 Z" /><rect x="290" y="1160" width="80" height="160" fill="rgba(0,0,0,0.12)" />
      <path d="M600 1320 L600 1100 L780 950 L960 1100 L960 1320 Z" /><rect x="720" y="1150" width="60" height="60" fill="rgba(255,230,140,0.5)" />
    </g>
  );
  // la ville par défaut : immeubles dont les fenêtres s'allument
  const b = [[20, 900, 160], [200, 760, 140], [360, 980, 120], [500, 700, 170], [690, 860, 150], [860, 760, 180]];
  return (
    <g transform={`translate(${off.toFixed(1)} 0)`}>
      {b.map(([x, y, w], i) => (
        <g key={i}>
          <rect x={x} y={y} width={w} height={1320 - y} fill={c} />
          {Array.from({ length: Math.floor((1300 - y) / 70) }, (_, r) => [0, 1, 2].map((k) => (
            <rect key={`${r}-${k}`} x={x + 18 + (k * (w - 36)) / 3} y={y + 24 + r * 70} width={(w - 60) / 3} height="34" rx="4"
              fill={(i * 7 + r * 3 + k + Math.floor(f / 45)) % 5 === 0 ? "rgba(255,226,140,0.55)" : "rgba(0,0,0,0.08)"} />
          )))}
        </g>
      ))}
    </g>
  );
};

/** le fond v2 (Alexy 28/11 : « plus détaillé, plus dynamique, plus pro ») : dégradé qui bouge, silhouettes du décor,
 *  sol en perspective lumineux qui défile, faisceaux de lumière, icônes en verre qui flottent en profondeur, poussières,
 *  vignettage. teinte = l'humeur du plan ; decor = où l'on est (ville, chantier, maison). */
export const StudioFond: React.FC<{ f: number; teinte?: "bleu" | "jaune" | "rouge" | "nuit"; decor?: string }> = ({ f, teinte = "bleu", decor = "ville" }) => {
  const [haut, milieu, bas, lueur, ligne] = PAL[teinte] ?? PAL.bleu;
  const icones: [string, number, number, number, number][] = [["etoile", 140, 300, 0.9, 1], ["eclair", 930, 420, 0.75, 0.8], ["tel", 860, 860, 0.55, 0.45], ["coche", 180, 980, 0.6, 0.5], ["G", 560, 240, 0.5, 0.35], ["bulle", 330, 620, 0.45, 0.3], ["etoile", 760, 1160, 0.5, 0.4]];
  const sol: React.ReactNode[] = [];
  for (let k = 0; k < 12; k++) {
    const t = (k + ((f * 0.04) % 1)) / 12;
    const y = 1320 + Math.pow(t, 2.2) * 620;
    sol.push(<line key={`h${k}`} x1="0" y1={y} x2="1080" y2={y} stroke={ligne} strokeWidth={1 + t * 4} opacity={t} />);
  }
  for (let k = -8; k <= 8; k++) sol.push(<line key={`v${k}`} x1={540 + k * 30} y1="1320" x2={540 + k * 260} y2="1940" stroke={ligne} strokeWidth="2" opacity="0.6" />);
  return (
    <g>
      <defs>
        <linearGradient id={`fv-${teinte}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={haut} /><stop offset="0.62" stopColor={milieu} /><stop offset="1" stopColor={bas} /></linearGradient>
        <radialGradient id={`lueur-${teinte}`} cx="0.5" cy="0.5" r="0.5"><stop offset="0" stopColor={lueur} stopOpacity="0.7" /><stop offset="1" stopColor={lueur} stopOpacity="0" /></radialGradient>
        <linearGradient id="rayon" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" stopOpacity="0.22" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <radialGradient id="vignette2" cx="0.5" cy="0.45" r="0.75"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.5" /></radialGradient>
        <filter id="flouLoin"><feGaussianBlur stdDeviation="5" /></filter>
        <filter id="flouSil"><feGaussianBlur stdDeviation="3" /></filter>
      </defs>
      <rect width="1080" height="1920" fill={`url(#fv-${teinte})`} />
      <circle cx={300 + Math.sin(f / 80) * 160} cy={520 + Math.cos(f / 95) * 120} r="520" fill={`url(#lueur-${teinte})`} />
      <circle cx={820 + Math.cos(f / 70) * 140} cy={1100 + Math.sin(f / 85) * 140} r="460" fill={`url(#lueur-${teinte})`} opacity="0.7" />
      {[0, 1, 2, 3].map((k) => (
        <path key={k} d={`M${200 + k * 230} -40 L${(120 + k * 230 + Math.sin(f / 60 + k) * 60).toFixed(1)} 1400 L${(280 + k * 230 + Math.sin(f / 60 + k) * 60).toFixed(1)} 1400 Z`} fill="url(#rayon)" opacity={0.5 + 0.5 * Math.sin(f / 40 + k * 1.7)} />
      ))}
      <g filter="url(#flouSil)" opacity="0.55"><Silhouette decor={decor} f={f} c="rgba(255,255,255,0.14)" /></g>
      <rect x="0" y="1300" width="1080" height="40" fill={lueur} opacity="0.35" filter="url(#flouLoin)" />
      <rect x="0" y="1320" width="1080" height="600" fill={bas} opacity="0.55" />
      <g>{sol}</g>
      {icones.map(([k, x, y, s, p], i) => <Icone key={i} kind={k} x={x} y={y} s={s} f={f} i={i} prof={p} />)}
      {Array.from({ length: 26 }, (_, i) => {
        const x = (i * 137 + f * (0.3 + (i % 5) * 0.1)) % 1080;
        const y = (i * 263 - f * (0.6 + (i % 3) * 0.3) + 4000) % 1920;
        return <circle key={`p${i}`} cx={x} cy={y} r={2 + (i % 4)} fill="#fff" opacity={0.25 + 0.25 * Math.sin(f / 10 + i)} />;
      })}
      <rect width="1080" height="1920" fill="url(#vignette2)" />
    </g>
  );
};

const Etoiles: React.FC<{ n: number; f: number; at: number; taille?: number }> = ({ n, f, at, taille = 46 }) => {
  const R = useRessort();
  return (
    <div style={{ display: "flex", gap: 6 }}>
      {[0, 1, 2, 3, 4].map((i) => {
        const k = R(f, at + i * 3, 260, 11);
        return <span key={i} style={{ fontSize: taille, lineHeight: 1, color: i < n ? "#FBBC04" : "#D6DAE1", transform: `scale(${k})`, display: "inline-block" }}>★</span>;
      })}
    </div>
  );
};

type AvisT = { nom: string; etoiles: number; texte: string; reponse?: string; reponse_quand?: number; tampon?: string; tampon_quand?: number; bon?: boolean };

/** un avis Google dans un grand téléphone : l'avis, puis la réponse de l'artisan qui s'écrit, puis un tampon éventuel */
export const AvisTel: React.FC<{ a: AvisT; f: number; at?: number; x?: number; y?: number; w?: number }> = ({ a, f, at = 0, x = 540, y = 640, w = 820 }) => {
  const R = useRessort();
  const k = R(f, at, 150, 14);
  const rAt = a.reponse_quand ?? at + 12;
  const nCar = a.reponse ? Math.max(0, Math.min(a.reponse.length, Math.floor((f - rAt) * 2.2))) : 0;
  const tk = a.tampon !== undefined && a.tampon_quand !== undefined ? R(f, a.tampon_quand, 320, 12) : 0;
  return (
    <div style={{ position: "absolute", left: x - w / 2, top: y - 360, width: w, transform: `translateY(${(1 - k) * 260}px) scale(${0.7 + 0.3 * k}) rotate(${(1 - k) * -6}deg)`, opacity: Math.min(1, k * 2) }}>
      <div style={{ background: "#FFFFFF", borderRadius: 48, padding: "34px 38px", border: "10px solid #111827", boxShadow: "0 30px 60px rgba(0,10,51,0.45)", fontFamily: "Poppins, sans-serif" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginBottom: 14 }}>
          <div style={{ width: 70, height: 70, borderRadius: 99, background: "#7C3AED", color: "#fff", fontWeight: 800, fontSize: 36, display: "flex", alignItems: "center", justifyContent: "center" }}>{a.nom[0]}</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 36, color: "#111827" }}>{a.nom}</div>
            <Etoiles n={a.etoiles} f={f} at={at + 6} taille={40} />
          </div>
          <div style={{ marginLeft: "auto", fontWeight: 800, fontSize: 30, color: "#4285F4" }}>Google</div>
        </div>
        <div style={{ fontSize: 36, color: "#1F2937", lineHeight: 1.3 }}>{a.texte}</div>
        {a.reponse && f >= rAt && (
          <div style={{ marginTop: 22, background: a.bon ? "#ECFDF3" : "#F3F4F6", borderLeft: `10px solid ${a.bon ? "#22C55E" : "#9CA3AF"}`, borderRadius: 18, padding: "18px 22px" }}>
            <div style={{ fontSize: 24, fontWeight: 800, color: "#6B7280", letterSpacing: 1, marginBottom: 6 }}>RÉPONSE DU PROPRIÉTAIRE</div>
            <div style={{ fontSize: 36, fontWeight: 600, color: "#111827", lineHeight: 1.3 }}>{a.reponse.slice(0, nCar)}{nCar < a.reponse.length && <span style={{ color: BLEU }}>|</span>}</div>
          </div>
        )}
      </div>
      {a.tampon && tk > 0 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: "38%", display: "flex", justifyContent: "center" }}>
          <div style={{ background: a.bon ? "#22C55E" : "#E5484D", color: "#fff", fontFamily: "Poppins, sans-serif", fontWeight: 900, fontSize: 84, padding: "4px 34px", borderRadius: 22,
            border: "8px solid #fff", boxShadow: "0 16px 40px rgba(0,0,0,0.35)", transform: `rotate(-8deg) scale(${2.2 - 1.2 * tk})`, opacity: Math.min(1, tk * 1.6), whiteSpace: "nowrap" }}>
            {a.tampon}
          </div>
        </div>
      )}
    </div>
  );
};

/** l'écran VS : deux cartes côte à côte, la mauvaise (✕) puis la bonne (✓) */
export const VS: React.FC<{ f: number; gauche: { titre: string; texte: string }; droite: { titre: string; texte: string }; droite_quand: number; deja?: boolean }> = ({ f, gauche, droite, droite_quand, deja }) => {
  const R = useRessort();
  // "deja" : l'écran VS continue du plan d'avant (pas de nouvelle entrée, la bonne réponse reste à l'écran)
  if (deja) { droite_quand = -10; f = f + 40; }
  const kg = R(f, 0, 180, 13), kd = R(f, droite_quand, 180, 13), kv = R(f, droite_quand - 4, 300, 10);
  const Carte: React.FC<{ c: { titre: string; texte: string }; bon: boolean; k: number; dx: number }> = ({ c, bon, k, dx }) => (
    <div style={{ width: 470, background: "#fff", borderRadius: 36, padding: "26px 26px 30px", border: `8px solid ${bon ? "#22C55E" : "#E5484D"}`, boxShadow: "0 24px 50px rgba(0,10,51,0.4)",
      transform: `translateX(${(1 - k) * dx}px) rotate(${bon ? 2 : -2}deg) scale(${0.8 + 0.2 * k})`, opacity: Math.min(1, k * 2), fontFamily: "Poppins, sans-serif" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 12 }}>
        <span style={{ width: 62, height: 62, borderRadius: 99, background: bon ? "#22C55E" : "#E5484D", color: "#fff", fontWeight: 900, fontSize: 40, display: "flex", alignItems: "center", justifyContent: "center" }}>{bon ? "✓" : "✕"}</span>
        <span style={{ fontWeight: 900, fontSize: 34, color: "#111827" }}>{c.titre}</span>
      </div>
      <div style={{ fontSize: 33, fontWeight: 600, color: "#1F2937", lineHeight: 1.3 }}>{c.texte}</div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: 230, display: "flex", justifyContent: "center", alignItems: "flex-start", gap: 30 }}>
      <Carte c={gauche} bon={false} k={kg} dx={-500} />
      {f >= droite_quand - 4 && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 170, display: "flex", justifyContent: "center", zIndex: 2 }}>
          <div style={{ width: 130, height: 130, borderRadius: 99, background: JAUNE, color: NUIT, fontFamily: "Poppins, sans-serif", fontWeight: 900, fontSize: 60, display: "flex", alignItems: "center", justifyContent: "center",
            border: "8px solid #fff", transform: `scale(${kv}) rotate(${(1 - kv) * 90}deg)`, boxShadow: "0 12px 30px rgba(0,0,0,0.3)" }}>VS</div>
        </div>
      )}
      <div style={{ opacity: f >= droite_quand ? 1 : 0 }}><Carte c={droite} bon k={kd} dx={500} /></div>
    </div>
  );
};

/** une liste qui se coche, ligne par ligne, sur leurs mots */
export const ListePop: React.FC<{ f: number; titre: string; lignes: { texte: string; at: number }[]; y?: number }> = ({ f, titre, lignes, y = 260 }) => {
  const R = useRessort();
  const k = R(f, 0, 160, 14);
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: y, background: "#fff", borderRadius: 40, padding: "30px 36px", boxShadow: "0 28px 60px rgba(0,10,51,0.45)",
      transform: `translateY(${(1 - k) * -200}px) scale(${0.85 + 0.15 * k})`, opacity: Math.min(1, k * 2), fontFamily: "Poppins, sans-serif" }}>
      <div style={{ fontWeight: 900, fontSize: 44, color: NUIT, marginBottom: 14 }}>{titre}</div>
      {lignes.map((l, i) => {
        const kl = R(f, l.at, 220, 12);
        if (kl <= 0) return null;
        return (
          <div key={i} style={{ display: "flex", alignItems: "center", gap: 20, padding: "12px 0", borderTop: i ? "3px solid #EEF1F6" : undefined, transform: `translateX(${(1 - kl) * -80}px)`, opacity: Math.min(1, kl * 2) }}>
            <span style={{ width: 60, height: 60, borderRadius: 16, background: "#22C55E", color: "#fff", fontSize: 40, fontWeight: 900, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${kl})` }}>✓</span>
            <span style={{ fontWeight: 800, fontSize: 42, color: "#111827" }}>{l.texte}</span>
          </div>
        );
      })}
    </div>
  );
};

/** « Commente APPEL » : le mot dans une grosse pastille jaune qui rebondit, et ce qu'on reçoit */
export const CtaPop: React.FC<{ f: number; at: number; question?: string; mot: string; sous?: string }> = ({ f, at, question, mot, sous }) => {
  const R = useRessort();
  const k1 = R(f, at, 200, 12), k2 = R(f, at + 6, 260, 9), k3 = R(f, at + 14, 180, 14);
  const bounce = f > at + 20 ? Math.abs(Math.sin((f - at) / 5)) * 10 : 0;
  return (
    <div style={{ position: "absolute", top: 240, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 20, fontFamily: "Poppins, sans-serif" }}>
      {question && <div style={{ color: "#fff", fontWeight: 900, fontSize: 64, transform: `scale(${k1})`, textShadow: "0 6px 20px rgba(0,0,0,0.35)" }}>{question}</div>}
      <div style={{ background: JAUNE, color: NUIT, fontWeight: 900, fontSize: 130, padding: "4px 50px", borderRadius: 34, border: "10px solid #fff",
        transform: `scale(${k2}) translateY(${-bounce}px) rotate(-3deg)`, boxShadow: "0 20px 50px rgba(0,0,0,0.35)" }}>« {mot} »</div>
      {sous && <div style={{ background: "#fff", color: NUIT, fontWeight: 800, fontSize: 36, padding: "10px 26px", borderRadius: 18, transform: `scale(${k3})` }}>{sous}</div>}
    </div>
  );
};
