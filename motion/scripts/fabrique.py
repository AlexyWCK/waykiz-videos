"""Fabrique un ou plusieurs reels de bout en bout, sans IA (zéro token) :
voix (Qwen3, local) -> minutage -> musique (composée par le code) -> rendu 3D (Remotion) -> mixage (la musique baisse
quand on parle) -> son au niveau Instagram -> ../sortie/<slug>.mp4 + .txt

    ..\\.venv-ia\\Scripts\\python scripts\\fabrique.py <slug> [<slug> ...] [--garder-voix]

La légende vient de reels/<slug>/post.txt. Compter ~2 min de voix + ~1 min de rendu par reel."""
import argparse, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PY = sys.executable
SHELL = sys.platform == "win32"


def step(cmd, what):
    print(f"  - {what}", flush=True)
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace", shell=SHELL and cmd[0] == "node")
    if r.returncode != 0:
        err = "\n".join(l for l in r.stderr.splitlines() if not l.strip().startswith(("columnNumber", "fileName", "functionName", "lineNumber", "{", "}", "at ")))
        sys.exit(f"échec ({what}) :\n{r.stdout[-1500:]}\n{err[:3000]}")
    return r.stdout


ap = argparse.ArgumentParser(); ap.add_argument("slugs", nargs="+"); ap.add_argument("--garder-voix", action="store_true")
a = ap.parse_args()
sortie = ROOT.parent / "sortie"; sortie.mkdir(exist_ok=True)
for slug in a.slugs:
    print(f"[{slug}]", flush=True)
    if not (a.garder_voix and (ROOT / "public" / slug / "voice.wav").exists()):
        step([PY, "scripts/voice_qwen.py", slug], "voix")
    out = step([PY, "scripts/align.py", slug], "minutage")
    for line in out.splitlines():
        if line.startswith("!"):
            print("   ", line)
    print("   ", step([PY, "scripts/recale_soustitres.py", slug], "sous-titres recalés sur la voix").strip())
    if '"photos"' in (ROOT / "reels" / slug / "reel.json").read_text(encoding="utf-8"):
        step([PY, "scripts/photos.py", slug], "photos (format explicatif)")
    step([PY, "scripts/musique.py", slug], "musique")
    step(["node", "render.mjs", slug], "rendu 3D")
    step(["node", "render.mjs", slug, "--miniature"], "miniature")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(ROOT / "out" / f"{slug}-miniature.png"), "-q:v", "2", str(sortie / f"{slug}-miniature.jpg")], check=True)
    step([PY, "scripts/mix.py", slug], "mixage voix + musique")
    step([PY, "scripts/finish.py", f"out/{slug}.mix.mp4", "--out", f"out/{slug}.final.mp4"], "son au niveau Instagram")
    shutil.copy(ROOT / "out" / f"{slug}.final.mp4", sortie / f"{slug}.mp4")
    post = ROOT / "reels" / slug / "post.txt"
    if post.exists():
        shutil.copy(post, sortie / f"{slug}.txt")
    # le paquet de publication contrôlé (vidéo au format Reels, couverture, légende, alt, hashtags) : sortie/<slug>/
    if (ROOT / "reels" / slug / "publication.json").exists():
        r = subprocess.run([PY, "scripts/publication.py", slug], cwd=ROOT)
        print(f"  paquet -> sortie/{slug}/ ({'prêt' if r.returncode == 0 else 'À CORRIGER, voir sortie/' + slug + '/publication.json'})", flush=True)
    else:
        print("  ! pas de reels/<slug>/publication.json : légende, CTA et hashtags à écrire (voir brand/publication.md)", flush=True)
    print(f"  OK -> sortie/{slug}.mp4", flush=True)
