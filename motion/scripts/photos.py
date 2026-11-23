"""Photos réalistes pour le format « Explicatif » (consigne d'Alexy, 23/11/2026 : « pas assez de vrais visuels »).
Génère en local avec SDXL (même modèle que pipeline/decor.py), en cache : une photo déjà faite n'est jamais refaite.

  ..\\.venv-ia\\Scripts\\python scripts\\photos.py <slug>

Lit reel.json > "photos": {"electricien": "description en anglais", ...} et écrit public/<slug>/photos/<nom>.jpg.
Ces images sont des illustrations générées : jamais présentées comme un vrai client ou un vrai chantier.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
STYLE = ("professional editorial photo, natural daylight, shallow depth of field, sharp focus, 35mm, realistic colors, "
         "high quality, clean composition")
NEG = ("text, letters, watermark, logo, signature, cartoon, illustration, 3d render, drawing, blurry, low quality, deformed, "
       "extra fingers, bad hands, distorted face, nsfw")


def main():
    slug = sys.argv[1]
    if slug == "--banque":  # la banque de photos du serveur de fabrication (public/banque, décrite dans banque.json)
        cfg = json.loads((ROOT / "public" / "banque" / "banque.json").read_text(encoding="utf-8"))
        out = ROOT / "public" / "banque"
    else:
        cfg = json.loads((ROOT / "reels" / slug / "reel.json").read_text(encoding="utf-8")).get("photos", {})
        out = ROOT / "public" / slug / "photos"
        banque = ROOT / "public" / "banque"
        out.mkdir(parents=True, exist_ok=True)
        import shutil
        for k, v in list(cfg.items()):  # "banque:<nom>" = une photo de la banque, pas de génération
            if isinstance(v, str) and v.startswith("banque:") and not (out / f"{k}.jpg").exists():
                shutil.copy(banque / f"{v[7:]}.jpg", out / f"{k}.jpg")
    out.mkdir(parents=True, exist_ok=True)
    todo = {k: v for k, v in cfg.items() if not (out / f"{k}.jpg").exists() and not str(v).startswith("banque:")}
    if not todo:
        print("photos : déjà faites"); return
    import torch
    from diffusers import AutoencoderKL, StableDiffusionXLPipeline
    vae = AutoencoderKL.from_pretrained("madebyollin/sdxl-vae-fp16-fix", torch_dtype=torch.float16)
    pipe = StableDiffusionXLPipeline.from_pretrained("stabilityai/stable-diffusion-xl-base-1.0", vae=vae, torch_dtype=torch.float16,
                                                     variant="fp16", use_safetensors=True)
    pipe.enable_model_cpu_offload(); pipe.vae.enable_tiling()
    for i, (nom, desc) in enumerate(todo.items()):
        g = torch.Generator("cpu").manual_seed(11 + i)
        img = pipe(prompt=f"{desc}, {STYLE}", negative_prompt=NEG, width=1024, height=1024, num_inference_steps=30,
                   guidance_scale=6.5, generator=g).images[0]
        img.convert("RGB").save(out / f"{nom}.jpg", quality=90)
        print("  photo", nom)


if __name__ == "__main__":
    main()
