// La miniature (couverture du Reel), style des références (@theomenardi) : une IMAGE DE CINÉMA, pas une affiche.
// Un plan large et composé du décor (le patron + Volt, la lampe chaude dans la nuit bleue), sans titre ni logo ;
// au plus la réplique d'accroche en petit texte blanc en haut, comme un sous-titre.
// reel.json > "miniature": {
//   "plan": "s4", "moment": 0.4,                       le plan du film et l'instant (0-1)
//   "cam": { "on": ["marc","volt"], "cadre": "deux", "angle": -8, "visee": 0.1 },   cadrage propre à la miniature (facultatif)
//   "carte": false,                                    cacher la carte du plan (défaut : cachée)
//   "titre": "3 appels manqués = *3 clients perdus*",  le TITRE ACCROCHEUR de la couverture (2 lignes max, *mot* en bleu clair)
//   "texte": "Trois appels manqués aujourd'hui…"       facultatif : la réplique du film, en petit, sous le titre
// }
// Ancien style affiche (titre + logo) : "style": "titre" avec "etiquette", "titre", "sous".
// Tout ce qui compte reste dans la zone 1080 x 1350 du centre (la grille du profil coupe le haut et le bas).
import React from "react";
import { AbsoluteFill } from "remotion";
import { reels } from "../reels";
import { Video } from "./Video";
import { Logo } from "./ui/Cards";
import { BRAND } from "./theme";
import { ShotOverride } from "./three/Shot";
import { Fond } from "./explainer/Explainer";
import { staticFile } from "remotion";
import { MiniaturePop } from "./sketch/MiniaturePop";

// largeur utile ~960 px : la police rétrécit pour qu'un mot long (« MESSAGE », « 36 000 € ») ne sorte jamais de l'image
const fit = (txt: any, base: number, k = 0.62) => Math.min(base, Math.floor(960 / Math.max(1, String(txt ?? "").length * k)));
const BAL: React.CSSProperties = { textWrap: "balance" as any };

export const miniatureFrame = (slug: string, fps = 30) => {
  const reel = reels[slug];
  const cfg = (reel.config as any).miniature ?? {};
  const sc = reel.words.scenes.find((x) => x.id === cfg.plan) ?? reel.words.scenes[0];
  return Math.round((sc.from + (sc.to - sc.from) * (cfg.moment ?? 0.6)) * fps);
};

export const Miniature: React.FC<{ slug: string }> = ({ slug }) => {
  const cfg = (reels[slug].config as any).miniature ?? {};
  if (cfg.style === "pop") return <MiniaturePop cfg={cfg} />;
  if (cfg.style === "titre") return <MiniatureTitre slug={slug} cfg={cfg} />;
  if (cfg.style === "choc") return <MiniatureChoc slug={slug} cfg={cfg} />;
  if (cfg.style === "choc_clair") return <MiniatureChocClair slug={slug} cfg={cfg} />;
  const over: any = {};
  if (cfg.cam) over.cam = cfg.cam;
  if (cfg.carte !== true) over.card = undefined;
  return (
    <AbsoluteFill style={{ background: "#05070F" }}>
      <ShotOverride.Provider value={over}>
        <Video slug={slug} noCaption />
      </ShotOverride.Provider>
      {/* haut assombri juste ce qu'il faut pour que le titre se lise, l'image reste une image de cinéma */}
      {cfg.titre && <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,18,0.75) 0%, rgba(3,6,18,0.35) 30%, rgba(3,6,18,0) 45%)" }} />}
      <div style={{ position: "absolute", top: 300, left: 70, right: 70, textAlign: "center", fontFamily: BRAND.font, color: "#fff" }}>
        {cfg.titre && (
          <div style={{ fontSize: 86, fontWeight: 800, lineHeight: 1.05, letterSpacing: -1.5, ...BAL, textShadow: "0 4px 24px rgba(0,0,0,0.7)" }}
            dangerouslySetInnerHTML={{ __html: String(cfg.titre).replace(/\*(.+?)\*/g, `<span style="color:${BRAND.blueLight};">$1</span>`) }} />
        )}
        {cfg.texte && <div style={{ marginTop: cfg.titre ? 26 : 30, fontSize: cfg.titre ? 40 : 46, fontWeight: 500, color: cfg.titre ? "#D6DEFF" : "#fff", textShadow: "0 2px 12px rgba(0,0,0,0.85)" }}>{cfg.texte}</div>}
      </div>
    </AbsoluteFill>
  );
};

