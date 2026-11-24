"""La voix d'un reel, gratuite et locale (Qwen3-TTS), une voix par personnage, avec le temps de chaque mot.
    ..\\.venv-ia\\Scripts\\python scripts\\voice_qwen.py <slug>
reels/<slug>/script.txt -> public/<slug>/voice.wav + reels/<slug>/voice.timestamps.json + reel.json > mouth
Puis : python scripts/align.py <slug>  (comme avec ElevenLabs).

Qui parle : "MARC: texte" dans script.txt. Quelle voix : reel.json > "voix" > {"marc": "artisan"} ;
sinon le nom lui-même s'il existe dans voices/ (volt, artisan, cliente, client, concurrent, narrateur)."""
import argparse, difflib, json, re, sys, unicodedata
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).parent))
from _common import ROOT, public_dir, read_script, reel_dir  # noqa: E402

FPS = 30
GAP_SAME = 0.12   # entre deux répliques d'un même plan
GAP_SCENE = 0.2  # entre deux plans (la coupe tombe dans ce silence) : enchaînement serré, on ne laisse pas swiper
VITESSE = 1.14    # consigne d'Alexy : voix dynamique (22/11, 1.20) mais sans mâcher les mots (23/11 : « il mâche un peu ses mots ») ; reel.json > "vitesse" pour changer


def speed(a, sr, k):
    """accélère sans changer la hauteur de la voix (ffmpeg atempo, propre jusqu'à ~1.2)"""
    if abs(k - 1) < 0.01:
        return a
    import subprocess, tempfile, soundfile as sf
    d = Path(tempfile.mkdtemp(prefix="tempo_"))
    sf.write(d / "in.wav", a, sr)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(d / "in.wav"), "-af", f"atempo={k:.3f}", str(d / "out.wav")], check=True)
    b, _ = sf.read(d / "out.wav", dtype="float32")
    return b


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def tighten(a, sr, maxgap=0.38, keep=0.26):
    """raccourcit les silences internes trop longs (une réplique ne doit jamais "flotter")"""
    import librosa
    iv = librosa.effects.split(a, top_db=35, frame_length=1024, hop_length=256)
    if len(iv) < 2:
        return a
    out = [a[: iv[0][1]]]
    for (s0, e0), (s1, e1) in zip(iv[:-1], iv[1:]):
        gap = a[e0:s1]
        if len(gap) > maxgap * sr:
            k = int(keep * sr / 2)
            x = int(0.008 * sr)  # raccord en fondu : jamais de marche brutale dans le son (= clic)
            g1, g2 = gap[:k].copy(), gap[-k:].copy()
            g1[-x:] *= np.linspace(1, 0, x); g2[:x] *= np.linspace(0, 1, x)
            gap = np.concatenate([g1, g2])
        out += [gap, a[s1:e1]]
    out.append(a[iv[-1][1]:])
    return np.concatenate(out)


