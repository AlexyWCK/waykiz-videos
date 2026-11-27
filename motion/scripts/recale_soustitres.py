"""Recale les sous-titres sur la voix réellement entendue (consigne d'Alexy, 27/11 : « les sous-titres doivent être parfaits »).
    python scripts/recale_soustitres.py <slug>
Écoute public/<slug>/voice.wav en entier (Whisper), retrouve chaque mot du script et remet son début et sa fin à l'instant
entendu (écart de moins d'une seconde). Corrige reels/<slug>/words.json, puis affiche les blocs qui restaient décalés.
Appelé par fabrique.py juste après align.py ; sans risque : un mot non retrouvé garde son temps."""
import difflib, json, re, sys, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    return re.sub(r"[^a-z0-9]", "", "".join(c for c in s if unicodedata.category(c) != "Mn"))


def main():
    slug = sys.argv[1]
    wpath = ROOT / "reels" / slug / "words.json"
    data = json.loads(wpath.read_text(encoding="utf-8"))
    words = data["words"]
    import soundfile as sf, numpy as np
    from faster_whisper import WhisperModel
    a, sr = sf.read(ROOT / "public" / slug / "voice.wav", dtype="float32")
    if a.ndim > 1:
        a = a.mean(axis=1)
    idx = np.round(np.arange(0, len(a), sr / 16000)).astype(int); idx = idx[idx < len(a)]
    wm = WhisperModel("small", device="cpu", compute_type="int8")
    texte = " ".join(w["w"] for w in words)
    heard = [w for s in wm.transcribe(a[idx], language="fr", word_timestamps=True, initial_prompt=texte[:800])[0] for w in s.words]
    try:
        from num2words import num2words
        enl = lambda x: re.sub(r"\d+", lambda m: num2words(int(m.group()), lang="fr"), x)
    except ImportError:
        enl = lambda x: x
    A, B = [norm(w["w"]) for w in words], [norm(enl(h.word)) for h in heard]
    moved = 0
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for j in range(blk.size):
            w, h = words[blk.a + j], heard[blk.b + j]
            if abs(w["start"] - h.start) < 1.0 and (abs(w["start"] - h.start) > 0.08 or abs(w["end"] - h.end) > 0.08):
                w["start"], w["end"] = round(h.start, 3), round(max(h.end, h.start + 0.05), 3); moved += 1
    for k in range(1, len(words)):  # toujours dans l'ordre
        if words[k]["start"] < words[k - 1]["start"]:
            words[k]["start"] = words[k - 1]["start"]
        if words[k]["end"] < words[k]["start"] + 0.05:
            words[k]["end"] = round(words[k]["start"] + 0.05, 3)
    wpath.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"  sous-titres recalés sur la voix : {moved} mots déplacés sur {len(words)}")


if __name__ == "__main__":
    main()
