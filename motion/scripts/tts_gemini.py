"""Moteur de voix Gemini TTS (Google, offre gratuite de Google AI Studio). Le plus naturel : on dirige le ton en français.
Clé : motion/.env -> GEMINI_API_KEY=...  (https://aistudio.google.com/apikey ; ne jamais la mettre dans un reel ni la publier)
Appelé par voice_qwen.py : python tts_gemini.py jobs.json
jobs.json = [{"text", "voice" (nom d'une voix Gemini : Charon, Kore, Puck…), "ton" (« agacé, pressé »), "perso" (qui parle), "out", "seed"}]
"""
import base64, json, os, sys, time, wave, urllib.request, urllib.error
from pathlib import Path

ENV = Path(__file__).resolve().parent.parent / ".env"
# Plusieurs clés gratuites (une par projet Google, le quota est compté par projet) : GEMINI_API_KEY, GEMINI_API_KEY_2 … _9.
# Quand une clé a épuisé tous les modèles du jour, on passe à la suivante : même voix, même qualité.
_vals = {}
if ENV.exists():
    for l in ENV.read_text(encoding="utf-8").splitlines():
        if "=" in l and l.strip().startswith("GEMINI_API_KEY"):
            k_, v_ = l.split("=", 1); _vals[k_.strip()] = v_.strip().strip('"')
_vals.update({k_: v_ for k_, v_ in os.environ.items() if k_.startswith("GEMINI_API_KEY")})
KEYS = [v_ for k_, v_ in sorted(_vals.items(), key=lambda kv: (len(kv[0]), kv[0])) if v_]
if not KEYS:
    sys.exit("Pas de clé Gemini : crée-la sur https://aistudio.google.com/apikey et mets GEMINI_API_KEY=... dans motion/.env")
key = KEYS[0]

API = "https://generativelanguage.googleapis.com/v1beta"
def call(url, body=None):
    req = urllib.request.Request(url, data=json.dumps(body).encode() if body else None,
                                 headers={"Content-Type": "application/json", "x-goog-api-key": key})
    with urllib.request.urlopen(req, timeout=120) as r:
        return json.loads(r.read())

# modèles TTS, du meilleur au plus léger. L'offre gratuite donne ~10 requêtes / jour / modèle :
# quand l'un est épuisé, on passe au suivant (même voix, même direction).
ORDRE = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview", "gemini-2.5-flash-preview-tts", "gemini-3.8-flash-lite-tts"]
dispo = [m["name"].split("/")[-1] for m in call(f"{API}/models?pageSize=200").get("models", []) if "tts" in m["name"]]
models = [m for m in ORDRE if m in dispo] + [m for m in dispo if m not in ORDRE and "pro" not in m]
if os.environ.get("GEMINI_TTS_MODEL"):
    models = [os.environ["GEMINI_TTS_MODEL"]]
if not models:
    sys.exit("Aucun modèle TTS Gemini disponible pour cette clé.")
epuises = set()

jobs = json.loads(open(sys.argv[1], encoding="utf-8").read())
def bodies(j):
    """deux façons de diriger : 1) consigne système (le texte à dire seul) ; 2) consigne courte en tête (« Dis, ton : … »)."""
    if j.get("dialogue"):
        # TOUT le dialogue d'une seule prise, deux voix (consigne d'Alexy, 27/11 : « pas fluide l'enchaînement, tu changes
        # d'intonation ») : le modèle joue une vraie conversation, mêmes voix et même énergie du début à la fin.
        spk = [{"speaker": n, "voiceConfig": {"prebuiltVoiceConfig": {"voiceName": v}}} for n, v in j["voices"].items()]
        script = "\n".join(f"{l['spk']}: {l['text']}" for l in j["dialogue"])
        if len(spk) == 1:  # un seul personnage dans ce morceau : voix simple
            yield {"contents": [{"parts": [{"text": f"{j['direction']}\n\n{script}"}]}],
                   "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"voiceConfig": spk[0]["voiceConfig"]}}}
            return
        yield {"contents": [{"parts": [{"text": f"{j['direction']}\n\n{script}"}]}],
               "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": {"multiSpeakerVoiceConfig": {"speakerVoiceConfigs": spk}}}}
        return
    ton = ", ".join(x for x in [j.get("ton"), j.get("perso")] if x)
    voice = {"voiceConfig": {"prebuiltVoiceConfig": {"voiceName": j["voice"]}}}
    sysi = (f"Tu es un comédien français. Tu dis le texte de l'utilisateur, en français de France, de façon naturelle, comme dans un court-métrage. "
            f"Jeu : {ton or 'naturel'}. Débit vif et dynamique, comme une vraie conversation, sans traîner entre les mots. Tu ne dis RIEN d'autre que le texte : aucune consigne, aucun mot ajouté.")
    yield {"systemInstruction": {"parts": [{"text": sysi}]}, "contents": [{"role": "user", "parts": [{"text": j["text"]}]}],
           "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": voice}}
    yield {"contents": [{"parts": [{"text": f"Dis {('(' + j['ton'] + ') ') if j.get('ton') else ''}: {j['text']}"}]}],
           "generationConfig": {"responseModalities": ["AUDIO"], "speechConfig": voice}}

