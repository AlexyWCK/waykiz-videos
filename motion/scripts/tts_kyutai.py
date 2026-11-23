"""Moteur de voix Kyutai TTS 1.6B (labo français ; code MIT, modèle CC-BY 4.0), lancé dans ..\\.venv-voix.
Voix françaises natives, ton de conversation. Appelé par voice_qwen.py : python tts_kyutai.py jobs.json
jobs.json = [{"text", "voice" (chemin dans kyutai/tts-voices, ex. "unmute-prod-website/fabieng-enhanced-v2.wav"), "out", "seed", "temp", "cfg"}]
"""
import json, os, sys
os.environ.setdefault("NO_TORCH_COMPILE", "1")  # pas de Triton sous Windows
os.environ.setdefault("NO_CUDA_GRAPH", "1")
import numpy as np, torch, soundfile as sf
from moshi.models.loaders import CheckpointInfo
from moshi.models.tts import DEFAULT_DSM_TTS_REPO, TTSModel

jobs = json.loads(open(sys.argv[1], encoding="utf-8").read())
dev = torch.device("cuda" if torch.cuda.is_available() else "cpu")
ckpt = CheckpointInfo.from_hf_repo(DEFAULT_DSM_TTS_REPO)
models = {}
def model_for(temp):
    if temp not in models:
        models[temp] = TTSModel.from_checkpoint_info(ckpt, n_q=32, temp=temp, device=dev)
    return models[temp]

for k, j in enumerate(jobs):
    torch.manual_seed(j.get("seed", 0))
    tts = model_for(j.get("temp", 0.6))
    entries = tts.prepare_script([j["text"]], padding_between=1)
    cond = tts.make_condition_attributes([tts.get_voice_path(j["voice"])], cfg_coef=j.get("cfg", 2.0))
    pcms = []
    def on_frame(frame):
        if (frame != -1).all():
            pcm = tts.mimi.decode(frame[:, 1:, :]).cpu().numpy()
            pcms.append(np.clip(pcm[0, 0], -1, 1))
    with tts.mimi.streaming(1):
        tts.generate([entries], [cond], on_frame=on_frame)
    sf.write(j["out"], np.concatenate(pcms, axis=-1), tts.mimi.sample_rate)
    print(f"  {k + 1}/{len(jobs)}", flush=True)
