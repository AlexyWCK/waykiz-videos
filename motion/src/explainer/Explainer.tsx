// Style « motion design explicatif » (référence d'Alexy, 23/11/2026) : fond clair pastel décoré selon le thème,
// la phrase dite s'écrit en haut mot par mot (mot clé en couleur ou dans une pastille), et au centre des objets qui
// arrivent avec un rebond sur leurs mots : téléphones (fiche Google, SMS, avis), compteurs qui défilent, cartes,
// icônes, bulles, emojis qui volent. Un nouvel élément environ chaque seconde. Tout est piloté par reel.json :
//   "shots": { "s1": { "set": "explication", "accent": "rouge", "elements": [ { "type": "compteur", ... }, ... ] } }
// Coordonnées des éléments : x / y en px dans l'écran 1080 x 1920 (centre de l'élément), "taille" = échelle.
import React from "react";
import { staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useReel, useScene, norm } from "../context";
import { Logo } from "../ui/Cards";
import { FinPlein } from "../ui/Plein";
import { BRAND } from "../theme";

export const isExplainer = (spec?: { set?: string }) => spec?.set === "explication";

const F = BRAND.font;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const easeOut = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
/** ressort : 0 -> 1 avec un petit dépassement */
const spring = (f: number, at: number, dur = 12) => {
  if (f < at) return 0;
  const k = clamp((f - at) / dur);
  return 1 - Math.exp(-6 * k) * Math.cos(9 * k) * (1 - k * 0.2);
};
// couleurs du site evorating.com (Alexy, 24/11 : « prends les couleurs de notre site ») : blanc, gris zinc, encre presque noire,
// bleu EvoRating pour ce qui compte ; rouge seulement pour une perte, vert pour ce qui réussit.
const INK = "#09090B";
const ACCENT: Record<string, string> = { rouge: "#EF4444", bleu: "#0066FF", vert: "#16A34A", orange: "#F59E0B", noir: INK };

type El = {
  type: "telephone" | "compteur" | "carte" | "icone" | "bulle" | "emojis" | "logo" | "texte" | "liste" | "photo";
  x?: number; y?: number; taille?: number; quand?: string; sort?: string; rot?: number;
  [k: string]: any;
};
type Spec = { set: "explication"; card?: any; accent?: string; fond?: string; fond_photo?: string; deco?: string; elements?: El[]; transition?: string };

/** Le fond (retour d'Alexy, 23/11 : « pourquoi ce fond, c'est bizarre, toujours le même, pas d'utilité ») :
 *  plus de décor dessiné (soleil, maisons, poteaux). Un dégradé propre propre à chaque plan, deux grandes taches de
 *  couleur floues qui dérivent lentement (mouvement sans distraire), une trame de points très légère, et si le plan
 *  a un "fond_photo", la photo du sujet du plan en très flou derrière un voile clair (on « sent » le chantier, la cliente…).
 *  Le fond ne porte jamais d'information : tout ce qui compte est dans les éléments. */
export const Fond: React.FC<{ f: number; deco?: string; teinte?: string; haut?: string; milieu?: string; decal?: number; photo?: string }> = ({ f, teinte = "#DDE9FF", haut = "#FFF6EA", milieu = "#FFE6EE", decal = 0, photo }) => {
  const d = decal % 5;
  const bx = [[160, 880], [900, 180], [240, 760], [820, 300], [540, 120]][d];
  const drift = (i: number) => Math.sin((f + i * 90) / 70) * 60;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: `linear-gradient(${[170, 200, 160, 190, 175][d]}deg, ${haut} 0%, ${milieu} 50%, ${teinte} 100%)` }}>
      {photo && (
        <>
          <img src={photo} style={{ position: "absolute", inset: -80, width: "calc(100% + 160px)", height: "calc(100% + 160px)", objectFit: "cover", filter: "blur(26px) saturate(1.1)", opacity: 0.5, transform: `scale(${1.05 + f * 0.0006})` }} />
          <div style={{ position: "absolute", inset: 0, background: `linear-gradient(180deg, ${haut}EE 0%, ${milieu}B0 45%, ${teinte}D0 100%)` }} />
        </>
      )}
      <div style={{ position: "absolute", left: bx[0] - 420 + drift(0), top: 260 - 420 + drift(1), width: 840, height: 840, borderRadius: "50%", background: `radial-gradient(closest-side, ${milieu}, transparent)`, filter: "blur(30px)", opacity: 0.9 }} />
      <div style={{ position: "absolute", left: bx[1] - 460 - drift(2), top: 1500 - 460 + drift(3), width: 920, height: 920, borderRadius: "50%", background: `radial-gradient(closest-side, ${teinte}, transparent)`, filter: "blur(30px)", opacity: 0.9 }} />
      <div style={{ position: "absolute", inset: 0, opacity: 0.18, backgroundImage: "radial-gradient(rgba(9,9,11,0.55) 1.6px, transparent 1.8px)", backgroundSize: "36px 36px", backgroundPosition: `${(f * 0.4) % 36}px 0px` }} />
    </div>
  );
};

