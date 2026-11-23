"""Crée (une seule fois) la voix de chaque personnage avec Qwen3-TTS VoiceDesign, en local et gratuitement.
    ..\\.venv-ia\\Scripts\\python scripts\\voices_design.py [nom ...] [--force]
Écrit voices/<nom>.wav + voices/<nom>.txt : ce sont les références clonées ensuite pour chaque reel (même voix partout).
Pour changer une voix : modifier sa description ci-dessous et relancer avec son nom et --force."""
import argparse, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "voices"
REF_TEXT = ("Bon, écoute-moi deux secondes. Je t'explique comment ça marche, c'est pas compliqué. "
            "Tu vas voir, une fois qu'on a compris le truc, franchement, ça change tout.")
VOIX = {
    "volt": "Jeune homme français de 25 ans, voix vive, malicieuse et très expressive, débit rapide, ton complice et un peu espiègle, "
            "sourire dans la voix, comme un petit assistant futé qui a toujours une longueur d'avance.",
    "artisan": "Homme français de 45 ans, voix grave et un peu rauque, ton direct et populaire, légèrement fatigué mais chaleureux, "
               "parle simplement comme un électricien sur un chantier.",
    "cliente": "Femme française de 50 ans, voix claire et assurée, un peu pressée, ton naturel de conversation téléphonique.",
    "client": "Homme français de 65 ans, voix posée et un peu grave, ton aimable et calme.",
    "concurrent": "Homme français de 35 ans, voix assurée et souriante, débit rapide, ton commercial et sûr de lui.",
    "narrateur": "Homme français de 35 ans, voix chaleureuse et un peu grave, ton complice de conteur, débit naturel avec des pauses.",
}

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("noms", nargs="*"); ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    todo = [n for n in (a.noms or VOIX) if a.force or not (OUT / f"{n}.wav").exists()]
    if not todo:
        sys.exit("toutes les voix existent déjà (--force pour refaire)")
    import torch, soundfile as sf
    from qwen_tts import Qwen3TTSModel
    OUT.mkdir(exist_ok=True)
    m = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cuda:0", dtype=torch.bfloat16)
    for n in todo:
        wavs, sr = m.generate_voice_design(text=REF_TEXT, language="French", instruct=VOIX[n])
        sf.write(OUT / f"{n}.wav", wavs[0], sr)
        (OUT / f"{n}.txt").write_text(REF_TEXT, encoding="utf-8")
        print("voix créée :", n)