def trim(a, sr):
    # Début et fin de PAROLE mesurés sur l'énergie (fenêtres de 10 ms tenues 50 ms), pas sur un échantillon :
    # Gemini colle un clic (impulsion de 0,3 ms) avant chaque réplique ; l'ancien seuil le prenait pour la voix
    # et le gardait = le « grésillement à chaque changement d'image » (Alexy, 24/11).
    a = np.asarray(a, np.float32)
    h = int(0.01 * sr)
    n = len(a) // h
    if n < 6:
        return a
    rms = np.sqrt((a[: n * h].reshape(n, h) ** 2).mean(1))
    on = rms > 0.08 * rms.max()
    tenu = np.convolve(on.astype(int), np.ones(5, int), "same") >= 4   # 50 ms de voix au moins
    idx = np.where(tenu)[0]
    if not len(idx):
        return a
    nz = np.array([max(0, idx[0] - 2) * h, min(len(a) - 1, (idx[-1] + 3) * h)])
    # marge large au début et à la fin : un début de mot doux (« Ton », « Pas ») ne doit jamais être mangé (retour d'Alexy, 23/11 : « des fois ça coupe »)
    d0 = max(0, nz[0] - int(0.09 * sr))
    b = a[d0: nz[-1] + int(0.28 * sr)].copy()
    fi = max(int(0.015 * sr), nz[0] - d0)  # tout l'avant-voix en fondu : un reste de clic y devient inaudible
    fo = int(0.05 * sr)
    b[:fi] *= np.linspace(0, 1, fi) ** 2; b[-fo:] *= np.linspace(1, 0, fo)
    return b


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("slug")
    ap.add_argument("--moteur", default=None, help="gemini (défaut, le plus naturel, clé dans motion/.env), kyutai, chatterbox ou qwen")
    a = ap.parse_args()
    reel = reel_dir(a.slug)
    cfg_path = reel / "reel.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8")) if cfg_path.exists() else {}
    vmap = cfg.get("voix", {})
    script = read_script(a.slug)

    # répliques : lignes consécutives d'un même personnage dans un même plan
    utts = []
    for si, sc in enumerate(script["scenes"]):
        for line in sc["lines"]:
            text = " ".join(w["w"] for w in line["words"])
            if utts and utts[-1]["spk"] == line["spk"] and utts[-1]["scene"] == si:
                utts[-1]["text"] += " " + text
            else:
                utts.append({"spk": line["spk"], "scene": si, "text": text, "ton": line.get("ton")})

    import soundfile as sf
    moteur = a.moteur or cfg.get("moteur", "gemini")
    if moteur in ("qwen",):  # carte graphique seulement pour Qwen (l'usine GitHub n'a pas torch)
        import torch
    def ref_of(spk):
        v = vmap.get(spk, spk)
        ref = ROOT / "voices" / f"{v}.wav"
        if not ref.exists():
            sys.exit(f"pas de voix '{v}' pour {spk} : lance scripts/voices_design.py {v}, ou mets \"voix\": {{\"{spk}\": \"artisan\"}} dans reel.json")
        return ref
    if moteur == "qwen":
        from qwen_tts import Qwen3TTSModel
        model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-Base", device_map="cuda:0", dtype=torch.bfloat16)
    prompts = {}
    def prompt_for(spk):
        ref = ref_of(spk); v = ref.stem
        if v not in prompts:
            prompts[v] = model.create_voice_clone_prompt(ref_audio=str(ref), ref_text=ref.with_suffix(".txt").read_text(encoding="utf-8").strip())
        return prompts[v]

    # prononciation : le texte LU peut différer du sous-titre ("J+2" -> "deux jours après")
    pron = json.loads((Path(__file__).parent / "prononciation.json").read_text(encoding="utf-8"))
    pron.update(cfg.get("prononciation", {}))
    pron.pop("_explication", None)
    def spoken(text):
        for k in sorted(pron, key=len, reverse=True):
            text = re.sub(rf"(?<![\w]){re.escape(k)}(?![\w])", pron[k], text) if k[0].isalnum() else text.replace(k, pron[k])
        return text

    from faster_whisper import WhisperModel
    wm = WhisperModel("small", device="cpu", compute_type="int8")
    def hear(p, prompt=None, words=False):
        idx = np.round(np.arange(0, len(p), sr / 16000)).astype(int); idx = idx[idx < len(p)]
        ss, _ = wm.transcribe(p[idx], language="fr", word_timestamps=words, initial_prompt=prompt)
        return list(ss)

    # chaque réplique : jusqu'à 3 prises, on garde celle que whisper comprend le mieux (pas de mot avalé, pas de "plu" pour "plus")
    sr = 24000
    pieces = []
    if moteur in ("chatterbox", "kyutai", "gemini"):
        # toutes les prises d'un coup, dans ..\.venv-voix (Chatterbox a ses propres versions de bibliothèques)
        import subprocess, tempfile, librosa
        # cache par reel : une réplique déjà générée (même texte, voix, ton) n'est jamais redemandée
        tmp = ROOT / "out" / "voix_cache" / a.slug
        tmp.mkdir(parents=True, exist_ok=True)
        import hashlib
        reglages = cfg.get("jeu_voix", {})  # {"exag": 0.55, "cfg": 0.4, "temp": 0.8}, ou par voix : {"volt": {...}}
        jobs = []
        for ui, u in enumerate(utts):
            v = vmap.get(u["spk"], u["spk"])
            r = {**{k: x for k, x in reglages.items() if not isinstance(x, dict)}, **reglages.get(v, {})}
            prises = cfg.get("prises", 1 if moteur == "gemini" else 3)  # Gemini : quota gratuit limité, 1 prise suffit
            for take in range(prises):
                h = hashlib.md5(f"{moteur}|{v}|{u.get('ton')}|{spoken(u['text'])}|{take}".encode()).hexdigest()[:10]
                j = {"text": spoken(u["text"]), "out": str(tmp / f"{ui}_{take}_{h}.wav"), "seed": 1000 * take + ui, **r}
                if moteur == "gemini":
                    gv = json.loads((Path(__file__).parent / "voix_gemini.json").read_text(encoding="utf-8"))
                    gv.update(cfg.get("voix_gemini", {}))
                    j["voice"] = gv.get(v) or sys.exit(f"pas de voix Gemini pour '{v}' : ajoute-la dans scripts/voix_gemini.json")
                    j["ton"] = u.get("ton") or ""
                    j["perso"] = gv.get("_perso", {}).get(v, "")
                elif moteur == "kyutai":
                    kv = json.loads((Path(__file__).parent / "voix_kyutai.json").read_text(encoding="utf-8"))
                    kv.update(cfg.get("voix_kyutai", {}))
                    j["voice"] = kv.get(v) or sys.exit(f"pas de voix Kyutai pour '{v}' : ajoute-la dans scripts/voix_kyutai.json")
                else:
                    j["ref"] = str(ref_of(u["spk"]))
                jobs.append(j)
        (tmp / "jobs.json").write_text(json.dumps(jobs, ensure_ascii=False), encoding="utf-8")
        py = ROOT.parent / (".venv-ia" if moteur == "gemini" else ".venv-voix") / "Scripts" / "python.exe"
        if not py.exists():  # Linux / GitHub Actions : le python courant
            py = Path(sys.executable)
        rc = subprocess.run([str(py), str(Path(__file__).parent / f"tts_{moteur}.py"), str(tmp / "jobs.json")]).returncode
        if rc == 3 and moteur == "gemini":
            # Pas de voix locale de secours (consigne d'Alexy, 23/11/2026 : « la qualité du local est nulle ») :
            # seulement Gemini, sur plusieurs clés gratuites (GEMINI_API_KEY, _2, _3… dans motion/.env).
            sys.exit("Gemini : quota du jour épuisé sur toutes les clés. Ajoute une clé (GEMINI_API_KEY_2, _3… dans motion/.env, une par projet Google) ou relance demain : le cache garde ce qui est fait.")
        elif rc != 0:
            sys.exit(f"tts_{moteur} a échoué (code {rc})")
        def take_wav(ui, take):
            w, _ = librosa.load(next(jj["out"] for jj in jobs if jj["out"].split("\\")[-1].split("/")[-1].startswith(f"{ui}_{take}_")), sr=sr)
            return w.astype(np.float32)
    for ui, u in enumerate(utts):
        target = spoken(u["text"])
        best, best_score = None, -1
        for take in range(prises if moteur in ("chatterbox", "kyutai", "gemini") else 3):
            if moteur in ("chatterbox", "kyutai", "gemini"):
                p = tighten(trim(take_wav(ui, take), sr), sr)
                # certains modèles Gemini lisent la consigne à voix haute (« Dis… face caméra, sérieux… ») avant la réplique :
                # on coupe tout ce qui précède le premier mot attendu (vu le 23/11/2026 sur avis-concurrent)
                first = norm(target.split()[0]) if target.split() else ""
                ws = [w for s in hear(p, words=True) for w in (s.words or [])]
                for k, w in enumerate(ws):
                    if k > 0 and first and norm(w.word)[:5] == first[:5]:
                        p = p[max(0, int((w.start - 0.2) * sr)):]; p[:int(0.015 * sr)] *= np.linspace(0, 1, int(0.015 * sr))
                        print(f"  (consigne lue à voix haute coupée : « {' '.join(x.word.strip() for x in ws[:k])} »)")
                        break
                    if norm(w.word)[:5] == first[:5]:
                        break
            else:
                torch.manual_seed(1000 * take + len(target))
                wavs, sr = model.generate_voice_clone(text=target, language="French", voice_clone_prompt=prompt_for(u["spk"]))
                p = trim(wavs[0].astype(np.float32), sr)
            heard = " ".join(s.text for s in hear(p))
            try:  # whisper écrit "22h" ou "30" : on remet en lettres pour comparer avec le texte dit
                from num2words import num2words
                heard = re.sub(r"(\d+)\s*h\b", r"\1 heures", heard)
                heard = re.sub(r"\d+", lambda mm: " " + num2words(int(mm.group()), lang="fr") + " ", heard)
            except ImportError:
                pass
            score = difflib.SequenceMatcher(None, norm(target), norm(heard)).ratio()
            if score > best_score:
                best, best_score = p, score
            if score >= 0.9:
                break
        pieces.append(speed(best, sr, float(cfg.get("vitesse", VITESSE))))
        flag = "" if best_score >= 0.8 else "   <- à réécouter"
        print(f"  {u['spk']:>10} [{best_score:.2f}, {take + 1} prise(s)] : {u['text'][:60]}{flag}")
    if moteur == "qwen":
        del model; torch.cuda.empty_cache()
    out, segments, t = [], [], 0.0
    env = {}
    hop = sr / FPS
    def fondus(p):
        # Alexy, 24/11 : « un grésillement entre chaque changement d'image » = un saut brutal du signal au début de chaque
        # réplique (mesuré : 0,5 d'un échantillon à l'autre). Fondu court au début et à la fin de chaque réplique.
        p = np.asarray(p, np.float32).copy()
        fi, fo = int(0.012 * sr), int(0.04 * sr)
        if len(p) > fi + fo:
            p[:fi] *= np.linspace(0, 1, fi); p[-fo:] *= np.linspace(1, 0, fo)
        return p
    pieces = [fondus(p) for p in pieces]
    for k, (u, p) in enumerate(zip(utts, pieces)):
        if k:
            gap = GAP_SCENE if u["scene"] != utts[k - 1]["scene"] else GAP_SAME
            out.append(np.zeros(int(gap * sr), np.float32)); t += gap
        heard = [w for s in hear(p, prompt=u["text"], words=True) for w in s.words]
        # mots du script calés sur les mots entendus (orthographe du script)
        mine = u["text"].split()
        A, B = [norm(x) for x in mine], [norm(w.word) for w in heard]
        times = [None] * len(mine)
        for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
            for j in range(blk.size):
                w = heard[blk.b + j]; times[blk.a + j] = (w.start, w.end)
        dur = len(p) / sr
        for j in range(len(mine)):
            if times[j] is None:
                lo = next((times[q][1] for q in range(j - 1, -1, -1) if times[q]), 0.0)
                hi = next((times[q][0] for q in range(j + 1, len(mine)) if times[q]), dur)
                times[j] = (lo, max(lo + 0.05, (lo + hi) / 2))
        for w, (s0, s1) in zip(mine, times):
            segments.append({"text": w, "start": round(t + s0, 3), "end": round(t + s1, 3)})
        # enveloppe de bouche de ce personnage
        n = int(np.ceil(len(p) / hop))
        rms = np.array([np.sqrt(np.mean(p[int(i * hop):int((i + 1) * hop)] ** 2) + 1e-12) for i in range(n)])
        e = env.setdefault(u["spk"], [])
        start_f = int(round(t * FPS))
        if len(e) < start_f + n:
            e.extend([0.0] * (start_f + n - len(e)))
        for i in range(n):
            e[start_f + i] = float(rms[i])
        out.append(p); t += dur
    voice = np.concatenate(out)
    voice = voice / (np.abs(voice).max() + 1e-9) * 0.9
    dst = public_dir(a.slug) / "voice.wav"
    raw = dst.with_name("voice.raw.wav")
    sf.write(raw, voice, sr, subtype="PCM_16")
    # nettoyage léger : coupe les graves inutiles, adoucit les "s", compresse doucement (voix proche et nette)
    import subprocess
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(raw), "-af",
                    "highpass=f=80,lowpass=f=11000,deesser=i=0.4,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=120:makeup=2,alimiter=limit=0.95",
                    "-ar", "44100", "-c:a", "pcm_s16le", str(dst)], check=True)
    raw.unlink()
    (reel / "voice.timestamps.json").write_text(json.dumps({"text": script["text"], "duration": round(len(voice) / sr, 3), "segments": segments}, ensure_ascii=False, indent=1), encoding="utf-8")
    for spk, e in env.items():
        arr = np.array(e); ref = np.percentile(arr[arr > 0], 95) if (arr > 0).any() else 1
        env[spk] = [round(float(min(1.0, v / ref)), 3) for v in arr]
    cfg["mouth"] = {"fps": FPS, "data": env}
    cfg_path.write_text(json.dumps(cfg, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"public/{a.slug}/voice.wav : {len(voice) / sr:.1f} s, {len(utts)} répliques, {len(segments)} mots. Ensuite : python scripts/align.py {a.slug}")


if __name__ == "__main__":
    main()
