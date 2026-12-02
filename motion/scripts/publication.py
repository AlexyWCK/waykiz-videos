"""Le paquet de publication d'un Reel, contrôlé point par point, prêt pour Instagram (à la main ou par n8n).
  ..\\.venv-ia\\Scripts\\python scripts\\publication.py <slug>
Lit  : out/<slug>.final.mp4 (ou ../sortie/<slug>.mp4), out/<slug>-miniature.png, reels/<slug>/publication.json + reel.json
Écrit : ../sortie/<slug>/reel.mp4        vidéo au format Reels (1080x1920, H.264 High, yuv420p BT.709, 30 i/s, AAC 48 kHz, faststart)
        ../sortie/<slug>/couverture.jpg  la miniature (1080x1920, titre dans la zone 3:4 de la grille)
        ../sortie/<slug>/legende.txt     la légende complète (accroche, corps, CTA, mots-clés, hashtags)
        ../sortie/<slug>/publication.json  tout le paquet + le rapport de contrôle (statut "pret" ou "a_corriger")
Rien n'est publié ici : la publication se fait seulement après la validation d'Alexy.
"""
import json, re, shutil, subprocess, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SORTIE = ROOT.parent / "sortie"

def probe(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration:stream=codec_type,codec_name,width,height,pix_fmt,r_frame_rate,sample_rate",
                        "-of", "json", str(p)], capture_output=True, text=True, check=True)
    return json.loads(r.stdout)

