// Le TITRE D'ACCROCHE (Alexy 30/11 : « on veut le million de vues, travaille le hook ») : un énorme texte en haut de l'image,
// présent dès la 1re image du plan, comme les meilleurs créateurs. Même idée que la phrase dite, en plus court (6 à 9 mots).
//   "accroche": { "texte": "Cette photo fait | *fuir tes clients*", "top": 290 }  (top par défaut 290 : sous les sous-titres 3D, au-dessus des cartes)
// `|` force un retour à la ligne, `*mot*` = en jaune. Commun à la 3D (ui/Habillage.tsx) et à la 2D (sketch/SketchShot.tsx).
import React from "react";

export type AccrocheSpec = { texte: string; top?: number };

export const AccrocheView: React.FC<{ a: AccrocheSpec; f: number; len: number }> = ({ a, f, len }) => {
  const lignes = a.texte.split("|").map((l) => l.trim()).filter(Boolean);
  const plusLongue = Math.max(...lignes.map((l) => l.replace(/\*/g, "").length));
  const taille = Math.min(122, Math.floor(960 / Math.max(1, plusLongue * 0.6)));
  // là dès la 1re image (petit coup de zoom), s'efface sur les 6 dernières images du plan
  const punch = 1 + 0.08 * Math.max(0, 1 - f / 7);
  const sortie = Math.min(1, Math.max(0, (len - f) / 6));
  return (
    <div style={{ position: "absolute", top: a.top ?? 290, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center",
      opacity: sortie, transform: `scale(${punch})`, fontFamily: "Poppins, system-ui, sans-serif", fontWeight: 900, textTransform: "uppercase",
      letterSpacing: "-0.02em", lineHeight: 1.02, textAlign: "center" }}>
      {lignes.map((l, i) => (
        <div key={i} style={{ fontSize: taille, color: "#FFFFFF", WebkitTextStroke: `${Math.round(taille / 9)}px #0B0D12`, paintOrder: "stroke fill",
          textShadow: "0 10px 30px rgba(0,0,0,0.45)" }}>
          {l.split(/(\*[^*]+\*)/).map((m, j) =>
            /^\*[^*]+\*$/.test(m) ? <span key={j} style={{ color: "#FFD400" }}>{m.slice(1, -1)}</span> : <span key={j}>{m}</span>)}
        </div>
      ))}
    </div>
  );
};
