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
import { AccrocheView, AccrocheSpec } from "./Accroche";

type Bandeau = { titre: string; sous?: string };
type Progression = { etapes: string[]; actuelle: number; titre?: string };

// « progression »: { "etapes": ["Semaine 1", …], "actuelle": 1, "titre": "30 jours sans pub" } : 4 segments en haut,
// l'étape en cours se remplit pendant le plan, l'étiquette claque à chaque nouvelle étape. Remplace bandeau et compteur.
const ProgressionView: React.FC<{ p: Progression; f: number; len: number }> = ({ p, f, len }) => {
  const k = prog(f, 0, 8, ease.out);
  const bump = 1 + 0.18 * Math.sin(Math.PI * prog(f, 0, 10, ease.out));
  return (
    <div style={{ position: "absolute", top: 120, left: 70, right: 70, fontFamily: "Poppins, system-ui, sans-serif" }}>
      <div style={{ display: "flex", justifyContent: "center", marginBottom: 14 }}>
        <div style={{ background: "#0066FF", color: "#fff", fontWeight: 900, fontSize: 46, textTransform: "uppercase", padding: "4px 26px", borderRadius: 14,
          boxShadow: "0 10px 30px rgba(0,40,120,0.45)", opacity: k, transform: `translateY(${(1 - k) * -20}px) scale(${bump})` }}>
          {p.etapes[p.actuelle - 1]}{p.titre ? <span style={{ fontWeight: 600, opacity: 0.85 }}> · {p.titre}</span> : null}
        </div>
      </div>
      <div style={{ display: "flex", gap: 12 }}>
        {p.etapes.map((_, i) => {
          const fill = i < p.actuelle - 1 ? 1 : i === p.actuelle - 1 ? Math.min(1, f / len) : 0;
          return (
            <div key={i} style={{ flex: 1, height: 14, borderRadius: 7, background: "rgba(255,255,255,0.28)", overflow: "hidden", boxShadow: "0 4px 14px rgba(0,0,0,0.3)" }}>
              <div style={{ width: `${fill * 100}%`, height: "100%", background: i === p.actuelle - 1 ? "#FFFFFF" : "#6EA8FF" }} />
            </div>
          );
        })}
      </div>
    </div>
  );
};

type Compteur ={ label: string; valeur: number | string; quand?: string; bon?: boolean };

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
  // la PROGRESSION (liste en étapes : « Semaine 1 → 4 ») : on voit où on en est, on reste pour la suite
  let pr: Progression | null = null, prFrom = 0, prTo = 0;
  for (let i = 0; i <= si; i++) {
    const p = reel.config.shots?.[scenes[i].id]?.progression;
    if (p === false) pr = null;
    else if (p) { if (p.actuelle !== pr?.actuelle) { prFrom = Math.round(scenes[i].from * fps); prTo = Math.round(scenes[i].to * fps); } pr = p; }
  }
  const shot = reel.config.shots?.[scenes[si].id];
  if (shot?.card?.type === "fin") return null;
  if (String(shot?.set ?? "").startsWith("sk_")) return null; // le style 2D a son propre habillage (sketch/SketchShot.tsx)
  const acc = (shot as any)?.accroche as AccrocheSpec | undefined;
  const sFrom = Math.round(scenes[si].from * fps), sTo = Math.round(scenes[si].to * fps);
  const accView = acc ? <AccrocheView a={acc} f={frame - sFrom} len={Math.max(1, sTo - sFrom)} /> : null;
  if (pr) return <>{accView}<ProgressionView p={pr} f={frame - prFrom} len={Math.max(1, prTo - prFrom)} /></>;
  const plein = !!(shot?.card as any)?.plein; // la preuve en plein écran : on garde le bandeau, on cache le compteur

  return (
    <>
      {accView}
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