/** la phrase du plan, en haut : les mots apparaissent quand ils sont dits ; le mot clé change de couleur ou passe en pastille */
// Phrase fluide (retour d'Alexy, 23/11 : « les écritures sont bizarres, pas fluides, ça coupe les phrases ») :
// toute la phrase du plan arrive d'un bloc au début du plan, en gris clair, puis chaque mot passe en noir quand il est dit
// (comme un karaoké) ; le mot clé prend sa couleur ou sa pastille avec un petit rebond. Plus de mots qui surgissent un par un.
const Phrase: React.FC<{ accent: string }> = ({ accent }) => {
  // UNE seule ligne à la fois (Alexy, 24/11) : le morceau de 2 à 4 mots en cours (words.json > blocks, coupés par align.py),
  // qui arrive avec un petit rebond ; les mots passent du gris au noir quand ils sont dits, le mot clé prend l'accent.
  const { reel, fps } = useReel();
  const { index } = useScene();
  const frame = useCurrentFrame();
  const t = frame / fps + 0.04;
  const ws = reel.words.words;
  const dansPlan = ws.map((w, i) => i).filter((i) => ws[i].scene === index);
  if (!dansPlan.length) return null;
  let cur = dansPlan[0];
  for (const i of dansPlan) if (ws[i].start <= t) cur = i;
  const bloc = (reel.words.blocks[ws[cur].block] ?? [cur]).filter((i) => ws[i].scene === index);
  const debut = ws[bloc[0]].start;
  const k = easeOut(clamp((t - debut + 0.12) / 0.18));
  const texte = bloc.map((i) => ws[i].w.replace(/\*/g, "")).join(" ");
  const taille = Math.min(76, Math.floor(940 / Math.max(1, texte.length * 0.56)));
  const pill = accent === "pastille";
  const col = ACCENT[accent] ?? ACCENT.bleu;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: 300, display: "flex", justifyContent: "center", fontFamily: F, fontSize: taille, fontWeight: 800,
      letterSpacing: -1, whiteSpace: "nowrap", opacity: k, transform: `translateY(${(1 - k) * 26}px) scale(${0.92 + 0.08 * k})` }}>
      {bloc.map((i) => {
        const w = ws[i];
        const said = t >= w.start;
        const key = !!w.key && said;
        const st: React.CSSProperties = w.key && pill
          ? { background: key ? INK : "transparent", color: key ? "#fff" : "rgba(9,9,11,0.28)", borderRadius: 16, padding: "0 14px" }
          : key ? { color: col } : {};
        const bounce = key ? 1 + 0.08 * Math.sin(Math.PI * clamp((t - w.start) / 0.3)) : 1;
        return (
          <span key={i} style={{ display: "inline-block", marginRight: 16, color: said ? INK : "rgba(9,9,11,0.28)", transformOrigin: "50% 60%", transform: `scale(${bounce})`, ...st }}>
            {w.w.replace(/\*/g, "")}
          </span>
        );
      })}
    </div>
  );
};

