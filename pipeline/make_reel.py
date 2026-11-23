"""Fabrique un Reel à partir d'un script JSON, sans IA (zéro token).

    .venv\\Scripts\\python pipeline\\make_reel.py scripts\\2026-11-21-appel-rate.json [--voix edge-henri] [--no-render]

Étapes : voix (Edge ou Piper) -> minutage des mots -> bouche image par image
-> page HyperFrames -> vérification -> MP4 dans sortie/ + légende .txt
"""
import argparse, array, asyncio, html, json, math, re, shutil, subprocess, sys, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PIPE = ROOT / "pipeline"
FPS = 30
GAP = 0.22          # silence entre deux scènes (s)
TAIL = 0.7          # fin de vidéo après la dernière phrase (s)
SR = 44100
HF = ["npx", "--yes", "hyperframes@0.9.71"]
SFX_LEN = {"whoosh-short.mp3": 0.57, "pop.mp3": 0.72, "notification.mp3": 1.2, "impact-bass-1.mp3": 2.1, "ping.mp3": 1.3}


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=(sys.platform == "win32" and cmd[0] == "npx"), **kw)
    if r.returncode != 0:
        raise SystemExit(f"Échec : {' '.join(map(str, cmd))}\n{r.stdout[-2000:]}\n{r.stderr[-2000:]}")
    return r.stdout


def spoken(text):
    """Texte envoyé à la voix : on retire le balisage *mot*."""
    return text.replace("*", "")


# ---------------------------------------------------------------- voix
async def edge_tts(text, cfg, out_mp3):
    import edge_tts
    com = edge_tts.Communicate(text, cfg["voix"], rate=cfg.get("debit", "+0%"), boundary="WordBoundary")
    words, audio = [], bytearray()
    async for ch in com.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            s = ch["offset"] / 1e7
            words.append({"text": ch["text"], "start": s, "end": s + ch["duration"] / 1e7})
    Path(out_mp3).write_bytes(bytes(audio))
    return words


