"""Reel v2 : mini-histoire illustrée -> MP4. Zéro token : tout tourne en local.

    $env:PYTHONIOENCODING='utf-8'; .venv-ia\\Scripts\\python pipeline\\make_reel2.py scripts\\<id>.json [--no-render]

Étapes : décors IA (SDXL, en cache) -> voix (Qwen3-TTS, voix de Volt clonée) -> minutage des mots (whisper)
-> plans, personnages, transitions, sous-titres (HyperFrames) -> vérification -> sortie/<id>.mp4 + .txt
Format du script : scripts/FORMAT2.md
"""
import argparse, difflib, gc, html, json, re, shutil, subprocess, sys, unicodedata, wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
PIPE = ROOT / "pipeline"
sys.path.insert(0, str(PIPE))
import persos as P  # noqa: E402

FPS = 30
SR = 24000
TAIL = 0.6
HF = ["npx", "--yes", "hyperframes@0.9.71"]
SFX_LEN = {"whoosh-short.mp3": 0.57, "whoosh.mp3": 0.57, "pop.mp3": 0.72, "notification.mp3": 1.2, "impact-bass-1.mp3": 2.1,
           "ping.mp3": 1.3, "chime.mp3": 1.6, "click.mp3": 0.37, "key-press.mp3": 0.4, "typing.mp3": 1.5, "sparkle.mp3": 1.8, "error.mp3": 1.6}
SHOT_OVERLAP = 0.3   # le plan suivant entre 0,3 s avant sa phrase
BG = {"bleu": "#2F6BFF", "jaune": "#FFE9A8", "vert": "#D9F2E3", "marine": "#0B1630", "rouge": "#FFD6D9", "creme": "#FFF6E0"}


def sh(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=(sys.platform == "win32" and cmd[0] == "npx"), **kw)
    if r.returncode != 0:
        raise SystemExit(f"Échec : {' '.join(map(str, cmd))}\n{r.stdout[-2500:]}\n{r.stderr[-2500:]}")
    return r.stdout


def norm(w):
    w = unicodedata.normalize("NFKD", w.lower()).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]", "", w)


# ------------------------------------------------------------------ décors
def decors(spec, proj):
    lib = json.loads((PIPE / "decors.json").read_text(encoding="utf-8"))
    need = {}
    for pl in spec["plans"]:
        d = pl.get("decor")
        if d:
            need[d] = lib[d] if d in lib else {"lieu": d, "seed": 11}
    if not need:
        return {}
    import decor as DEC
    out = {}
    for key, j in need.items():
        f = DEC.generate(j["lieu"], j.get("seed", 7))
        dst = proj / "assets" / "decors" / f.name
        dst.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy(f, dst)
        out[key] = f"assets/decors/{f.name}"
    if DEC._pipe is not None:
        import torch
        DEC._pipe = None; gc.collect(); torch.cuda.empty_cache()
    return out


# ------------------------------------------------------------------ voix
def voice(text, out_wav):
    import torch, soundfile as sf
    from qwen_tts import Qwen3TTSModel
    cfg = json.loads((PIPE / "voix2.json").read_text(encoding="utf-8"))
    ref = ROOT / cfg["reference"]
    model = Qwen3TTSModel.from_pretrained(cfg["modele"], device_map="cuda:0", dtype=torch.bfloat16)
    wavs, sr = model.generate_voice_clone(text=text, language="French", ref_audio=str(ref),
                                          ref_text=ref.with_suffix(".txt").read_text(encoding="utf-8").strip())
    a = wavs[0].astype(np.float32)
    del model; gc.collect(); torch.cuda.empty_cache()
    # retire les silences de début/fin, normalise
    thr = 0.02 * np.abs(a).max()
    nz = np.where(np.abs(a) > thr)[0]
    a = a[max(0, nz[0] - int(0.03 * sr)): nz[-1] + int(0.1 * sr)]
    a = a / (np.abs(a).max() + 1e-9) * 0.89
    tempo = cfg.get("tempo", 1.0)
    sf.write(out_wav, a, sr)
    if abs(tempo - 1.0) > 0.01:
        tmp = out_wav.with_name("voice_t.wav")
        sh(["ffmpeg", "-y", "-loglevel", "error", "-i", str(out_wav), "-filter:a", f"atempo={tempo}", str(tmp)])
        tmp.replace(out_wav)
    a, sr = sf.read(out_wav, dtype="float32")
    return len(a) / sr


