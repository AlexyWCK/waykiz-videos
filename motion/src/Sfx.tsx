// Les bruitages, posés automatiquement sur les événements des plans.
// Grammaire constante (un rôle = un sens), sons de public/sfx/palette (Kenney CC0, Mixkit, sons générés, voir LICENCES.md).
// Règles : jamais deux sons en même temps, jamais de souffle ni de glitch, le même rôle tourne entre 3 prises.
import React from "react";
import { Audio, Sequence, staticFile } from "remotion";
import { type Reel, wordFrame } from "./context";

type Role = "succes" | "carte" | "clic" | "coche" | "compteur" | "entree" | "frappe" | "glisse" | "impact" | "mot" | "notif" | "tampon" | "trace" | "transition" | "sonnerie" | "rate";
type Ev = { at: number; role: Role; prio: number };

// gain en dB (palette du pack, +6 dB pour passer au-dessus de la musique, la voix reste devant)
const GAIN: Record<Role, number> = {
  carte: -8, clic: -12, coche: -12, compteur: -12, entree: -15, frappe: -13, glisse: -9, impact: -4, mot: -10, notif: -6,
  tampon: -2, trace: -9, transition: -10, sonnerie: -6, rate: -6, succes: -7,
};
// sons Openverse (CC0, mesurés et choisis par scripts/sfx_openverse.py) ; repli sur l'ancienne palette s'il en manque un
// Consigne d'Alexy (23/11/2026) : « un grésillement dès qu'on passe au motion design » = les sons à base de bruit
// (papier « carte », clic sec « clic », frappe au clavier). Interdits : seulement des sons TONALS et doux (whoosh, pop, notes).
// Avant d'ajouter un son : planéité spectrale < 0.15 et moins de 30 % d'aigus (> 5 kHz), mesurées comme dans scripts/sfx_controle.py.
const OV: Partial<Record<Role, string>> = {
  transition: "whoosh", tampon: "tampon", impact: "impact", entree: "pop", carte: "whoosh", coche: "pop", notif: "sms",
  rate: "rate", succes: "succes", sonnerie: "sonnerie", frappe: "pop", clic: "pop", mot: "pop", glisse: "whoosh", compteur: "pop", trace: "whoosh",
};
// rôles qui ne sonnent plus jamais (tous ceux qui jouaient un whoosh)
const SANS_SON = new Set<Role>(["transition", "carte", "glisse", "trace"]);
const FILE = (role: Role, k: number) =>
  OV[role] ? `sfx/ov/${OV[role]}.wav` : role === "sonnerie" ? "sfx/sonnerie.wav" : role === "rate" ? "sfx/rate.wav" : `sfx/palette/${role}-${(k % 3) + 1}.wav`;

