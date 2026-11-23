#!/usr/bin/env python3
"""Check the machine and the project: one line per thing, what is missing and how to fix it."""
import os
import shutil
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _common import KEY_FILE, ROOT, load_env

ok = True


def line(good, what, fix=""):
    global ok
    ok = ok and good
    print(f"{'OK ' if good else 'XX '} {what}" + (f"  ->  {fix}" if not good and fix else ""))


node = shutil.which("node")
ver = subprocess.run([node, "--version"], capture_output=True, text=True).stdout.strip() if node else ""
major = int(ver.lstrip("v").split(".")[0]) if ver else 0
line(major >= 20, f"node {ver or 'absent'}", "install Node 20 or newer (nodejs.org)")
line((ROOT / "node_modules" / "remotion").exists(), "node_modules (Remotion)", "npm install (in the project folder)")
line(sys.version_info >= (3, 9), f"python {sys.version.split()[0]}", "Python 3.9 or newer")
ff = shutil.which("ffmpeg")
line(bool(ff) or (ROOT / "node_modules" / ".bin" / "remotion").exists(), f"ffmpeg ({'system' if ff else 'the one bundled with Remotion'})", "npm install (Remotion brings its own ffmpeg)")
load_env()
line(KEY_FILE.exists(), "key file .env", "python3 <skill>/scripts/new_project.py creates it")
line(bool(os.environ.get("ELEVENLABS_API_KEY")), "ELEVENLABS_API_KEY", "your ElevenLabs key in .env (the skill, step 0)")
line(bool(os.environ.get("ELEVENLABS_VOICE_ID")), "ELEVENLABS_VOICE_ID", "the id of your voice in .env (the skill, step 0)")
print("all good" if ok else "fix the XX lines above")
