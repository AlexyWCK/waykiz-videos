"""Shared helpers for the scripts of a claude-motion-reels-mini project: project paths, the key file, script.txt
parsing, scene boundaries, the reel registry, the bundled ffmpeg. These scripts live in the
project's scripts/ folder (copied there by new_project.py): ROOT is the project."""
import json
import os
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KEY_FILE = ROOT / ".env"


def load_env():
    """Read the project's key file (KEY=value lines) into os.environ without overriding what is already set."""
    if not KEY_FILE.exists():
        return
    for line in KEY_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        k, v = line.split("=", 1)
        k, v = k.strip(), v.strip().strip('"').strip("'")
        if k and v and k not in os.environ:
            os.environ[k] = v


def need(name, hint):
    load_env()
    v = os.environ.get(name, "").strip()
    if not v:
        sys.exit(f"missing {name}: {hint}")
    return v


def reel_dir(slug):
    d = ROOT / "reels" / slug
    if not d.exists():
        sys.exit(f"no reel '{slug}': create reels/{slug}/script.txt first")
    return d


def public_dir(slug):
    d = ROOT / "public" / slug
    d.mkdir(parents=True, exist_ok=True)
    return d


SCENE_RE = re.compile(r"^==\s*([a-zA-Z0-9_-]+)\s*(\|.*)?$")
SPEAKER_RE = re.compile(r"^([A-ZÀ-Ý][A-ZÀ-Ý0-9_]{1,19})(?:\s*\[([^\]]+)\])?:\s+(.+)$")  # "MARC: texte" ou "MARC [agacé, pressé]: texte" (le ton, pour la voix)
EMOJI_RE = re.compile(r"^[☀-➿⬀-⯿\U0001F000-\U0001FAFF️‍⃣]+$")


def read_script(slug):
    """reels/<slug>/script.txt -> {"scenes": [{"id", "lines": [{"words": [{"w", "key", "emoji"}], "slot"}]}], "text"}.
    '== id' starts a scene; every other non-empty line is one caption block (one line on screen); '#' lines are
    comments; '@bottom' / '@top' move the caption to the bottom or the top slot from the next line on; *mot* marks
    the line's key word; an emoji written before a word shows before it. The text for the voice has no stars, no
    emoji, no markers."""
    d = reel_dir(slug)
    path = d / "script.txt"
    if not path.exists():
        sys.exit(f"missing {path}")
    scenes = []
    slot = "top"
    speaker = "narrateur"
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = SCENE_RE.match(line)
        if m:
            scenes.append({"id": m.group(1), "lines": []})
            continue
        if line in ("@bottom", "@top"):
            slot = line[1:]
            continue
        if not scenes:
            scenes.append({"id": "scene1", "lines": []})
        # "nom: texte" = réplique d'un personnage (sa voix, sa bouche) ; sans nom = le personnage précédent
        sm = SPEAKER_RE.match(line)
        ton = None
        if sm:
            speaker = sm.group(1).lower()
            ton = sm.group(2)
            line = sm.group(3)
        words = []
        emoji = None
        for tok in line.split():
            if EMOJI_RE.match(tok):
                emoji = tok
                continue
            km = re.match(r"^\*(.+?)\*([.,!?;:…»]*)$", tok)  # *mot* ou *mot*. (ponctuation après l'étoile)
            key = bool(km)
            w = (km.group(1) + km.group(2)) if km else tok.replace("*", "")
            words.append({"w": w, "key": key, "emoji": emoji})
            emoji = None
        if words:
            scenes[-1]["lines"].append({"words": words, "slot": slot, "spk": speaker, "ton": ton})
    if not scenes or not any(s["lines"] for s in scenes):
        sys.exit(f"{path} has no text")
    text = " ".join(w["w"] for s in scenes for l in s["lines"] for w in l["words"])
    return {"scenes": scenes, "text": text}


