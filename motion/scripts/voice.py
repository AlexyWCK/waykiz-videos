#!/usr/bin/env python3
"""The voice of a reel with ElevenLabs, with the time of every word it says:
reels/<slug>/script.txt -> public/<slug>/voice.wav + reels/<slug>/voice.timestamps.json

  python3 scripts/voice.py <slug> [--takes 2] [--lang fr]
  python3 scripts/voice.py <slug> --pick 2           # keep take 2 (its audio and its word times) as the voice
  python3 scripts/voice.py <slug> --text "Commente CLAUDE"   # a one-line test -> public/<slug>/voice.test.wav

The text read is script.txt without the '== scene' lines, stars, emoji and markers. Keys in .env:
ELEVENLABS_API_KEY, ELEVENLABS_VOICE_ID, optional ELEVENLABS_MODEL (default eleven_multilingual_v2). The endpoint
/with-timestamps returns the time of every character: words are rebuilt from them. With --takes N, listen, then
--pick the best WHOLE take.
"""
import argparse
import base64
import json
import os
import shutil
import subprocess
import sys
import tempfile
import urllib.error
import urllib.request
import wave
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _common import ROOT, ffmpeg_cmd, need, public_dir, read_script, reel_dir, wav_duration

RATE = 44100


def synthesize(text, lang):
    key = need("ELEVENLABS_API_KEY", "your ElevenLabs key in .env (see the skill, step 0)")
    voice = need("ELEVENLABS_VOICE_ID", "a voice id in .env: ELEVENLABS_VOICE_ID=...")
    body = {
        "text": text,
        "model_id": os.environ.get("ELEVENLABS_MODEL", "eleven_multilingual_v2"),
        "voice_settings": {"stability": 0.6, "similarity_boost": 0.75},
    }
    if lang:
        body["language_code"] = lang
    url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128"
    req = urllib.request.Request(url, data=json.dumps(body).encode(), headers={"xi-api-key": key, "Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            out = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"HTTP {e.code} from ElevenLabs: {e.read().decode('utf-8', 'replace')[:500]}")
    with tempfile.TemporaryDirectory() as tmp:
        src, dst = Path(tmp) / "v.mp3", Path(tmp) / "v.wav"
        src.write_bytes(base64.b64decode(out["audio_base64"]))
        r = subprocess.run(ffmpeg_cmd() + ["-hide_banner", "-loglevel", "error", "-y", "-i", str(src), "-ac", "1", "-ar", str(RATE), "-c:a", "pcm_s16le", str(dst)], capture_output=True, text=True, cwd=str(ROOT))
        if r.returncode != 0:
            sys.exit(f"could not decode the mp3 (ffmpeg): {r.stderr[-600:]}")
        with wave.open(str(dst), "rb") as w:
            pcm = w.readframes(w.getnframes())
    al = out.get("alignment") or {}
    segments, cur = [], None
    for c, s, e in zip(al.get("characters") or [], al.get("character_start_times_seconds") or [], al.get("character_end_times_seconds") or []):
        if c.isspace():
            if cur:
                segments.append(cur)
            cur = None
        elif cur is None:
            cur = {"text": c, "start": round(s, 3), "end": round(e, 3)}
        else:
            cur["text"] += c
            cur["end"] = round(e, 3)
    if cur:
        segments.append(cur)
    return pcm, segments


def write_wav(path, pcm):
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm)
    return wav_duration(path)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--takes", type=int, default=1)
    ap.add_argument("--lang", default="fr")
    ap.add_argument("--pick", type=int)
    ap.add_argument("--text")
    a = ap.parse_args()
    out_dir = public_dir(a.slug)
    reel = reel_dir(a.slug)
    if a.pick:
        src = out_dir / f"voice.take{a.pick}.wav"
        if not src.exists():
            sys.exit(f"no {src}")
        shutil.copyfile(src, out_dir / "voice.wav")
        shutil.copyfile(reel / f"voice.take{a.pick}.timestamps.json", reel / "voice.timestamps.json")
        print(f"voice.wav = take {a.pick}. next: python3 scripts/align.py {a.slug}")
        return
    if a.text:
        pcm, _ = synthesize(a.text, a.lang)
        print(f"public/{a.slug}/voice.test.wav: {write_wav(out_dir / 'voice.test.wav', pcm):.1f} s: listen to it")
        return
    text = read_script(a.slug)["text"]
    for t in range(1, a.takes + 1):
        pcm, segments = synthesize(text, a.lang)
        name = "voice" if a.takes == 1 else f"voice.take{t}"
        seconds = write_wav(out_dir / f"{name}.wav", pcm)
        (reel / f"{name}.timestamps.json").write_text(json.dumps({"text": text, "duration": round(seconds, 3), "segments": segments}, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"public/{a.slug}/{name}.wav: {seconds:.1f} s, {len(segments)} words timed")
    print(f"listen, then: python3 scripts/voice.py {a.slug} --pick <n>" if a.takes > 1 else f"next: python3 scripts/align.py {a.slug}")


if __name__ == "__main__":
    main()