def words_timing(wav, script_words):
    from faster_whisper import WhisperModel
    import soundfile as sf
    a, sr = sf.read(wav, dtype="float32")
    idx = np.round(np.arange(0, len(a), sr / 16000)).astype(int); idx = idx[idx < len(a)]
    m = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = m.transcribe(a[idx], language="fr", word_timestamps=True, initial_prompt=" ".join(script_words))
    ww = [{"t": w.word.strip(), "s": w.start, "e": w.end} for s in segs for w in s.words]
    # aligne les mots du script (orthographe exacte) sur ceux entendus
    A = [norm(w) for w in script_words]
    B = [norm(w["t"]) for w in ww]
    times = [None] * len(A)
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (ww[blk.b + k]["s"], ww[blk.b + k]["e"])
    # mots non reconnus : interpolés entre les voisins
    known = [i for i, t in enumerate(times) if t]
    if not known:
        tot = len(a) / sr
        return [(i * tot / len(A), (i + 1) * tot / len(A)) for i in range(len(A))]
    for i in range(len(A)):
        if times[i] is None:
            lo = max([k for k in known if k < i], default=None)
            hi = min([k for k in known if k > i], default=None)
            s0 = times[lo][1] if lo is not None else 0.0
            s1 = times[hi][0] if hi is not None else len(a) / sr
            gl = (lo if lo is not None else -1); gh = (hi if hi is not None else len(A))
            f0 = (i - gl) / (gh - gl); f1 = (i + 1 - gl) / (gh - gl)
            times[i] = (s0 + (s1 - s0) * f0 - 0.0, s0 + (s1 - s0) * f1)
    return times


# ------------------------------------------------------------------ HTML d'un plan
def rich(t):
    return re.sub(r"\*(.+?)\*", r'<span class="hl">\1</span>', html.escape(t))


def stars_html(sid, n_on, total=5):
    return "".join(f'<span id="{sid}{k}" class="{"" if k < n_on else "off"}">★</span>' for k in range(total))


POS_X = {"gauche": 0, "centre": 300, "droite": 600, "centre_g": 150, "centre_d": 450}
PERSO_W = 480


