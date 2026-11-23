"""Bruitages gratuits depuis Openverse (sons Freesound, licence CC0 uniquement : aucune mention obligatoire).
Comme personne n'écoute à la place d'Alexy, chaque candidat est MESURÉ et noté :
  - attaque immédiate (le son démarre pile à l'image), durée utile, pas de saturation,
  - pas d'agressivité (énergie au-dessus de 6 kHz, ce qui "fait mal aux oreilles"), pas de souffle (planéité spectrale),
puis le meilleur est coupé, fondu et mis au même niveau -> public/sfx/ov/<role>.wav (+ ov/sources.json : origine, licence, mesures).
  ..\\.venv-ia\\Scripts\\python scripts\\sfx_openverse.py            (tous les rôles)
  ..\\.venv-ia\\Scripts\\python scripts\\sfx_openverse.py sonnerie    (un rôle)
"""
import json, sys, tempfile, urllib.parse, urllib.request
from pathlib import Path
import numpy as np, librosa, soundfile as sf

ROLES = {  # rôle : (recherche, durée max gardée en s, plage de durée source acceptée)
    "sonnerie":   ("ringtone", 1.6, (1, 30)),
    "vibreur":    ("phone vibration table", 1.2, (0.5, 15)),
    "sms":        ("message notification ding", 0.8, (0.1, 4)),
    "clic":       ("mouse click", 0.25, (0.05, 3)),
    "frappe":     ("keyboard typing", 1.2, (1, 20)),
    "whoosh":     ("whoosh", 0.7, (0.2, 4)),
    "carte":      ("paper slide", 0.6, (0.2, 4)),
    "tampon":     ("rubber stamp", 0.6, (0.1, 4)),
    "impact":     ("cinematic hit soft", 1.2, (0.3, 6)),
    "succes":     ("success", 1.0, (0.3, 4)),
    "pop":        ("ui pop", 0.35, (0.05, 2)),
    "rate":       ("wrong answer", 1.0, (0.3, 4)),
    "ambiance_chantier": ("empty room tone", 12, (10, 300)),
    "ambiance_maison":   ("room tone kitchen quiet", 12, (10, 300)),
}
OUT = Path(__file__).resolve().parent.parent / "public" / "sfx" / "ov"
UA = {"User-Agent": "waykiz-videos-sfx/1.0"}

def search(q, n=10):
    import time
    url = "https://api.openverse.org/v1/audio/?" + urllib.parse.urlencode({"q": q, "license": "cc0", "page_size": n})
    for essai in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=30) as r:
                return json.loads(r.read())["results"]
        except Exception as e:  # limite de requêtes anonymes : on attend
            print(f"  (Openverse : {e}, nouvel essai)"); time.sleep(15 * (essai + 1))
    return []

BRILLANT = {"clic", "frappe", "pop", "sms", "succes", "tampon"}  # sons naturellement clairs : plus de tolérance dans les aigus

def measure(y, sr, ambiance, role=""):
    a = np.abs(y)
    peak = a.max() + 1e-9
    thr = peak * 0.1
    onset = (np.argmax(a > thr) / sr) if (a > thr).any() else 9
    S = np.abs(librosa.stft(y, n_fft=2048)) ** 2
    freqs = librosa.fft_frequencies(sr=sr, n_fft=2048)
    hf = float(S[freqs > 6000].sum() / (S.sum() + 1e-9))
    flat = float(np.median(librosa.feature.spectral_flatness(y=y)))
    clip = float((a > 0.995).mean())
    score = 1.0
    if not ambiance:
        score -= min(onset, 0.5) * 2          # attaque tardive
    score -= max(0, hf - (0.6 if role in BRILLANT else 0.15)) * 3   # aigus agressifs
    score -= max(0, flat - 0.3) * 1.5         # souffle / bruit blanc
    score -= clip * 50                         # saturation
    return {"attaque_s": round(float(onset), 3), "aigus_6k": round(hf, 3), "souffle": round(flat, 3), "satur": round(clip, 4), "score": round(score, 3)}

def prepare(y, sr, maxd, ambiance):
    a = np.abs(y); thr = a.max() * 0.05
    start = 0 if ambiance else max(0, int(np.argmax(a > thr)) - int(0.005 * sr))
    y = y[start:start + int(maxd * sr)]
    fo = int(min(0.25 if ambiance else 0.08, len(y) / sr / 3) * sr)
    if fo > 0: y[-fo:] *= np.linspace(1, 0, fo)
    fi = int((1.0 if ambiance else 0.003) * sr)
    if fi > 0 and len(y) > fi: y[:fi] *= np.linspace(0, 1, fi)
    rms = np.sqrt(np.mean(y ** 2)) + 1e-9
    y = y * (10 ** ((-30 if ambiance else -18) / 20) / rms)    # même niveau pour tous
    y = np.clip(y, -0.95, 0.95)
    return y.astype(np.float32)

def main():
    roles = sys.argv[1:] or list(ROLES)
    OUT.mkdir(parents=True, exist_ok=True)
    man_p = OUT / "sources.json"
    man = json.loads(man_p.read_text(encoding="utf-8")) if man_p.exists() else {}
    tmp = Path(tempfile.mkdtemp(prefix="sfx_"))
    for role in roles:
        q, maxd, (dmin, dmax) = ROLES[role]
        amb = role.startswith("ambiance")
        best = None
        for r in search(q):
            d = (r.get("duration") or 0) / 1000
            if not (dmin <= d <= dmax) or r.get("license") != "cc0":
                continue
            f = tmp / f"{role}_{r['id']}.mp3"
            try:
                urllib.request.urlretrieve(r["url"], f)
                y, sr = librosa.load(str(f), sr=44100, mono=True, duration=min(dmax, 40))
            except Exception as e:
                print(f"  ! {r['title'][:40]} : {e}"); continue
            m = measure(y, sr, amb, role)
            print(f"  {role:18} {m['score']:+.2f}  attaque {m['attaque_s']:.2f}s  aigus {m['aigus_6k']:.2f}  souffle {m['souffle']:.2f}  | {r['title'][:45]}")
            if not best or m["score"] > best[0]["score"]:
                best = (m, r, y, sr)
        if not best:
            print(f"  {role}: rien de propre trouvé"); continue
        m, r, y, sr = best
        sf.write(OUT / f"{role}.wav", prepare(y, sr, maxd, amb), sr)
        man[role] = {"titre": r["title"], "auteur": r.get("creator"), "licence": "CC0", "source": r.get("foreign_landing_url"), "mesures": m}
        print(f"=> {role}: {r['title']} ({r.get('creator')})")
    man_p.write_text(json.dumps(man, ensure_ascii=False, indent=1), encoding="utf-8")

if __name__ == "__main__":
    main()
