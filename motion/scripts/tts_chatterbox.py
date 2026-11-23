"""Moteur de voix Chatterbox Multilingual (Resemble AI, licence MIT), lancé dans ..\\.venv-voix.
Appelé par voice_qwen.py : python tts_chatterbox.py jobs.json
jobs.json = [{"text", "ref" (wav de la voix du personnage), "out", "seed", "exag", "cfg", "temp"}]
Clone le timbre de voices/<nom>.wav et parle un français naturel. (Chatterbox ajoute un filigrane audio inaudible, Perth.)
"""
import json, sys
import torch, soundfile as sf
from chatterbox.mtl_tts import ChatterboxMultilingualTTS

jobs = json.loads(open(sys.argv[1], encoding="utf-8").read())
model = ChatterboxMultilingualTTS.from_pretrained(device="cuda" if torch.cuda.is_available() else "cpu")
for k, j in enumerate(jobs):
    torch.manual_seed(j.get("seed", 0))
    wav = model.generate(j["text"], language_id="fr", audio_prompt_path=j["ref"],
                         exaggeration=j.get("exag", 0.55), cfg_weight=j.get("cfg", 0.4), temperature=j.get("temp", 0.8))
    sf.write(j["out"], wav.squeeze(0).cpu().numpy(), model.sr)
    print(f"  {k + 1}/{len(jobs)}", flush=True)
