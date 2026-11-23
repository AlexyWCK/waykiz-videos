// L'habillage fixe qui rend le film compréhensible en 2 secondes, même sans le son :
// - le BANDEAU en haut : le sujet du film en 2 lignes ("TOUS LES JOURS" / "LA MÊME GALÈRE"), qui change au retournement
//   ("MÊME JOURNÉE" / "AVEC EVORATING") ;
// - le COMPTEUR en haut à droite : l'enjeu chiffré qui bouge pendant l'histoire ("CLIENTS PERDUS 0 -> 1 -> 2").
// Les deux se déclarent dans reel.json > shots > <scène> et restent d'une scène à l'autre tant qu'on ne les change pas.
//   "bandeau": { "titre": "Tous les jours", "sous": "la même galère" }   |  "bandeau": false (le cacher)
//   "compteur": { "label": "Clients perdus", "valeur": 1, "quand": "suivant", "bon": false }  |  "compteur": false
// Ils disparaissent sur la carte de fin.
import React from "react";
import { useCurrentFrame } from "remotion";
import { useReel, wordFrame } from "../context";
import { ease, prog } from "../motion";

type Bandeau = { titre: string; sous?: string };
type Compteur = { label: string; valeur: number | string; quand?: string; bon?: boolean };

export const Habillage: React.FC = () => {
  const { reel, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps;
  const scenes = reel.words.scenes;
  let si = 0;
  for (let i = 0; i < scenes.length; i++) if (scenes[i].from <= t) si = i;

  // état hérité scène par scène
  let band: Bandeau | null = null, bandFrom = 0;
  let cpt: (Compteur & { prev?: number | string; at: number }) | null = null;
  for (let i = 0; i <= si; i++) {
    const sh = reel.config.shots?.[scenes[i].id];
    if (!sh) continue;
    const from = Math.round(scenes[i].from * fps);
    if (sh.bandeau === false) band = null;
    else if (sh.bandeau && (sh.bandeau.titre !== band?.titre || sh.bandeau.sous !== band?.sous)) { band = sh.bandeau; bandFrom = from; }
    if (sh.compteur === false) cpt = null;
    else if (sh.compteur) {
      const at = sh.compteur.quand ? wordFrame(reel, sh.compteur.quand, 1, fps, i) : from;
      const prev: number | string | undefined = cpt && cpt.label === sh.compteur.label ? cpt.valeur : undefined;
      cpt = { ...sh.compteur, prev, at: at < 0 ? from : at };
    }
  }
  const shot = reel.config.shots?.[scenes[si].id];
  if (shot?.card?.type === "fin") return null;
  const plein = !!(shot?.card as any)?.plein; // la preuve en plein écran : on garde le bandeau, on cache le compteur

  return (
    <>
      {band && <BandeauView b={band} f={frame - bandFrom} />}
      {cpt && !plein && <CompteurView c={cpt} frame={frame} />}
    </>
  );
};

const BandeauView: React.FC<{ b: Bandeau; f: number }> = ({ b, f }) => {
  const k1 = prog(f, 0, 7, ease.out);
  const k2 = prog(f, 4, 7, ease.out);
  const pop = (k: number) => ({ opacity: k, transform: `translateY(${(1 - k) * -24}px) scale(${0.9 + 0.1 * k + 0.05 * Math.sin(Math.PI * k)})` });
  return (
    <div style={{ position: "absolute", top: 140, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6,
      fontFamily: "Poppins, system-ui, sans-serif", fontWeight: 900, textTransform: "uppercase", letterSpacing: "-0.01em" }}>
      <div style={{ background: "#FFFFFF", color: "#0B0D12", fontSize: 60, padding: "6px 26px", borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.3)", ...pop(k1) }}>{b.titre}</div>
      {b.sous && <div style={{ background: "#0066FF", color: "#FFFFFF", fontSize: 54, padding: "4px 24px", borderRadius: 14, boxShadow: "0 10px 30px rgba(0,40,120,0.4)", ...pop(k2) }}>{b.sous}</div>}
    </div>
  );
};

const CompteurView: React.FC<{ c: Compteur & { prev?: number | string; at: number }; frame: number }> = ({ c, frame }) => {
  const changed = frame >= c.at;
  const v = changed || c.prev === undefined ? c.valeur : c.prev;
  const k = changed ? prog(frame, c.at, 9, ease.out) : 1;
  const bump = changed && c.prev !== undefined ? 1 + 0.35 * Math.sin(Math.PI * k) : 1;
  const col = c.bon ? "#16A34A" : c.bon === false && changed && c.prev !== undefined ? "#E5484D" : "#0B0D12";
  const shake = changed && c.prev !== undefined && c.bon === false ? Math.sin(frame * 2.1) * 6 * (1 - k) : 0;
  return (
    <div style={{ position: "absolute", top: 330, right: 60, width: 210, background: "#FFFFFF", borderRadius: 20, padding: "14px 10px 10px",
      boxShadow: "0 14px 34px rgba(0,0,0,0.35)", textAlign: "center", fontFamily: "Poppins, system-ui, sans-serif", transform: `translateX(${shake}px)` }}>
      <div style={{ fontSize: 26, fontWeight: 800, color: c.bon ? "#16A34A" : "#E5484D", textTransform: "uppercase", letterSpacing: 1, lineHeight: 1.1 }}>{c.label}</div>
      <div style={{ fontSize: 96, fontWeight: 900, color: col, lineHeight: 1.05, transform: `scale(${bump})` }}>{v}</div>
    </div>
  );
};
