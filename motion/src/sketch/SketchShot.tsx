// Un plan du style 2D « saynète » (vidéos modèles d'Alexy du 27/11). Il est piloté par reel.json > shots > <scène>,
// avec un décor dont le nom commence par "sk_". C'est un style à part : jamais mélangé avec les plans 3D dans un même film.
//   { "set": "sk_chantier", "nuit": false, "enseigne": "ÉLECTRICITÉ MARC",
//     "cast": [{ "id": "marc", "who": "artisan", "x": 420, "pose": "occupe", "mood": "fache", "sueur": true,
//                "actions": [{ "quand": "mot", "pose": "telephone", "mood": "surpris", "reaction": "sursaut" }] }],
//     "cam": { "on": "marc", "cadre": "large" | "plan_taille" | "gros_plan", "move": "avance" | "recule" | "fixe" },
//     "transition": "coupe" | "glisse" | "rembobine",
//     "titre": ["LA DERNIÈRE FOIS QUE", "*TON TÉLÉPHONE A SONNÉ…*"],     (accroche en haut, *…* = bandeau rouge)
//     "compteur": { "label": "CLIENTS GARDÉS", "valeur": 1, "quand": "mot" },   (hérité par les plans suivants)
//     "notif": { "titre": "SMS ENVOYÉ", "lignes": [{ "icone": "💬", "texte": "…", "sous": "…", "ok": true, "quand": "mot" }] },
//     "telephone": { "sonne": true },  (un téléphone qui sonne dans le plan, en bas à droite)
//     "tampon": { "texte": "CLIENT PERDU", "quand": "mot" },
//     "cta": { "question": "TU ES ÉLECTRICIEN ?", "mot": "APPEL", "sous": "…", "quand": "mot" } }
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useReel, useScene, norm } from "../context";
import type { Mood } from "../three/Shot";
import { Perso, TENUES, Volt2DComptoir } from "./persos";
import { SK_PLACES, SK_SETS, type SkSetId } from "./decors";
import { DECORS2, type Decor2 } from "./decors2";
import { AccrocheView } from "../ui/Accroche";
import { AvisTel, CtaPop, ListePop, StickerDefs, StudioFond, VS, useRessort } from "./Pop";

export const isSketch = (spec?: { set?: string }) => !!spec?.set && String(spec.set).startsWith("sk_");

const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
const back = (x: number) => { const c = Math.max(0, Math.min(1, x)); const k = 1.7; return 1 + (k + 1) * Math.pow(c - 1, 3) + k * Math.pow(c - 1, 2); };
const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
const COND = "Oswald, 'Arial Narrow', sans-serif";

// Alexy 28/11 : jamais de guillemets dans les vidéos (cartes VS, avis, listes, CTA compris)
const sansGuillemets = (v: any): any =>
  typeof v === "string" ? v.replace(/[«»“”„‟"‹›]/g, "").replace(/\s+/g, " ").trim()
  : Array.isArray(v) ? v.map(sansGuillemets)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, sansGuillemets(x)])) : v;