def plausible(pcm, text):
    """un audio bien plus long que la réplique = le modèle a lu la consigne : on rejette"""
    dur = len(pcm) / 2 / 24000
    return dur > 0.25 * len(text.split()) and dur < 2.5 + 0.55 * len(text.split())

def pcm_propre(got):
    """Gemini (modèles 3.x) renvoie parfois un fichier WAV complet au lieu de son brut : en-tête au début et métadonnées
    (« trainedAlgorithmicMedia ») à la fin. Écrits comme du son, ils faisaient un clic au début et à la fin de chaque
    réplique = le « grésillement à chaque changement d'image » (Alexy, 24/11/2026). On ne garde que le bloc « data »."""
    if got[:4] != b"RIFF":
        return got
    i = 12
    while i + 8 <= len(got):
        cid, taille = got[i:i + 4], int.from_bytes(got[i + 4:i + 8], "little")
        if cid == b"data":
            return got[i + 8:i + 8 + taille]
        i += 8 + taille + (taille & 1)
    return got[44:]


def reparer_cache(path):
    """une prise déjà en cache qui contient un WAV dans le WAV : on la nettoie (pas de nouvel appel à Gemini)"""
    b = open(path, "rb").read()
    if b[44:48] == b"RIFF":
        pcm = pcm_propre(b[44:])
        with wave.open(path, "wb") as w:
            w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
        return True
    return False


for k, j in enumerate(jobs):
    if os.path.exists(j["out"]):  # déjà faite (cache) : on ne dépense pas de quota
        print(f"  {k + 1}/{len(jobs)} (cache{', nettoyée' if reparer_cache(j['out']) else ''})", flush=True); continue
    pcm = None
    for model in [m for m in models if m not in epuises]:
        for body in bodies(j):
            try:
                r = call(f"{API}/models/{model}:generateContent", body)
                got = pcm_propre(base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]))
                if plausible(got, j["text"]):
                    pcm = got; break
                print(f"  ({model} : audio trop long, consigne lue à voix haute : autre façon)", flush=True)
            except urllib.error.HTTPError as e:
                txt = e.read().decode("utf-8", "ignore")
                if e.code == 429 and "PerDay" in txt:
                    epuises.add(model); print(f"  ({model} : quota du jour épuisé, modèle suivant)", flush=True); break
                if e.code in (429, 500, 503):
                    time.sleep(20); continue
                if e.code == 400:
                    continue  # ce modèle refuse cette forme : on tente l'autre forme
                sys.exit(f"Gemini a refusé ({e.code}) : {txt[:300]}")
            except (KeyError, IndexError):
                continue
        if pcm:
            break
    while not pcm and KEYS.index(key) + 1 < len(KEYS):
        # clé suivante (autre projet Google = quota neuf)
        key = KEYS[KEYS.index(key) + 1]; epuises.clear()
        print(f"  (clé Gemini n° {KEYS.index(key) + 1})", flush=True)
        for model in models:
            for body in bodies(j):
                try:
                    r = call(f"{API}/models/{model}:generateContent", body)
                    got = pcm_propre(base64.b64decode(r["candidates"][0]["content"]["parts"][0]["inlineData"]["data"]))
                    if plausible(got, j["text"]):
                        pcm = got; break
                except urllib.error.HTTPError as e:
                    txt = e.read().decode("utf-8", "ignore")
                    if e.code == 429 and "PerDay" in txt:
                        epuises.add(model); break
                    if e.code in (429, 500, 503):
                        time.sleep(20); continue
                    continue
                except (KeyError, IndexError):
                    continue
            if pcm:
                break
    if not pcm:
        print("Gemini : quota gratuit du jour épuisé sur toutes les clés.", flush=True)
        sys.exit(3)
    with wave.open(j["out"], "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(24000); w.writeframes(pcm)
    print(f"  {k + 1}/{len(jobs)} ({model})", flush=True)
