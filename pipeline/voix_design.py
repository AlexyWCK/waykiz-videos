"""Crée des voix candidates pour Volt avec Qwen3-TTS VoiceDesign (local, Apache 2.0).
    .venv-ia\\Scripts\\python pipeline\\voix_design.py
Écrit voices/design-*.wav : on en choisit une, elle devient la référence clonée pour tous les Reels."""
import torch, soundfile as sf
from pathlib import Path
from qwen_tts import Qwen3TTSModel

ROOT = Path(__file__).resolve().parent.parent
TEXT = ("T'es électricien ? Écoute bien. Chaque appel que tu rates sur un chantier, "
        "c'est un client qui appelle le suivant. Et franchement, ça, on peut le régler.")
CANDIDATS = {
    "pote": "Homme français d'environ 35 ans, voix chaleureuse et un peu grave, débit naturel et dynamique, "
            "ton complice et décontracté, comme un pote artisan qui raconte une histoire, accent parisien neutre.",
    "energique": "Homme français de 30 ans, voix claire et énergique, souriante, rythme rapide de vidéo réseaux sociaux, "
                 "articulation nette, enthousiaste sans en faire trop.",
    "posee": "Homme français de 40 ans, voix grave et posée, rassurante et confiante, ton de conteur, "
             "légèrement rauque, débit moyen avec des pauses naturelles.",
}

model = Qwen3TTSModel.from_pretrained("Qwen/Qwen3-TTS-12Hz-1.7B-VoiceDesign", device_map="cuda:0", dtype=torch.bfloat16)
out = ROOT / "voices"; out.mkdir(exist_ok=True)
for name, instr in CANDIDATS.items():
    wavs, sr = model.generate_voice_design(text=TEXT, language="French", instruct=instr)
    sf.write(out / f"design-{name}.wav", wavs[0], sr)
    (out / f"design-{name}.txt").write_text(TEXT, encoding="utf-8")
    print("ok", name)
