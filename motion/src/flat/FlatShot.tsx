// Un plan en 2D (dessin plat, façon motion design), piloté par le même JSON que les plans 3D :
// reel.json > shots > <scène> = { "set": "flat_bureau", "cast": [...], "cam": {...}, "card": {...}, "textes": [...] }.
// Un décor dont le nom commence par "flat_" passe ici au lieu du moteur 3D (voir Video.tsx).
// Coordonnées : le décor fait 1080 x 1920 ; un personnage est placé par "x" (centre, en px) ; la caméra est un zoom
// sur un personnage (gros_plan), sur les deux (deux) ou sur tout le décor (large).
import React from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { useReel, useScene, norm } from "../context";
import { Card, HoloCtx } from "../ui/Cards";
import { FinPlein, SmsPlein } from "../ui/Plein";
import { TextOverlay, ShotOverride, type ShotSpec, type Mood } from "../three/Shot";
import { FLAT_SETS, FLAT_SPOTS, type FlatSetId } from "./sets";
import { Artisan, Volt2D, type Look } from "./people";

const hash = (s: string) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 7);
const smooth = (x: number) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
const bump = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));

export const isFlat = (spec?: { set?: string }) => !!spec?.set && String(spec.set).startsWith("flat_");

export const FlatShot: React.FC<{ spec: ShotSpec }> = ({ spec: spec0 }) => {
  const over = React.useContext(ShotOverride);
  const spec: ShotSpec = over ? { ...spec0, ...over, cam: { ...(spec0.cam ?? {}), ...(over.cam ?? {}) } } : spec0;
  const { reel } = useReel();
  const { f, cue, length, s } = useScene();
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const t = frame / fps;
  const setId = spec.set as unknown as FlatSetId;
  const SetC = FLAT_SETS[setId] ?? FLAT_SETS.flat_bureau;
  const spots = FLAT_SPOTS[setId] ?? FLAT_SPOTS.flat_bureau;
  const cast = spec.cast ?? [];
  const safeCue = (w?: string) => { if (!w) return -1; try { return cue(w); } catch { return -1; } };

  // ---- qui parle et l'énergie de sa voix (bouche)
  let spk: string | undefined;
  for (const w of reel.words.words) if (w.start - 0.05 <= t && t <= w.end + 0.15) spk = w.spk;
  const mouth = reel.config.mouth;
  const env = (id: string, ff: number) => {
    if (!mouth) return 0;
    const arr = mouth.data[id] ?? mouth.data[norm(id)];
    return arr ? arr[Math.max(0, Math.min(arr.length - 1, Math.round((ff / fps) * mouth.fps)))] ?? 0 : 0;
  };
  const speaking = (id: string) => !!spk && norm(spk) === norm(id);
  const speakOf = (id: string) => (speaking(id) ? Math.min(1, env(id, frame) * 1.5) : 0);
  const talkOf = (id: string) => {
    if (!speaking(id)) return 0;
    let sum = 0;
    for (let k = -7; k <= 7; k++) sum += env(id, frame + k);
    return Math.min(1, (sum / 15) * 1.7);
  };

  // ---- état de chaque personnage (humeur, pose, réactions, emote)
  const state = cast.map((m) => {
    let mood: Mood = m.mood ?? "neutre";
    let pose = m.pose ?? "debout";
    let regarde = m.regarde;
    let hop = 0, nod = 0, shake = 0, lean = 0, tilt = 0, jitter = 0;
    let emote: { icon: string; k: number } | undefined;
    for (const a of m.actions ?? []) {
      const at = safeCue(a.quand);
      if (at < 0 || f < at) continue;
      const dt = f - at;
      if (a.pose) pose = a.pose;
      if (a.mood) mood = a.mood;
      if (a.regarde) regarde = a.regarde;
      const k = dt / 14;
      if (a.reaction === "sursaut") hop += 26 * bump(dt / 10);
      if (a.reaction === "hoche") nod += 10 * Math.sin(k * Math.PI * 4) * (k < 1 ? 1 : 0);
      if (a.reaction === "non") shake += 9 * Math.sin(k * Math.PI * 4) * (k < 1 ? 1 : 0);
      if (a.reaction === "soupir") lean += 18 * bump(dt / 24);
      if (a.reaction === "rit") { hop += 6 * Math.abs(Math.sin(dt / 2.5)) * (dt < 30 ? 1 : 0); tilt += 5 * bump(dt / 30); }
      if (a.reaction === "tremble") jitter = dt < 20 ? 1 : 0;
      if (a.emote && dt < s(1.6)) emote = { icon: a.emote, k: dt };
    }
    return { m, mood, pose, regarde, hop, nod, shake, lean, tilt, jitter, emote };
  });

  // ---- placement : "x" en px (défaut : la place du décor pour ce type de personnage)
  const placeOf = (m: (typeof cast)[number]) => {
    const sp = spots[m.who === "volt" ? "volt" : "artisan"];
    return { x: m.x !== undefined && Math.abs(m.x) > 5 ? m.x : sp.x, y: sp.y };
  };
  const headOf = (id: string) => {
    const m = cast.find((c) => c.id === id);
    if (!m) return { x: 540, y: 900 };
    const p = placeOf(m);
    return m.who === "volt" ? { x: p.x, y: p.y - 130 } : { x: p.x, y: p.y };
  };

  // ---- caméra : zoom + recadrage, mouvement lent pendant le plan
  const cam = spec.cam ?? {};
  const cadre = cam.cadre ?? "deux";
  const ons = Array.isArray(cam.on) ? cam.on : cam.on ? [cam.on] : cast.map((c) => c.id);
  const pts = ons.map(headOf);
  const cx = pts.length ? pts.reduce((a, p) => a + p.x, 0) / pts.length : 540;
  const cy = pts.length ? pts.reduce((a, p) => a + p.y, 0) / pts.length : 900;
  // cadrage : gros plan = la tête à 820 px du haut ; deux / plan taille / large = le bureau vers 1580 px
  const deskY = spots.desk;
  let scale = cadre === "gros_plan" ? 2.0 : cadre === "plan_taille" ? 1.45 : cadre === "large" ? 1.0 : 1.4;
  let fx = cadre === "large" ? 540 : cx;
  const onlyVolt = ons.length > 0 && ons.every((id) => cast.find((c) => c.id === id)?.who === "volt");
  let fy = cadre === "gros_plan" && !onlyVolt ? cy - (820 - 960) / scale : deskY - (1580 - 960) / scale;
  const p = smooth(f / Math.max(1, length));
  const mv = cam.move ?? "fixe";
  if (mv === "avance") scale *= 1 + 0.07 * p;
  if (mv === "recule") scale *= 1.07 - 0.07 * p;
  if (mv === "gauche") fx -= 50 * p;
  if (mv === "droite") fx += 50 * p;
  if (mv === "monte") fy -= 50 * p;
  if (mv === "descend") fy += 50 * p;
  // coup de zoom sur un mot (punch)
  const pa = safeCue(cam.punch);
  if (pa >= 0 && f >= pa) scale *= 1 + 0.12 * smooth((f - pa) / 6);
  // secousse sur un tampon / un texte choc
  let shakeCam = 0;
  for (const tx of spec.textes ?? []) { const at = safeCue(tx.quand); if (at >= 0 && (tx.style === "tampon" || tx.style === "impact")) shakeCam += bump((f - at) / 8); }
  const sx = 540 + (cam.angle ?? 0) * 2; // "angle" décale légèrement le cadrage
  const screenY = 960;
  // jamais de bord vide : le décor couvre toujours l'écran
  const minS = 1;
  scale = Math.max(minS, scale);
  let tx0 = sx - fx * scale, ty0 = screenY - fy * scale;
  tx0 = Math.min(0, Math.max(width - 1080 * scale, tx0));
  ty0 = Math.min(0, Math.max(height - 1920 * scale, ty0));
  tx0 += shakeCam * Math.sin(f * 2.7) * 10;
  ty0 += shakeCam * Math.cos(f * 3.3) * 7;

  // ---- transitions d'entrée
  const tr = spec.transition ?? "coupe";
  const tk = f / 8;
  let wrap: React.CSSProperties = {};
  if (tr === "fouet" && tk < 1) wrap = { transform: `translateX(${(1 - smooth(tk)) * 35}%)`, filter: `blur(${(1 - tk) * 28}px)` };
  if (tr === "zoom" && tk < 1) wrap = { transform: `scale(${1 + (1 - smooth(tk)) * 0.25})`, filter: `blur(${(1 - tk) * 14}px)` };
  const flou = spec.flou ?? 0;

  return (
    <div style={{ position: "absolute", inset: 0, background: "#141B33", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, ...wrap }}>
        <div style={{ position: "absolute", inset: 0, filter: flou > 0 ? `blur(${flou * 14}px) brightness(${1 - flou * 0.45})` : undefined }}>
          <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0 }}>
            <g transform={`translate(${tx0.toFixed(2)} ${ty0.toFixed(2)}) scale(${scale.toFixed(4)})`}>
              <SetC f={frame} layer="fond" />
              {state.map((q) => {
                const { m } = q;
                const pos = placeOf(m);
                const other = q.regarde ?? cast.find((c) => c.id !== m.id)?.id;
                const op = other ? headOf(other) : undefined;
                const lookX = op ? Math.max(-1, Math.min(1, (op.x - pos.x) / 300)) : 0;
                const blink = ((frame + hash(m.id) * 5) % 97) < 4 ? 1 : 0;
                const jx = q.jitter ? Math.sin(frame * 3) * 4 : 0;
                return (
                  <g key={m.id} transform={`translate(${(pos.x + jx).toFixed(1)} ${(pos.y - q.hop).toFixed(1)})`}>
                    {m.who === "volt"
                      ? <Volt2D f={frame + hash(m.id)} speak={speakOf(m.id)} blink={blink} mood={q.mood} lookX={lookX} />
                      : <Artisan f={frame + hash(m.id)} look={(m as any).look as Look | undefined} speak={speakOf(m.id)} talk={talkOf(m.id)} blink={blink}
                          mood={q.mood} lookX={lookX} pose={q.pose} nod={q.nod} shake={q.shake} lean={q.lean} tilt={q.tilt} />}
                    {q.emote && (
                      <g transform={`translate(${m.who === "volt" ? 120 : 140} ${(m.who === "volt" ? -300 : -170) - smooth(q.emote.k / 10) * 30}) scale(${smooth(q.emote.k / 8)})`}>
                        <circle r="58" fill="#fff" />
                        <text y="22" textAnchor="middle" fontSize="64">{q.emote.icon}</text>
                      </g>
                    )}
                  </g>
                );
              })}
              <SetC f={frame} layer="devant" />
            </g>
          </svg>
        </div>
      </div>
      {spec.card && (spec.card.type === "fin" ? <FinPlein spec={spec.card} /> : spec.card.type === "sms" && (spec.card as any).plein ? <SmsPlein spec={spec.card} />
        : <HoloCtx.Provider value={!!(spec.card as any).holo}><Card spec={spec.card} /></HoloCtx.Provider>)}
      {(spec.textes ?? []).map((tx, k) => <TextOverlay key={k} tx={tx} at={tx.quand ? safeCue(tx.quand) : 0} f={f} />)}
      {tr === "flash" && f < 8 && <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 1 - f / 8 }} />}
      {tr === "noir" && f < 10 && <div style={{ position: "absolute", inset: 0, background: "#000", opacity: 1 - f / 10 }} />}
    </div>
  );
};
