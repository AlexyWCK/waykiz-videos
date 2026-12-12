// Le TITRE D'ACCROCHE (Alexy 30/11 : « on veut le million de vues, travaille le hook ») : un énorme texte en haut de l'image,
// présent dès la 1re image du plan, comme les meilleurs créateurs. Même idée que la phrase dite, en plus court (6 à 9 mots).
//   "accroche": { "texte": "Cette photo fait | *fuir tes clients*", "top": 260 }
// `|` force un retour à la ligne, `*mot*` = en jaune. Commun à la 3D (ui/Habillage.tsx) et à la 2D (sketch/SketchShot.tsx).
// Alexy 12/12 : le titre ET les sous-titres en même temps au début, « ça fait un truc bizarre ». Désormais, pendant le plan
// du titre, il est SEUL à l'écran (Caption.tsx ne montre rien) ; il est coupé en lignes courtes (13 signes) pour être énorme,
// sur un voile sombre qui le détache du décor.
import React from "react";

export type AccrocheSpec = { texte: string; top?: number };

type Mot = { m: string; jaune: boolean };

/** les mots du titre (avec leur couleur), coupés en lignes courtes ; `|` reste un retour à la ligne voulu */
export function lignesAccroche(texte: string, max = 13): Mot[][] {
  const lignes: Mot[][] = [];
  let jaune = false;
  for (const bloc of texte.split("|")) {
    const mots: Mot[] = [];
    for (const brut of bloc.trim().split(/\s+/).filter(Boolean)) {
      const n = (brut.match(/\*/g) ?? []).length; // une étoile ouvre ou ferme le jaune, deux = un mot jaune
      mots.push({ m: brut.replace(/\*/g, ""), jaune: jaune || n > 0 });
      if (n % 2) jaune = !jaune;
    }
    let cur: Mot[] = [];
    for (const w of mots) {
      const len = [...cur, w].map((x) => x.m).join(" ").length;
      if (cur.length && len > max) { lignes.push(cur); cur = []; }
      cur.push(w);
    }
    if (cur.length) lignes.push(cur);
  }
  return lignes;
}

export const AccrocheView: React.FC<{ a: AccrocheSpec; f: number; len: number }> = ({ a, f, len }) => {
  let lignes = lignesAccroche(a.texte);
  if (lignes.length > 4) lignes = lignesAccroche(a.texte, 18);
  const plusLongue = Math.max(...lignes.map((l) => l.map((x) => x.m).join(" ").length));
  const taille = Math.min(150, Math.floor(980 / Math.max(1, plusLongue * 0.66)));
  // là dès la 1re image (petit coup de zoom), s'efface sur les 6 dernières images du plan
  const punch = 1 + 0.08 * Math.max(0, 1 - f / 7);
  const sortie = Math.min(1, Math.max(0, (len - f) / 6));
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: (a.top ?? 260) + lignes.length * taille * 1.05 + 260, opacity: sortie,
        background: "linear-gradient(180deg, rgba(0,0,0,0.62) 0%, rgba(0,0,0,0.45) 60%, transparent 100%)" }} />
      <div style={{ position: "absolute", top: a.top ?? 260, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center",
        opacity: sortie, transform: `scale(${punch})`, fontFamily: "Poppins, system-ui, sans-serif", fontWeight: 900, textTransform: "uppercase",
        letterSpacing: "-0.02em", lineHeight: 1.0, textAlign: "center" }}>
        {lignes.map((l, i) => (
          <div key={i} style={{ fontSize: taille, color: "#FFFFFF", WebkitTextStroke: `${Math.round(taille / 10)}px #0B0D12`, paintOrder: "stroke fill",
            textShadow: "0 10px 30px rgba(0,0,0,0.5)", whiteSpace: "nowrap" }}>
            {l.map((w, j) => <span key={j} style={{ color: w.jaune ? "#FFD400" : "#FFFFFF" }}>{(j ? " " : "") + w.m}</span>)}
          </div>
        ))}
      </div>
    </>
  );
};