export const SketchShot: React.FC<{ spec: any }> = ({ spec: brut }) => {
  const spec = React.useMemo(() => sansGuillemets(brut), [brut]);
  const { reel } = useReel();
  const { f, cue, length, s, index } = useScene() as any;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const setId = (spec.set as SkSetId) in SK_SETS ? (spec.set as SkSetId) : "sk_comptoir";
  const studio = spec.set === "sk_studio"; // style 2D v2 « EvoRating pop » (fond bleu vivant, autocollants, grands objets)
  const SetC = SK_SETS[setId];
  const place = studio ? { sol: 1960, x: 540, volt: { x: 540, y: 1700 } } : SK_PLACES[setId];
  const R = useRessort();
  const safeCue = (w?: string) => { if (!w) return -1; try { return cue(w); } catch { return -1; } };

  // qui parle, et l'énergie de sa voix (bouche)
  let spk: string | undefined;
  for (const w of reel.words.words) if (w.start - 0.05 <= t && t <= w.end + 0.12) spk = w.spk;
  const mouth = reel.config.mouth;
  const env = (id: string, ff: number) => {
    const arr = mouth?.data[id] ?? mouth?.data[norm(id)];
    return arr ? arr[Math.max(0, Math.min(arr.length - 1, Math.round((ff / fps) * mouth!.fps)))] ?? 0 : 0;
  };
  const speaking = (id: string) => !!spk && norm(spk) === norm(id);
  const speakOf = (id: string) => (speaking(id) ? Math.min(1, env(id, frame) * 1.6) : 0);
  const talkOf = (id: string) => { if (!speaking(id)) return 0; let sum = 0; for (let k = -6; k <= 6; k++) sum += env(id, frame + k); return Math.min(1, (sum / 13) * 1.7); };

  const cast: any[] = spec.cast ?? [];
  const state = cast.map((m) => {
    let mood: Mood = m.mood ?? "neutre", pose = m.pose ?? "debout", sueur = !!m.sueur;
    let hop = 0, nod = 0, shake = 0;
    for (const a of m.actions ?? []) {
      const at = safeCue(a.quand);
      if (at < 0 || f < at) continue;
      const dt = f - at;
      if (a.pose) pose = a.pose;
      if (a.mood) mood = a.mood;
      if (a.sueur !== undefined) sueur = a.sueur;
      if (a.reaction === "sursaut") hop += 40 * bump(dt / 10);
      if (a.reaction === "hoche") nod += 12 * Math.sin((dt / 14) * Math.PI * 4) * (dt < 14 ? 1 : 0);
      if (a.reaction === "non") shake += 9 * Math.sin((dt / 14) * Math.PI * 4) * (dt < 14 ? 1 : 0);
    }
    const id = m.id;
    const blink = ((frame + hash(id) * 13) % 97) < 4 ? 1 : 0;
    const isVolt = m.who === "volt";
    const x = m.x ?? (isVolt ? place.volt?.x ?? 540 : place.x);
    const taille = m.taille ?? 1;
    const y0 = studio ? (m.y ?? (isVolt ? 1780 : 1960)) : isVolt ? (place.volt?.y ?? 1330) + 10 : place.sol;
    // entrée en ressort (« entre » : bas, gauche, droite) : le personnage surgit dans le plan
    const ke = m.entre ? R(f, 0, 160, 12) : 1;
    const dx = m.entre === "gauche" ? -(1 - ke) * 900 : m.entre === "droite" ? (1 - ke) * 900 : 0;
    const dy = m.entre === "bas" ? (1 - ke) * 1100 : 0;
    const y = y0 + dy;
    const head = isVolt ? { x, y: y - 140 * taille } : { x, y: y - 770 * taille };
    return { m, id, mood, pose, sueur, hop, nod, shake, blink, isVolt, x: x + dx, y, head, taille, ke, speak: speakOf(id), talk: talkOf(id) };
  });

  // caméra : on cadre un personnage (ou le décor entier) dans le 1080 x 1920
  const cam = spec.cam ?? {};
  const cadre = cam.cadre ?? "plan_taille";
  const cible = state.find((q) => q.id === cam.on) ?? state[0];
  let z = cadre === "gros_plan" ? 2.1 : cadre === "plan_taille" ? 1.4 : 1;
  const p = smooth(f / Math.max(1, length));
  if (cam.move === "avance") z *= 1 + 0.06 * p;
  if (cam.move === "recule") z *= 1.06 - 0.06 * p;
  const pa = safeCue(cam.punch);
  if (pa >= 0 && f >= pa) z *= 1 + 0.1 * smooth((f - pa) / 5);
  const fx = cadre === "large" || !cible ? 540 : cible.x;
  const fy = cadre === "large" || !cible ? 960 : cadre === "gros_plan" ? cible.head.y + (cible.isVolt ? 40 : 60) : cible.head.y + (cible.isVolt ? 160 : 330);
  if (studio) { z = (cadre === "gros_plan" ? 1.35 : 1) * (1 + 0.035 * p) * (pa >= 0 && f >= pa ? 1 + 0.08 * smooth((f - pa) / 5) : 1); }
  let tx = 540 - fx * z, ty = (cadre === "gros_plan" ? 1000 : 1000) - fy * z;
  if (studio) { const cy = cadre === "gros_plan" ? 1500 : 960; tx = 540 - 540 * z + Math.sin(f / 40) * 8; ty = cy - cy * z + Math.cos(f / 50) * 8; }
  if (!studio) {
    tx = Math.min(0, Math.max(1080 - 1080 * z, tx));
    ty = Math.min(0, Math.max(1920 - 1920 * z, ty));
  }
  // secousse sur le tampon
  const tAt = safeCue(spec.tampon?.quand);
  const sh = tAt >= 0 ? bump((f - tAt) / 9) : 0;
  tx += sh * Math.sin(f * 2.7) * 12; ty += sh * Math.cos(f * 3.1) * 8;

  // transitions d'entrée
  const tr = spec.transition ?? "coupe";
  const tk = f / 9;
  let wrap: React.CSSProperties = {};
  if (tr === "glisse" && tk < 1) wrap = { transform: `translateX(${(1 - smooth(tk)) * 30}%)`, filter: `blur(${(1 - tk) * 22}px)` };
  if (tr === "whip" && f < 7) { const k = smooth(f / 7); wrap = { transform: `translateX(${(1 - k) * 100}%) skewX(${(1 - k) * -12}deg)`, filter: `blur(${(1 - k) * 30}px)` }; }
  if (tr === "rond" && f < 12) { const k = smooth(f / 12); wrap = { clipPath: `circle(${(k * 120).toFixed(1)}% at 50% 55%)` }; }
  if (tr === "tombe" && f < 12) { const k = R(f, 0, 200, 14); wrap = { transform: `translateY(${((1 - k) * -100).toFixed(2)}%)` }; }
  const rew = tr === "rembobine" && f < 30;
  if (rew) wrap = { filter: `saturate(0.5) contrast(1.15) brightness(${0.9 + 0.1 * Math.sin(f)})`, transform: `translateX(${Math.sin(f * 5) * 6}px)` };

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden", background: studio ? "#0A1B4D" : "#EFE2CF" }}>
      <div style={{ position: "absolute", inset: 0, ...wrap }}>
        <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <StickerDefs />
          <g transform={`translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${z.toFixed(4)})`}>
            {studio && DECORS2[spec.decor as Decor2] ? <DecorIllustre f={frame} decor={spec.decor} teinte={spec.fond} /> : studio ? <StudioFond f={frame} teinte={spec.fond} decor={spec.decor} /> : <SetC f={f} layer="fond" nuit={spec.nuit} enseigne={spec.enseigne} />}
            {state.filter((q) => !q.isVolt).map((q) => (
              <g key={q.id} transform={`translate(${q.x} ${q.y}) scale(${q.taille})`} filter={studio ? (DECORS2[spec.decor as Decor2] ? "url(#ombreDouce)" : "url(#sticker)") : undefined}>
                <Perso t={TENUES[q.m.who] ?? TENUES.artisan} f={f + hash(q.id)} speak={q.speak} talk={q.talk} blink={q.blink} mood={q.mood}
                  pose={q.pose} regarde={q.m.regarde ?? 0} nod={q.nod} shake={q.shake} hop={q.hop} sueur={q.sueur} />
              </g>
            ))}
            {state.filter((q) => q.isVolt).map((q) => (
              <g key={q.id} transform={`translate(${q.x} ${q.y - q.hop}) scale(${q.taille})`} filter={studio ? (DECORS2[spec.decor as Decor2] ? "url(#ombreDouce)" : "url(#sticker)") : undefined}>
                <Volt2DComptoir f={f} speak={q.speak} blink={q.blink} mood={q.mood} regarde={q.m.regarde ?? 0} pattes={studio} casque={!studio} />
              </g>
            ))}
            {!studio && <SetC f={f} layer="devant" nuit={spec.nuit} enseigne={spec.enseigne} />}
            {spec.telephone?.sonne && <TelSonne f={f} />}
          </g>
        </svg>
      </div>
      {spec.avis && <AvisTel a={{ ...spec.avis, reponse_quand: spec.avis.reponse_quand ? safeCue(spec.avis.reponse_quand) : undefined, tampon_quand: spec.avis.tampon_quand ? safeCue(spec.avis.tampon_quand) : undefined }} f={f} at={index === 0 ? -9 : 0} y={spec.avis.y ?? 640} />}
      {spec.vs && <VS f={f} gauche={spec.vs.gauche} droite={spec.vs.droite} droite_quand={spec.vs.deja ? 0 : Math.max(4, safeCue(spec.vs.droite_quand))} deja={!!spec.vs.deja} />}
      {spec.liste && <ListePop f={f} titre={spec.liste.titre} lignes={(spec.liste.lignes ?? []).map((l: any) => ({ texte: l.texte, at: l.quand ? Math.max(0, safeCue(l.quand)) : 0 }))} />}
      {studio && spec.cta && <CtaPop f={f} at={Math.max(0, safeCue(spec.cta.quand))} question={spec.cta.question} mot={spec.cta.mot} sous={spec.cta.sous} />}
      {rew && <Rembobine f={f} />}
      <Habillage2D spec={spec} index={index} f={f} safeCue={safeCue} />
      {spec.accroche && <AccrocheView a={spec.accroche} f={f} len={Math.max(1, length ?? 9999)} />}
    </div>
  );
};

