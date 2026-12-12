// The caption: the current line (a block of script.txt), one word appearing per spoken word. Every word already
// said stays WHITE (never grey: grey disappears on a dark T-shirt or a dark photo), the word being said is bolder
// with a small pop. One key word per line (*mot* in script.txt) turns to the accent colour with a small bounce a
// few frames after it is said. An emoji written before a word in script.txt appears with it. A line can sit in the
// top slot or the bottom slot (@bottom / @top in script.txt).
import React from "react";
import { useCurrentFrame } from "remotion";
import { spring } from "remotion";
import { useReel } from "./context";
import { ease, prog } from "./motion";

// Alexy, 28/11 : jamais de guillemets dans les sous-titres (ni « », ni "", ni “ ”), en 2D comme en 3D.
const GUILLEMETS = /[«»“”„‟"‹›]/g;
function sansGuillemets<T extends { w: string }>(ws: T[]): T[] {
  return ws.map((x) => ({ ...x, w: x.w.replace(GUILLEMETS, "").replace(/\s+/g, " ").trim() }));
}

/** mixes two #RRGGBB colours, t = 0 -> a, t = 1 -> b */
const mix = (a: string, b: string, t: number) => {
  const p = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return t < 0.5 ? a : b;
  const [x, y] = [p(a), p(b)];
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * t)).join(",")})`;
};

/** Sous-titre "pilule" : le bout de phrase en cours (2 à 4 mots), en majuscules, dans une pastille bleue EvoRating.
 *  Le mot clé (*mot*) est en bleu foncé sur fond blanc. Une coupure à chaque ponctuation. */
const PillCaption: React.FC = () => {
  const { reel, theme, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps + theme.caption.lead;
  const words = sansGuillemets(reel.words.words);
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].start <= t) cur = i;
  if (cur < 0) return null;
  // fin de parole : on éteint la pastille 0,4 s après le dernier mot de la phrase
  const block = reel.words.blocks[words[cur].block];
  const last = words[block[block.length - 1]];
  if (cur === block[block.length - 1] && t > last.end + 0.4) return null;
  // découpe : d'abord aux ponctuations, puis chaque morceau en parts égales de 5 mots max (jamais 1 mot seul)
  const parts: number[][] = [[]];
  for (const i of block) {
    parts[parts.length - 1].push(i);
    if (/[.,!?;:…]$/.test(words[i].w)) parts.push([]);
  }
  const chunks: number[][] = [];
  for (const p of parts.filter((x) => x.length)) {
    if (chunks.length && (p.length === 1 || chunks[chunks.length - 1].length === 1) && chunks[chunks.length - 1].length + p.length <= 5) { chunks[chunks.length - 1].push(...p); continue; }
    const n = Math.ceil(p.length / 5), size = Math.ceil(p.length / n);
    for (let k = 0; k < p.length; k += size) chunks.push(p.slice(k, k + size));
  }
  const chunk = chunks.find((c) => c.includes(cur)) ?? [cur];
  const start = Math.round((words[chunk[0]].start - theme.caption.lead) * fps);
  const k = prog(frame, start, 5, ease.out);
  const scale = 0.86 + 0.14 * k + 0.04 * Math.sin(Math.PI * k);
  return (
    <div style={{ position: "absolute", top: theme.caption.pill ?? 1330, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ maxWidth: 940, display: "flex", flexWrap: "wrap", justifyContent: "center", alignItems: "center", gap: "0.22em",
        background: "#0066FF", borderRadius: 22, padding: "14px 30px 16px", fontSize: 62, fontWeight: 900, lineHeight: 1.12,
        textTransform: "uppercase", color: "#fff", letterSpacing: "-0.01em", boxShadow: "0 14px 40px rgba(0,30,90,0.45)",
        transform: `scale(${scale.toFixed(3)})`, opacity: k > 0 ? 1 : 0 }}>
        {chunk.map((i) => {
          const w = words[i];
          return w.key ? (
            <span key={i} style={{ background: "#fff", color: "#0B0D12", borderRadius: 12, padding: "0 12px" }}>{w.w}</span>
          ) : (
            <span key={i}>{w.emoji ? `${w.emoji} ` : ""}{w.w}</span>
          );
        })}
      </div>
    </div>
  );
};

/** Sous-titre "film" (comme les références) : la réplique en petit texte blanc, en haut, sans fond, affichée d'un bloc. */
const FilmCaption: React.FC = () => {
  const { reel, theme, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps + 0.05;
  const words = sansGuillemets(reel.words.words);
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].start <= t) cur = i;
  if (cur < 0) return null;
  const block = reel.words.blocks[words[cur].block];
  const first = words[block[0]], last = words[block[block.length - 1]];
  if (t > last.end + 0.35) return null;
  const k = Math.min(1, (t - first.start + 0.05) / 0.12);
  return (
    <div style={{ position: "absolute", top: theme.caption.top, left: 70, right: 70, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      {/* consigne d'Alexy (27/11) : sous-titres parfaits, TOUJOURS sur une seule ligne, bien mis en valeur :
          pastille sombre, mot dit en blanc, mot à venir atténué, mot clé (*mot*) en bleu clair ; la taille se réduit si la ligne est longue */}
      {(() => {
        const txt = block.map((i) => words[i].w).join(" ");
        const size = Math.min(theme.caption.size, Math.floor(900 / Math.max(1, txt.length * 0.56)));
        return (
          <div style={{ fontFamily: "Poppins, system-ui, sans-serif", fontSize: size, fontWeight: theme.caption.weight, whiteSpace: "nowrap", lineHeight: 1.2,
            background: "rgba(5,8,20,0.55)", borderRadius: 18, padding: "10px 26px", boxShadow: "0 6px 24px rgba(0,0,0,0.35)",
            textShadow: "0 2px 8px rgba(0,0,0,0.7)", opacity: k, transform: `scale(${0.96 + 0.04 * k})` }}>
            {block.map((i, n) => (
              <span key={i} style={{ color: words[i].key ? "#6EA8FF" : "#FFFFFF", opacity: words[i].start <= t ? 1 : 0.5 }}>{n ? " " : ""}{words[i].w}</span>
            ))}
          </div>
        );
      })()}
    </div>
  );
};

export const Caption: React.FC = () => {
  const { theme, reel, fps } = useReel();
  // pas de sous-titre sur l'écran de fin (il parle de lui-même)
  const t = useCurrentFrame() / fps;
  const sc = [...reel.words.scenes].reverse().find((x) => x.from <= t);
  if (sc && reel.config.shots?.[sc.id]?.card?.type === "fin") return null;
  // Alexy 12/12 : pendant le plan du titre d'accroche, le titre est seul à l'écran (pas de sous-titre par-dessus)
  if (sc && (reel.config.shots?.[sc.id] as any)?.accroche && !String(reel.config.shots?.[sc.id]?.set ?? "").startsWith("sk_")) return null;
  if (theme.caption.style === "aucun") return null; // le plan affiche lui-même sa phrase (style explicatif)
  if (theme.caption.style === "boite") return <BoiteCaption />;
  if ((theme.caption.style as string) === "pop") return <PopCaption />;
  return theme.caption.style === "ligne" ? <LineCaption /> : theme.caption.style === "pilule" ? <PillCaption /> : <FilmCaption />;
};

const LineCaption: React.FC = () => {
  const { reel, theme, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps + theme.caption.lead;
  const words = sansGuillemets(reel.words.words);
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].start <= t) cur = i;
  if (cur < 0) return null;
  const blockIndex = words[cur].block;
  const block = reel.words.blocks[blockIndex];
  const slot = reel.words.slots?.[blockIndex] ?? "top";
  const startFrame = Math.round((words[cur].start - theme.caption.lead) * fps);
  const popK = 1 + 0.08 * (1 - prog(frame, startFrame, 6, ease.out));
  const mk = theme.marker;
  return (
    <div style={{ position: "absolute", top: slot === "bottom" ? theme.caption.bottom : theme.caption.top, left: 0, right: 0, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div
        style={{
          width: theme.caption.width,
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "baseline",
          columnGap: "0.2em",
          rowGap: "0.1em",
          fontSize: theme.caption.size,
          lineHeight: 1.22,
          textAlign: "center",
          textShadow: "0 3px 16px rgba(0,0,0,0.7)",
          letterSpacing: "-0.015em",
        }}
      >
        {block.map((i) => {
          const w = words[i];
          const said = i <= cur;
          const active = i === cur;
          const wordStart = Math.round((w.start - theme.caption.lead) * fps);
          const lit = w.key && mk.style !== "none" ? prog(frame, wordStart + mk.delay, mk.draw, ease.out) : 0;
          // "color": the key word bounces once as it turns to the accent colour
          const bounce = w.key && mk.style === "color" ? 1 + 0.1 * Math.sin(Math.PI * prog(frame, wordStart + mk.delay, mk.draw + 4, ease.linear)) : 1;
          const scale = (active ? popK : 1) * bounce;
          const color = mk.style === "color" && lit > 0 ? mix(theme.ink, mk.color, lit) : theme.ink;
          const bold = active || w.key;
          return (
            <span key={i} style={{ position: "relative", display: "inline-block", opacity: said ? 1 : 0, margin: w.key ? "0 0.14em" : 0 }}>
              {/* the bold version reserves the place, so the line never moves when a word gets bold or thin */}
              <span style={{ position: "relative", display: "inline-block", visibility: "hidden", fontWeight: theme.caption.activeWeight }}>
                {w.emoji ? <span style={{ marginRight: "0.22em" }}>{w.emoji}</span> : null}
                {w.w}
              </span>
              <span
                style={{
                  position: "absolute", left: 0, right: 0, top: 0, textAlign: "center", whiteSpace: "nowrap", color,
                  fontWeight: bold ? theme.caption.activeWeight : theme.caption.weight,
                  transform: scale !== 1 ? `scale(${scale.toFixed(3)})` : undefined,
                }}
              >
                {w.emoji ? <span style={{ marginRight: "0.22em", textShadow: "none" }}>{w.emoji}</span> : null}
                {w.w}
              </span>
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** Sous-titre du style 2D « saynète » (vidéos modèles d'Alexy, 27/11) : MAJUSCULES serrées (Oswald) dans une case,
 *  bleue quand Volt parle, noire pour les autres, le nom de celui qui parle en petit au-dessus ; toujours une seule ligne. */
const BoiteCaption: React.FC = () => {
  const { reel, theme, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps + 0.05;
  const words = sansGuillemets(reel.words.words);
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].start <= t) cur = i;
  if (cur < 0) return null;
  const block = reel.words.blocks[words[cur].block];
  const last = words[block[block.length - 1]];
  if (t > last.end + 0.35) return null;
  const first = words[block[0]];
  const k = Math.min(1, (t - first.start + 0.05) / 0.1);
  const spk = (words[cur].spk ?? "").toLowerCase();
  const noms: Record<string, string> = (reel.config as any).noms ?? {};
  const nom = noms[spk] ?? spk.toUpperCase();
  const txt = block.map((i) => words[i].w).join(" ").toUpperCase();
  const size = Math.min(theme.caption.size, Math.floor(940 / Math.max(1, txt.length * 0.42)));
  const bleu = spk === "volt";
  return (
    <div style={{ position: "absolute", top: theme.caption.top, left: 40, right: 40, display: "flex", flexDirection: "column", alignItems: "center", pointerEvents: "none" }}>
      {nom && <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 600, fontSize: 24, letterSpacing: 2, color: "#fff", background: "rgba(20,20,20,0.85)", padding: "1px 12px", borderRadius: 6, marginBottom: 4 }}>{nom}</div>}
      <div style={{ fontFamily: "Oswald, sans-serif", fontWeight: 700, fontSize: size, lineHeight: 1.15, whiteSpace: "nowrap", color: "#FFFFFF",
        background: bleu ? "#2F6BFF" : "#141414", padding: "4px 22px", borderRadius: 8, transform: `scale(${0.9 + 0.1 * k})`, opacity: k,
        boxShadow: "0 8px 22px rgba(0,0,0,0.25)" }}>
        {block.map((i, n) => <span key={i} style={{ color: words[i].key ? (bleu ? "#FFE066" : "#6EA8FF") : "#FFFFFF" }}>{n ? " " : ""}{words[i].w.toUpperCase()}</span>)}
      </div>
    </div>
  );
};

/** Sous-titre « pop » du style 2D EvoRating (Alexy 28/11 : viral, fluide) : 1 à 4 mots au centre, chaque mot surgit quand il
 *  est dit (ressort), blanc très gras avec un contour sombre épais, le *mot clé* en jaune et plus gros. Toujours une ligne. */
const PopCaption: React.FC = () => {
  const { reel, theme, fps } = useReel();
  const frame = useCurrentFrame();
  const t = frame / fps + 0.04;
  const words = sansGuillemets(reel.words.words);
  let cur = -1;
  for (let i = 0; i < words.length; i++) if (words[i].start <= t) cur = i;
  if (cur < 0) return null;
  const block = reel.words.blocks[words[cur].block];
  const last = words[block[block.length - 1]];
  if (t > last.end + 0.3) return null;
  const txt = block.map((i) => words[i].w).join(" ");
  const size = Math.min(theme.caption.size, Math.floor(960 / Math.max(1, txt.length * 0.6)));
  return (
    <div style={{ position: "absolute", top: theme.caption.top, left: 30, right: 30, display: "flex", justifyContent: "center", pointerEvents: "none" }}>
      <div style={{ whiteSpace: "pre", fontFamily: "Poppins, sans-serif", fontWeight: 900, fontSize: size, lineHeight: 1.1, letterSpacing: -1, wordSpacing: size * 0.22 }}>
        {block.map((i, n) => {
          const w = words[i];
          const at = Math.round(w.start * fps);
          if (frame < at - 1) return <React.Fragment key={i}>{n ? " " : ""}<span style={{ opacity: 0, display: "inline-block" }}>{w.w}</span></React.Fragment>;
          const k = spring({ frame: frame - at + 1, fps, config: { stiffness: 320, damping: 14, mass: 0.6 } });
          const actif = i === cur;
          return (
            <React.Fragment key={i}>{n ? " " : ""}<span style={{ display: "inline-block", color: w.key ? "#FFD23F" : "#FFFFFF", WebkitTextStroke: "14px #0A1B4D", paintOrder: "stroke fill",
              transform: `scale(${Math.min(1.06, 0.4 + 0.6 * k)}) translateY(${(1 - k) * 30}px)`, fontSize: w.key ? size * 1.08 : size,
              textShadow: "0 8px 0 rgba(10,27,77,0.55)" }}>{w.w}</span></React.Fragment>
          );
        })}
      </div>
    </div>
  );
};
