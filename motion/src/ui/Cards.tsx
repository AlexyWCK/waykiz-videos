// Cartes d'interface en verre (style tableau de bord) posées sur un plan 3D assombri.
// Chaque élément apparaît sur son mot ("quand"), un compteur compte et atterrit sur son mot.
import React from "react";
import { staticFile } from "remotion";
import { useScene } from "../context";
import { countTo, ease, pop, prog, slideIn } from "../motion";

type Q = { quand?: string };
export type CardSpec =
  | ({ type: "fenetre"; titre: string; lignes: ({ icone?: string; texte: string; sous?: string; etat?: "ok" | "on" | "off" | "rate" } & Q)[] })
  | ({ type: "liste"; titre: string; sous?: string; lignes: ({ gauche?: string; texte: string; ok?: boolean } & Q)[]; compteur?: { label: string; de?: number; a: number } & Q })
  | ({ type: "chiffre"; titre: string; sous?: string; valeur: number; suffixe?: string; label?: string; anneau?: number; note?: string } & Q)
  | ({ type: "sms"; titre?: string; messages: ({ sens: "recu" | "envoye" | "systeme"; texte: string } & Q)[] })
  | ({ type: "appel"; nom: string; statut?: string; manque?: string } & Q)
  | ({ type: "avis"; nom: string; etoiles_de: number; etoiles_a: number; avis_de: number; avis_a: number; note?: string } & Q)
  | ({ type: "badges"; titre: string; sous?: string; items: ({ texte: string; sous?: string; couleur?: string } & Q)[]; note?: string })
  | ({ type: "devis"; titre: string; client: string; montant: string; statut: string; couleur?: string } & Q)
  | ({ type: "annonce"; etiquette: string; titre: string; points: ({ texte: string } & Q)[] })
  | ({ type: "fin"; mot: string; promesse?: string; bouton?: string } & Q);

/** le logo EvoRating (étoile + nom), redessiné en vectoriel aux couleurs du site */
export const Logo: React.FC<{ size?: number; dark?: boolean }> = ({ size = 56 }) => (
  // le vrai logo EvoRating (étoile + filet + nom, en blanc), vectorisé depuis evorating.com
  <img src={staticFile("marque/logo-blanc.svg")} style={{ height: size * 1.55, width: "auto", display: "block" }} />
);

const C = { panel: "rgba(14,14,23,0.94)", line: "rgba(255,255,255,0.1)", ink: "#F7F7F8", dim: "#A1A1AA", good: "#22C55E", bad: "#FF4D5A", acc: "#6EA8FF", blue: "#0066FF" };

/** carte en hologramme : verre bleu translucide, bord cyan lumineux, légère scintillation (comme les références) */
export const HoloCtx = React.createContext(false);

