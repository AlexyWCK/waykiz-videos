"""Génère les décors IA (sans personnage) en local avec SDXL, avec un style fixe.
    .venv-ia\\Scripts\\python pipeline\\decor.py --lieu "interior of a french kitchen" [--seed 3]
    .venv-ia\\Scripts\\python pipeline\\decor.py --batch fichier.json   # [{"lieu":..., "seed":...}]
Les décors sont mis en cache : un décor déjà généré n'est pas refait (pipeline/decors/<slug>-<seed>.png).
Environ 45 s par image sur une RTX 5060 8 Go."""
import argparse, json, re, unicodedata
from pathlib import Path
import torch
from diffusers import StableDiffusionXLPipeline, AutoencoderKL

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / "pipeline" / "decors"
STYLE = ("flat vector illustration, clean 2D cartoon background, bold simple shapes, soft gradients, "
         "warm saturated colors, modern explainer video style, front view, empty scene, no people, no text, "
         "high detail, crisp edges")
NEG = ("people, person, character, man, woman, hands, face, text, letters, watermark, logo, signature, "
       "photo, photorealistic, 3d render, blurry, noisy, dark, low quality, deformed")


def slug(s):
    s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60]


_pipe = None
def pipe():
    global _pipe
    if _pipe is None:
        vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16)
        _pipe = StableDiffusionXLPipeline.from_pretrained(
            "stabilityai/stable-diffusion-xl-base-1.0", vae=vae, torch_dtype=torch.float16,
            variant="fp16", use_safetensors=True)
        # 8 Go de VRAM : on ne garde sur la carte que le bloc en cours, sinon Windows déborde en RAM et tout rame
        _pipe.enable_model_cpu_offload()
        _pipe.vae.enable_tiling()
    return _pipe


def generate(lieu, seed=7, force=False):
    CACHE.mkdir(parents=True, exist_ok=True)
    f = CACHE / f"{slug(lieu)}-{seed}.png"
    if f.exists() and not force:
        return f
    img = pipe()(prompt=f"{lieu}, {STYLE}", negative_prompt=NEG, width=832, height=1216,
                 num_inference_steps=30, guidance_scale=6.5,
                 generator=torch.Generator("cuda").manual_seed(seed)).images[0]
    img.save(f)
    return f


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--lieu"); ap.add_argument("--seed", type=int, default=7)
    ap.add_argument("--batch"); ap.add_argument("--force", action="store_true")
    a = ap.parse_args()
    jobs = json.loads(Path(a.batch).read_text(encoding="utf-8-sig")) if a.batch else [{"lieu": a.lieu, "seed": a.seed}]
    for j in jobs:
        print(generate(j["lieu"], j.get("seed", 7), a.force))