/** le téléphone qui sonne au sol (vibre, ondes) */
const TelSonne: React.FC<{ f: number }> = ({ f }) => {
  const v = Math.sin(f * 2.2) * (Math.floor(f / 12) % 2 ? 1 : 0.2) * 6;
  return (
    <g transform={`translate(${860 + v} 1520) rotate(${v})`}>
      {[0, 1, 2].map((k) => <circle key={k} r={60 + ((f * 3 + k * 30) % 90)} fill="none" stroke="#2F6BFF" strokeWidth="6" opacity={1 - ((f * 3 + k * 30) % 90) / 90} />)}
      <rect x="-36" y="-64" width="72" height="128" rx="14" fill="#1C2230" />
      <rect x="-28" y="-54" width="56" height="100" rx="8" fill="#5FD38A" />
      <path d="M-12 -14 q12 -14 24 0 l-6 8 q-6 -6 -12 0 Z" fill="#fff" />
    </g>
  );
};

const Rembobine: React.FC<{ f: number }> = ({ f }) => {
  const k = smooth(f / 6);
  return (
    <div style={{ position: "absolute", top: 300, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k }}>
      <div style={{ background: "#E5484D", color: "#fff", fontFamily: COND, fontWeight: 700, fontSize: 84, padding: "6px 34px", borderRadius: 14, transform: `rotate(-3deg) scale(${0.8 + 0.2 * back(f / 8)})`, boxShadow: "0 10px 30px rgba(0,0,0,0.25)" }}>
        ◀◀ ON REMBOBINE
      </div>
    </div>
  );
};

