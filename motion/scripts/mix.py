"""Pose la musique sous la voix, qui baisse quand on parle et remonte dans les silences (ducking).
    python scripts/mix.py <slug>   : out/<slug>.mp4 + public/<slug>/music.wav -> out/<slug>.mix.mp4
Volume de la musique : reel.json > "musique": {"volume": 0.22} (0.15 discret ... 0.35 présent)."""
import json, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
slug = sys.argv[1]
cfg = json.loads((ROOT / "reels" / slug / "reel.json").read_text(encoding="utf-8")).get("musique", {})
vol = cfg.get("volume", 0.22)
src, music, out = ROOT / "out" / f"{slug}.mp4", ROOT / "public" / slug / "music.wav", ROOT / "out" / f"{slug}.mix.mp4"
fc = (f"[1:a]volume={vol},aformat=channel_layouts=stereo[m];"
      "[0:a]aformat=channel_layouts=stereo,asplit=2[v][sc];"
      "[m][sc]sidechaincompress=threshold=0.03:ratio=5:attack=40:release=500:makeup=1[md];"
      "[v][md]amix=inputs=2:normalize=0:duration=first[a]")
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-i", str(music), "-filter_complex", fc,
                "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", str(out)], check=True)
print(out)
