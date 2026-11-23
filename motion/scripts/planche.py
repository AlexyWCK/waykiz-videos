"""Planche de contrôle : une image au milieu de chaque plan, assemblées en une seule image à regarder.
    python scripts/planche.py <slug>   ->  out/<slug>-planche.jpg  (une seule image à lire : peu de tokens)"""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
slug = sys.argv[1]
w = json.loads((ROOT / "reels" / slug / "words.json").read_text(encoding="utf-8"))
times = [round(sc["from"] + (sc["to"] - sc["from"]) * 0.65, 2) for sc in w["scenes"]]
shell = sys.platform == "win32"
FONT = "fontfile='C\\:/Windows/Fonts/arial.ttf':" if shell else ""
subprocess.run(["node", "render.mjs", slug, "--still", ",".join(map(str, times))], cwd=ROOT, check=True, capture_output=True, shell=shell)
d = ROOT / "out" / f"{slug}-stills"
files = [d / f"t_{t:05.2f}.png" for t in times]
n = len(files); cols = min(6, n); rows = (n + cols - 1) // cols
args = []
for f in files:
    args += ["-i", str(f)]
fc = ";".join(f"[{i}]scale=240:-1,drawtext={FONT}text='{w['scenes'][i]['id']}':x=8:y=8:fontsize=22:fontcolor=white:box=1:boxcolor=black@0.6[v{i}]" for i in range(n))
layout = "|".join(f"{(i % cols) * 240}_{(i // cols) * 427}" for i in range(n))
out = ROOT / "out" / f"{slug}-planche.jpg"
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *args, "-filter_complex", f"{fc};{''.join(f'[v{i}]' for i in range(n))}xstack=inputs={n}:layout={layout}:fill=black", str(out)], check=True)
print(out)
