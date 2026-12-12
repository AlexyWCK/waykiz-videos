"""Musique de fond douce, composée par le code (aucun droit d'auteur, aucun service, toujours la même pour un même reel).
    python scripts/musique.py <slug> [--humeur nuit|calme|positif|tension] [--seed N]
-> public/<slug>/music.wav (durée du reel). L'humeur peut aussi venir de reel.json > "musique": {"humeur": "nuit"}.
Une musique à toi (Pixabay, etc.) : pose-la dans music/ et mets "musique": {"fichier": "music/mon-titre.mp3"}."""
import argparse, json, sys
from pathlib import Path
import numpy as np
from scipy.signal import lfilter, butter

ROOT = Path(__file__).resolve().parent.parent
SR = 44100

# progressions (notes MIDI des accords), tempo, couleur
HUMEURS = {
    "nuit":    {"bpm": 72, "chords": [[50, 57, 60, 64, 69], [46, 53, 57, 62, 65], [41, 48, 57, 60, 64], [48, 55, 59, 64, 67]], "perc": False, "bright": 0.35},
    "calme":   {"bpm": 80, "chords": [[41, 48, 52, 57, 64], [43, 50, 55, 59, 62], [40, 47, 55, 59, 62], [45, 52, 55, 60, 64]], "perc": False, "bright": 0.5},
    "positif": {"bpm": 92, "chords": [[48, 55, 59, 64, 67], [45, 52, 55, 60, 64], [41, 48, 57, 60, 64], [43, 50, 55, 59, 62]], "perc": True, "bright": 0.7},
    "tension": {"bpm": 84, "chords": [[45, 52, 57, 60, 64], [41, 48, 57, 60, 65], [43, 50, 55, 58, 62], [40, 47, 56, 59, 64]], "perc": True, "bright": 0.4},
}

hz = lambda m: 440.0 * 2 ** ((m - 69) / 12)


def env_adsr(n, a, d, s, r, sr=SR):
    a, d, r = int(a * sr), int(d * sr), int(r * sr)
    e = np.ones(n) * s
    e[:a] = np.linspace(0, 1, max(1, a))[:min(a, n)] if a else e[:0]
    if a < n:
        e[a:a + d] = np.linspace(1, s, max(1, d))[:max(0, min(d, n - a))]
    if r and n > r:
        e[-r:] *= np.linspace(1, 0, r)
    return e


def lowpass(x, fc):
    b, a = butter(2, min(0.99, fc / (SR / 2)))
    return lfilter(b, a, x)


def reverb(x, wet=0.28):
    """petite réverbération de Schroeder (peignes + passe-tout), stéréo par décalage"""
    out = np.zeros_like(x)
    for d, g in ((1557, 0.82), (1617, 0.81), (1491, 0.8), (1422, 0.79)):
        a = np.zeros(d + 1); a[0] = 1; a[-1] = -g
        out += lfilter([1], a, x)
    out /= 4
    for d, g in ((225, 0.7), (556, 0.7)):
        b = np.zeros(d + 1); b[0] = -g; b[-1] = 1
        a = np.zeros(d + 1); a[0] = 1; a[-1] = -g
        out = lfilter(b, a, out)
    return x * (1 - wet) + out * wet


def pad(freqs, n, bright):
    t = np.arange(n) / SR
    y = np.zeros(n)
    for f in freqs:
        for det in (-0.12, 0.0, 0.11):  # léger désaccord = chaleur
            ff = f * 2 ** (det / 12)
            for h in range(1, 7):
                y += np.sin(2 * np.pi * ff * h * t + h) / (h ** 1.6)
    y = lowpass(y, 700 + 1600 * bright)
    return y * env_adsr(n, 0.9, 0.5, 0.8, 0.9) / (len(freqs) * 6)


