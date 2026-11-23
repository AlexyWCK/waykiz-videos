// Les deux écrans plein cadre :
// - SmsPlein : le téléphone de la cliente en grand, le SMS lisible sur un téléphone (gros texte) ;
// - FinPlein : la fin façon "marque" — logo qui arrive dans un halo, nom qui se révèle lettre par lettre,
//   le mot à commenter qui se tape, un curseur clique « Envoyer », puis « + Suivre » qui devient « ✓ Abonné ».
import React from "react";
import { staticFile } from "remotion";
import { useScene } from "../context";
import { ease, prog } from "../motion";

const FONT = "Poppins, system-ui, sans-serif";
const BLUE = "#0066FF";

const spring = (f: number, at: number, dur = 14) => {
  const k = prog(f, at, dur, ease.out);
  return k + Math.sin(Math.PI * k) * 0.08;
};

export const SmsPlein: React.FC<{ spec: any }> = ({ spec }) => {
  const sc = useScene();
  const { f, s } = sc;
  const at = (w: string | undefined, fb: number) => { if (!w) return fb; try { return sc.cue(w); } catch { return fb; } };
  const k = spring(f, 0, 14);
  return (
    <div style={{ position: "absolute", inset: 0, display: "flex", justifyContent: "center", fontFamily: FONT }}>
      <div style={{ position: "absolute", top: 400, width: 880, height: 900, borderRadius: 70, background: "#F4F5F8", border: "14px solid #111318",
        boxShadow: "0 50px 120px rgba(0,0,0,0.6), 0 0 0 2px rgba(255,255,255,0.08)", overflow: "hidden",
        transform: `translateY(${(1 - k) * 500}px) scale(${0.9 + 0.1 * k})`, opacity: Math.min(1, k * 2) }}>
        <div style={{ display: "flex", alignItems: "center", gap: 22, padding: "34px 40px 24px", borderBottom: "2px solid #E2E4EA", background: "#fff" }}>
          <div style={{ width: 84, height: 84, borderRadius: 99, background: BLUE, color: "#fff", fontSize: 40, fontWeight: 800, display: "flex", alignItems: "center", justifyContent: "center" }}>{(spec.contact ?? "M")[0]}</div>
          <div>
            <div style={{ fontSize: 42, fontWeight: 800, color: "#0B0D12" }}>{spec.contact ?? spec.titre}</div>
            <div style={{ fontSize: 28, color: "#6B7280" }}>{spec.sous ?? "SMS"}</div>
          </div>
        </div>
        <div style={{ padding: "36px 34px", display: "flex", flexDirection: "column", gap: 26 }}>
          {spec.messages.map((m: any, i: number) => {
            const t0 = at(m.quand, s(0.4) + i * s(0.8));
            const kk = spring(f, t0, 10);
            const st: React.CSSProperties = m.sens === "systeme"
              ? { alignSelf: "center", background: "#FFE4E6", color: "#C81E3A", fontWeight: 700, fontSize: 36, borderRadius: 999, padding: "12px 28px" }
              : m.sens === "envoye" ? { alignSelf: "flex-end", background: BLUE, color: "#fff", borderBottomRightRadius: 10 }
              : { alignSelf: "flex-start", background: "#E5E7EB", color: "#0B0D12", borderBottomLeftRadius: 10 };
            return (
              <div key={i} style={{ maxWidth: "90%", fontSize: 50, fontWeight: 600, lineHeight: 1.22, padding: "24px 32px", borderRadius: 40, ...st,
                opacity: kk > 0 ? 1 : 0, transform: `translateY(${(1 - kk) * 40}px) scale(${0.85 + 0.15 * kk})`, transformOrigin: "left bottom" }}>
                {m.texte}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const Star: React.FC<{ size: number }> = ({ size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24"><path d="M12 2.5l2.9 6.2 6.6.7-5 4.5 1.4 6.6L12 17.2 6.1 20.5l1.4-6.6-5-4.5 6.6-.7z" fill="none" stroke="#fff" strokeWidth="1.5" strokeLinejoin="round" /></svg>
);

const Cursor: React.FC<{ x: number; y: number; down: boolean }> = ({ x, y, down }) => (
  <div style={{ position: "absolute", left: x, top: y, transform: `scale(${down ? 0.85 : 1})`, filter: "drop-shadow(0 6px 10px rgba(0,0,0,0.5))" }}>
    <svg width="70" height="70" viewBox="0 0 24 24"><path d="M5 3l14 8-6 1.6L10 19z" fill="#fff" stroke="#0B0D12" strokeWidth="1.2" strokeLinejoin="round" /></svg>
  </div>
);

export const FinPlein: React.FC<{ spec: any }> = ({ spec }) => {
  const sc = useScene();
  const { f, s } = sc;
  const mot: string = spec.mot;
  // temps (images depuis le début du plan)
  const tLogo = 0, tName = 8, tAsk = 20;
  let tType = tAsk + 8;
  try { if (spec.quand) tType = Math.max(tType, sc.cue(spec.quand)); } catch { /* garde le défaut */ }
  const tTyped = tType + mot.length * 3;
  const tClick1 = tTyped + 14;           // clic sur Envoyer
  const tClick2 = tClick1 + 26;          // clic sur + Suivre
  const lk = spring(f, tLogo, 16);
  const typed = mot.slice(0, Math.max(0, Math.floor((f - tType) / 3)));
  const sent = f >= tClick1;
  const follow = f >= tClick2;
  // curseur : arrive en bas à droite, va sur Envoyer, puis sur Suivre
  const P0 = { x: 1000, y: 1500 }, P1 = { x: 870, y: 1010 }, P2 = { x: 560, y: 1185 };
  const m1 = prog(f, tClick1 - 12, 11, ease.inOut), m2 = prog(f, tClick2 - 14, 12, ease.inOut);
  const cx = P0.x + (P1.x - P0.x) * m1 + (P2.x - P1.x) * m2, cy = P0.y + (P1.y - P0.y) * m1 + (P2.y - P1.y) * m2;
  const down = (f >= tClick1 && f < tClick1 + 4) || (f >= tClick2 && f < tClick2 + 4);
  const showCursor = f >= tClick1 - 12;
  const press = (t: number) => (f >= t && f < t + 4 ? 0.92 : 1);
  return (
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 34%, rgba(0,102,255,0.32) 0%, rgba(0,102,255,0.06) 38%, #08080C 70%)", fontFamily: FONT, color: "#fff", overflow: "hidden" }}>
      {/* le vrai logo EvoRating (blanc, vectorisé depuis evorating.com) : il sort du flou et se dévoile de gauche à droite */}
      <div style={{ position: "absolute", top: 470, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <img src={staticFile("marque/logo-blanc.svg")} style={{ width: 760,
          opacity: Math.min(1, lk * 1.4),
          transform: `translateY(${(1 - lk) * 40}px) scale(${0.92 + 0.08 * lk})`,
          filter: `blur(${(1 - Math.min(1, lk)) * 14}px) drop-shadow(0 0 30px rgba(0,102,255,${0.55 * Math.min(1, lk)}))`,
          clipPath: `inset(0 ${Math.max(0, (1 - prog(f, tName - 6, 18, ease.out)) * 100)}% 0 0)` }} />
      </div>
      {/* le commentaire à écrire */}
      <div style={{ position: "absolute", top: 830, left: 0, right: 0, textAlign: "center", fontSize: 50, fontWeight: 700, opacity: prog(f, tAsk, 8), transform: `translateY(${(1 - prog(f, tAsk, 8)) * 20}px)` }}>
        Écris en commentaire
      </div>
      <div style={{ position: "absolute", top: 930, left: 110, right: 110, height: 150, borderRadius: 999, background: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between",
        padding: "0 18px 0 50px", boxShadow: "0 20px 60px rgba(0,102,255,0.35)", opacity: prog(f, tAsk + 3, 8), transform: `scale(${(0.92 + 0.08 * prog(f, tAsk + 3, 10)) * (sent && f < tClick1 + 8 ? 1.03 : 1)})` }}>
        <span style={{ fontSize: 78, fontWeight: 900, color: "#0B0D12", letterSpacing: 2 }}>
          {typed}{!sent && <span style={{ color: BLUE, opacity: f % 16 < 8 ? 1 : 0 }}>|</span>}
        </span>
        <span style={{ height: 116, minWidth: 116, padding: sent ? "0 34px" : 0, borderRadius: 999, background: sent ? "#16A34A" : BLUE, display: "flex", alignItems: "center", justifyContent: "center",
          fontSize: sent ? 40 : 52, fontWeight: 800, color: "#fff", transform: `scale(${press(tClick1)})` }}>{sent ? "✓ Envoyé" : "➤"}</span>
      </div>
      {/* + Suivre -> ✓ Abonné */}
      <div style={{ position: "absolute", top: 1150, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: prog(f, tTyped, 8) }}>
        <span style={{ fontSize: 44, fontWeight: 800, padding: "20px 54px", borderRadius: 999, background: follow ? BLUE : "#fff", color: follow ? "#fff" : "#0B0D12",
          boxShadow: follow ? "0 0 40px rgba(0,102,255,0.7)" : "0 10px 30px rgba(0,0,0,0.4)", transform: `scale(${press(tClick2) * (follow ? 1 + 0.08 * Math.sin(Math.PI * prog(f, tClick2, 8)) : 1)})` }}>
          {follow ? "✓ Abonné" : "+ Suivre"}
        </span>
      </div>
      {spec.promesse && <div style={{ position: "absolute", top: 1300, left: 90, right: 90, textAlign: "center", fontSize: 36, color: "#C7CAD1", opacity: prog(f, tClick2 + 6, 10) }}>{spec.promesse}</div>}
      {showCursor && <Cursor x={cx} y={cy} down={down} />}
    </div>
  );
};
