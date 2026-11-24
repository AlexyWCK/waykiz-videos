#!/usr/bin/env python3
"""Word times for the caption: reels/<slug>/script.txt + the voice -> reels/<slug>/words.json

  python3 scripts/align.py <slug>          # uses the word times ElevenLabs gave with the voice (voice.py)

The script's own words (the caption is the script, never the transcript) are matched to the timed words character
by character, so "Est-ce" matches "Est ce" and "93%" matches "93". A word that was not timed gets its time by
interpolation and is listed at the end: read that list; when a word of the caption is missing from the voice, fix
the script or regenerate the take. Scenes start in the silence before their first word. Key words (*mot*), emoji
and caption slots (@bottom) are carried into words.json for the caption, and the reel is registered in
reels/index.ts. Then write the scenes.
"""
import argparse
import difflib
import json
import re
import sys
import unicodedata
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from _common import place_scenes, public_dir, read_script, reel_dir, register_reels, wav_duration


def norm(s):
    s = unicodedata.normalize("NFD", s.lower())
    s = "".join(c for c in s if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", s)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("slug")
    ap.add_argument("--min-gap", type=float, default=0.12, help="warn when a scene starts after a shorter silence (s)")
    a = ap.parse_args()
    reel = reel_dir(a.slug)
    wav = public_dir(a.slug) / "voice.wav"
    if not wav.exists():
        sys.exit(f"no {wav}: run python3 scripts/voice.py {a.slug} first")
    duration = wav_duration(wav)
    script = read_script(a.slug)

    # the script's tokens, in order, with their scene, block, key word, emoji; the slot of every block
    tokens, blocks, slots, scenes = [], [], [], []
    for si, sc in enumerate(script["scenes"]):
        scenes.append({"id": sc["id"], "firstWord": len(tokens)})
        for line in sc["lines"]:
            blocks.append([])
            slots.append(line["slot"])
            for w in line["words"]:
                if not norm(w["w"]) and tokens:  # a lone punctuation mark joins the previous word
                    tokens[-1]["w"] += " " + w["w"]
                    continue
                blocks[-1].append(len(tokens))
                t = {"w": w["w"], "scene": si, "block": len(blocks) - 1, "spk": line.get("spk", "narrateur")}
                if w["key"]:
                    t["key"] = True
                if w["emoji"]:
                    t["emoji"] = w["emoji"]
                tokens.append(t)
    keep = [i for i, b in enumerate(blocks) if b]
    blocks = [blocks[i] for i in keep]
    slots = [slots[i] for i in keep]
    # sous-titres sur UNE seule ligne (Alexy, 24/11 : « les sous-titres sur plusieurs lignes, il faut pas, plus dynamique ») :
    # chaque réplique est coupée en morceaux de 2 à 4 mots (22 caractères max), coupure de préférence après une ponctuation.
    MAXC, MAXW = 22, 4
    courts, cslots = [], []
    for b, sl in zip(blocks, slots):
        cur = []
        for i in b:
            w = tokens[i]["w"]
            long = sum(len(tokens[j]["w"]) + 1 for j in cur) + len(w)
            if cur and (long > MAXC or len(cur) >= MAXW):
                courts.append(cur); cslots.append(sl); cur = []
            cur.append(i)
            if len(cur) >= 2 and re.search(r"[.?!:;,…]$", w):
                courts.append(cur); cslots.append(sl); cur = []
        if cur:
            # pas de mot seul à la fin : il rejoint le morceau d'avant s'il y a la place
            if len(cur) == 1 and courts and courts[-1][0] in b and sum(len(tokens[j]["w"]) + 1 for j in courts[-1] + cur) <= MAXC + 6:
                courts[-1] = courts[-1] + cur
            else:
                courts.append(cur); cslots.append(sl)
    blocks, slots = courts, cslots
    for bi, b in enumerate(blocks):
        for i in b:
            tokens[i]["block"] = bi

    # the timed words ElevenLabs gave with the voice (voice.py)
    ts = reel / "voice.timestamps.json"
    if not ts.exists():
        sys.exit(f"no {ts}: make the voice with python3 scripts/voice.py {a.slug}")
    heard = [s for s in json.loads(ts.read_text(encoding="utf-8")).get("segments", []) if norm(s.get("text", ""))]
    source = "the word times given with the voice"
    if not heard:
        sys.exit("no timed words: regenerate the voice with voice.py")

    # character-level match: every normalised character of the script is matched to one of the timed words
    a_chars, a_owner = [], []
    for wi, s in enumerate(heard):
        for c in norm(s["text"]):
            a_chars.append(c)
            a_owner.append(wi)
    s_chars, s_owner = [], []
    for ti, t in enumerate(tokens):
        for c in norm(t["w"]):
            s_chars.append(c)
            s_owner.append(ti)
    span = {}
    sm = difflib.SequenceMatcher(None, "".join(a_chars), "".join(s_chars), autojunk=False)
    for ai, si, n in sm.get_matching_blocks():
        for k in range(n):
            ti, wi = s_owner[si + k], a_owner[ai + k]
            lo, hi = span.get(ti, (wi, wi))
            span[ti] = (min(lo, wi), max(hi, wi))
    for ti, (lo, hi) in span.items():
        tokens[ti]["start"], tokens[ti]["end"] = heard[lo]["start"], heard[hi]["end"]

    # several tokens on one timed word (e.g. "93 %" timed as "93"): share its time by character count
    i = 0
    while i < len(tokens):
        j = i
        while j + 1 < len(tokens) and span.get(j + 1) and span.get(i) and span[j + 1] == span[i]:
            j += 1
        if j > i:
            st, en = tokens[i]["start"], tokens[i]["end"]
            weights = [max(1, len(norm(tokens[k]["w"]))) for k in range(i, j + 1)]
            tot, acc = sum(weights), 0.0
            for k, wgt in zip(range(i, j + 1), weights):
                tokens[k]["start"] = st + (en - st) * acc / tot
                acc += wgt
                tokens[k]["end"] = st + (en - st) * acc / tot
        i = j + 1

    # the unmatched words: interpolated between their neighbours
    guessed = []
    n = len(tokens)
    for i in range(n):
        if "start" in tokens[i]:
            continue
        j = i
        while j < n and "start" not in tokens[j]:
            j += 1
        prev_end = tokens[i - 1]["end"] if i > 0 else 0.0
        next_start = tokens[j]["start"] if j < n else duration
        weights = [max(1, len(norm(tokens[k]["w"]))) for k in range(i, j)]
        tot, acc = sum(weights), 0.0
        for k, wgt in zip(range(i, j), weights):
            tokens[k]["start"] = prev_end + (next_start - prev_end) * acc / tot
            acc += wgt
            tokens[k]["end"] = prev_end + (next_start - prev_end) * acc / tot
            guessed.append(tokens[k]["w"])
    for i in range(n):
        if i > 0:
            tokens[i]["start"] = max(tokens[i]["start"], tokens[i - 1]["end"])
        tokens[i]["end"] = max(tokens[i]["end"], tokens[i]["start"] + 0.04)
        tokens[i]["start"], tokens[i]["end"] = round(tokens[i]["start"], 3), round(tokens[i]["end"], 3)

    warnings = place_scenes(scenes, tokens, duration, a.min_gap)
    data = {"duration": round(duration, 3), "words": tokens, "blocks": blocks, "slots": slots, "scenes": scenes}
    (reel / "words.json").write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    keys = sum(1 for t in tokens if t.get("key"))
    register_reels()
    print(f"wrote reels/{a.slug}/words.json from {source}: {n} words, {len(blocks)} caption lines, {keys} key words, {len(scenes)} scenes, {duration:.1f} s")
    for sc in scenes:
        print(f"  == {sc['id']:<12} {sc['from']:6.2f} -> {sc['to']:6.2f} s")
    if guessed:
        print(f"! {len(guessed)} word(s) not timed, placed by interpolation: {' '.join(guessed)}")
    for w in warnings:
        print(f"! {w}")
    print(f"next: the scenes (reels/{a.slug}/scenes/), then node render.mjs {a.slug} --still ...")


if __name__ == "__main__":
    main()