def keys(f, n):
    t = np.arange(n) / SR
    y = np.sin(2 * np.pi * f * t) + 0.25 * np.sin(2 * np.pi * 2 * f * t) + 0.08 * np.sin(2 * np.pi * 4.01 * f * t) * np.exp(-t * 9)
    return y * np.exp(-t * 2.2) * env_adsr(n, 0.005, 0.1, 1, 0.05)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("slug"); ap.add_argument("--humeur"); ap.add_argument("--seed", type=int)
    a = ap.parse_args()
    reel = ROOT / "reels" / a.slug
    cfg = json.loads((reel / "reel.json").read_text(encoding="utf-8")).get("musique", {})
    words = json.loads((reel / "words.json").read_text(encoding="utf-8"))
    dur = words["duration"] + 1.0
    dst = ROOT / "public" / a.slug / "music.wav"
    if cfg.get("fichier"):
        import subprocess, urllib.request
        src = ROOT / cfg["fichier"]
        if not src.exists():  # morceau du catalogue pas encore téléchargé ici (GitHub) : on le prend à sa source
            cat = json.loads((ROOT / "music" / "musiques.json").read_text(encoding="utf-8"))["morceaux"]
            url = next(m["url"] for m in cat if m["fichier"] == cfg["fichier"])
            src.parent.mkdir(exist_ok=True)
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            src.write_bytes(urllib.request.urlopen(req, timeout=120).read())
        # vrai morceau (music/musiques.json) : en boucle s'il est trop court, entrée douce, sortie en fondu
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-stream_loop", "-1", "-ss", str(cfg.get("debut", 0)), "-i", str(src), "-t", f"{dur:.2f}",
                        "-af", f"loudnorm=I=-11:TP=-1.5,afade=t=in:st=0:d=0.4,afade=t=out:st={dur - 1.5:.2f}:d=1.5",
                        "-ar", str(SR), "-ac", "2", str(dst)], check=True)
        print(dst); return
    H = HUMEURS[a.humeur or cfg.get("humeur", "calme")]
    rng = np.random.default_rng(a.seed if a.seed is not None else sum(map(ord, a.slug)))
    beat = 60 / H["bpm"]; bar = 4 * beat
    n = int(dur * SR)
    nb = int(np.ceil(dur / bar)) + 1
    L = np.zeros(int((nb + 2) * bar * SR)); R = np.zeros_like(L)
    for b in range(nb):
        ch = H["chords"][b % len(H["chords"])]
        s0 = int(b * bar * SR); m = int(bar * 1.15 * SR)
        p = pad([hz(x) for x in ch[1:]], m, H["bright"]) * 0.9
        L[s0:s0 + m] += p; R[s0:s0 + m] += p
        # basse douce sur les temps 1 et 3
        for k in (0, 2):
            m2 = int(beat * 1.8 * SR); tt = np.arange(m2) / SR
            bs = np.sin(2 * np.pi * hz(ch[0] - 12 if ch[0] > 45 else ch[0]) * tt) * np.exp(-tt * 1.6) * env_adsr(m2, 0.02, 0.1, 1, 0.1) * 0.35
            i = s0 + int(k * beat * SR); L[i:i + m2] += bs; R[i:i + m2] += bs
        # arpège type piano électrique, en croches, notes de l'accord une octave plus haut
        notes = [x + 12 for x in ch[1:]]
        for k in range(8):
            if rng.random() < 0.18:  # quelques silences : moins mécanique
                continue
            f = hz(notes[[0, 2, 1, 3, 2, 1, 3, 2][k] % len(notes)])
            m3 = int(beat * 1.6 * SR); i = s0 + int(k * beat / 2 * SR)
            v = keys(f, m3) * (0.09 + 0.03 * rng.random()) * (0.6 + 0.6 * H["bright"])
            pan = 0.5 + 0.35 * np.sin(k)
            L[i:i + m3] += v * (1 - pan); R[i:i + m3] += v * pan
        if H["perc"]:
            for k in range(4):
                m4 = int(0.28 * SR); tt = np.arange(m4) / SR
                kick = np.sin(2 * np.pi * (45 + 70 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 14) * (0.32 if k % 2 == 0 else 0.0)
                i = s0 + int(k * beat * SR); L[i:i + m4] += kick; R[i:i + m4] += kick
            for k in range(8):
                m5 = int(0.06 * SR)
                hat = np.diff(rng.standard_normal(m5 + 1)) * np.exp(-np.arange(m5) / SR * 60) * 0.025
                i = s0 + int((k * beat / 2 + beat / 4) * SR); L[i:i + m5] += hat * 0.7; R[i:i + m5] += hat
    L = reverb(L[:n])
    R = reverb(np.concatenate([np.zeros(331), R[:n - 331]]))  # léger décalage droite = largeur stéréo
    st = np.stack([L, R], 1)
    fi, fo = int(1.2 * SR), int(1.8 * SR)
    st[:fi] *= np.linspace(0, 1, fi)[:, None]; st[-fo:] *= np.linspace(1, 0, fo)[:, None]
    st = st / (np.abs(st).max() + 1e-9) * 0.8
    import soundfile as sf
    dst.parent.mkdir(parents=True, exist_ok=True)
    sf.write(dst, st.astype(np.float32), SR, subtype="PCM_16")
    print(dst)


if __name__ == "__main__":
    main()
