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
    <radialGradient id="studioFond" cx="0.5" cy="0.38" r="0.85">
      <stop offset="0" stopColor="#2F86FF" /><stop offset="0.55" stopColor="#0066FF" /><stop offset="1" stopColor="#0A3BB8" />
    </radialGradient>
    <radialGradient id="studioJaune" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#FFE680" /><stop offset="1" stopColor="#FFB800" /></radialGradient>
    <radialGradient id="studioRouge" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#FF6B6B" /><stop offset="1" stopColor="#D62839" /></radialGradient>
    <radialGradient id="studioNuit" cx="0.5" cy="0.38" r="0.85"><stop offset="0" stopColor="#1E3A8A" /><stop offset="1" stopColor="#081235" /></radialGradient>
  </defs>
);

/** le fond « studio » : couleur pleine qui respire, grands ronds et points qui flottent lentement (parallaxe) */
export const StudioFond: React.FC<{ f: number; teinte?: "bleu" | "jaune" | "rouge" | "nuit" }> = ({ f, teinte = "bleu" }) => {
  const id = { bleu: "studioFond", jaune: "studioJaune", rouge: "studioRouge", nuit: "studioNuit" }[teinte];
  const clair = teinte === "jaune" ? "rgba(255,255,255,0.35)" : "rgba(255,255,255,0.09)";
  const ronds = [[180, 360, 220, 0.2], [930, 520, 300, 0.12], [820, 1500, 260, 0.16], [140, 1260, 180, 0.24], [560, 900, 420, 0.06]];
  const points = [];
  for (let y = 0; y < 2000; y += 90) for (let x = (y / 90) % 2 ? 45 : 0; x < 1100; x += 90) points.push([x, y]);
  return (
    <g>
      <rect width="1080" height="1920" fill={`url(#${id})`} />
      <g opacity="0.55" transform={`translate(0 ${(-f * 0.6) % 90})`}>
        {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="4" fill={clair} />)}
      </g>
      {ronds.map(([x, y, r, k], i) => (
        <circle key={i} cx={x + Math.sin(f / 60 + i) * 30 * k * 4} cy={y + Math.cos(f / 70 + i * 2) * 40 * k * 4} r={r} fill={clair} />
      ))}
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