// Couverture « choc » (consigne d'Alexy, 23/11/2026 : « tu parles de −3 000 €, faut le voir, beau et qui donne envie de cliquer »).
// Le personnage regarde l'objectif en haut, le chiffre énorme en dessous, tout dans la zone 1080 x 1350 du centre.
// reel.json > "miniature": { "style": "choc", "plan": "s1", "moment": 0.3, "cam": {...},
//   "pastille": "ÉLECTRICIEN", "haut": "TU PERDS", "chiffre": "3 000 €", "unite": "PAR MOIS", "sous": "si ton concurrent est mieux noté ⭐", "note": "le calcul est dans la vidéo" }
const MiniatureChoc: React.FC<{ slug: string; cfg: any }> = ({ slug, cfg }) => {
  const over: any = { card: undefined, textes: [] };
  if (cfg.cam) over.cam = cfg.cam;
  const red = "#FF4D5A";
  return (
    <AbsoluteFill style={{ background: "#05070F" }}>
      <AbsoluteFill style={{ transform: `translateY(${cfg.decalage ?? -170}px)` }}>
        <ShotOverride.Provider value={over}><Video slug={slug} noCaption /></ShotOverride.Provider>
      </AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(3,6,18,0) 38%, rgba(3,6,18,0.82) 56%, rgba(3,6,18,0.96) 80%)" }} />
      {/* halo rouge derrière le chiffre */}
      <div style={{ position: "absolute", left: 90, right: 90, top: 1130, height: 320, borderRadius: 999, background: "radial-gradient(closest-side, rgba(255,77,90,0.38), rgba(255,77,90,0))" }} />
      <div style={{ position: "absolute", left: 60, right: 60, top: 940, textAlign: "center", fontFamily: BRAND.font, color: "#fff" }}>
        {cfg.pastille && (
          <div style={{ display: "inline-block", background: BRAND.blue, borderRadius: 14, padding: "8px 24px", fontSize: 34, fontWeight: 800, letterSpacing: 2, marginBottom: 14, boxShadow: "0 8px 30px rgba(0,102,255,0.45)" }}>{cfg.pastille}</div>
        )}
        <div style={{ fontSize: fit(cfg.haut, 96), fontWeight: 900, lineHeight: 1, letterSpacing: -2, ...BAL, textShadow: "0 6px 26px rgba(0,0,0,0.8)" }}>{cfg.haut}</div>
        <div style={{ fontSize: fit(cfg.chiffre, 232, 0.66), fontWeight: 900, lineHeight: 0.95, letterSpacing: -8, whiteSpace: "nowrap", color: red, marginTop: 6,
          textShadow: `0 0 40px rgba(255,77,90,0.55), 0 10px 30px rgba(0,0,0,0.7)`, WebkitTextStroke: "3px rgba(255,255,255,0.12)" }}>{cfg.chiffre}</div>
        <div style={{ fontSize: fit(cfg.unite, 82, 0.7), fontWeight: 900, lineHeight: 1, letterSpacing: 4, ...BAL, marginTop: 4, textShadow: "0 6px 26px rgba(0,0,0,0.8)" }}>{cfg.unite}</div>
        {cfg.sous && <div style={{ fontSize: 44, fontWeight: 600, color: "#D6DEFF", marginTop: 26 }}>{cfg.sous}</div>}
        {cfg.note && <div style={{ fontSize: 30, fontWeight: 500, color: "rgba(255,255,255,0.6)", marginTop: 10 }}>{cfg.note}</div>}
      </div>
    </AbsoluteFill>
  );
};