/** les éléments au-dessus de l'image : accroche, compteur, notification, tampon, appel à commenter */
const Habillage2D: React.FC<{ spec: any; index: number; f: number; safeCue: (w?: string) => number }> = ({ spec, index, f, safeCue }) => {
  const { reel, fps } = useReel();
  const frame = useCurrentFrame();
  // compteur hérité des plans précédents
  const scenes = reel.words.scenes;
  let cpt: any = null, prev: any = null;
  for (let i = 0; i <= index; i++) {
    const c = reel.config.shots?.[scenes[i].id]?.compteur;
    if (c === false) { cpt = null; continue; }
    if (c) { prev = cpt; cpt = c; }
  }
  const cAt = spec.compteur ? safeCue(spec.compteur.quand) : -1;
  const valeur = cpt ? (spec.compteur && cAt >= 0 && f < cAt && prev ? prev.valeur : cpt.valeur) : 0;
  const cBump = spec.compteur && cAt >= 0 && f >= cAt ? bump((f - cAt) / 10) : 0;

  const titre: string[] | undefined = spec.titre;
  const n = spec.notif;
  // même notification qu'au plan d'avant : elle reste en place (pas de nouvelle entrée)
  const nPrev = index > 0 ? reel.config.shots?.[scenes[index - 1].id]?.notif : undefined;
  const nSuite = !!n && !!nPrev && nPrev.titre === n.titre;
  const nIn = nSuite ? 1 : 0;
  const tp = spec.tampon;
  const tpAt = tp ? safeCue(tp.quand) : -1;
  const cta = spec.cta;
  const ctaAt = cta ? Math.max(0, safeCue(cta.quand)) : -1;
  return (
    <>
      {titre && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
          {titre.map((l, i) => {
            const rouge = /^\*.*\*$/.test(l);
            const k = index === 0 ? 1 : back((f - i * 4) / 9); // plan 1 : l'accroche est là dès la 1re image
            return (
              <div key={i} style={{ background: rouge ? "#E5484D" : "#FFFFFF", color: rouge ? "#FFFFFF" : "#141414", fontFamily: COND, fontWeight: 700, fontSize: Math.min(64, Math.floor(980 / Math.max(1, l.length * 0.46))), whiteSpace: "nowrap",
                textTransform: "uppercase", padding: "2px 22px", lineHeight: 1.15, transform: `scale(${Math.max(0, k)})`, boxShadow: "0 6px 18px rgba(0,0,0,0.18)" }}>
                {l.replace(/^\*|\*$/g, "")}
              </div>
            );
          })}
        </div>
      )}
      {cpt && !titre && (
        <div style={{ position: "absolute", top: 120, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, background: "#FFFFFF", borderRadius: 16, padding: "8px 18px", boxShadow: "0 6px 20px rgba(0,0,0,0.15)",
            fontFamily: COND, fontWeight: 700, fontSize: 42, color: "#141414", transform: `scale(${1 + 0.15 * cBump})` }}>
            <span style={{ background: "#22C55E", color: "#fff", borderRadius: 8, width: 44, height: 44, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 32 }}>✓</span>
            {cpt.label ?? "CLIENTS GARDÉS"}
            <span style={{ background: "#141414", color: "#fff", borderRadius: 8, padding: "0 14px", minWidth: 48, textAlign: "center" }}>{valeur}</span>
          </div>
        </div>
      )}
      {n && (
        <div style={{ position: "absolute", top: cpt && !titre ? 210 : 150, left: 60, right: 60, background: "#FFFFFF", borderRadius: 28, padding: "22px 30px",
          boxShadow: "0 14px 40px rgba(0,0,0,0.18)", fontFamily: "Poppins, sans-serif", transform: `translateY(${(1 - Math.max(nIn, back(f / 10))) * -60}px)`, opacity: Math.max(nIn, smooth(f / 6)) }}>
          <div style={{ fontFamily: COND, fontWeight: 700, fontSize: 40, color: "#141414", letterSpacing: 1, marginBottom: 10 }}>{n.titre}</div>
          {(n.lignes ?? []).map((l: any, i: number) => {
            const at = l.quand ? safeCue(l.quand) : 2 + i * 6;
            if (at < 0 || f < at) return null;
            const k = smooth((f - at) / 7);
            return (
              <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, padding: "10px 0", borderTop: i ? "2px solid #EEF0F3" : undefined, opacity: k, transform: `translateX(${(1 - k) * -30}px)` }}>
                <span style={{ fontSize: 46 }}>{l.icone ?? "💬"}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 34, fontWeight: 700, color: "#141414", lineHeight: 1.2 }}>{l.texte}</div>
                  {l.sous && <div style={{ fontSize: 26, color: "#6B7280", marginTop: 2 }}>{l.sous}</div>}
                </div>
                {l.ok && <span style={{ background: "#22C55E", color: "#fff", width: 48, height: 48, borderRadius: 99, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, fontWeight: 800 }}>✓</span>}
              </div>
            );
          })}
        </div>
      )}
      {tp && tpAt >= 0 && f >= tpAt && (
        <div style={{ position: "absolute", top: 330, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ border: "8px solid #E5484D", color: "#E5484D", background: "rgba(255,255,255,0.9)", fontFamily: COND, fontWeight: 700, fontSize: 96, padding: "0 30px",
            borderRadius: 18, transform: `rotate(-8deg) scale(${1 + 0.6 * (1 - smooth((f - tpAt) / 6))})`, opacity: smooth((f - tpAt) / 3) }}>
            {tp.texte} ✕
          </div>
        </div>
      )}
      {cta && f >= ctaAt && spec.set !== "sk_studio" && (
        <div style={{ position: "absolute", top: 150, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", gap: 14 }}>
          <div style={{ background: "#FFFFFF", color: "#141414", fontFamily: COND, fontWeight: 700, fontSize: 66, padding: "2px 24px", transform: `scale(${back((f - ctaAt) / 9)})` }}>{cta.question}</div>
          <div style={{ background: "#2F6BFF", color: "#FFFFFF", fontFamily: COND, fontWeight: 700, fontSize: 110, padding: "0 40px", borderRadius: 18,
            transform: `scale(${back((f - ctaAt - 6) / 9)}) rotate(-2deg)`, boxShadow: "0 12px 30px rgba(47,107,255,0.45)" }}>« {cta.mot} »</div>
          {cta.sous && <div style={{ background: "#141414", color: "#fff", fontFamily: "Poppins, sans-serif", fontWeight: 600, fontSize: 32, padding: "6px 18px", borderRadius: 10, opacity: smooth((f - ctaAt - 14) / 8) }}>{cta.sous}</div>}
        </div>
      )}
    </>
  );
};

/** un décor illustré (decors2.tsx) + l'humeur du plan en léger voile de couleur (jaune = surprise, rouge = problème) */
const DecorIllustre: React.FC<{ f: number; decor: string; teinte?: string }> = ({ f, decor, teinte }) => {
  const D = DECORS2[decor as Decor2];
  const voile = teinte === "rouge" ? "#E5484D" : teinte === "jaune" ? "#FFB800" : teinte === "nuit" ? "#0A1B4D" : undefined;
  return (
    <g>
      <D f={f} />
      {voile && <rect width="1080" height="1920" fill={voile} opacity="0.22" />}
      <defs><radialGradient id="vigDecor" cx="0.5" cy="0.45" r="0.8"><stop offset="0.6" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity="0.35" /></radialGradient></defs>
      <rect width="1080" height="1920" fill="url(#vigDecor)" />
    </g>
  );
};