def main():
    slug = sys.argv[1]
    reel_dir = ROOT / "reels" / slug
    pub = json.loads((reel_dir / "publication.json").read_text(encoding="utf-8-sig"))
    cfg = json.loads((reel_dir / "reel.json").read_text(encoding="utf-8-sig"))
    src = ROOT / "out" / f"{slug}.final.mp4"
    if not src.exists():
        src = SORTIE / f"{slug}.mp4"
    out = SORTIE / slug
    out.mkdir(parents=True, exist_ok=True)
    problemes, notes = [], []

    # 1. la vidéo au format Reels (on réencode l'image en yuv420p BT.709 : couleurs fidèles sur Instagram ; le son est gardé)
    video = out / "reel.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-c:v", "libx264", "-profile:v", "high", "-level", "4.1", "-preset", "slow", "-crf", "18",
                    "-pix_fmt", "yuv420p", "-color_range", "tv", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709",
                    "-r", "30", "-g", "60", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", str(video)], check=True)
    pr = probe(video)
    v = next(s for s in pr["streams"] if s["codec_type"] == "video")
    a = next((s for s in pr["streams"] if s["codec_type"] == "audio"), None)
    dur = float(pr["format"]["duration"])
    if (v["width"], v["height"]) != (1080, 1920): problemes.append(f"vidéo {v['width']}x{v['height']} au lieu de 1080x1920")
    if v["pix_fmt"] != "yuv420p": problemes.append(f"pix_fmt {v['pix_fmt']}")
    if not a or a.get("sample_rate") != "48000": problemes.append("son absent ou pas en 48 kHz")
    if not 15 <= dur <= 90: problemes.append(f"durée {dur:.1f} s (viser 20-60 s, 90 s max)")
    taille = video.stat().st_size / 1e6
    if taille > 300: problemes.append(f"fichier de {taille:.0f} Mo")

    # 2. la couverture
    png = ROOT / "out" / f"{slug}-miniature.png"
    if png.exists():
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(png), "-q:v", "2", str(out / "couverture.jpg")], check=True)
    else:
        problemes.append("pas de miniature (node render.mjs <slug> --miniature)")
    mini = cfg.get("miniature", {})
    if not mini.get("titre"): problemes.append("couverture sans titre accrocheur (miniature.titre)")

    # 3. la légende : accroche (ce qui se voit avant « plus »), corps, CTA, mots-clés, hashtags
    acc, corps, cta = pub.get("accroche", ""), pub.get("corps", []), pub.get("cta", "")
    tags = pub.get("hashtags", [])
    legende = "\n\n".join([acc, *corps, cta, " ".join(tags)]).strip()
    (out / "legende.txt").write_text(legende, encoding="utf-8")
    # sous-titres synchro avec la voix (Alexy, 02/12 : « les sous-titres sont pas synchro avec la voix ») : recale_soustitres.py
    # note la part des mots calés sur la voix entendue ; sous 85 %, des sous-titres sont posés au hasard
    sync = (json.loads((reel_dir / "words.json").read_text(encoding="utf-8")).get("synchro") or {}) if (reel_dir / "words.json").exists() else {}
    if sync and sync.get("taux", 1) < 0.85:
        problemes.append(f"sous-titres pas synchro : {sync['mots_cales']}/{sync['mots']} mots calés sur la voix (85 % minimum)")
    elif sync:
        notes.append(f"sous-titres calés sur la voix : {round(sync['taux'] * 100)} % des mots")
    if not acc: problemes.append("pas d'accroche")
    elif len(acc) > 125: problemes.append(f"accroche de {len(acc)} caractères (125 max : c'est ce qu'on voit avant « plus »)")
    mot = pub.get("mot_cle") or (cfg.get("shots", {}).get("cta", {}).get("card", {}) or {}).get("mot")
    fin = (cfg.get("shots", {}).get("cta", {}).get("card", {}) or {}).get("mot")
    if not mot or mot not in cta: problemes.append("le CTA ne contient pas le mot-clé à commenter")
    if fin and mot and fin != mot: problemes.append(f"mot-clé de la légende ({mot}) différent de l'écran de fin ({fin})")
    if not 3 <= len(tags) <= 5: problemes.append(f"{len(tags)} hashtags (3 à 5)")
    if len(legende) > 2200: problemes.append(f"légende de {len(legende)} caractères (2200 max)")
    texte_bas = legende.lower()
    manquants = [k for k in pub.get("mots_cles", []) if k.lower() not in texte_bas]
    if manquants: notes.append(f"mots-clés absents du texte (référencement Instagram) : {', '.join(manquants)}")
    if not pub.get("alt"): problemes.append("pas de texte alternatif (alt)")
    if re.search(r"\b(garanti|100 ?%|\+\d+ clients)\b", texte_bas): problemes.append("promesse de résultat dans la légende (règle Waykiz)")

    vir = pub.get("viralite") or {}
    if pub.get("valide_par_alexy"):  # Alexy a vu la vidéo et l'a validée lui-même : sa validation vaut la note
        notes.append(f"validée par Alexy le {pub['valide_par_alexy']}")
    elif not vir.get("note"): problemes.append("pas de note de viralité (relecteur, publication.json > viralite)")
    elif vir["note"] < 90: problemes.append(f"note de viralité {vir['note']}/100 : sous 90, à retravailler")
    li = pub.get("linkedin", "")
    if not li: notes.append("pas de texte LinkedIn (publication.json > linkedin) : la vidéo n'ira que sur Instagram")
    elif len(li) > 2800: problemes.append(f"texte LinkedIn de {len(li)} caractères (3000 max, garde de la marge)")

    paquet = {
        "slug": slug, "statut": "pret" if not problemes else "a_corriger",
        "video": "reel.mp4", "couverture": "couverture.jpg", "legende": legende,
        "titre_couverture": re.sub(r"<[^>]+>", "", re.sub(r"\s+", " ", re.sub(r"<br\s*/?>", " ", mini.get("titre", ""))).replace("*", "").replace(" | ", " ").replace("|", " ")), "alt": pub.get("alt", ""),
        "commentaire_epingle": pub.get("commentaire_epingle", ""), "mot_cle": mot, "hashtags": tags,
        "duree_s": round(dur, 1), "viralite": pub.get("viralite"), "linkedin": pub.get("linkedin", ""), "controle": {"problemes": problemes, "notes": notes},
    }
    (out / "publication.json").write_text(json.dumps(paquet, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"  {slug} : {paquet['statut']}  ({dur:.1f} s, {taille:.1f} Mo, légende {len(legende)} car.)")
    for p in problemes: print(f"    ✗ {p}")
    for n in notes: print(f"    · {n}")
    return 0 if not problemes else 1

if __name__ == "__main__":
    sys.exit(main())