def place_scenes(scenes, tokens, duration, min_gap=0.12):
    """Scene boundaries from the word times: each scene starts in the silence before its first word.
    scenes: [{"id", "firstWord"}] (mutated: from, to). Returns warnings."""
    warnings = []
    for k, sc in enumerate(scenes):
        first = tokens[sc["firstWord"]]
        if k == 0:
            sc["from"] = 0.0
        else:
            prev_end = tokens[sc["firstWord"] - 1]["end"]
            gap = first["start"] - prev_end
            sc["from"] = round(first["start"] - min(0.35, gap * 0.6), 3)
            if gap < min_gap:
                warnings.append(f"scene '{sc['id']}' starts after only {gap:.2f} s of silence (before '{first['w']}'): end the previous sentence with a full stop, or merge the scenes")
    for k, sc in enumerate(scenes):
        sc["to"] = scenes[k + 1]["from"] if k + 1 < len(scenes) else round(duration + 0.5, 3)
    return warnings


def wav_duration(path):
    """Seconds of audio. A WAV streamed by an API can carry a wrong length in its header: measure the data chunk."""
    import struct
    raw = Path(path).read_bytes()
    if raw[:4] != b"RIFF" or raw[8:12] != b"WAVE":
        sys.exit(f"{path} is not a WAV file")
    pos, rate, block = 12, 0, 0
    while pos + 8 <= len(raw):
        cid, size = raw[pos:pos + 4], struct.unpack("<I", raw[pos + 4:pos + 8])[0]
        if cid == b"fmt ":
            channels, rate = struct.unpack("<HI", raw[pos + 10:pos + 16])
            bits = struct.unpack("<H", raw[pos + 22:pos + 24])[0]
            block = channels * bits // 8
        elif cid == b"data":
            data_len = size
            if size == 0 or size == 0xFFFFFFFF or pos + 8 + size > len(raw):
                data_len = len(raw) - pos - 8
            return data_len / float(rate * block)
        pos += 8 + size + (size & 1)
    sys.exit(f"{path}: no data chunk")


def register_reels():
    """Rewrite reels/index.ts from the reels on disk: every reels/<slug>/ that has a words.json is registered with its
    scenes (scenes/index.tsx, or none yet) and its reel.json (created empty when missing). Run by align.py: nobody
    edits reels/index.ts by hand."""
    reels = ROOT / "reels"
    lines = ["// Written by the scripts (align.py): do not edit by hand.",
             "import type { Reel, WordsData, ReelConfig } from \"../src/context\";", ""]
    entries = []
    for d in sorted(p for p in reels.iterdir() if p.is_dir() and (p / "words.json").exists()):
        slug = d.name
        v = "r_" + re.sub(r"[^a-zA-Z0-9]", "_", slug)  # un slug peut commencer par un chiffre (2026-11-24-…)
        if not (d / "reel.json").exists():
            (d / "reel.json").write_text("{}\n", encoding="utf-8")
        if (d / "scenes" / "index.tsx").exists():
            lines.append(f"import {{ scenes as {v}_scenes }} from \"./{slug}/scenes\";")
            scenes = f"{v}_scenes"
        else:
            scenes = "{}"
        lines.append(f"import {v}_words from \"./{slug}/words.json\";")
        lines.append(f"import {v}_config from \"./{slug}/reel.json\";")
        entries.append(f"  \"{slug}\": {{ scenes: {scenes}, words: {v}_words as WordsData, config: {v}_config as ReelConfig }},")
    lines += ["", "export const reels: Record<string, Reel> = {", *entries, "};", ""]
    (reels / "index.ts").write_text("\n".join(lines), encoding="utf-8")


def ffmpeg_cmd(tool="ffmpeg"):
    """The ffmpeg / ffprobe bundled with Remotion (npx remotion ffmpeg), or the system one when present."""
    system = shutil.which(tool)
    if system:
        return [system]
    npx = shutil.which("npx")
    if not npx:
        sys.exit("no ffmpeg and no npx: install Node (nodejs.org) then npm install")
    return [npx, "remotion", tool]


def run(cmd, **kw):
    """Run a command, exit with its stderr on failure."""
    r = subprocess.run(cmd, capture_output=True, text=True, cwd=str(ROOT), **kw)
    if r.returncode != 0:
        sys.exit(f"command failed: {' '.join(str(c) for c in cmd)}\n{r.stderr[-1500:]}")
    return r
