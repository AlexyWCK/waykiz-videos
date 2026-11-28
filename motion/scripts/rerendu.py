"""Refait seulement l'image d'un reel (rendu, miniature, mixage, son, paquet), sans toucher à la voix ni au minutage.
    python scripts/rerendu.py <slug> [<slug> ...]
Pour une retouche visuelle (carte, décor, miniature) quand la voix et les sous-titres sont déjà bons."""
import shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SORTIE = ROOT.parent / "sortie"
PY = sys.executable


def run(cmd):
    subprocess.run(cmd, cwd=ROOT, check=True, shell=(cmd[0] == "node"))


for slug in sys.argv[1:]:
    print(f"[{slug}] rendu, miniature, son, paquet", flush=True)
    run(["node", "render.mjs", slug])
    run(["node", "render.mjs", slug, "--miniature"])
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(ROOT / "out" / f"{slug}-miniature.png"), "-q:v", "2",
                    str(SORTIE / f"{slug}-miniature.jpg")], check=True)
    run([PY, "scripts/mix.py", slug])
    run([PY, "scripts/finish.py", f"out/{slug}.mix.mp4", "--out", f"out/{slug}.final.mp4"])
    shutil.copy(ROOT / "out" / f"{slug}.final.mp4", SORTIE / f"{slug}.mp4")
    run([PY, "scripts/publication.py", slug])
    print(f"  OK -> sortie/{slug}.mp4", flush=True)