export function sfxEvents(reel: Reel, fps: number): Ev[] {
  const ev: Ev[] = [];
  const scenes = reel.words.scenes;
  const cueAbs = (word: string | undefined, si: number) => (word ? wordFrame(reel, word, 1, fps, si) : -1);
  scenes.forEach((sc, si) => {
    const shot = reel.config.shots?.[sc.id];
    if (!shot) return;
    const from = Math.round(sc.from * fps);
    const tr = shot.transition ?? "coupe";
    // plus AUCUN son aux changements de plan (Alexy, 24/11 : « un grésillement entre chaque changement d'image ») :
    // mesuré sur 2026-11-25-avis-astuce, les pics d'aigus tombaient 0,04 s après chaque début de plan = le whoosh de transition.
    for (const tx of shot.textes ?? []) {
      const at = tx.quand ? cueAbs(tx.quand, si) : from + 2;
      if (at < 0) continue;
      const st = tx.style ?? "impact";
      ev.push({ at, role: st === "tampon" ? "tampon" : st === "impact" ? "impact" : "entree", prio: st === "tampon" ? 3 : 2 });
    }
    for (const o of shot.objets ?? []) {
      if (o.type === "telephone" && o.sonne) {
        const a = cueAbs(o.sonne[0], si);
        const b = o.sonne[1] ? cueAbs(o.sonne[1], si) : Math.round(sc.to * fps);
        for (let k = a; a >= 0 && k < b && k < a + fps * 4; k += Math.round(fps * 1.6)) ev.push({ at: k, role: "sonnerie", prio: 1 });
      }
    }
    // compteur : un tic quand il change
    const cpt = shot.compteur;
    if (cpt && cpt.quand) { const at = cueAbs(cpt.quand, si); if (at >= 0) ev.push({ at, role: cpt.bon ? "succes" as Role : "rate", prio: 3 }); }
    for (const m of shot.cast ?? []) for (const a of m.actions ?? []) if (a.emote) { const at = cueAbs(a.quand, si); if (at >= 0) ev.push({ at, role: "clic", prio: 0 }); }
    // style explicatif : un pop doux par élément qui arrive, un whoosh à chaque plan, un succès sur les compteurs verts
    if (shot.set === "explication") {
      for (const el of shot.elements ?? []) {
        const at = el.quand ? cueAbs(el.quand, si) : from + 2;
        if (at < 0) continue;
        ev.push({ at, role: el.type === "compteur" ? (el.couleur === "vert" ? "succes" : "impact") : "entree", prio: el.type === "compteur" ? 3 : 2 });
        for (const m of el.messages ?? []) { const a2 = cueAbs(m.quand, si); if (a2 >= 0) ev.push({ at: a2, role: "notif", prio: 2 }); }
      }
    }
    // style 2D « saynète » : tampon, lignes de notification, compteur qui monte, téléphone qui sonne
    if (String(shot.set ?? "").startsWith("sk_")) {
      const sk: any = shot;
      if (sk.tampon) { const at = cueAbs(sk.tampon.quand, si); if (at >= 0) ev.push({ at, role: "tampon", prio: 3 }); }
      for (const l of sk.notif?.lignes ?? []) { const at = l.quand ? cueAbs(l.quand, si) : -1; if (at >= 0) ev.push({ at, role: l.ok ? "succes" : "notif", prio: 2 }); }
      if (sk.compteur && sk.compteur.quand) { const at = cueAbs(sk.compteur.quand, si); if (at >= 0) ev.push({ at, role: "succes", prio: 3 }); }
      if (sk.telephone?.sonne) for (let k = from + 4; k < Math.round(sc.to * fps) && k < from + fps * 3; k += Math.round(fps * 1.4)) ev.push({ at: k, role: "sonnerie", prio: 1 });
      if (sk.cta) { const at = cueAbs(sk.cta.quand, si); if (at >= 0) ev.push({ at: at + 6, role: "impact", prio: 2 }); }
    }
    const c = shot.card;
    if (c) {
      const items: { quand?: string; ok?: boolean }[] = c.lignes ?? c.messages ?? c.items ?? c.points ?? [];
      for (const it of items) {
        const at = cueAbs(it.quand, si);
        if (at < 0) continue;
        ev.push({ at, role: c.type === "sms" ? "notif" : it.ok === false ? "clic" : c.type === "liste" ? "coche" : "entree", prio: 2 });
      }
      if (c.type === "avis" || c.type === "devis") { const at = cueAbs(c.quand, si); if (at >= 0) ev.push({ at, role: "impact", prio: 2 }); }
      if (c.type === "appel") ev.push({ at: from + 4, role: "sonnerie", prio: 1 });
      if (c.type === "chiffre") ev.push({ at: from + 6, role: "compteur", prio: 2 });
      if (c.type === "fin") {
        // mêmes instants que FinPlein : logo, frappe du mot, clic Envoyer, clic Suivre
        const tType = Math.max(from + 28, cueAbs(c.quand, si));
        const c1 = tType + (c.mot?.length ?? 5) * 3 + 14;
        ev.push({ at: from + 1, role: "impact", prio: 3 }, { at: tType, role: "frappe", prio: 2 }, { at: c1, role: "clic", prio: 3 }, { at: c1 + 2, role: "coche", prio: 2 }, { at: c1 + 26, role: "clic", prio: 3 }, { at: c1 + 28, role: "notif", prio: 2 });
      }
    }
  });
  // un seul son à la fois : au plus un événement par fenêtre de 6 images, on garde le plus important
  ev.sort((a, b) => a.at - b.at || b.prio - a.prio);
  const out: Ev[] = [];
  const debuts = scenes.map((sc) => Math.round(sc.from * fps));
  for (const e of ev) {
    if (e.at < 0) continue;
    if (SANS_SON.has(e.role)) continue;
    if (e.role !== "impact" && debuts.some((d) => d > 0 && e.at >= d - 2 && e.at < d + 8)) continue;
    const last = out[out.length - 1];
    if (last && e.at - last.at < 6) { if (e.prio > last.prio) out[out.length - 1] = e; continue; }
    out.push(e);
  }
  return out;
}

const AMBIANCE: Record<string, string> = { chantier: "ambiance_chantier", cuisine: "ambiance_maison", salon: "ambiance_maison", bureau_nuit: "ambiance_maison", atelier: "ambiance_chantier" };

export const Sfx: React.FC<{ reel: Reel; fps: number }> = ({ reel, fps }) => {
  const turn: Record<string, number> = {};
  const scenes = reel.words.scenes;
  return (
    <>
      {/* ambiance de fond de chaque décor (très bas) : le lieu "sonne" vrai, jamais de silence numérique */}
      {scenes.map((sc, i) => {
        const shot = reel.config.shots?.[sc.id];
        const amb = shot && !shot.card?.type?.startsWith("fin") ? AMBIANCE[shot.set] : undefined;
        if (!amb) return null;
        const from = Math.round(sc.from * fps), to = Math.round((scenes[i + 1]?.from ?? sc.to) * fps);
        return (
          <Sequence key={`amb${i}`} from={from} durationInFrames={Math.max(1, to - from)} layout="none">
            <Audio src={staticFile(`sfx/ov/${amb}.wav`)} startFrom={Math.round((i * 2.3 % 6) * fps)} volume={0.5} />
          </Sequence>
        );
      })}
      {sfxEvents(reel, fps).map((e, k) => {
        const n = (turn[e.role] = (turn[e.role] ?? -1) + 1);
        return (
          <Sequence key={k} from={Math.max(0, e.at - 1)} durationInFrames={fps * 2} layout="none">
            <Audio src={staticFile(FILE(e.role, n))} volume={Math.pow(10, GAIN[e.role] / 20)} />
          </Sequence>
        );
      })}
    </>
  );
};
