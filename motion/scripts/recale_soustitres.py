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
    try:
        from num2words import num2words
        enl = lambda x: re.sub(r"\d+", lambda m: num2words(int(m.group()), lang="fr"), x)
    except ImportError:
        enl = lambda x: x
    A = [norm(w["w"]) for w in words]

    def ecoute(**kw):
        h = []
        for s in wm.transcribe(a[idx], language="fr", word_timestamps=True, **kw)[0]:
            for x in s.words:
                txt = x.word.strip()
                if h and txt[:1] in "'’":  # Whisper coupe les élisions (« t » + « 'as ») : on recolle « t'as »
                    p = h[-1]
                    h[-1] = type("Mot", (), {"word": p.word + txt, "start": p.start, "end": x.end})()
                elif norm(txt):  # « ? » seul : pas un mot
                    h.append(type("Mot", (), {"word": txt, "start": x.start, "end": x.end})())
        b = [norm(enl(x.word)) for x in h]
        return h, b, sum(m.size for m in difflib.SequenceMatcher(None, A, b, autojunk=False).get_matching_blocks())

    # D'abord SANS le texte du script en amorce : avec l'amorce, Whisper saute parfois tout le début de la voix
    # (vu le 02/12 sur devis-3d : 11 s sautées, 34 sous-titres posés au hasard, jusqu'à 2 s d'avance sur la voix).
    # L'amorce ne sert qu'en secours, si elle retrouve plus de mots.
    heard, B, n = ecoute()
    if n < 0.9 * len(A):
        h2, b2, n2 = ecoute(initial_prompt=texte[:800])
        if n2 > n:
            heard, B, n = h2, b2, n2
    moved, ancre = 0, [False] * len(words)
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for j in range(blk.size):
            w, h = words[blk.a + j], heard[blk.b + j]
            # un mot retrouvé dans une suite d'au moins 2 mots est sûr : on le recale même très loin (28/11 : un alignement
            # raté avait laissé 15 s de film sur le 1er plan, mots tassés à la fin)
            if blk.size >= 2 or abs(w["start"] - h.start) < 1.0:
                ancre[blk.a + j] = True
                if abs(w["start"] - h.start) > 0.08 or abs(w["end"] - h.end) > 0.08:
                    w["start"], w["end"] = round(h.start, 3), round(max(h.end, h.start + 0.05), 3); moved += 1
    # les mots non retrouvés : répartis entre les deux mots sûrs qui les entourent
    k = 0
    while k < len(words):
        if ancre[k]:
            k += 1; continue
        d = k
        while k < len(words) and not ancre[k]:
            k += 1
        t0 = words[d - 1]["end"] if d > 0 else 0.0
        t1 = words[k]["start"] if k < len(words) else data.get("duration", t0 + 0.4 * (k - d))
        pas = max(0.05, (t1 - t0) / (k - d))
        for i in range(d, k):
            words[i]["start"], words[i]["end"] = round(t0 + pas * (i - d), 3), round(t0 + pas * (i - d + 1), 3)
    for k in range(1, len(words)):  # toujours dans l'ordre
        if words[k]["start"] < words[k - 1]["start"]:
            words[k]["start"] = words[k - 1]["start"]
        if words[k]["end"] < words[k]["start"] + 0.05:
            words[k]["end"] = round(words[k]["start"] + 0.05, 3)
    # chaque plan commence juste avant sa première réplique
    sc = data.get("scenes") or []
    for i, x in enumerate(sc):
        if i:
            x["from"] = round(max(sc[i - 1]["from"] + 0.2, words[x["firstWord"]]["start"] - 0.08), 3)
    for i, x in enumerate(sc):
        x["to"] = sc[i + 1]["from"] if i + 1 < len(sc) else round(max(data.get("duration", 0), words[-1]["end"] + 0.3), 3)
    # contrôle : part des mots calés sur la voix entendue (publication.py refuse le paquet sous 85 %, l'usine refait la vidéo)
    data["synchro"] = {"mots_cales": sum(ancre), "mots": len(words), "taux": round(sum(ancre) / max(1, len(words)), 3)}
    wpath.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"  sous-titres recalés sur la voix : {moved} mots déplacés, {sum(ancre)}/{len(words)} mots calés sur la voix entendue")


if __name__ == "__main__":
    main()