def piper_tts(text, cfg, out_wav):
    cmd = [sys.executable, "-m", "piper", "-m", str(ROOT / cfg["modele"]), "-f", str(out_wav),
           "--length-scale", str(cfg.get("vitesse", 1.0))]
    if "speaker" in cfg:
        cmd += ["-s", str(cfg["speaker"])]
    r = subprocess.run(cmd, input=text, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0:
        raise SystemExit("Piper a échoué : " + r.stderr[-1500:])
    return None  # pas de minutage : whisper s'en charge


_whisper = None
def whisper_words(wav):
    global _whisper
    from faster_whisper import WhisperModel
    if _whisper is None:
        try:
            _whisper = WhisperModel("small", device="cuda", compute_type="float16")
        except Exception:
            _whisper = WhisperModel("small", device="cpu", compute_type="int8")
    segs, _ = _whisper.transcribe(str(wav), language="fr", word_timestamps=True)
    return [{"text": w.word.strip(), "start": w.start, "end": w.end} for s in segs for w in s.words]


def to_pcm(src, dst):
    run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-ac", "1", "-ar", str(SR), "-sample_fmt", "s16", str(dst)])
    with wave.open(str(dst)) as w:
        a = array.array("h", w.readframes(w.getnframes()))
    # retire le silence de début/fin pour un rythme serré
    thr = 300
    i = next((k for k, v in enumerate(a) if abs(v) > thr), 0)
    j = len(a) - next((k for k, v in enumerate(reversed(a)) if abs(v) > thr), 0)
    lead = max(0, i - int(0.03 * SR))
    return a[lead:min(len(a), j + int(0.08 * SR))], lead / SR


def align(script_words, timed):
    """Pose les mots du script (orthographe exacte) sur le minutage obtenu."""
    if not timed:
        return []
    if len(timed) == len(script_words):
        return [{"text": t, "start": x["start"], "end": x["end"]} for t, x in zip(script_words, timed)]
    # sinon : interpolation par position des caractères
    tot_s = sum(len(w) for w in script_words) or 1
    tot_t = sum(len(x["text"]) for x in timed) or 1
    marks, c = [], 0
    for x in timed:
        marks.append((c / tot_t, x["start"], x["end"]))
        c += len(x["text"])
    out, c = [], 0
    for w in script_words:
        f = c / tot_s
        k = max(i for i, m in enumerate(marks) if m[0] <= f + 1e-9)
        st = marks[k][1]
        out.append({"text": w, "start": st, "end": st})
        c += len(w)
    for i, w in enumerate(out):
        w["end"] = out[i + 1]["start"] if i + 1 < len(out) else timed[-1]["end"]
    return out


# ---------------------------------------------------------------- bouche
def mouth_track(samples, n_frames):
    hop = SR // FPS
    rms, zcr = [], []
    for f in range(n_frames):
        seg = samples[f * hop:(f + 1) * hop]
        if not seg:
            rms.append(0); zcr.append(0); continue
        rms.append(math.sqrt(sum(v * v for v in seg) / len(seg)))
        zcr.append(sum(1 for a, b in zip(seg, seg[1:]) if (a < 0) != (b < 0)) / len(seg))
    peak = sorted(rms)[int(len(rms) * 0.95)] or 1
    out = []
    for f in range(n_frames):
        lv = rms[f] / peak
        if lv < 0.08:   m = "X"
        elif lv < 0.25: m = "A"
        elif lv < 0.5:  m = "E" if zcr[f] > 0.12 else "B"
        else:           m = "C" if zcr[f] < 0.07 else ("O" if f % 7 == 0 else "C")
        out.append(m)
    # lissage : pas de forme qui ne dure qu'une image
    for f in range(1, n_frames - 1):
        if out[f] != out[f - 1] and out[f] != out[f + 1]:
            out[f] = out[f - 1]
    return "".join(out)


# ---------------------------------------------------------------- HTML
def rich(text):
    t = html.escape(text)
    t = re.sub(r"\*(.+?)\*", r'<span class="hl">\1</span>', t)
    return t


def scene_html(i, sc, start, dur, items):
    v = sc["visuel"]
    k = v["type"]
    if k == "titre":
        lines = "".join(f'<span class="line">{rich(l)}</span>' for l in v["texte"].split("\n"))
        body = f'<div class="t-titre">{lines}</div>'
    elif k == "chiffre":
        src = f'<div class="t-src">Source : {html.escape(v["source"])}</div>' if v.get("source") else ""
        body = f'<div class="t-val">{html.escape(v["valeur"])}</div><div class="t-label">{rich(v["label"])}</div>{src}'
    elif k == "liste":
        lis = "".join(f'<div class="t-item" id="s{i}i{j}"><span class="t-check">✓</span><span>{rich(x)}</span></div>' for j, x in enumerate(v["items"]))
        body = f'<div class="t-list">{lis}</div>'
    elif k == "sms":
        bs = []
        for j, m in enumerate(v["messages"]):
            cls = {"manque": "miss", "envoye": "out", "recu": "in"}.get(m.get("sens", "envoye"), "out")
            ico = "📵 " if cls == "miss" else ""
            bs.append(f'<div class="bubble {cls}" id="s{i}i{j}">{ico}{rich(m["texte"])}</div>')
        body = f'<div class="phone">{"".join(bs)}</div>'
    elif k == "avant_apres":
        body = (f'<div class="aa"><div class="aa-row aa-avant" id="s{i}i0"><span class="tag">AVANT</span><br>{rich(v["avant"])}</div>'
                f'<div class="aa-row aa-apres" id="s{i}i1"><span class="tag">APRÈS</span><br>{rich(v["apres"])}</div></div>')
    elif k == "cta":
        btn = f'<div class="t-btn">{rich(v["bouton"])}</div>' if v.get("bouton") else ""
        body = f'<div class="t-cta">{rich(v["texte"])}</div>{btn}'
    else:
        raise SystemExit(f"Type de visuel inconnu : {k}")
    return (f'      <div id="s{i}" class="clip" data-start="{start:.3f}" data-duration="{dur:.3f}" data-track-index="1" data-track-kind="graphics">\n'
            f'        <div class="card">{body}</div>\n      </div>')


def item_count(v):
    return {"liste": len(v.get("items", [])), "sms": len(v.get("messages", [])), "avant_apres": 2}.get(v["type"], 0)


def caption_groups(words):
    groups, cur = [], []
    for w in words:
        cur.append(w)
        if len(cur) >= 3 or re.search(r"[.,!?;:…]$", w["text"]) or sum(len(x["text"]) + 1 for x in cur) > 15:
            groups.append(cur); cur = []
    if cur:
        groups.append(cur)
    return groups


# ---------------------------------------------------------------- principal
def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--voix")
    ap.add_argument("--no-render", action="store_true")
    a = ap.parse_args()

    spec = json.loads(Path(a.script).read_text(encoding="utf-8"))
    rid = spec["id"]
    vcfg_all = json.loads((PIPE / "voix.json").read_text(encoding="utf-8"))
    vname = a.voix or spec.get("voix") or vcfg_all["defaut"]
    vcfg = vcfg_all["voix"][vname]

    proj = ROOT / "reels" / rid
    (proj / "assets").mkdir(parents=True, exist_ok=True)
    tmp = proj / "_tmp"; tmp.mkdir(exist_ok=True)

    # 1. voix scène par scène
    print(f"[1/5] Voix ({vname})…")
    full = array.array("h")
    scenes_t, all_words = [], []
    t = 0.0
    for i, sc in enumerate(spec["scenes"]):
        text = spoken(sc["dit"])
        if vcfg["moteur"] == "edge":
            raw = tmp / f"v{i}.mp3"
            timed = asyncio.run(edge_tts(text, vcfg, raw))
        else:
            raw = tmp / f"v{i}.wav"
            timed = piper_tts(text, vcfg, raw)
        pcm, lead = to_pcm(raw, tmp / f"p{i}.wav")
        if timed is None:
            timed = whisper_words(tmp / f"p{i}.wav")
            lead = 0.0
        dur = len(pcm) / SR
        for w in align(text.split(), timed):
            all_words.append({"text": w["text"], "start": round(t + max(0, w["start"] - lead), 3), "end": round(t + max(0, w["end"] - lead), 3)})
        scenes_t.append((t, dur))
        full.extend(pcm)
        t += dur
        if i < len(spec["scenes"]) - 1:
            full.extend(array.array("h", [0] * int(GAP * SR)))
            t += GAP
    voice_dur = len(full) / SR
    with wave.open(str(proj / "assets" / "voice.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(full.tobytes())
    total = round(voice_dur + TAIL, 2)

    # 2. bouche
    print("[2/5] Bouche synchronisée…")
    n_frames = int(math.ceil(total * FPS))
    mouth = mouth_track(full, n_frames)

    # 3. page HyperFrames
    print("[3/5] Composition…")
    scenes_html, data_scenes, sfx = [], [], []
    for i, sc in enumerate(spec["scenes"]):
        st, du = scenes_t[i]
        start = 0.0 if i == 0 else st - GAP / 2
        end = total if i == len(spec["scenes"]) - 1 else scenes_t[i + 1][0] - GAP / 2
        n = item_count(sc["visuel"])
        # les éléments arrivent répartis sur les 60 % premiers de la scène
        items = [{"sel": f"#s{i}i{j}", "t": round(start + 0.25 + j * (max(0.4, (end - start) * 0.6) / max(1, n)), 3)} for j in range(n)]
        scenes_html.append(scene_html(i, sc, start, end - start, items))
        data_scenes.append({"start": round(start, 3), "end": round(end, 3), "type": sc["visuel"]["type"], "pose": sc.get("pose", "explique"), "items": items})
        if i > 0:
            sfx.append(("whoosh-short.mp3", start, 0.35))
        for it in items:
            sfx.append(("notification.mp3" if sc["visuel"]["type"] == "sms" else "pop.mp3", it["t"], 0.3))
        if sc["visuel"]["type"] == "chiffre":
            sfx.append(("impact-bass-1.mp3", start + 0.05, 0.45))

    words = [dict(w, id=f"w{k}") for k, w in enumerate(all_words)]
    groups, caps_html = [], []
    gl = caption_groups(words)
    for g, grp in enumerate(gl):
        gs = grp[0]["start"]
        ge = gl[g + 1][0]["start"] if g + 1 < len(gl) else min(total, grp[-1]["end"] + 0.4)
        ge = max(ge, gs + 0.2)
        spans = " ".join(f'<span class="w" id="{w["id"]}">{html.escape(w["text"])}</span>' for w in grp)
        caps_html.append(f'        <div id="c{g}" class="cap clip" data-start="{gs:.3f}" data-duration="{ge - gs:.3f}" data-track-index="3"><div class="cap-in">{spans}</div></div>')
        groups.append({"id": f"c{g}", "start": gs})

    blinks, b, k = [], 1.4, 0
    while b < total - 0.3:
        blinks.append(round(b, 2)); k += 1
        b += 2.6 + ((k * 37) % 9) * 0.17

    sfx_html, used = [], set()
    for j, (f, st, vol) in enumerate(sfx):
        used.add(f)
        sfx_html.append(f'      <audio id="sfx{j}" src="assets/sfx/{f}" data-start="{st:.3f}" data-duration="{SFX_LEN.get(f, 1.0)}" data-track-index="{5 + j}" data-volume="{vol}"></audio>')

    data = {"duration": total, "fps": FPS, "scenes": data_scenes, "mouth": mouth, "blinks": blinks,
            "words": [{"id": w["id"], "start": w["start"], "end": w["end"]} for w in words], "groups": groups}
    mascot = (PIPE / "mascotte.svg.html").read_text(encoding="utf-8")
    mascot = re.sub(r"<!--.*?-->", "", mascot, flags=re.S).strip()
    page = (PIPE / "template.html").read_text(encoding="utf-8")
    page = (page.replace("%%DUR%%", f"{total}").replace("%%VOICEDUR%%", f"{voice_dur:.3f}")
                .replace("%%SCENES%%", "\n".join(scenes_html)).replace("%%MASCOT%%", mascot)
                .replace("%%CAPTIONS%%", "\n".join(caps_html)).replace("%%SFX%%", "\n".join(sfx_html))
                .replace("%%DATA%%", json.dumps(data, ensure_ascii=False)))
    (proj / "index.html").write_text(page, encoding="utf-8")
    (proj / "assets" / "sfx").mkdir(exist_ok=True)
    for f in used:
        shutil.copy(PIPE / "sfx" / f, proj / "assets" / "sfx" / f)
    shutil.copy(ROOT / "studio" / "hyperframes.json", proj / "hyperframes.json")
    (proj / "meta.json").write_text(json.dumps({"id": rid, "name": spec.get("titre", rid)}, ensure_ascii=False, indent=2), encoding="utf-8")
    (proj / "package.json").write_text(json.dumps({"name": re.sub(r"[^a-z0-9-]", "-", rid.lower()), "private": True, "type": "module"}, indent=2), encoding="utf-8")
    shutil.rmtree(tmp, ignore_errors=True)

    # 4. vérification
    print("[4/5] Vérification HyperFrames…")
    r = subprocess.run(HF + ["check", "--json"], cwd=proj, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=sys.platform == "win32")
    (proj / "check.json").write_text(r.stdout, encoding="utf-8")
    try:
        rep = json.loads(r.stdout[r.stdout.index("{"):])
        errs = rep.get("errorCount", rep.get("errors", "?"))
        print(f"      check : code {r.returncode}, erreurs = {errs} (détail dans check.json)")
    except Exception:
        print(f"      check : code {r.returncode} (voir check.json)")

    # 5. rendu + légende
    out = ROOT / "sortie"; out.mkdir(exist_ok=True)
    tags = " ".join("#" + h.lstrip("#") for h in spec.get("hashtags", []))
    (out / f"{rid}.txt").write_text(spec.get("legende", "") + ("\n\n" + tags if tags else "") + "\n", encoding="utf-8")
    if a.no_render:
        print("[5/5] Rendu sauté (--no-render).")
        return
    print("[5/5] Rendu MP4…")
    run(HF + ["render", "-o", str(out / f"{rid}.mp4")], cwd=proj)
    print(f"OK -> sortie/{rid}.mp4  ({total:.1f} s)  + sortie/{rid}.txt")


if __name__ == "__main__":
    main()