const Etoiles: React.FC<{ note: number; taille?: number; plein?: number }> = ({ note, taille = 34, plein }) => (
  <span style={{ display: "inline-flex", gap: 4 }}>
    {[0, 1, 2, 3, 4].map((i) => {
      const fill = clamp((plein ?? note) - i);
      return (
        <svg key={i} width={taille} height={taille} viewBox="0 0 24 24">
          <defs><linearGradient id={`g${i}${taille}${Math.round(fill * 10)}`}><stop offset={fill} stopColor="#FBBC04" /><stop offset={fill} stopColor="#DADCE0" /></linearGradient></defs>
          <path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z" fill={`url(#g${i}${taille}${Math.round(fill * 10)})`} />
        </svg>
      );
    })}
  </span>
);

const TelPhoto: React.FC<{ nom: string }> = ({ nom }) => {
  const { slug } = useReel();
  return <img src={staticFile(`${slug}/photos/${nom}.jpg`)} style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 14, marginBottom: 12, display: "block" }} />;
};

/** écran de téléphone : fiche Google, SMS, page d'avis */
const Telephone: React.FC<{ el: El; f: number; cue: (w?: string) => number }> = ({ el, f, cue }) => {
  const ecran = el.ecran ?? "google";
  let inside: React.ReactNode = null;
  if (ecran === "google") {
    inside = (
      <div style={{ padding: "70px 34px 0" }}>
        <div style={{ fontSize: 34, fontWeight: 700, color: "#4285F4", marginBottom: 26, letterSpacing: -0.5 }}>
          <span style={{ color: "#4285F4" }}>G</span><span style={{ color: "#EA4335" }}>o</span><span style={{ color: "#FBBC04" }}>o</span><span style={{ color: "#4285F4" }}>g</span><span style={{ color: "#34A853" }}>l</span><span style={{ color: "#EA4335" }}>e</span>
        </div>
        <div style={{ background: "#F1F3F4", borderRadius: 40, height: 58, marginBottom: 30, display: "flex", alignItems: "center", padding: "0 24px", fontSize: 24, color: "#5F6368" }}>🔍 {el.recherche ?? "électricien près de moi"}</div>
        {(el.fiches ?? [{ nom: el.nom ?? "Électricité Martin", note: el.note ?? 4.1, avis: el.avis ?? 12 }]).map((fi: any, i: number) => {
          const k = spring(f, Math.max(0, cue(fi.quand) >= 0 ? cue(fi.quand) : i * 8), 12);
          return (
            <div key={i} style={{ background: fi.mis_en_avant ? "#EAF2FF" : "#fff", border: fi.mis_en_avant ? "3px solid #4285F4" : "2px solid #E8EAED", borderRadius: 22, padding: "20px 24px", marginBottom: 18, opacity: k > 0 ? 1 : 0, transform: `translateY(${(1 - Math.min(1, k)) * 40}px)` }}>
              {fi.photo && <TelPhoto nom={fi.photo} />}
              <div style={{ fontSize: 30, fontWeight: 700, color: "#202124" }}>{fi.nom}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 6, fontSize: 26, color: "#5F6368" }}>
                <b style={{ color: "#202124" }}>{String(fi.note).replace(".", ",")}</b><Etoiles note={fi.note} taille={28} /> ({fi.avis})
              </div>
              <div style={{ fontSize: 22, color: "#5F6368", marginTop: 4 }}>{fi.sous ?? "Électricien · Ouvert"}</div>
            </div>
          );
        })}
      </div>
    );
  } else if (ecran === "sms") {
    inside = (
      <div style={{ padding: "70px 26px 0", display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ textAlign: "center", fontSize: 26, fontWeight: 700, color: "#111", marginBottom: 10 }}>{el.contact ?? "Marc Électricité"}</div>
        {(el.messages ?? []).map((m: any, i: number) => {
          const k = spring(f, cue(m.quand) >= 0 ? cue(m.quand) : 6 + i * 10, 10);
          const mine = m.sens === "envoye";
          return (
            <div key={i} style={{ alignSelf: mine ? "flex-end" : "flex-start", maxWidth: "86%", background: mine ? "#0A84FF" : "#E9E9EB", color: mine ? "#fff" : "#111", borderRadius: 30, padding: "18px 24px", fontSize: 27, lineHeight: 1.25,
              opacity: k > 0 ? 1 : 0, transform: `scale(${0.7 + 0.3 * Math.min(1.05, k)})`, transformOrigin: mine ? "right bottom" : "left bottom" }}>{m.texte}</div>
          );
        })}
      </div>
    );
  } else if (ecran === "avis") {
    const at = cue(el.etoiles_quand);
    const n = at >= 0 ? clamp((f - at) / 18) * 5 : 0;
    inside = (
      <div style={{ padding: "90px 30px 0", textAlign: "center" }}>
        <div style={{ fontSize: 30, fontWeight: 700, color: "#202124" }}>{el.nom ?? "Électricité Martin"}</div>
        <div style={{ fontSize: 24, color: "#5F6368", margin: "10px 0 34px" }}>Donnez votre avis</div>
        <Etoiles note={5} plein={n} taille={70} />
        <div style={{ marginTop: 40, background: "#F1F3F4", borderRadius: 18, height: 160, padding: 20, fontSize: 24, color: "#9AA0A6", textAlign: "left" }}>{n >= 5 ? (el.texte ?? "") : ""}</div>
        <div style={{ marginTop: 30, background: "#1A73E8", color: "#fff", borderRadius: 40, padding: "16px 0", fontSize: 28, fontWeight: 700 }}>Publier</div>
      </div>
    );
  }
  return (
    <div style={{ width: 480, height: 960, borderRadius: 72, background: "#0E0F13", padding: 16, boxShadow: "0 40px 80px rgba(40,30,90,0.28), 0 0 0 3px rgba(255,255,255,0.6)" }}>
      <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 58, background: "#fff", overflow: "hidden" }}>
        <div style={{ position: "absolute", top: 14, left: "50%", width: 130, height: 36, marginLeft: -65, borderRadius: 30, background: "#0E0F13" }} />
        {inside}
      </div>
    </div>
  );
};

