"""Appel texte (et images) à Gemini pour l'usine sans PC : écriture, relecture, contrôle des images.
Gratuit : clés GEMINI_API_KEY, _2 … _9 (motion/.env ou variables d'environnement), tournées quand une clé
ou un modèle est saturé. Modèles « flash » seulement (les « pro » n'ont pas de quota gratuit).

    from gemini import demander
    rep = demander("consigne", json_out=True, images=[Path("a.png")])
"""
import base64, json, os, random, time, urllib.error, urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODELES = ["gemini-3.8-flash", "gemini-3.7-flash", "gemini-3.6-flash", "gemini-3.5-flash", "gemini-flash-latest", "gemini-3-flash-preview"]


def cles():
    env = {}
    f = ROOT / ".env"
    if f.exists():
        for l in f.read_text(encoding="utf-8").splitlines():
            if "=" in l and not l.lstrip().startswith("#"):
                k, v = l.split("=", 1)
                env[k.strip()] = v.strip()
    env.update({k: v for k, v in os.environ.items() if k.startswith("GEMINI_API_KEY")})
    ks = [env.get("GEMINI_API_KEY", "")] + [env.get(f"GEMINI_API_KEY_{i}", "") for i in range(2, 10)]
    return [k for k in ks if k]


class Epuise(Exception):
    pass


def demander(consigne, json_out=False, images=(), systeme=None, temperature=0.8, essais=4):
    """renvoie le texte (ou l'objet JSON) ; lève Epuise si tout est saturé"""
    parts = [{"text": consigne}]
    for im in images:  # images, ou une petite vidéo .mp4 (moins de 15 Mo : envoyée telle quelle dans la requête)
        mime = {".png": "image/png", ".mp4": "video/mp4"}.get(Path(im).suffix.lower(), "image/jpeg")
        parts.append({"inline_data": {"mime_type": mime,
                                      "data": base64.b64encode(Path(im).read_bytes()).decode()}})
    corps = {"contents": [{"role": "user", "parts": parts}], "generationConfig": {"temperature": temperature}}
    if systeme:
        corps["systemInstruction"] = {"parts": [{"text": systeme}]}
    if json_out:
        corps["generationConfig"]["responseMimeType"] = "application/json"
    data = json.dumps(corps).encode()
    ks = cles()
    if not ks:
        raise Epuise("aucune clé GEMINI_API_KEY")
    derniere = ""
    for tour in range(essais):
        for m in MODELES:
            for k in random.sample(ks, len(ks)):
                req = urllib.request.Request(f"https://generativelanguage.googleapis.com/v1beta/models/{m}:generateContent?key={k}",
                                             data, {"Content-Type": "application/json"})
                try:
                    with urllib.request.urlopen(req, timeout=300) as r:
                        rep = json.load(r)
                    txt = "".join(p.get("text", "") for p in rep["candidates"][0]["content"]["parts"] if not p.get("thought"))
                    if json_out:
                        txt = txt.strip()
                        if txt.startswith("```"):
                            txt = txt.split("\n", 1)[1].rsplit("```", 1)[0]
                        o = json.loads(txt)
                        while isinstance(o, list) and len(o) >= 1 and isinstance(o[0], (dict, list)):
                            o = o[0]  # Gemini enveloppe parfois l'objet dans une liste
                        return o
                    return txt
                except urllib.error.HTTPError as e:
                    derniere = f"{m} {e.code}"
                    if e.code in (404, 429, 500, 503, 504):
                        continue
                    raise RuntimeError(f"Gemini {m} : {e.code} {e.read()[:300]!r}")
                except (urllib.error.URLError, TimeoutError, KeyError, json.JSONDecodeError) as e:
                    derniere = f"{m} {type(e).__name__}"
                    continue
        time.sleep(30 * (tour + 1))
    raise Epuise(f"Gemini saturé ou quota épuisé (dernier : {derniere})")