// Couverture « choc » du format explicatif (fond clair, même décor que la vidéo, une vraie photo, le chiffre en énorme).
// reel.json > "miniature": { "style": "choc_clair", "photo": "electricien", "pastille", "haut", "chiffre", "unite", "sous", "note" }
const MiniatureChocClair: React.FC<{ slug: string; cfg: any }> = ({ slug, cfg }) => {
  const red = "#EF4444";
  return (
    <AbsoluteFill>
      <Fond f={0} photo={cfg.photo ? staticFile(`${slug}/photos/${cfg.photo}.jpg`) : undefined} />
      {cfg.photo && (
        <div style={{ position: "absolute", left: 230, top: 360, width: 620, background: "#fff", padding: 16, borderRadius: 36, transform: "rotate(-4deg)", boxShadow: "0 30px 70px rgba(60,40,120,0.30)" }}>
          <img src={staticFile(`${slug}/photos/${cfg.photo}.jpg`)} style={{ width: "100%", height: 470, objectFit: "cover", borderRadius: 26, display: "block" }} />
        </div>
      )}
      <div style={{ position: "absolute", left: 50, right: 50, top: 900, textAlign: "center", fontFamily: BRAND.font, color: "#09090B" }}>
        {cfg.pastille && <div style={{ display: "inline-block", background: BRAND.blue, color: "#fff", borderRadius: 16, padding: "10px 28px", fontSize: 40, fontWeight: 800, letterSpacing: 2, marginBottom: 16, boxShadow: "0 10px 30px rgba(0,102,255,0.35)" }}>{cfg.pastille}</div>}
        <div style={{ fontSize: fit(cfg.haut, 110), fontWeight: 900, lineHeight: 1, letterSpacing: -3, ...BAL }}>{cfg.haut}</div>
        <div style={{ fontSize: fit(cfg.chiffre, 240, 0.66), fontWeight: 900, lineHeight: 0.95, letterSpacing: -9, whiteSpace: "nowrap", color: red, marginTop: 4, textShadow: "0 14px 40px rgba(255,59,92,0.35)" }}>{cfg.chiffre}</div>
        <div style={{ fontSize: fit(cfg.unite, 92, 0.7), fontWeight: 900, lineHeight: 1, letterSpacing: 3, ...BAL }}>{cfg.unite}</div>
        {cfg.sous && <div style={{ display: "inline-block", maxWidth: 960, marginTop: 26, background: "#09090B", color: "#fff", borderRadius: 999, padding: "14px 30px", fontSize: String(cfg.sous).length > 34 ? 34 : 42, ...BAL, fontWeight: 700 }}>{cfg.sous}</div>}
        {cfg.note && <div style={{ fontSize: 32, fontWeight: 600, color: "#4B5060", marginTop: 14 }}>{cfg.note}</div>}
      </div>
    </AbsoluteFill>
  );
};

const MiniatureTitre: React.FC<{ slug: string; cfg: any }> = ({ slug, cfg }) => {
  const html = String(cfg.titre ?? "").replace(/\*(.+?)\*/g, `<span style="color:${BRAND.blueLight};">$1</span>`);
  return (
    <AbsoluteFill style={{ background: "#08080C" }}>
      <AbsoluteFill style={{ transform: "translateY(-300px)" }}><Video slug={slug} noCaption /></AbsoluteFill>
      <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(8,8,12,0.15) 0%, rgba(8,8,12,0.0) 42%, rgba(8,8,12,0.88) 64%, rgba(8,8,12,0.96) 100%)" }} />
      <div style={{ position: "absolute", left: 70, right: 70, top: 1090, fontFamily: BRAND.font, color: "#fff" }}>
        <div style={{ display: "inline-block", background: BRAND.blue, borderRadius: 12, padding: "8px 20px", fontSize: 30, fontWeight: 700, marginBottom: 22 }}>{cfg.etiquette ?? "ARTISANS"}</div>
        <div style={{ fontSize: 112, fontWeight: 900, lineHeight: 0.98, letterSpacing: -3, textTransform: "uppercase", ...BAL, textShadow: "0 8px 30px rgba(0,0,0,0.6)" }} dangerouslySetInnerHTML={{ __html: html }} />
        {cfg.sous && <div style={{ fontSize: 42, fontWeight: 600, color: "#E4E4E7", marginTop: 22 }}>{cfg.sous}</div>}
      </div>
      <div style={{ position: "absolute", left: 70, top: 300 }}><Logo size={44} /></div>
    </AbsoluteFill>
  );
};
