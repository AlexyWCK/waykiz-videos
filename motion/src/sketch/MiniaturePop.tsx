// La couverture des vidéos 2D (Alexy, 28/11 : « on voit pas bien le thème de la vidéo, l'écriture ressort pas »).
// Une affiche pop lisible en tout petit dans la grille : fond bleu vif, une étiquette qui dit le thème, un titre énorme
// blanc contour marine avec le mot fort en jaune, puis l'objet qui montre le sujet (l'écran VS, ou un avis Google), et Volt.
// Jamais de guillemets, rien sous le titre. Tout tient dans la zone 1080 x 1350 du centre (y 285 à 1635).
// reel.json > "miniature": {
//   "style": "pop",
//   "etiquette": "AVIS GOOGLE",                          le thème, en 1 à 3 mots
//   "titre": "Arrête de répondre *Merci beaucoup*",     2 ou 3 lignes, *mots forts* en jaune
//   "vs": { "gauche": {titre, texte}, "droite": {titre, texte} }   ou  "avis": { ...comme un plan }
// }
import React from "react";
import { AbsoluteFill } from "remotion";
import { AvisTel, JAUNE, NUIT, StickerDefs, StudioFond, VS } from "./Pop";
import { Volt2DComptoir } from "./persos";

const sansGuillemets = (s: string) => String(s ?? "").replace(/[«»“”„‟"‹›]/g, "").replace(/\s+/g, " ").trim();

export const MiniaturePop: React.FC<{ cfg: any }> = ({ cfg }) => {
  const titre = sansGuillemets(cfg.titre).toUpperCase();
  // « | » force un retour à la ligne : "Arrête de répondre | *Merci beaucoup*"
  const morceaux = titre.split(/(\*[^*]+\*|\|)/).filter(Boolean);
  // la plus longue ligne tient dans 980 px (sans retour forcé, on compte le titre en 2 lignes)
  const lignes = titre.replace(/\*/g, "").split("|").map((l) => l.trim().length);
  const plusLongue = lignes.length > 1 ? Math.max(...lignes) : Math.ceil(lignes[0] / 2);
  const taille = Math.min(132, Math.floor(980 / (plusLongue * 0.64)));
  return (
    <AbsoluteFill style={{ background: "#0A3FD1", overflow: "hidden" }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}><StudioFond f={60} teinte="bleu" /></svg>
      {/* l'étiquette du thème */}
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ background: JAUNE, color: NUIT, fontFamily: "Poppins, sans-serif", fontWeight: 900, fontSize: 52, letterSpacing: 1,
          padding: "10px 34px", borderRadius: 20, border: "7px solid #fff", transform: "rotate(-3deg)", boxShadow: "0 14px 30px rgba(0,10,51,0.4)" }}>
          {sansGuillemets(cfg.etiquette ?? "").toUpperCase()}
        </div>
      </div>
      {/* le titre : énorme, blanc contour marine, le mot fort en jaune */}
      <div style={{ position: "absolute", top: 425, left: 50, right: 50, textAlign: "center", fontFamily: "Poppins, sans-serif", fontWeight: 900,
        fontSize: taille, lineHeight: 1.12, letterSpacing: -2, color: "#fff", WebkitTextStroke: `${Math.round(taille / 7)}px ${NUIT}`, paintOrder: "stroke fill",
        textShadow: "0 12px 0 rgba(10,27,77,0.55)", textWrap: "balance" as any }}>
        {morceaux.map((m, i) => m === "|" ? <br key={i} /> : m.startsWith("*")
          ? <span key={i} style={{ color: JAUNE }}>{m.slice(1, -1)}</span>
          : <span key={i}>{m}</span>)}
      </div>
      {/* l'objet qui montre le sujet */}
      {cfg.vs && (
        <div style={{ position: "absolute", left: 0, right: 0, top: 650, height: 700 }}>
          <VS f={100} deja gauche={cfg.vs.gauche} droite={cfg.vs.droite} droite_quand={0} />
        </div>
      )}
      {cfg.avis && !cfg.vs && <AvisTel a={{ ...cfg.avis, reponse_quand: -200, tampon_quand: cfg.avis.tampon ? -200 : undefined }} f={200} y={1260} w={860} />}
      {/* Volt, la mascotte, en bas */}
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
        <StickerDefs />
        <g transform="translate(540 1600) scale(0.8)" filter="url(#sticker)">
          <Volt2DComptoir f={12} speak={0} blink={0} mood="content" regarde={0} pattes casque={false} />
        </g>
      </svg>
    </AbsoluteFill>
  );
};