const Element: React.FC<{ el: El; f: number; cue: (w?: string) => number; fps: number }> = ({ el, f, cue, fps }) => {
  const { slug } = useReel();
  const at = el.quand ? cue(el.quand) : 0;
  if (at < 0 && el.quand) return null;
  const k = spring(f, Math.max(0, at), 12);
  if (k <= 0) return null;
  const out = el.sort ? cue(el.sort) : -1;
  const ko = out >= 0 && f >= out ? clamp((f - out) / 6) : 0;
  if (ko >= 1) return null;
  const s = (el.taille ?? 1) * (0.35 + 0.65 * k) * (1 - ko * 0.6);
  const float = Math.sin((f + (el.x ?? 0)) / 22) * 14;
  const sway = Math.sin((f + (el.y ?? 0)) / 31) * 2.2;
  const breathe = 1 + Math.sin((f + (el.x ?? 0) * 0.7) / 19) * 0.018;
  const style: React.CSSProperties = {
    position: "absolute", left: el.x ?? 540, top: el.y ?? 1050, transform: `translate(-50%, -50%) translateY(${float}px) rotate(${(el.rot ?? 0) * Math.min(1, k) + sway}deg) scale(${s * breathe})`,
    opacity: Math.min(1, k * 2) * (1 - ko), fontFamily: F,
  };
  let body: React.ReactNode = null;
  if (el.type === "telephone") body = <Telephone el={el} f={f} cue={cue} />;
  else if (el.type === "compteur") {
    const dur = Math.round((el.duree ?? 1.1) * fps);
    const v = (el.de ?? 0) + ((el.valeur ?? 0) - (el.de ?? 0)) * easeOut((f - at) / dur);
    const col = ACCENT[el.couleur ?? "rouge"] ?? el.couleur;
    const txt = Math.round(v).toLocaleString("fr-FR").replace(/ | /g, " ");
    body = (
      <div style={{ textAlign: "center" }}>
        {el.label && <div style={{ fontSize: 40, fontWeight: 700, color: "#3A3F4B", marginBottom: 6 }}>{el.label}</div>}
        <div style={{ fontSize: el.grand ? 150 : 130, fontWeight: 900, color: col, letterSpacing: -6, lineHeight: 1, whiteSpace: "nowrap", textShadow: `0 10px 40px ${col}55` }}>{el.prefixe ?? ""}{txt}{el.suffixe ?? ""}</div>
        {el.sous && <div style={{ fontSize: 38, fontWeight: 700, color: "#3A3F4B", marginTop: 6 }}>{el.sous}</div>}
      </div>
    );
  } else if (el.type === "carte") {
    const col = ACCENT[el.couleur ?? "vert"] ?? el.couleur;
    body = (
      <div style={{ background: "#fff", borderRadius: 30, padding: "24px 36px", boxShadow: "0 20px 50px rgba(40,30,90,0.18)", minWidth: 300 }}>
        <div style={{ fontSize: 28, color: "#6B7280", fontWeight: 600 }}>{el.icone ? `${el.icone} ` : ""}{el.titre}</div>
        <div style={{ fontSize: 80, fontWeight: 900, color: col, letterSpacing: -2, lineHeight: 1.05 }}>{el.valeur}</div>
        {el.sous && <div style={{ fontSize: 24, color: "#9CA3AF", marginTop: 4 }}>{el.sous}</div>}
      </div>
    );
  } else if (el.type === "photo") {
    body = (
      <div style={{ background: "#fff", padding: 14, borderRadius: 34, boxShadow: "0 30px 70px rgba(60,40,120,0.30)", width: el.l ?? 560 }}>
        <img src={staticFile(`${slug}/photos/${el.nom}.jpg`)} style={{ width: "100%", height: el.h ?? 460, objectFit: "cover", borderRadius: 24, display: "block" }} />
        {el.legende && <div style={{ fontSize: 34, fontWeight: 800, color: INK, padding: "14px 8px 4px" }}>{el.legende}</div>}
        {el.etiquette && <div style={{ position: "absolute", top: -22, right: 24, background: ACCENT[el.couleur ?? "noir"] ?? "#111", color: "#fff", borderRadius: 999, padding: "8px 22px", fontSize: 30, fontWeight: 800 }}>{el.etiquette}</div>}
      </div>
    );
  } else if (el.type === "liste") {
    body = (
      <div style={{ background: "#fff", borderRadius: 34, padding: "30px 40px", boxShadow: "0 24px 60px rgba(40,30,90,0.18)", width: 860 }}>
        {el.titre && <div style={{ fontSize: 30, fontWeight: 700, color: "#6B7280", marginBottom: 14 }}>{el.titre}</div>}
        {(el.lignes ?? []).map((l: any, i: number) => {
          const a = cue(l.quand);
          const kk = a >= 0 ? spring(f, a, 10) : 0;
          const col = l.couleur ? ACCENT[l.couleur] ?? l.couleur : INK;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, fontSize: l.gros ? 64 : 46, fontWeight: l.gros ? 900 : 700, color: col, padding: "10px 0",
              borderTop: i ? "2px solid #F1F2F5" : "none", opacity: kk > 0 ? 1 : 0.12, transform: `translateX(${(1 - Math.min(1, kk)) * -40}px)` }}>
              {l.icone && <span>{l.icone}</span>}<span>{l.texte}</span>
            </div>
          );
        })}
      </div>
    );
  } else if (el.type === "icone") {
    const fond = el.fond ?? "#FF3B5C";
    body = (
      <div style={{ width: 200, height: 200, borderRadius: 999, background: `radial-gradient(circle at 35% 30%, #fff8, transparent 45%), ${fond}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 110, boxShadow: `0 18px 40px ${fond}66` }}>{el.emoji}</div>
    );
  } else if (el.type === "bulle") {
    const fond = ACCENT[el.couleur ?? "vert"] ?? el.couleur;
    body = <div style={{ background: fond, color: "#fff", borderRadius: 999, padding: "16px 34px", fontSize: 44, fontWeight: 800, boxShadow: `0 14px 34px ${fond}55`, whiteSpace: "nowrap" }}>{el.texte}</div>;
  } else if (el.type === "texte") {
    const col = ACCENT[el.couleur ?? "noir"] ?? el.couleur;
    body = <div style={{ fontSize: el.px ?? 90, fontWeight: 900, color: col, letterSpacing: -2, whiteSpace: "nowrap", textAlign: "center" }} dangerouslySetInnerHTML={{ __html: String(el.texte).replace(/\*(.+?)\*/g, `<span style="color:${ACCENT.rouge}">$1</span>`) }} />;
  } else if (el.type === "logo") {
    body = <div style={{ background: "#0B0D12", borderRadius: 40, padding: "30px 44px", boxShadow: "0 20px 50px rgba(0,0,0,0.25)" }}><Logo size={60} /></div>;
  } else if (el.type === "emojis") {
    const n = el.n ?? 8;
    return (
      <>
        {Array.from({ length: n }).map((_, i) => {
          const d = f - at - i * 2;
          if (d < 0) return null;
          const ang = (i / n) * Math.PI * 2 + i;
          const r = 120 + d * 9;
          const op = clamp(1 - d / 40);
          return <div key={i} style={{ position: "absolute", left: (el.x ?? 540) + Math.cos(ang) * r, top: (el.y ?? 1000) + Math.sin(ang) * r - d * 2, fontSize: 70, opacity: op, transform: `rotate(${d * 6}deg)` }}>{el.emoji ?? "💸"}</div>;
        })}
      </>
    );
  }
  return <div style={style}>{body}</div>;
};

// Dynamisme (retour d'Alexy, 23/11 : « le fond c'est toujours le même, pas assez de mouvement ») :
// chaque plan a sa palette et sa position de décor, la « caméra » pousse ou glisse pendant tout le plan,
// et l'entrée alterne glissé latéral, zoom et montée, avec un flou de vitesse.
const PALETTES = [
  { haut: "#FFFFFF", milieu: "#F4F4F5", bas: "#E8F0FF" },
  { haut: "#FAFAFA", milieu: "#EEF4FF", bas: "#FFFFFF" },
  { haut: "#F7F6F2", milieu: "#FFFFFF", bas: "#EAF2FF" },
  { haut: "#FFFFFF", milieu: "#F0F6FF", bas: "#F4F4F5" },
  { haut: "#F4F4F5", milieu: "#FFFFFF", bas: "#E6EEFF" },
]
export const ExplainerShot: React.FC<{ spec: Spec }> = ({ spec }) => {
  const { f, cue, index, length } = useScene();
  const { fps } = useVideoConfig();
  const { slug } = useReel();
  const safe = (w?: string) => { if (!w) return -1; try { return cue(w); } catch { return -1; } };
  const p = clamp(f / Math.max(1, length));
  const pal = PALETTES[index % PALETTES.length];
  // caméra : poussée lente + glissé, sens différent selon le plan
  const dir = [1, -1, 1, -1, 1][index % 5];
  const cam = `scale(${1.04 + 0.07 * p}) translate(${dir * (p * 26 - 13)}px, ${-p * 18}px)`;
  // entrée : glissé (pair), zoom (impair), montée (tous les 3)
  const k = easeOut(f / 9);
  const kind = index % 3;
  const enter = spec.transition === "coupe" ? "" : kind === 0 ? `translateX(${(1 - k) * dir * 340}px)` : kind === 1 ? `scale(${1.25 - 0.25 * k})` : `translateY(${(1 - k) * 260}px)`;
  const blur = spec.transition === "coupe" || k >= 1 ? undefined : `blur(${(1 - k) * 14}px)`;
  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: -60, transform: cam }}>
        <Fond f={f} teinte={pal.bas} haut={pal.haut} milieu={pal.milieu} decal={index} photo={spec.fond_photo ? staticFile(`${slug}/photos/${spec.fond_photo}.jpg`) : undefined} />
      </div>
      <div style={{ position: "absolute", inset: 0, transform: enter, filter: blur }}>
        {(spec.elements ?? []).map((el, i) => <Element key={i} el={el} f={f} cue={safe} fps={fps} />)}
      </div>
      {spec.card?.type === "fin" ? <div style={{ position: "absolute", inset: 0, background: "rgba(8,8,12,0.94)" }}><FinPlein spec={spec.card} /></div> : <Phrase accent={spec.accent ?? "bleu"} />}
    </div>
  );
};
