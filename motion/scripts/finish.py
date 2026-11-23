#!/usr/bin/env python3
"""Bring the sound of a rendered reel to the loudness Instagram expects: -14 LUFS, true peak under -1 dBTP.
The picture is copied, never re-encoded.

  python3 scripts/finish.py out/<slug>.mp4 [--out out/<slug>.final.mp4]
"""
import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _common import ROOT, ffmpeg_cmd

TARGET, TP = -14.0, -1.5


def ff(args, what):
    r = subprocess.run(ffmpeg_cmd() + ["-hide_banner", "-y", *args], capture_output=True, text=True, cwd=str(ROOT))
    if r.returncode != 0:
        sys.exit(f"{what} failed:\n{r.stderr[-1500:]}")
    return r.stderr


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("video")
    ap.add_argument("--out")
    a = ap.parse_args()
    src = Path(a.video)
    if not src.exists():
        sys.exit(f"no {src}")
    out = Path(a.out) if a.out else src.with_name(src.stem + ".final.mp4")
    err = ff(["-i", str(src), "-af", f"loudnorm=I={TARGET}:TP={TP}:LRA=11:print_format=json", "-f", "null", "-"], "loudness measurement")
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", err, re.S)
    if not m:
        sys.exit("loudness measurement failed")
    ln = json.loads(m.group(0))
    af = (f"loudnorm=I={TARGET}:TP={TP}:LRA=11:measured_I={ln['input_i']}:measured_TP={ln['input_tp']}:measured_LRA={ln['input_lra']}"
          f":measured_thresh={ln['input_thresh']}:offset={ln['target_offset']}:linear=true,"
          f"aresample=192000,alimiter=limit=0.72:attack=3:release=60:level=false,aresample=48000")
    # les transitoires secs (clics) débordent entre les échantillons à l'encodage : on mesure le pic réel APRÈS encodage
    # et on baisse d'autant si besoin (au plus 3 essais), pour rester sous -1 dBTP
    trim_db = 0.0
    for _ in range(3):
        af2 = af + (f",volume={trim_db:.2f}dB" if trim_db else "")
        ff(["-i", str(src), "-af", af2, "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", str(out)], "mastering")
        tail = ff(["-i", str(out), "-af", "ebur128=peak=true", "-f", "null", "-"], "final measurement")[-3000:]
        tp = re.search(r"True peak:\s*Peak:\s*(-?[\d.]+)", tail)
        tp = float(tp.group(1)) if tp else 0.0
        if tp <= -1.0:
            break
        trim_db -= tp + 1.3
    print(f"  pic réel : {tp:.1f} dBTP")
    i = re.search(r"I:\s*(-?[\d.]+) LUFS", tail)
    lufs = float(i.group(1)) if i else None
    print(f"{float(ln['input_i']):.1f} -> {lufs} LUFS  -> {out}")
    if lufs is None or abs(lufs - TARGET) > 1.6:
        sys.exit("missed the target: run it again on the result")


if __name__ == "__main__":
    main()