def build_shot(i, pl, start, end, decor_src, word_time, rnd):
    """Renvoie (html, data, sfx) pour le plan i. word_time(mot) -> instant où ce mot est dit dans le plan."""
    S = f"sh{i}"
    typ = pl.get("type", "scene")
    items, actions, persos_d, stars, rings, types, sfx, punch = [], [], [], [], [], [], [], []
    heart, heart_t = None, None
    dur = end - start

    def at(spec, default_frac):
        """Instant d'un événement : un mot du texte dit ('mot'), une fraction (0-1) ou défaut."""
        if isinstance(spec, str):
            t = word_time(spec)
            if t is not None:
                return t
        if isinstance(spec, (int, float)):
            return start + 0.15 + (dur - 0.3) * float(spec)
        return start + 0.15 + (dur - 0.3) * default_frac

    layers = []
    # fond
    if decor_src and typ in ("scene", "telephone", "chiffre", "versus"):
        layers.append(f'<img class="decor" src="{decor_src}" alt="">')
        layers.append('<div class="veil"></div>')
    else:
        layers.append(f'<div class="bg-solid" style="background:{BG.get(pl.get("fond", "bleu"), pl.get("fond", "#2F6BFF"))}"></div>')

    def perso_html(k, pr, left, bottom=560, width=PERSO_W, tag=True):
        pid = f"{S}p{k}"
        qui = pr["qui"]
        lab = pr.get("etiquette", {"toi": "TOI", "lui": "LUI"}.get(qui, ""))
        tg = f'<div class="tag {"toi" if qui == "toi" else ("lui" if qui == "lui" else "autre")}">{html.escape(lab)}</div>' if (lab and tag) else ""
        h = int(width * 785 / 380)
        persos_d.append({"id": pid, "pose": pr.get("pose", "bras_bas"), "expr": pr.get("expr", "content"), "entree": pr.get("entree", "pop" if i else "aucune"),
                         "k": k, "parle": bool(pr.get("bulle")), "blinks": [round(start + 0.6 + k * 0.7 + j * 2.7, 2) for j in range(int(dur // 2.7) + 1) if start + 0.6 + k * 0.7 + j * 2.7 < end - 0.2]})
        bub = ""
        if pr.get("bulle"):
            bub = f'<div class="say" id="{pid}-say" style="left:{int(width*0.55)}px;top:-40px">{rich(pr["bulle"])}</div>'
            items.append({"sel": f"#{pid}-say", "t": round(at(pr.get("bulle_quand"), 0.15), 3), "how": "pop"})
            sfx.append(("pop.mp3", items[-1]["t"], 0.35))
        icon = ""
        if pr.get("icone"):
            icon = f'<div class="icon" id="{pid}-ic" style="left:{int(width*0.72)}px;top:{int(h*0.32)}px">{pr["icone"]}</div>'
            items.append({"sel": f"#{pid}-ic", "t": round(at(pr.get("icone_quand"), 0.1), 3), "how": "pop", "wiggle": 4 if pr["icone"] in ("📱", "☎️", "📞") else 0})
            sfx.append(("ping.mp3" if pr["icone"] in ("📱", "☎️", "📞") else "pop.mp3", items[-1]["t"], 0.35))
        for a in pr.get("actions", []):
            ev = {"qui": pid, "t": round(at(a.get("quand"), 0.5), 3)}
            for key in ("pose", "expr"):
                if key in a: ev[key] = a[key]
            if a.get("saute"): ev["saute"] = 1
            if a.get("tremble"): ev["tremble"] = 1
            actions.append(ev)
        return (f'<div class="perso" id="{pid}-wrap" style="left:{left}px;top:{1920 - bottom - h}px;width:{width}px;height:{h}px">'
                f'{P.svg(pid, qui)}{tg}{bub}{icon}</div>')

    over = []   # couches au-dessus de la caméra (UI, tampons)
    ps = pl.get("persos", [])
    if typ == "scene":
        slots = {1: ["centre"], 2: ["gauche", "droite"], 3: ["gauche", "centre", "droite"]}[min(3, max(1, len(ps)))] if ps else []
        for k, pr in enumerate(ps):
            layers.append(perso_html(k, pr, POS_X[pr.get("pos", slots[k])]))
    elif typ == "telephone":
        layers.append('<div class="dim"></div>')
        e = pl["ecran"]; kind = e["type"]
        if kind == "recherche":
            rows = [f'<div class="search">🔍 {html.escape(e.get("requete", "électricien près de moi"))}</div>']
            for j, r in enumerate(e["resultats"]):
                rid = f"{S}r{j}"
                tagc = {"TOI": "background:var(--bad)", "LUI": "background:var(--blue)"}.get(r.get("tag", ""), "background:#64748B")
                tg = f'<div class="rt" style="{tagc}">{html.escape(r["tag"])}</div>' if r.get("tag") else ""
                rows.append(f'<div class="res{" win" if r.get("gagnant") else ""}" id="{rid}">{tg}<div class="nm">{html.escape(r["nom"])}</div>'
                            f'<div class="st">{stars_html(rid + "s", r.get("etoiles", 5))}</div><div class="mt">{html.escape(r.get("info", ""))}</div></div>')
                items.append({"sel": f"#{rid}", "t": round(start + 0.35 + j * 0.45, 3), "how": "bas"})
                sfx.append(("pop.mp3", items[-1]["t"], 0.3))
            over.append(f'<div class="phone" id="{S}-ph"><div class="scr light">{"".join(rows)}</div></div>')
        elif kind == "appel":
            over.append(f'<div class="phone" id="{S}-ph"><div class="scr call"><div class="st1">{html.escape(e.get("statut", "Appel en cours…"))}</div>'
                        f'<div class="nm">{html.escape(e["nom"])}</div><div style="position:relative"><div class="ring" id="{S}-ring"></div><div class="av">📞</div></div></div></div>')
            rings.append(f"#{S}-ring")
            sfx.append(("ping.mp3", start + 0.2, 0.3))
        elif kind == "sms":
            bs = []
            for j, m in enumerate(e["messages"]):
                cls = {"recu": "in", "envoye": "out", "systeme": "sys"}.get(m.get("sens", "recu"), "in")
                bid = f"{S}m{j}"
                bs.append(f'<div class="bub {cls}" id="{bid}">{rich(m["texte"])}</div>')
                items.append({"sel": f"#{bid}", "t": round(at(m.get("quand"), 0.05 + j * 0.8 / max(1, len(e["messages"]))), 3), "how": "bas"})
                sfx.append(("notification.mp3" if cls != "out" else "click.mp3", items[-1]["t"], 0.3))
            over.append(f'<div class="phone" id="{S}-ph"><div class="scr light">{"".join(bs)}</div></div>')
        elif kind == "notifs":
            ns = []
            for j, n in enumerate(e["notifs"]):
                nid = f"{S}n{j}"
                ns.append(f'<div class="notif" id="{nid}"><div class="ic">{n.get("icone", "✅")}</div><div><div class="tx">{rich(n["texte"])}</div><div class="sb">{html.escape(n.get("sous", "maintenant"))}</div></div></div>')
                items.append({"sel": f"#{nid}", "t": round(at(n.get("quand"), 0.05 + j * 0.75 / max(1, len(e["notifs"]))), 3), "how": "gauche"})
                sfx.append(("notification.mp3", items[-1]["t"], 0.28))
            over.append(f'<div class="phone" id="{S}-ph"><div class="scr light">{"".join(ns)}</div></div>')
        elif kind == "avis":
            rid = f"{S}av"
            over.append(f'<div class="phone" id="{S}-ph"><div class="scr light"><div class="res win" id="{rid}"><div class="nm">{html.escape(e.get("nom", "Toi"))}</div>'
                        f'<div class="st" style="font-size:80px">{stars_html(rid + "s", 0)}</div><div class="mt" style="font-size:34px">{rich(e.get("texte", "Super travail, rapide et propre !"))}</div></div></div></div>')
            ts = at(e.get("quand"), 0.15)
            stars.append({"on": [f"#{rid}s{k}" for k in range(5)], "t": round(ts, 3)})
            sfx.append(("sparkle.mp3", ts, 0.35))
        items.append({"sel": f"#{S}-ph", "t": round(start + (0.05 if i else 0), 3), "how": "bas"})
    elif typ == "versus":
        for side, key, k in (("l", "gauche", 0), ("r", "droite", 1)):
            d = pl[key]
            col = BG.get(d.get("fond", "creme" if side == "l" else "vert"))
            lab = f'<div class="lbl" id="{S}-lb{side}" style="color:{d.get("couleur", "#0B1630")}">{rich(d.get("texte", ""))}</div>'
            pr = dict(d.get("perso", {"qui": "toi" if side == "l" else "lui"}))
            pr.setdefault("entree", "gauche" if side == "l" else "droite")
            over.append(f'<div class="half {side}" style="background:{col}">{lab}{perso_html(k, pr, 50, bottom=590, width=440)}</div>')
            items.append({"sel": f"#{S}-lb{side}", "t": round(at(d.get("quand"), 0.1 + 0.4 * k), 3), "how": "pop"})
        over.append(f'<div class="vsdot" id="{S}-vs">VS</div>')
        items.append({"sel": f"#{S}-vs", "t": round(start + 0.3, 3), "how": "pop"})
        sfx.append(("impact-bass-1.mp3", start + 0.3, 0.4))
    elif typ == "etapes":
        rows = [f'<div class="badge" id="{S}-bd">{html.escape(pl.get("badge", "LA SOLUTION"))}</div>']
        items.append({"sel": f"#{S}-bd", "t": round(start + 0.1, 3), "how": "pop"})
        for j, st in enumerate(pl["etapes"]):
            eid = f"{S}e{j}"
            rows.append(f'<div class="step" id="{eid}"><div class="n">{st.get("icone", str(j + 1))}</div><div>{rich(st["texte"])}</div></div>')
            items.append({"sel": f"#{eid}", "t": round(at(st.get("quand"), 0.12 + j * 0.7 / max(1, len(pl["etapes"]))), 3), "how": "gauche"})
            sfx.append(("pop.mp3", items[-1]["t"], 0.3))
        over.append(f'<div class="steps">{"".join(rows)}</div>')
        vp = dict(pl.get("perso") or {"qui": "toi", "pose": "explique", "expr": "content"})
        vp.setdefault("entree", "bas")
        over.append(perso_html(0, vp, 690, bottom=540, width=300, tag=False))
    elif typ == "chiffre":
        layers.append('<div class="dim"></div>')
        src = f'<div class="s">{html.escape(pl["source"])}</div>' if pl.get("source") else ""
        over.append(f'<div class="big" id="{S}-big"><div class="v">{html.escape(pl["valeur"])}</div><div class="l">{rich(pl["label"])}</div>{src}</div>')
        items.append({"sel": f"#{S}-big", "t": round(start + 0.1, 3), "how": "pop"})
        sfx.append(("impact-bass-1.mp3", start + 0.1, 0.45))
    elif typ == "cta":
        mot = pl["mot"]
        over.append(f'<div class="ctaw"><div class="ctat" id="{S}-t">{html.escape(pl.get("titre", "COMMENTE"))}</div>'
                    f'<div class="inp" id="{S}-in"><div class="tx" id="{S}-tx">|</div><div class="go">➤</div></div>'
                    f'<div class="ctas" id="{S}-s">{rich(pl.get("sous", "")).replace(chr(10), "<br>")}</div><div class="heart" id="{S}-h">❤️</div></div>')
        items += [{"sel": f"#{S}-t", "t": round(start + 0.1, 3), "how": "pop"}, {"sel": f"#{S}-in", "t": round(start + 0.3, 3), "how": "bas"}]
        tt = start + 0.75
        types.append({"sel": f"#{S}-tx", "text": mot, "chars": list(mot), "t": round(tt, 3)})
        sfx.append(("typing.mp3", tt, 0.35))
        heart, heart_t = f"#{S}-h", round(tt + len(mot) * 0.09 + 0.25, 3)
        sfx.append(("chime.mp3", heart_t, 0.35))
        items.append({"sel": f"#{S}-s", "t": round(heart_t + 0.3, 3), "how": "fondu"})
        cp = dict(pl.get("perso") or {"qui": "toi", "pose": "pouce", "expr": "ravi"})
        cp.setdefault("entree", "droite")
        over.append(perso_html(0, cp, 330, bottom=470, width=400, tag=False))
    # tampon par-dessus n'importe quel plan
    if pl.get("tampon"):
        over.append(f'<div class="stamp" id="{S}-stamp">{rich(pl["tampon"])}</div>')
        ts = at(pl.get("tampon_quand"), 0.45)
        items.append({"sel": f"#{S}-stamp", "t": round(ts, 3), "how": "tampon"})
        sfx.append(("impact-bass-1.mp3", ts + 0.2, 0.5))
    for w in pl.get("punch", []):
        t = word_time(w)
        if t is not None:
            punch.append(round(t, 3))
    flash = f'<div class="flash" id="{S}-flash" style="opacity:0"></div>' if pl.get("transition") == "flash" else ""
    clip_start = 0.0 if i == 0 else start - SHOT_OVERLAP
    h = (f'      <div id="{S}" class="clip" data-start="{clip_start:.3f}" data-duration="{end - clip_start:.3f}" data-track-index="{1 + i % 2}" data-track-kind="graphics" data-layout-allow-overlap data-layout-allow-overflow style="z-index:{1 + i}">\n'
         f'        <div class="cam" id="{S}-cam">{"".join(layers)}</div>{"".join(over)}{flash}\n      </div>')
    tr = pl.get("transition") or rnd(["glisse", "zoom", "glisse", "monte", "flash"])
    data = {"start": round(clip_start, 3), "end": round(end, 3), "transition": tr, "camera": pl.get("camera") or rnd(["zoom_in", "pan_g", "zoom_out", "pan_d"]),
            "persos": persos_d, "actions": actions, "items": items, "stars": stars, "rings": rings, "types": types, "punch": punch,
            "heart": heart, "heartT": heart_t}
    if i > 0:
        sfx.insert(0, ("whoosh-short.mp3" if tr != "flash" else "click.mp3", clip_start, 0.4))
    return h, data, sfx


def caption_groups(words):
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or re.search(r"[.,!?;:…]$", w["text"]) or sum(len(x["text"]) + 1 for x in cur) > 14:
            groups.append(cur); cur = []
    if cur:
        groups.append(cur)
    return groups


# ------------------------------------------------------------------ principal
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script"); ap.add_argument("--no-render", action="store_true")
    ap.add_argument("--garder-voix", action="store_true", help="réutilise la voix déjà générée")
    a = ap.parse_args()
    spec = json.loads(Path(a.script).read_text(encoding="utf-8-sig"))
    rid = spec["id"]
    proj = ROOT / "reels" / rid
    (proj / "assets").mkdir(parents=True, exist_ok=True)

    print("[1/6] Décors…", flush=True)
    dec = decors(spec, proj)

    # texte complet + index du premier mot de chaque plan
    words_raw, first_idx, hl = [], [], set()
    for pl in spec["plans"]:
        first_idx.append(len(words_raw))
        for w in pl["dit"].split():
            if w.startswith("*") or w.rstrip(".,!?;:…").endswith("*"):
                hl.add(len(words_raw))
            words_raw.append(w.replace("*", ""))
    text = " ".join(words_raw)

    vwav = proj / "assets" / "voice.wav"
    if not (a.garder_voix and vwav.exists()):
        print("[2/6] Voix (Qwen3-TTS)…", flush=True)
        voice(text, vwav)
    import soundfile as sf
    info = sf.info(vwav); vdur = info.frames / info.samplerate

    print("[3/6] Minutage des mots…", flush=True)
    times = words_timing(vwav, words_raw)

    starts = [0.0] + [max(0.0, times[k][0] - 0.05) for k in first_idx[1:]]
    total = round(max(vdur + TAIL, starts[-1] + 3.2), 2)
    ends = starts[1:] + [total]

    print("[4/6] Plans…", flush=True)
    seed = sum(map(ord, rid))
    def rnd_factory():
        state = {"s": seed}
        def rnd(opts):
            state["s"] = (state["s"] * 1103515245 + 12345) % 2**31
            return opts[state["s"] % len(opts)]
        return rnd
    rnd = rnd_factory()
    shots, dshots, sfx = [], [], []
    for i, pl in enumerate(spec["plans"]):
        lo, hi = first_idx[i], (first_idx[i + 1] if i + 1 < len(first_idx) else len(words_raw))
        def word_time(mot, lo=lo, hi=hi):
            nm = norm(mot)
            for k in range(lo, hi):
                if norm(words_raw[k]).startswith(nm) and nm:
                    return times[k][0]
            return None
        h, d, s = build_shot(i, pl, starts[i], ends[i], dec.get(pl.get("decor")), word_time, rnd)
        shots.append(h); dshots.append(d); sfx += s

    words = [{"id": f"w{k}", "text": w, "start": round(times[k][0], 3), "end": round(times[k][1], 3), "hl": k in hl} for k, w in enumerate(words_raw)]
    caps, groups = [], []
    # pas de sous-titres pendant l'appel à l'action : l'écran le dit déjà
    cta_from = next((starts[i] for i, pl in enumerate(spec["plans"]) if pl.get("type") == "cta"), None)
    if cta_from is not None:
        words = [w for w in words if w["start"] < cta_from - 0.05]
    gl = caption_groups(words)
    for g, grp in enumerate(gl):
        gs = grp[0]["start"]
        ge = gl[g + 1][0]["start"] if g + 1 < len(gl) else min(total, grp[-1]["end"] + 0.5)
        ge = max(ge, gs + 0.2)
        spans = " ".join(f'<span class="w{" hl" if w["hl"] else ""}" id="{w["id"]}">{html.escape(w["text"])}</span>' for w in grp)
        caps.append(f'        <div id="c{g}" class="cap clip" data-start="{gs:.3f}" data-duration="{ge - gs:.3f}" data-track-index="20"><div class="cap-in">{spans}</div></div>')
        groups.append({"id": f"c{g}", "start": gs})

    sfx_html, used = [], set()
    for j, (f, st, vol) in enumerate(sfx):
        st = max(0.0, min(st, total - 0.3))
        used.add(f)
        ln = min(SFX_LEN.get(f, 1.0), total - st)
        sfx_html.append(f'      <audio id="sfx{j}" src="assets/sfx/{f}" data-start="{st:.3f}" data-duration="{ln:.2f}" data-track-index="{30 + j}" data-volume="{vol}"></audio>')

    data = {"duration": total, "shots": dshots, "groups": groups, "poses": P.POSES, "expressions": P.EXPRESSIONS,
            "words": [{"id": w["id"], "start": w["start"], "end": w["end"]} for w in words]}
    page = (PIPE / "template2.html").read_text(encoding="utf-8")
    page = (page.replace("%%DUR%%", f"{total}").replace("%%VOICEDUR%%", f"{vdur:.3f}").replace("%%SHOTS%%", "\n".join(shots))
                .replace("%%CAPTIONS%%", "\n".join(caps)).replace("%%SFX%%", "\n".join(sfx_html))
                .replace("%%DATA%%", json.dumps(data, ensure_ascii=False)))
    (proj / "index.html").write_text(page, encoding="utf-8")
    (proj / "assets" / "sfx").mkdir(exist_ok=True)
    for f in used:
        shutil.copy(PIPE / "sfx" / f, proj / "assets" / "sfx" / f)
    shutil.copy(ROOT / "studio" / "hyperframes.json", proj / "hyperframes.json")
    (proj / "meta.json").write_text(json.dumps({"id": rid, "name": spec.get("titre", rid)}, ensure_ascii=False, indent=2), encoding="utf-8")
    (proj / "package.json").write_text(json.dumps({"name": re.sub(r"[^a-z0-9-]", "-", rid.lower()), "private": True, "type": "module"}, indent=2), encoding="utf-8")

    print("[5/6] Vérification…", flush=True)
    r = subprocess.run(HF + ["check", "--json"], cwd=proj, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=sys.platform == "win32")
    (proj / "check.json").write_text(r.stdout, encoding="utf-8")
    try:
        rep = json.loads(r.stdout[r.stdout.index("{"):])
        errs = [f"{x['code']}: {x['message'][:160]}" for x in rep.get("lint", {}).get("findings", []) if x.get("severity") == "error"]
        print(f"      erreurs : {len(errs)}", *errs[:8], sep="\n      ")
    except Exception:
        print(f"      check : code {r.returncode} (voir check.json)")

    out = ROOT / "sortie"; out.mkdir(exist_ok=True)
    tags = " ".join("#" + h.lstrip("#") for h in spec.get("hashtags", []))
    (out / f"{rid}.txt").write_text(spec.get("legende", "") + ("\n\n" + tags if tags else "") + "\n", encoding="utf-8")
    if a.no_render:
        print(f"[6/6] Rendu sauté. Durée {total:.1f} s"); return
    print("[6/6] Rendu MP4…", flush=True)
    sh(HF + ["render", "-o", str(out / f"{rid}.mp4")], cwd=proj)
    mids = ",".join(f"{starts[i] + (ends[i] - starts[i]) * 0.7:.2f}" for i in range(len(starts)))
    (proj / "milieux.txt").write_text(mids, encoding="utf-8")
    print(f"OK -> sortie/{rid}.mp4 ({total:.1f} s)")


if __name__ == "__main__":
    main()