const Panel: React.FC<{ titre?: string; sous?: string; children: React.ReactNode; top?: number }> = ({ titre, sous, children, top = 520 }) => {
  const { f, s } = useScene();
  const holo = React.useContext(HoloCtx);
  const flick = holo ? 0.92 + 0.08 * Math.sin(f * 1.7) * Math.sin(f * 0.31) : 1;
  const k = Math.min(1, f / Math.max(1, s(0.35)));
  return (
    <div style={{ position: "absolute", left: holo ? 110 : 70, right: holo ? 110 : 70, top: holo ? 430 : top, borderRadius: holo ? 22 : 32,
      background: holo ? "linear-gradient(180deg, rgba(20,60,140,0.55), rgba(10,30,80,0.6))" : C.panel,
      border: holo ? "2px solid rgba(110,200,255,0.9)" : `2px solid ${C.line}`,
      boxShadow: holo ? "0 0 40px rgba(80,180,255,0.55), inset 0 0 30px rgba(80,180,255,0.25)" : "0 40px 90px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.08)",
      padding: holo ? "34px 38px 38px" : "44px 46px 50px", color: C.ink, opacity: holo ? flick : undefined,
      fontFamily: "Poppins, system-ui, sans-serif",
      ...(holo ? { transform: `scaleY(${0.05 + 0.95 * (1 - Math.pow(1 - k, 3))})`, transformOrigin: "50% 100%" } : slideIn(f, 0, s(0.35), 0, 70)) }}>
      {titre && (
        <div style={{ display: "flex", alignItems: "center", gap: 20, marginBottom: 30 }}>
          <div style={{ width: 54, height: 54, borderRadius: 16, background: C.blue, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 30, color: "#fff" }}>☆</div>
          <div>
            <div style={{ fontSize: 44, fontWeight: 800, lineHeight: 1.05 }}>{titre}</div>
            {sous && <div style={{ fontSize: 26, color: C.dim, marginTop: 4 }}>{sous}</div>}
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

export const Card: React.FC<{ spec: CardSpec }> = ({ spec }) => {
  const sc = useScene();
  const { f, s } = sc;
  const at = (w: string | undefined, fallback: number) => { if (!w) return fallback; try { return sc.cue(w); } catch { return fallback; } };
  const step = (k: number, n: number) => s(0.35) + Math.round(((sc.length - s(0.9)) * k) / Math.max(1, n));

  switch (spec.type) {
    case "fenetre": {
      // fenêtre d'application sombre (façon macOS) : on montre le vrai outil, ligne par ligne
      const n = spec.lignes.length;
      // la fenêtre arrive avec sa première ligne, jamais vide à l'écran (contrôle du 24/11 : « fenêtre vide »)
      const debut = Math.max(0, Math.min(...spec.lignes.map((l, i) => at(l.quand, step(i, n)))) - s(0.25));
      const k = Math.min(1, Math.max(0, f - debut) / Math.max(1, s(0.3)));
      return (
        <div style={{ position: "absolute", left: 90, right: 90, top: 430, borderRadius: 26, background: "rgba(30,27,28,0.96)", border: "1.5px solid rgba(255,255,255,0.14)",
          boxShadow: "0 40px 90px rgba(0,0,0,0.6)", overflow: "hidden", fontFamily: "Poppins, system-ui, sans-serif", color: "#F4F4F5",
          opacity: k, transform: `translateY(${(1 - k) * 40}px) scale(${0.94 + 0.06 * k})` }}>
          <div style={{ display: "flex", alignItems: "center", padding: "18px 22px", borderBottom: "1px solid rgba(255,255,255,0.08)", background: "rgba(45,41,42,0.9)" }}>
            {["#FF5F57", "#FEBC2E", "#28C840"].map((c) => <span key={c} style={{ width: 18, height: 18, borderRadius: 99, background: c, marginRight: 10 }} />)}
            <span style={{ flex: 1, textAlign: "center", fontSize: 28, fontWeight: 600, color: "#D4D4D8", marginRight: 84 }}>{spec.titre}</span>
          </div>
          <div style={{ padding: "16px 22px 22px", display: "flex", flexDirection: "column", gap: 14 }}>
            {spec.lignes.map((l, i) => {
              const t0 = at(l.quand, step(i, n));
              const kk = prog(f, t0, 8, ease.out);
              const etat = l.etat ?? "ok";
              return (
                <div key={i} style={{ display: "flex", alignItems: "center", gap: 22, background: "rgba(255,255,255,0.05)", borderRadius: 18, padding: "20px 24px",
                  opacity: kk, transform: `translateY(${(1 - kk) * 20}px)` }}>
                  {l.icone && <span style={{ fontSize: 46, width: 56, textAlign: "center" }}>{l.icone}</span>}
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 40, fontWeight: 700, lineHeight: 1.15 }}>{l.texte}</div>
                    {l.sous && <div style={{ fontSize: 27, color: "#A1A1AA", marginTop: 4 }}>{l.sous}</div>}
                  </div>
                  {etat === "ok" && <span style={{ width: 46, height: 46, borderRadius: 99, background: "#22C55E", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}>✓</span>}
                  {etat === "rate" && <span style={{ width: 46, height: 46, borderRadius: 99, background: "#EF4444", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 28, fontWeight: 800 }}>✕</span>}
                  {(etat === "on" || etat === "off") && <span style={{ width: 84, height: 46, borderRadius: 99, background: etat === "on" ? "#22C55E" : "#52525B", position: "relative" }}>
                    <span style={{ position: "absolute", top: 5, left: etat === "on" ? 43 : 5, width: 36, height: 36, borderRadius: 99, background: "#fff" }} /></span>}
                </div>
              );
            })}
          </div>
        </div>
      );
    }
    case "liste": {
      const n = spec.lignes.length;
      return (
        <Panel titre={spec.titre} sous={spec.sous}>
          <div style={{ border: `2px solid ${C.line}`, borderRadius: 24, padding: "14px 22px", display: "flex", flexDirection: "column", gap: 4 }}>
            {spec.lignes.map((l, k) => {
              const t0 = at(l.quand, step(k, n));
              return (
                <div key={k} style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 46, fontWeight: 600, padding: "14px 0", borderBottom: k < n - 1 ? `1px solid ${C.line}` : undefined, ...slideIn(f, t0, 8, -40, 0) }}>
                  {l.gauche && <span style={{ color: C.acc, fontWeight: 700, minWidth: 90 }}>{l.gauche}</span>}
                  <span style={{ flex: 1 }}>{l.texte}</span>
                  {l.ok !== undefined && <span style={{ width: 22, height: 22, borderRadius: 99, background: l.ok ? C.good : C.bad, boxShadow: `0 0 14px ${l.ok ? C.good : C.bad}` }} />}
                </div>
              );
            })}
          </div>
          {spec.compteur && (() => {
            const t0 = at(spec.compteur.quand, s(0.5));
            const v = Math.round(countTo(f, t0 - s(0.6), s(0.7), spec.compteur.a, spec.compteur.de ?? 0));
            return (
              <div style={{ marginTop: 26, border: `2px solid ${C.line}`, borderRadius: 24, padding: "18px 26px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div><div style={{ fontSize: 24, color: C.dim }}>{spec.compteur.label}</div><div style={{ fontSize: 64, fontWeight: 800, color: C.acc }}>{v}</div></div>
                <div style={{ width: 58, height: 58, borderRadius: 99, background: C.good, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, ...pop(f, t0, 10) }}>✓</div>
              </div>
            );
          })()}
        </Panel>
      );
    }
    case "chiffre": {
      const t0 = at(spec.quand, s(0.5));
      const k = prog(f, t0 - s(0.6), s(0.7));
      const v = Math.round(countTo(f, t0 - s(0.6), s(0.7), spec.valeur));
      const R = 210, Cc = 2 * Math.PI * R;
      return (
        <Panel titre={spec.titre} sous={spec.sous}>
          <div style={{ position: "relative", height: 520, display: "flex", alignItems: "center", justifyContent: "center" }}>
            <svg width={480} height={480} style={{ position: "absolute" }}>
              <circle cx={240} cy={240} r={R} fill="none" stroke="rgba(255,255,255,0.1)" strokeWidth={26} />
              <circle cx={240} cy={240} r={R} fill="none" stroke={C.acc} strokeWidth={26} strokeLinecap="round" strokeDasharray={Cc} strokeDashoffset={Cc * (1 - (spec.anneau ?? 0.75) * k)} transform="rotate(-90 240 240)" />
            </svg>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontSize: 130, fontWeight: 800, lineHeight: 1 }}>{v}{spec.suffixe ?? ""}</div>
              {spec.label && <div style={{ fontSize: 32, color: C.dim, marginTop: 8 }}>{spec.label}</div>}
            </div>
          </div>
          {spec.note && <div style={{ textAlign: "center", fontSize: 30, fontWeight: 700, color: C.acc, ...pop(f, t0 + s(0.4), 10) }}>{spec.note}</div>}
        </Panel>
      );
    }
    case "sms":
      return (
        <Panel titre={spec.titre ?? "Messages"}>
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            {spec.messages.map((m, k) => {
              const t0 = at(m.quand, step(k, spec.messages.length));
              const st: React.CSSProperties = m.sens === "envoye" ? { alignSelf: "flex-end", background: C.blue, borderBottomRightRadius: 8 }
                : m.sens === "systeme" ? { alignSelf: "stretch", background: "rgba(255,90,95,0.14)", border: `2px solid ${C.bad}`, fontWeight: 700 }
                : { alignSelf: "flex-start", background: "rgba(255,255,255,0.1)", borderBottomLeftRadius: 8 };
              return <div key={k} style={{ maxWidth: "86%", fontSize: 34, lineHeight: 1.25, padding: "20px 26px", borderRadius: 28, ...st, ...slideIn(f, t0, 9, 0, 40) }}>{m.texte}</div>;
            })}
          </div>
        </Panel>
      );
    case "appel": {
      const ring = (f % 30) / 30;
      const t0 = at(spec.quand, s(1.2));
      const missed = spec.manque ? prog(f, t0, 6) : 0;
      return (
        <Panel top={420}>
          <div style={{ textAlign: "center", padding: "40px 0" }}>
            <div style={{ fontSize: 32, color: C.dim }}>{missed > 0.5 ? spec.manque : spec.statut ?? "Appel entrant…"}</div>
            <div style={{ fontSize: 66, fontWeight: 800, marginTop: 12 }}>{spec.nom}</div>
            <div style={{ position: "relative", width: 220, height: 220, margin: "70px auto 10px" }}>
              {missed < 0.5 && <div style={{ position: "absolute", inset: 0, borderRadius: 999, border: `6px solid ${C.good}`, transform: `scale(${1 + ring * 0.6})`, opacity: 1 - ring }} />}
              <div style={{ position: "absolute", inset: 0, borderRadius: 999, background: missed > 0.5 ? C.bad : C.good, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 100 }}>{missed > 0.5 ? "✕" : "📞"}</div>
            </div>
          </div>
        </Panel>
      );
    }
    case "avis": {
      const t0 = at(spec.quand, s(0.6));
      const k = prog(f, t0 - s(0.3), s(0.8));
      const stars = spec.etoiles_de + (spec.etoiles_a - spec.etoiles_de) * k;
      const n = Math.round(countTo(f, t0 - s(0.3), s(0.8), spec.avis_a, spec.avis_de));
      return (
        <Panel titre="Google" sous="électricien près de moi">
          <div style={{ border: `2px solid ${C.good}`, borderRadius: 26, padding: "26px 30px" }}>
            <div style={{ fontSize: 46, fontWeight: 800 }}>{spec.nom}</div>
            <div style={{ fontSize: 64, letterSpacing: 6, marginTop: 6 }}>
              {[0, 1, 2, 3, 4].map((i) => <span key={i} style={{ color: stars >= i + 0.5 ? C.acc : "rgba(255,255,255,0.18)" }}>★</span>)}
            </div>
            <div style={{ fontSize: 32, color: C.dim }}>{n} avis</div>
          </div>
          {spec.note && <div style={{ marginTop: 24, textAlign: "center", fontSize: 30, fontWeight: 700, color: C.acc, ...pop(f, t0 + s(0.5), 10) }}>{spec.note}</div>}
        </Panel>
      );
    }
    case "badges":
      return (
        <Panel titre={spec.titre} sous={spec.sous}>
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            {spec.items.map((b, k) => {
              const t0 = at(b.quand, step(k, spec.items.length));
              const col = b.couleur ?? [C.acc, C.blue, C.good, "#C084FC"][k % 4];
              return (
                <div key={k} style={{ display: "flex", alignItems: "center", gap: 24, border: `3px solid ${col}`, borderRadius: 28, padding: "22px 26px", background: `${col}18`, ...pop(f, t0, 10) }}>
                  <div style={{ width: 74, height: 74, borderRadius: 18, background: col, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 40 }}>⚡</div>
                  <div><div style={{ fontSize: 40, fontWeight: 800 }}>{b.texte}</div>{b.sous && <div style={{ fontSize: 26, color: C.dim }}>{b.sous}</div>}</div>
                </div>
              );
            })}
          </div>
          {spec.note && <div style={{ marginTop: 26, textAlign: "center", fontSize: 30, fontWeight: 700, color: C.good }}>{spec.note}</div>}
        </Panel>
      );
    case "devis": {
      const t0 = at(spec.quand, s(0.8));
      const stamp = prog(f, t0, 7, ease.out);
      const col = spec.couleur ?? C.good;
      return (
        <Panel titre={spec.titre} sous={spec.client}>
          <div style={{ position: "relative", border: `2px solid ${C.line}`, borderRadius: 24, padding: "30px 30px 40px" }}>
            {[0.9, 0.7, 0.8, 0.5].map((w, i) => <div key={i} style={{ height: 18, width: `${w * 100}%`, borderRadius: 9, background: "rgba(255,255,255,0.1)", marginBottom: 20 }} />)}
            <div style={{ fontSize: 54, fontWeight: 800, color: C.acc, marginTop: 10 }}>{spec.montant}</div>
            <div style={{ position: "absolute", right: 30, bottom: 34, fontSize: 52, fontWeight: 900, color: col, border: `6px solid ${col}`, borderRadius: 16, padding: "6px 20px",
              transform: `rotate(-10deg) scale(${(2.2 - 1.2 * stamp).toFixed(3)})`, opacity: stamp }}>{spec.statut}</div>
          </div>
        </Panel>
      );
    }
    case "fin": {
      // écran de fin aux couleurs du site : logo, le mot à commenter qui se tape, la promesse, le bouton
      const t0 = at(spec.quand, s(0.4));
      const typed = spec.mot.slice(0, Math.max(0, Math.floor((f - t0) / 3)));
      const pulse = 1 + 0.04 * Math.sin(f / 5) * prog(f, t0 + spec.mot.length * 3, 8);
      return (
        <div style={{ position: "absolute", left: 70, right: 70, top: 420, display: "flex", flexDirection: "column", alignItems: "center", gap: 46, fontFamily: "Poppins, system-ui, sans-serif", color: "#fff" }}>
          <div style={{ ...pop(f, 0, 10) }}><Logo size={64} /></div>
          <div style={{ fontSize: 58, fontWeight: 800, textAlign: "center", lineHeight: 1.1, ...slideIn(f, s(0.15), 10, 0, 30) }}>Écris en commentaire</div>
          <div style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#fff", borderRadius: 999, padding: "22px 22px 22px 46px", transform: `scale(${pulse})`, ...slideIn(f, s(0.25), 10, 0, 40) }}>
            <span style={{ fontSize: 76, fontWeight: 800, color: "#0B0D12", letterSpacing: 1 }}>{typed}<span style={{ opacity: f % 16 < 8 ? 1 : 0, color: "#0066FF" }}>|</span></span>
            <span style={{ width: 110, height: 110, borderRadius: 999, background: "#0066FF", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 54, color: "#fff" }}>➤</span>
          </div>
          {spec.promesse && <div style={{ fontSize: 36, color: C.dim, textAlign: "center", lineHeight: 1.3, ...slideIn(f, t0 + spec.mot.length * 3 + 4, 10, 0, 20) }}>{spec.promesse}</div>}
          {spec.bouton && <div style={{ fontSize: 34, fontWeight: 600, background: "#0066FF", borderRadius: 16, padding: "18px 34px", ...pop(f, t0 + spec.mot.length * 3 + 10, 10) }}>{spec.bouton}</div>}
        </div>
      );
    }
    case "annonce":
      return (
        <Panel>
          <div style={{ fontSize: 24, letterSpacing: 3, color: C.dim, textTransform: "uppercase" }}>{spec.etiquette}</div>
          <div style={{ fontSize: 60, fontWeight: 800, margin: "16px 0 26px" }}>{spec.titre}</div>
          {spec.points.map((pnt, k) => (
            <div key={k} style={{ fontSize: 46, fontWeight: 600, lineHeight: 1.25, marginBottom: 20, display: "flex", gap: 18, ...slideIn(f, at(pnt.quand, step(k, spec.points.length)), 8, -30, 0) }}>
              <span style={{ color: C.acc }}>•</span><span>{pnt.texte}</span>
            </div>
          ))}
        </Panel>
      );
  }
};
