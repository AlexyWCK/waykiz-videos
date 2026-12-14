"""L'usine à reels sans PC et sans Claude (consigne d'Alexy, 23/11/2026 : « faut pas dépendre du PC ni utiliser trop
de tokens, que ça tourne tout le temps en arrière-plan »). Tourne chaque nuit sur GitHub Actions (.github/workflows/usine.yml),
ou à la main : python scripts/usine.py [--max 2] [--sans-depot].

  1. programme : garde 14 jours d'avance dans brand/programme.csv (Gemini propose les jours manquants, grille de
     brand/strategie-contenu.md)
  2. pour la prochaine ligne « a_faire » : Gemini écrit script.txt + reel.json + publication.json (consignes du scénariste),
     Gemini relit (grille du relecteur) et on réécrit jusqu'à 8/10 et 90/100 de viralité (3 tours)
  3. fabrique.py (voix Gemini, minutage, musique, rendu, son, paquet), puis Gemini regarde 8 images + la couverture
     (consignes du contrôleur) ; une retouche de reel.json si besoin
  4. publier.py programmer <slug> <date> : la vidéo part dans le stock du serveur ; n8n l'envoie le jour J à 9h00
  5. programme.csv + journal.csv à jour ; Telegram (sujet Alertes) si quelque chose bloque.
Rien n'est publié ici : Alexy appuie sur Oui dans Telegram.
"""
import argparse, csv, datetime as dt, json, os, re, subprocess, sys, time, unicodedata, urllib.request
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from gemini import Epuise, demander  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent          # motion/
PROJET = ROOT.parent
PROG = PROJET / "brand" / "programme.csv"
JOURNAL = PROJET / "journal.csv"
PY = sys.executable
COLS = ["date", "jour", "format", "brique", "mot", "metier", "angle", "accroche", "statut", "slug", "essais", "sujet"]
CIBLE = 6          # jours d’avance dans le stock du serveur (aujourd’hui compris), chaque jour pouvant avoir 2 vidéos
PROG_DEBUT = None   # le programme au début du passage (voir prog_fusionner)
ESSAIS_MAX = 3     # passages par ligne avant de l’abandonner
BUDGET_S = 3.5 * 3600  # on ne commence plus de vidéo après 3h30 de passage (GitHub coupe à 5 h)
PROG_ROWS = []
DEBUT = time.time()
JOURS = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"]


def lire(p):
    return (PROJET / p).read_text(encoding="utf-8") if (PROJET / p).exists() else ""


def env(k):
    if os.environ.get(k):
        return os.environ[k]
    f = ROOT / ".env"
    if f.exists():
        for l in f.read_text(encoding="utf-8").splitlines():
            if l.startswith(k + "="):
                return l.split("=", 1)[1].strip()
    return ""


def alerte(titre, message):
    url = env("N8N_NOTIF_URL")
    print(f"!! {titre} : {message}")
    if url:
        try:
            req = urllib.request.Request(url, json.dumps({"titre": titre, "message": message, "canal": "alertes"}).encode(),
                                         {"Content-Type": "application/json"})
            urllib.request.urlopen(req, timeout=20).read()
        except Exception as e:
            print("  (alerte non envoyée :", e, ")")


def aujourdhui():
    try:
        from zoneinfo import ZoneInfo
        return dt.datetime.now(ZoneInfo("Europe/Paris")).date()
    except Exception:
        return dt.date.today()


SANS_2D = {"2D méthode": "3D conseil", "2D VS": "3D scène vécue", "2D POV client": "3D scène vécue"}


def plus_de_2d(rows):
    """Alexy, 05/12 puis 08/12 : que des films 3D. Une ligne « 2D » à venir (vieux programme, passage en retard) repasse
    en 3D ; une ligne 2D passée et pas faite est abandonnée (on ne rattrape pas une 2D)."""
    jour0 = aujourdhui().isoformat()
    for r in rows:
        if not r.get("format", "").startswith("2D"):
            continue
        if r["date"] >= jour0:
            r["format"] = SANS_2D.get(r["format"], "3D conseil")
            if r.get("statut") != "publie":
                r.update(statut="a_faire", slug="", essais="0")
        elif r.get("statut") in ("a_faire", "a_revoir", "erreur", "erreur_depot"):
            r["statut"] = "abandonne"
    return rows


def cles(rows):
    """clé d'une ligne : la date, et son rang ce jour-là (les anciens jours ont deux lignes, 3D + 2D)"""
    vu = {}
    for r in rows:
        vu[r["date"]] = vu.get(r["date"], -1) + 1
        yield f"{r['date']}#{vu[r['date']]}", r


def prog_lire():
    with PROG.open(encoding="utf-8-sig", newline="") as f:
        return plus_de_2d(list(csv.DictReader(f)))


def prog_fusionner():
    """Le programme a pu changer sur GitHub pendant ce passage (Alexy, un autre passage) : on garde la version de GitHub
    et on n'y remet que les lignes que CE passage a changées. Sans ça, un passage lancé avant une correction l'écrase
    (05/12 : les jours repassés en 3D étaient revenus en 2D)."""
    r = subprocess.run(["git", "show", "origin/main:brand/programme.csv"], cwd=PROJET, capture_output=True, text=True, encoding="utf-8")
    if r.returncode != 0 or PROG_DEBUT is None:
        return
    leur = dict(cles(list(csv.DictReader(r.stdout.lstrip("﻿").splitlines()))))
    a_moi = dict(cles(PROG_ROWS))
    fusion = []
    for d in sorted(set(leur) | set(a_moi)):
        mien = a_moi.get(d)
        if mien and (d not in leur or {c: mien.get(c, "") for c in COLS} != PROG_DEBUT.get(d)):
            fusion.append(mien)
        else:
            fusion.append(leur[d])
    prog_ecrire(plus_de_2d(fusion))


def prog_ecrire(rows):
    with PROG.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=COLS, extrasaction="ignore")
        w.writeheader()
        w.writerows(rows)


def sans_accents(s):
    return "".join(c for c in unicodedata.normalize("NFD", s) if unicodedata.category(c) != "Mn")


def norm(s):
    return re.sub(r"[^a-z0-9' ]+", " ", sans_accents(s.lower())).split()


# ---------------------------------------------------------------- 1. le programme
def sujets():
    """brand/sujets.md : id -> {famille, brique, moment} (Alexy 14/12 : « c'est toujours les mêmes thèmes »)"""
    out = {}
    for m in re.finditer(r"^- `([a-z0-9-]+)` \(([^,]+), ([^)]+)\) : (.+)$", lire("brand/sujets.md"), re.M):
        out[m[1]] = {"famille": m[2].strip(), "brique": m[3].strip(), "moment": m[4].strip()}
    return out


def debut_accroche(a):
    return " ".join(norm(a)[:3])


def diversite(lignes, rows, banque):
    """ce qui ne va pas dans une proposition de programme : sujet inconnu ou vu il y a moins de 30 jours, même famille
    deux jours de suite, même brique deux fois en 7 jours, accroche qui commence comme une des 12 dernières"""
    pb, tout = [], sorted([r for r in rows if r.get("statut") != "abandonne"] + lignes, key=lambda r: r["date"])
    for l in lignes:
        d = dt.date.fromisoformat(l["date"])
        autour = lambda n: [r for r in tout if r is not l and abs((dt.date.fromisoformat(r["date"]) - d).days) < n]
        s = l.get("sujet", "")
        if s not in banque:
            pb.append(f"{l['date']} : sujet « {s} » absent de la banque")
            continue
        if any(r.get("sujet") == s for r in autour(30)):
            pb.append(f"{l['date']} : le sujet {s} a déjà servi il y a moins de 30 jours")
        if any(r.get("sujet") in banque and banque[r["sujet"]]["famille"] == banque[s]["famille"] for r in autour(2)):
            pb.append(f"{l['date']} : même famille ({banque[s]['famille']}) que la veille ou le lendemain")
        if any(r.get("format") == l.get("format") for r in autour(2)):
            pb.append(f"{l['date']} : même format ({l.get('format')}) que la veille ou le lendemain")
        b = l.get("brique", "")
        if b and b != "aucune" and any(r.get("brique") == b for r in autour(7)):
            pb.append(f"{l['date']} : la brique {b} revient à moins de 7 jours")
        if b == "aucune" and sum(r.get("brique") == "aucune" for r in autour(4)) >= 2:
            pb.append(f"{l['date']} : trop de jours sans brique autour (3 sur 7 au plus : il faut aussi vendre)")
        avant = [r["accroche"] for r in tout if r["date"] < l["date"] and r.get("accroche")][-12:]
        if debut_accroche(l.get("accroche", "")) in {debut_accroche(a) for a in avant}:
            pb.append(f"{l['date']} : l'accroche commence comme une accroche récente ({' '.join(l['accroche'].split()[:3])}…)")
    return pb


def completer_programme(rows, jour0):
    # les 14 prochains jours, trous compris (une ligne retirée à la main laisse un trou qu'on rebouche)
    pris = {r["date"] for r in rows if r.get("statut") != "abandonne"}
    dates = [jour0 + dt.timedelta(days=i) for i in range(14) if (jour0 + dt.timedelta(days=i)).isoformat() not in pris]
    if not dates:
        return rows
    banque = sujets()
    recents = [r for r in rows if r["date"] >= (jour0 - dt.timedelta(days=30)).isoformat() and r.get("statut") != "abandonne"]
    deja = "\n".join(f"- {r['date']} · {r.get('sujet') or '(avant la banque)'} · {r['brique']} · {r['angle'][:90]} · « {r['accroche']} »" for r in recents)
    consigne = f"""Tu planifies des Reels Instagram + LinkedIn pour EvoRating (agence qui automatise les artisans).
LE PROBLÈME À RÉGLER (Alexy, 14/12) : « mes vidéos c'est toujours les mêmes thèmes, c'est nul, sois inventif ».
Jusqu'ici chaque vidéo partait d'une brique (appel manqué, devis, avis Google) : 20 fois la même histoire, et les vues baissent.
Maintenant chaque jour part d'un MOMENT de la vie d'artisan, pris dans la banque de sujets ci-dessous.

=== brand/sujets.md (la banque : choisis le champ "sujet" UNIQUEMENT parmi ces id) ===
{lire('brand/sujets.md')}

=== Ce qu'ont donné les vraies stats (prioritaire) ===
{lire('brand/apprentissages.md')[:3500]}

=== Les 30 derniers jours (sujets, briques et accroches à NE PAS reprendre) ===
{deja}

Stratégie, ton et règles :
{lire('brand/strategie-contenu.md')[:4000]}
{lire('brand/strategie.md')}

Faits autorisés (l'accroche et l'angle n'affirment rien d'autre ; délais exacts des briques) :
{lire('brand/faits.md')}

Veille : {lire('brand/veille.md')[:2500]}

Propose une ligne pour chacune de ces dates : {', '.join(f'{d.isoformat()} ({JOURS[d.weekday()]})' for d in dates)}.
RÈGLES (vérifiées par un programme, une ligne qui les casse est refusée) :
- "sujet" = un id de la banque, jamais vu dans les 30 derniers jours ; jamais la même famille deux jours de suite.
- "brique" = celle du sujet (ou une autre qui y répond vraiment, ou "aucune") ; une brique (B1..B9) au plus une fois sur 7 jours ;
  4 à 5 jours sur 7 ont une brique (il faut aussi vendre), jamais deux jours « aucune » à moins de 4 jours d'écart.
- l'accroche ne commence jamais par les 3 mêmes mots qu'une des 12 précédentes (fini « La dernière fois que… », « Ton devis… »).
- QUE des films 3D, format = « 3D conseil », « 3D scène vécue », « 3D provocation » ou « 3D plan », jamais deux fois le même de suite.
- métiers : électricien 3 à 4 jours sur 7, plombier, chauffagiste et climaticien au moins une fois chacun sur 14 jours.
- "angle" : commence par « large : » ou « niche : » (en alternance), puis LE MOMENT précis à montrer (le lieu, l'heure, l'objet,
  la phrase du client), puis le retournement du milieu (ce qui surprend), puis ce que l'artisan repart avec. 25 à 45 mots.
- accroche : la 1re phrase dite, en « tu », 12 mots max, un détail concret qui fait « c'est moi » (le portail, l'échelle,
  le canapé à 21 h), aucun chiffre absent de faits.md sauf une durée ou une distance vécue (« quarante minutes de route »).
- mot-clé CTA : APPEL (seul mot-clé utilisé pour l'instant).
Rien d'inventé (pas de statistique sans source, pas de faux client).
Réponds en JSON : {{"lignes": [{{"date": "AAAA-MM-JJ", "jour": "...", "sujet": "id", "format": "3D …", "brique": "B1..B9 ou aucune", "mot": "APPEL", "metier": "electricien|plombier|chauffagiste|climaticien", "angle": "...", "accroche": "..."}}]}}"""
    voulues, retenues, retours = {d.isoformat() for d in dates}, [], ""
    for essai in range(3):
        rep = demander(consigne + retours, json_out=True, temperature=0.95)
        props = [{**{c: str(l.get(c, "")) for c in COLS}, "statut": "a_faire", "slug": "", "essais": "0"}
                 for l in rep.get("lignes", []) if l.get("date") in voulues - {r["date"] for r in retenues}]
        props = [l for l in props if not any(r["date"] == l["date"] and r.get("statut") != "abandonne" for r in rows)]
        for l in props:  # jamais de guillemets dans les sous-titres (Alexy 28/11)
            l["accroche"] = re.sub(r'\s*[«»"“”]\s*', " ", l["accroche"]).strip()
        mauvais = diversite(retenues + props, rows, banque)
        ok = [l for l in props if not any(m.startswith(l["date"]) for m in mauvais)]
        retenues += ok
        print(f"programme, essai {essai + 1} : {len(ok)} lignes gardées, {len(mauvais)} refus")
        if len(retenues) == len(voulues) or not mauvais:
            break
        retours = ("\n\nTA PROPOSITION PRÉCÉDENTE A ÉTÉ REFUSÉE pour ces raisons :\n- " + "\n- ".join(mauvais)
                   + f"\nDéjà acceptées (garde-les telles quelles, ne les renvoie pas) : "
                   + "; ".join(f"{r['date']} {r['sujet']} {r['brique']}" for r in retenues)
                   + f"\nRenvoie seulement les dates : {', '.join(sorted(voulues - {r['date'] for r in retenues}))}.")
    rows += retenues
    rows.sort(key=lambda r: r["date"])
    prog_ecrire(rows)
    print(f"programme : {len(rows)} lignes")
    return rows


# ---------------------------------------------------------------- 2. écrire et relire
def historique(n=6):
    """les n dernières vidéos faites : structure, modèle d'accroche, 1re réplique (Alexy, 24/11 : « le hook c'est toujours pareil »)"""
    faits = sorted([r for r in PROG_ROWS if r.get("slug") and r["statut"] in ("programme", "envoye", "envoyé", "publie", "a_revoir")],
                   key=lambda r: r["date"], reverse=True)
    out = []
    for r in faits:
        d = ROOT / "reels" / r["slug"]
        if not (d / "script.txt").exists():
            continue
        reel = json.loads((d / "reel.json").read_text(encoding="utf-8")) if (d / "reel.json").exists() else {}
        sc = scenes_du_script((d / "script.txt").read_text(encoding="utf-8"))
        premiere = next(iter(sc.values()), "")
        out.append(f"- {r['date']} · {r['format']} · structure : {reel.get('structure', 'Le conseil de Volt' if r['format'].lower().startswith('3d') else 'phrases successives de Volt')}"
                   f" · décors : {', '.join(sorted({(v or {}).get('set', '?') for v in (reel.get('shots') or {}).values()}))}"
                   f" · musique : {(reel.get('musique') or {}).get('humeur') or (reel.get('musique') or {}).get('fichier', '?')}"
                   f" · accroche ({reel.get('modele_accroche', '?')}) : « {premiere[:120]} »")
        if len(out) >= n:
            break
    return "\n".join(out) or "(aucune)"


def exemple(slug):
    d = ROOT / "reels" / slug
    reel = json.loads((d / "reel.json").read_text(encoding="utf-8"))
    reel.pop("mouth", None)
    return (f"--- script.txt ---\n{(d / 'script.txt').read_text(encoding='utf-8')}\n--- reel.json ---\n"
            f"{json.dumps(reel, ensure_ascii=False)}\n--- publication.json ---\n{(d / 'publication.json').read_text(encoding='utf-8')}")


def script_alexy(ligne):
    """une ligne du programme qui renvoie à un script d'Alexy (angle = « script:<id> », brand/scripts-alexy.md) : on l'adapte, on ne le réécrit pas"""
    ang = (ligne.get("angle") or "").strip()
    if not ang.startswith("script:"):
        return ""
    bloc, d_alexy = "", True
    for fich in ("brand/scripts-alexy.md", "brand/scripts-programme.md"):
        txt = lire(fich)
        b = next((b for b in txt.split("## script:")[1:] if b.split(chr(10), 1)[0].strip() == ang[7:]), "")
        if b:
            bloc, d_alexy, regles = b, fich.endswith("alexy.md"), lire("brand/scripts-alexy.md").split("## script:")[0]
            break
    if not bloc:
        return ""
    return f"""

=== LE SCRIPT D'ALEXY À TOURNER (prioritaire sur le pitch ci-dessus) ===
{regles}
--- le script ---
{bloc.split(chr(10), 1)[1].strip()}
--- fin ---
Adapte CE script au modèle (conversation Marc / Volt, une prise) : garde ses phrases clés presque mot pour mot (SAUF le hook :
la 1re réplique est l'accroche gagnante de l'atelier, donnée plus bas ; le hook d'Alexy peut devenir la 2e ou 3e réplique),
garde son ordre et son CTA (mot-clé {ligne['mot']}), écris les chiffres en lettres. N'invente rien qui n'y soit pas.
""" + ("Ses phrases sont validées par Alexy : elles sont autorisées même si elles ne sont pas dans faits.md." if d_alexy
           else "Ce script a été écrit pour la grille : garde-le, mais tout fait doit rester dans faits.md.")


FORMAT_2D = ("FORMAT 2D « décors illustrés » (validé par Alexy le 28/11, exemple 2d-reponse-avis, catalogue.md > Le style 2D v2) : "
    "une petite comédie dessinée. Personnages : MARC (who artisan, l'électricien), VOLT (who volt) et si besoin la CLIENTE (who cliente), trois au plus. "
    "Tous les plans : \"set\": \"sk_studio\" et un \"decor\" selon la situation : bureau (Volt, chez lui), chantier (Marc au travail), cuisine ou salon_nuit (la cliente chez elle). "
    "Volt n'apparaît QUE dans le décor bureau (ailleurs il parle hors champ). Placement : x, y (pieds, 1880 à 2080), taille (0.8 à 1.1), entre (bas, gauche, droite). "
    "Chaque plan montre un grand objet qui explique : avis (téléphone avec avis Google, réponse qui s'écrit, tampon), vs (la mauvaise carte contre la bonne), liste (lignes qui se cochent sur leurs mots), "
    "et le dernier plan cta {question, mot, sous, quand}. Le plan 1 montre le problème dès l'image 0 (objet + tampon avant 1 s). "
    "transition : whip, rond ou tombe, jamais deux fois la même de suite ; cam {cadre: large ou gros_plan, move: avance, punch: un mot fort}. "
    "fond jaune (surprise) ou rouge (problème) en voile sur un moment fort. 9 à 12 plans + cta, 85 à 110 mots, AUCUNE direction [ton]. Pas de clé photos. "
    "Couverture : reel.json > miniature = {\"etiquette\": le thème en 1 à 3 mots (ex. Tes avis Google), \"titre\": 2 ou 3 lignes courtes séparées par | avec le mot fort entre *étoiles* (ex. Arrête de | répondre | *Merci beaucoup*), sans guillemets}.")


def deux_d(ligne):
    # Alexy, 05/12 : « t'as plus besoin de programmer des vidéos 2D pour moi » (la 2D est passée à un ami avec un kit à part).
    # Une ligne « 2D » qui traînerait est fabriquée en 3D.
    return False


def consignes_ecriture(ligne):
    explicatif = False  # Alexy, 26/11 : « que des vidéos 3D », le motion design 2D est retiré (même l'éducatif se fait en 3D)
    banque = json.loads((ROOT / "public" / "banque" / "banque.json").read_text(encoding="utf-8"))
    voix = [k for k in json.loads((ROOT / "scripts" / "voix_gemini.json").read_text(encoding="utf-8")) if not k.startswith("_")]
    sc = lire(".claude/agents/scenariste.md").split("---", 2)[-1]
    return f"""{sc}

ATTENTION, différences avec les consignes ci-dessus : tu n'écris aucun fichier ; tu renvoies UN objet JSON
{{"mot": "un mot pour le nom du dossier, minuscules sans accent", "script_txt": "<contenu complet de script.txt>", "reel": <reel.json complet, objet>, "publication": <publication.json complet, objet>}}.
publication doit contenir aussi "linkedin" : texte LinkedIn à la première personne d'Alexy (fondateur d'EvoRating), vouvoiement,
5 à 10 lignes courtes, une observation, le mécanisme, ce que fait le système, une question à la fin pour les commentaires, 3 hashtags max,
pas de « écris MOT en commentaire », rien d'inventé (pas d'anecdote, pas de client fictif).
Voix disponibles (reel.voix : nom du script -> une de ces voix) : {', '.join(voix)}.
{FORMAT_2D if deux_d(ligne) else "FORMAT EXPLICATIF (motion design, voix off de Volt seule, set \"explication\" dans chaque plan, voir histoires.md > Format « Explicatif ») : 8 ou 9 scènes, 25-32 s. Photos : reel.json > \"photos\" = {\"nom_local\": \"banque:<nom>\"} en choisissant UNIQUEMENT dans cette banque : " + ", ".join(banque) + ". Couverture style choc_clair." if explicatif else "FORMAT 3D « vidéos modèles » (validé par Alexy le 27/11, exemple si-jetais-electricien, histoires.md > Retours du 27/11) : UNE CONVERSATION entre l'artisan (MARC) et VOLT, DEUX personnages seulement. L'artisan parle à Volt par son nom, Volt répond court et sec, l'artisan relance (« Pourquoi ? », « C'est tout ? », « Et … alors ? »). Répliques de 1 à 12 mots, un plan par réplique, champ / contrechamp, 12 à 15 plans + cta, 95 à 125 mots. AUCUNE direction [ton] dans script.txt (la voix est jouée d'une seule prise). Décor nuit_modele dans TOUS les plans, artisan who=artisan_sobre assis au fauteuil (x -0.78, z -1.3, rot 35, pose assis), Volt sur la table (x 0.15, z -1.0, y 0.74, rot -30). Caméra douce (avance, fixe, recule, gauche, droite), jamais de textes impact ni tampon, pas de bandeau, compteur ni progression. Les explications en cartes holo (\"holo\": true, \"flou\": 0.2, cam deux avec \"visee\": 0.75) ou fenêtre. Pas de clé photos."}

JAMAIS DE GUILLEMETS (ni « », ni \"\", ni “ ”) dans script.txt : une phrase citée s'écrit telle quelle, sans guillemets (Alexy, 28/11).
Documents (n'utilise que ce qui y figure) :
=== motion/docs/histoires.md ===
{lire('motion/docs/histoires.md')}
=== motion/docs/catalogue.md ===
{lire('motion/docs/catalogue.md')}
=== brand/strategie.md ===
{lire('brand/strategie.md')}
=== brand/faits.md (LES SEULS FAITS AUTORISÉS) ===
{lire('brand/faits.md')}
=== brand/publication.md (sections 1 à 4) ===
{lire('brand/publication.md').split('## 5.')[0]}
=== Exemple complet du même format ===
{exemple('2d-reponse-avis' if deux_d(ligne) else 'si-jetais-electricien')}

=== Les 6 dernières vidéos (interdit de reprendre leur structure ou leur modèle d'accroche) ===
{historique()}

=== brand/apprentissages.md (ce que disent les VRAIES stats Instagram : prioritaire sur tout le reste) ===
{lire('brand/apprentissages.md')[:3500]}
PARTAGE ET BOUCLE (stats du 01/12) : la vidéo doit contenir un moment qu'un artisan a envie d'envoyer à un collègue
(la phrase de client que tout le monde connaît, le piège que personne voit), et la dernière réplique avant le CTA renvoie
à la première (même objet ou même phrase) pour que le Reel se revoie.

OBLIGATOIRE (retour d'Alexy du 24/11 au soir, histoires.md > « innover, être clair, varier ») : dans reel, ajoute
"structure" (le nom d'une structure de cette section, différente des 6 dernières) et "modele_accroche" (le nom du modèle, différent des 6 dernières).
Tu peux réécrire l'accroche proposée si elle reprend un modèle déjà utilisé. Les répliques s'enchaînent comme une vraie
conversation (chacune répond à la précédente), une idée par réplique, mots simples, jamais « Disons que ».

ACCROCHE IMPOSÉE (atelier d'accroche, brand/accroches.md) : la 1re réplique du film est « {ligne['accroche']} » (presque mot pour mot),
dite face au spectateur. Le plan s1 contient "accroche": {{"texte": "{ligne.get('titre_accroche', '')}"}} : le titre énorme à l'écran dès la 1re image
(4 à 7 mots, `|` = retour à la ligne, *mot fort*). Pendant le plan s1 le titre est SEUL à l'écran (pas de sous-titre, Alexy 12/12) :
s1 ne contient QUE la phrase d'accroche (12 mots max, moins de 3 secondes), puis on coupe sur la réaction.
Dès la 1re image on VOIT l'enjeu (l'objet du problème), en plan serré qui bouge.
SCRIPT DE QUALITÉ (Alexy 12/12 : « bon hook, bon script, vidéo propre ») : chaque réplique répond à la précédente ET ouvre
la suivante (une question, un « mais », un chiffre qui intrigue) ; pas une phrase générique (« c'est important », « gagner du temps ») :
du concret du métier (le client, l'heure, l'objet, la somme) ; la réponse promise par l'accroche arrive au dernier tiers, pas avant ;
la chute se dit en 8 mots max et donne envie de l'envoyer à un collègue.
AMBIANCES (catalogue.md > Ambiances) : sans rien préciser, le film passe de la nuit à l'heure bleue puis à l'aube ; ajoute
"ambiance" à un plan seulement pour marquer un tournant (lampe pour un aveu, neon pour la révélation), 3 ambiances max.
Juste après, la tension : l'artisan conteste ou réagit, et la réponse n'arrive qu'à la fin (boucle ouverte).
LARGE PUIS NICHÉ (Alexy, 01/12) : l'accroche et les premiers plans parlent à tout artisan ou indépendant ; plus la vidéo avance,
plus elle se resserre sur le métier ({ligne['metier']}) : ses chantiers, ses mots, sa ville, et l'appel de la fin pour lui.

INVENTIF (Alexy 14/12 : « c'est toujours les mêmes thèmes, c'est nul ») : le film RACONTE un moment, il n'explique pas une brique.
- On voit et on entend le moment précis (le lieu, l'heure, l'objet, la phrase exacte du client), pas un discours général.
- Vers le milieu (7 à 10 s), un retournement : Marc a une bonne idée que Volt n'avait pas, ou Volt se trompe, ou le client
  avait raison, ou une chute drôle. Interdit : Volt qui explique et Marc qui dit « ah oui » jusqu'au bout.
- La solution EvoRating (la brique) arrive au dernier tiers, en une ou deux répliques ; si la brique est « aucune », pas de
  système : un vrai conseil de métier (la phrase à dire au client, le geste à faire demain), puis le CTA.
- Pas de réplique qui pourrait aller dans un autre film : si on peut l'échanger avec une autre vidéo, elle est trop générale.

Le pitch :
format : {ligne['format']} · brique : {ligne['brique']} · mot-clé CTA : {ligne['mot']} · métier : {ligne['metier']} · angle : {ligne['angle']}
{('le moment à raconter (brand/sujets.md) : ' + sujets()[ligne['sujet']]['moment']) if ligne.get('sujet') in sujets() else ''}
accroche proposée : {ligne['accroche']}""" + script_alexy(ligne)


def scenes_du_script(txt):
    scenes, cur = {}, None
    for l in txt.splitlines():
        l = l.strip()
        m = re.match(r"^==\s*(\S+)", l)
        if m:
            cur = m.group(1); scenes[cur] = ""
        elif cur and l and not l.startswith("#") and not l.startswith("@"):
            scenes[cur] += " " + re.sub(r"^[^:\[]+(\[[^\]]*\])?\s*:", "", l).replace("*", "")
    return scenes


def verifier(rep, explicatif, d2=False):
    errs = []
    txt, reel, pub = rep.get("script_txt", ""), rep.get("reel") or {}, rep.get("publication") or {}
    sc = scenes_du_script(txt)
    if len(sc) < 6:
        errs.append("script.txt : il faut 6 scènes au moins (lignes « == s1 », …, « == cta »)")
    shots = reel.get("shots") or {}
    for s in sc:
        if s not in shots:
            errs.append(f"reel.json : pas de plan pour la scène {s}")
    def quands(o, acc):
        if isinstance(o, dict):
            for k, v in o.items():
                if k in ("quand", "sort") and isinstance(v, str):
                    acc.append(v)
                else:
                    quands(v, acc)
        elif isinstance(o, list):
            for v in o:
                quands(v, acc)
        return acc
    for s, shot in shots.items():
        mots = set(norm(sc.get(s, "")))
        for q in quands(shot, []):
            if q and not set(norm(q)) <= mots:
                errs.append(f"plan {s} : « quand »/« sort » = « {q} » n'est pas un mot de la réplique de ce plan")
        if not explicatif and shot.get("set") == "explication":
            errs.append(f"plan {s} : pas de set \"explication\" (2D retiré le 26/11) : choisis un décor 3D du catalogue")
        if explicatif and shot.get("set") != "explication":
            errs.append(f"plan {s} : set doit être \"explication\"")
        # qualité (Alexy, 24/11 : « améliore la qualité ») : jamais un plan vide. Dans le format explicatif, chaque plan
        # (sauf la fin) a au moins 2 éléments, dont un visible dès le début du plan (sans « quand », ou sur ses 2 premiers mots).
        if explicatif and not (shot.get("card") or {}).get("type") == "fin":
            els = shot.get("elements") or []
            debut = norm(sc.get(s, ""))[:2]
            if len(els) < 2:
                errs.append(f"plan {s} : au moins 2 éléments à l'écran (photo, téléphone, carte, compteur, liste…), jamais un plan vide")
            elif not any(not e.get("quand") or set(norm(e["quand"])) <= set(debut) for e in els):
                errs.append(f"plan {s} : un élément doit être visible dès le début du plan (sans « quand », ou sur un de ses 2 premiers mots)")
    if explicatif:
        banque = json.loads((ROOT / "public" / "banque" / "banque.json").read_text(encoding="utf-8"))
        for k, v in (reel.get("photos") or {}).items():
            if not str(v).startswith("banque:") or str(v)[7:] not in banque:
                errs.append(f"photos.{k} = {v} : choisis « banque:<nom> » dans la banque")
    if re.search(r"\d", " ".join(sc.values())):
        errs.append("des chiffres en symboles dans les répliques : écris-les en lettres (la voix lit tout)")
    for k in ("accroche", "corps", "cta", "mot_cle", "hashtags", "alt", "commentaire_epingle", "linkedin"):
        if not pub.get(k):
            errs.append(f"publication.json : « {k} » manque")
    if not reel.get("voix"):
        errs.append("reel.json : « voix » manque")
    for k in ("structure", "modele_accroche"):
        if not reel.get(k):
            errs.append(f"reel.json : « {k} » manque (histoires.md > « innover, être clair, varier »)")
    if d2:
        spks = set(re.findall(r"^([A-ZÀ-Ý][A-ZÀ-Ý0-9_]{1,19})\s*(?:\[[^\]]*\])?:", txt, re.M))
        if len(spks) > 3:
            errs.append(f"2D : trois personnages au plus (MARC, VOLT, CLIENTE), pas {len(spks)}")
        for k, sh in shots.items():
            if sh.get("decor") not in ("bureau", "chantier", "cuisine", "salon_nuit"):
                errs.append(f"plan {k} : \"decor\" doit être bureau, chantier, cuisine ou salon_nuit (le lieu de la scène)")
    elif not explicatif:
        spks = set(re.findall(r"^([A-ZÀ-Ý][A-ZÀ-Ý0-9_]{1,19})\s*(?:\[[^\]]*\])?:", txt, re.M))
        if len(spks) > 2:
            errs.append(f"deux personnages seulement (MARC et VOLT), pas {len(spks)} : {', '.join(sorted(spks))}")
    premiere = next(iter(sc.values()), "").strip()
    if len(premiere.split()) > 14:
        errs.append(f"la 1re réplique (l'accroche) fait {len(premiere.split())} mots : 12 mots max (brand/accroches.md)")
    if re.match(r"(aujourd'hui|salut|bonjour|tu savais|dans cette vidéo|pourquoi personne)", premiere, re.I):
        errs.append("l'accroche commence par une formule bannie (Aujourd'hui, Salut, Tu savais, Dans cette vidéo, Pourquoi personne) : réécris-la")
    s1 = shots.get(next(iter(sc), ""), {})
    if not (s1.get("accroche") or {}).get("texte"):
        errs.append("plan s1 : il manque \"accroche\": {\"texte\": \"...\"} (le titre énorme à l'écran dès la 1re image)")
    if re.search(r"\bdisons\b", " ".join(sc.values()), re.I):
        errs.append("« Disons que » est interdit : dis l'hypothèse naturellement (« Imagine : … », « Si t'en rates un par semaine… »)")
    return errs


def relire(rep, ligne):
    rel = lire(".claude/agents/relecteur.md").split("---", 2)[-1]
    reel = dict(rep["reel"]); reel.pop("mouth", None)
    consigne = f"""{rel}

Tu n'as pas accès aux fichiers : les voici. Réponds en JSON :
{{"note": <sur 10>, "viralite": <sur 100>, "note_accroche": <sur 100 : réplique + titre à l'écran + 1re image, grille de accroches.md>, "pourquoi": "1 ligne pour Telegram", "correctifs": ["…", "…"]}}

CONTRÔLE DU DÉBUT (Alexy 12/12) : le plan s1 ne contient que la phrase d'accroche (12 mots max) et un titre de 4 à 7 mots qui se
comprend SANS le son (pas de sous-titre pendant le titre) ; sinon note_accroche 80 max et un correctif précis.
Une réplique générique ou qui ne répond pas à la précédente = un correctif.
=== accroches.md (la grille du hook : sois dur, c'est elle qui fait les vues) ===
{lire('brand/accroches.md').split('## Atelier du', 1)[0]}
=== histoires.md ===
{lire('motion/docs/histoires.md')}
=== strategie.md ===
{lire('brand/strategie.md')}
=== faits.md (une affirmation absente d'ici et pas dite comme hypothèse = faute de crédibilité, viralité plafonnée à 70) ===
{lire('brand/faits.md')}
=== les 6 dernières vidéos (verdict « déjà vu » si même structure ou même modèle d'accroche) ===
{historique()}
=== pitch === {json.dumps(ligne, ensure_ascii=False)}
=== script.txt ===
{rep['script_txt']}
=== reel.json ===
{json.dumps(reel, ensure_ascii=False)}
=== publication.json ===
{json.dumps(rep['publication'], ensure_ascii=False)}"""
    return demander(consigne, json_out=True, temperature=0.3)


def verifier_faits(rep):
    consigne = f"""Tu es le contrôleur des faits d'EvoRating. Règle : {lire('brand/faits.md')}

Sont aussi autorisées (validées par Alexy) toutes les phrases et idées de ses scripts : {lire('brand/scripts-alexy.md').split('## script:', 1)[-1][:9000]}

Relis chaque phrase de ces textes. Liste TOUTE affirmation qui n'est ni dans les faits autorisés ni clairement dite comme une
hypothèse (« disons », « si tu », « imagine ») : statistique, pourcentage, « un artisan sur deux », délai précis non listé,
résultat promis, client ou anecdote inventés, fonction que le système n'a pas.
Réponds en JSON : {{"fautes": ["« citation » : pourquoi, et comment la reformuler"]}} (liste vide si tout est correct).

=== script ===
{rep['script_txt']}
=== publication (légende, LinkedIn…) ===
{json.dumps(rep['publication'], ensure_ascii=False)}
=== textes à l'écran (reel.json) ===
{json.dumps({k: v for k, v in rep['reel'].items() if k != 'mouth'}, ensure_ascii=False)[:12000]}"""
    return demander(consigne, json_out=True, temperature=0.1).get("fautes", [])


def atelier_accroche(ligne):
    """Alexy, 30/11 : « on veut le million de vues, travaille le hook, analyse constamment ». 10 accroches de modèles
    différents, notées sur la grille de brand/accroches.md ; on garde la meilleure si elle fait 90 ou plus (2 essais)."""
    alexy = script_alexy(ligne)
    retour, meilleure, finalistes = "", None, []
    # Alexy 14/12 : « toujours les mêmes thèmes » ; une accroche ne commence pas comme une des 12 précédentes
    avant = [r["accroche"] for r in sorted(PROG_ROWS, key=lambda r: r["date"]) if r["date"] < ligne["date"] and r.get("accroche")][-12:]
    interdits = {debut_accroche(x) for x in avant}
    moment = sujets().get(ligne.get("sujet", ""), {}).get("moment", "")
    for essai in range(2):
        r = demander(f"""Tu es le meilleur auteur de hooks de vidéos courtes en France (Reels, TikTok), pour des artisans.
{lire('brand/accroches.md').split('## Atelier du', 1)[0]}
=== faits autorisés ===
{lire('brand/faits.md')}
=== les 6 dernières vidéos (modèle d'accroche différent obligatoire) ===
{historique()}
=== la vidéo ===
format : {ligne['format']} · métier : {ligne['metier']} · angle : {ligne['angle']} · accroche proposée : {ligne['accroche']}{alexy}
{('le moment à raconter : ' + moment) if moment else ''}
INTERDIT de commencer par ces débuts déjà utilisés : {', '.join(sorted(x for x in interdits if x)) or '(aucun)'}.
L'accroche fait voir le moment (un lieu, une heure, un objet, une phrase de client), pas la solution.
{retour}
Écris 10 accroches de 10 modèles différents (dont l'accroche proposée et, s'il y en a un, le hook du script d'Alexy), en français parlé,
12 mots max, sans guillemets. Pour chacune : le titre à l'écran (6 à 9 mots, `|` pour couper en 2 lignes, le mot fort entre *étoiles*),
le modèle, la note sur 100 avec la grille (sois dur : 90+ seulement si un électricien s'arrête de scroller à coup sûr).
Réponds en JSON : {{"accroches": [{{"accroche": "...", "titre_ecran": "...", "modele": "...", "note": 0, "pourquoi": "..."}}]}}""",
                     json_out=True, temperature=0.9)
        cands = sorted([c for c in r.get("accroches") or [] if debut_accroche(c.get("accroche", "")) not in interdits],
                       key=lambda c: -int(c.get("note", 0) or 0))
        finalistes = (finalistes + cands[:4])[-6:]
        if cands and (not meilleure or int(cands[0].get("note", 0) or 0) > int(meilleure.get("note", 0) or 0)):
            meilleure = cands[0]
        if meilleure and int(meilleure.get("note", 0) or 0) >= 90:
            break
        retour = "Aucune n'atteint 90 : écris 10 nouvelles accroches plus fortes (plus d'enjeu, plus de tension, une boucle ouverte)."
    meilleure = jury_accroche(ligne, finalistes) or meilleure
    if meilleure:
        print(f"  accroche ({meilleure.get('note')}/100, {meilleure.get('modele')}) : {meilleure.get('accroche')}")
        ligne["accroche"] = meilleure["accroche"]
        ligne["titre_accroche"] = meilleure.get("titre_ecran") or ""
    return meilleure


def jury_accroche(ligne, finalistes):
    """Alexy 12/12 : de meilleurs hooks. L'auteur se note lui-même (trop gentil) : un 2e regard, celui d'un artisan qui scrolle
    à 21 h, départage les meilleures accroches. On garde son choix s'il fait 90 ou plus."""
    if len(finalistes) < 2:
        return None
    liste = "\n".join(f"{i + 1}. {c.get('accroche')} | titre : {c.get('titre_ecran')}" for i, c in enumerate(finalistes))
    try:
        r = demander(f"""Tu es {ligne['metier']} à ton compte, 45 ans, il est 21 h, tu scrolles Instagram sur ton canapé après ta journée.
Tu vois défiler ces débuts de vidéos (la phrase dite + le gros titre à l'écran, SANS sous-titre) :
{liste}
Pour chacune : t'arrêtes-tu de scroller (oui/non) et pourquoi en 6 mots ? Le titre se comprend-il en 1 seconde sans le son ?
Puis choisis LA meilleure et note-la sur 100 (90+ = tu t'arrêtes à coup sûr). Tu peux raccourcir son titre (4 à 7 mots, | et *mot fort*).
Réponds en JSON : {{"choix": <numéro>, "note": 0, "titre_ecran": "...", "pourquoi": "..."}}""", json_out=True, temperature=0.4)
        c = dict(finalistes[int(r.get("choix", 0)) - 1])
    except Exception as e:
        print("  jury d'accroche indisponible :", str(e)[:120])
        return None
    if int(r.get("note", 0) or 0) < 90:
        return None
    c["note"], c["pourquoi"] = r.get("note"), "jury : " + str(r.get("pourquoi", ""))
    if r.get("titre_ecran"):
        c["titre_ecran"] = r["titre_ecran"]
    return c


def ecrire(ligne):
    atelier_accroche(ligne)
    explicatif = False  # Alexy, 26/11 : « que des vidéos 3D », le motion design 2D est retiré (même l'éducatif se fait en 3D)
    base = consignes_ecriture(ligne)
    rep, retour, meilleure = None, "", None
    fautes_restantes = None
    for tour in range(6):
        consigne = base if rep is None else (base + "\n\n=== Ta version précédente ===\n" + json.dumps(rep, ensure_ascii=False)
                                             + "\n\n=== À corriger (obligatoire) ===\n" + retour)
        rep = demander(consigne, json_out=True, temperature=0.8)
        errs = verifier(rep, explicatif, deux_d(ligne))
        if errs:
            retour = "\n".join("- " + e for e in errs)
            print(f"  tour {tour + 1} : {len(errs)} erreur(s) de forme")
            continue
        r = relire(rep, ligne)
        note, vir, acc = float(r.get("note", 0)), int(r.get("viralite", 0)), int(r.get("note_accroche", 0) or 0)
        print(f"  tour {tour + 1} : {note}/10 · viralité {vir}/100 · accroche {acc}/100")
        if acc < 90:
            vir = min(vir, 85)  # Alexy, 30/11 : un hook sous 90 ne part pas, quelle que soit la qualité du reste
        if not meilleure or vir > meilleure[1]:
            meilleure = (rep, vir, note, r)
        if note >= 8 and vir >= (80 if script_alexy(ligne) else 90):  # script d'Alexy : contenu déjà validé par lui
            fautes = verifier_faits(rep)
            if fautes:
                print(f"  faits : {len(fautes)} faute(s)")
                fautes_restantes = (rep, vir, r, fautes)
                retour = "Faits inventés ou non autorisés (à reformuler en hypothèse ou à retirer) :\n" + "\n".join("- " + f for f in fautes)
                continue
            rep["publication"]["viralite"] = {"note": vir, "pourquoi": r.get("pourquoi", "")}
            rep["_2d"] = deux_d(ligne)
            return rep
        retour = f"Note {note}/10, viralité {vir}/100, accroche {acc}/100 (il faut 8, 90 et 90 ; l'accroche d'abord). Correctifs du relecteur :\n" + "\n".join("- " + c for c in r.get("correctifs", []))
    # dernier recours : un bon script qui n'a plus que des fautes de faits -> on corrige seulement ces phrases
    if fautes_restantes:
        rep, vir, r, fautes = fautes_restantes
        rep = demander("Corrige UNIQUEMENT ces phrases dans l'objet JSON ci-dessous (script_txt, reel, publication), sans rien changer d'autre, "
                       "en suivant la reformulation proposée. Réponds par l'objet JSON complet corrigé.\n\nFautes :\n"
                       + "\n".join("- " + f for f in fautes) + "\n\nObjet :\n" + json.dumps(rep, ensure_ascii=False), json_out=True, temperature=0.1)
        if not verifier(rep, explicatif, deux_d(ligne)) and not verifier_faits(rep):
            print("  faits corrigés en dernier recours")
            rep["publication"]["viralite"] = {"note": vir, "pourquoi": r.get("pourquoi", "")}
            rep["_2d"] = deux_d(ligne)
            return rep
    return None


# ---------------------------------------------------------------- 3. fabriquer et contrôler
def modele_video(rep):
    """Le modèle validé par Alexy le 27/11 (si-jetais-electricien) imposé quoi qu'écrive Gemini : dialogue joué d'une
    seule prise, voix posée, plus vive après l'accroche, décor et artisan des vidéos modèles, sous-titres d'une ligne."""
    reel = rep["reel"]
    rep["script_txt"] = re.sub(r"^([A-ZÀ-Ý][A-ZÀ-Ý0-9_]{1,19})\s*\[[^\]]*\]\s*:", r"\1:", rep["script_txt"], flags=re.M)
    reel.update({"dialogue": True, "vitesse": 1.0, "accelere": {"apres": 4, "vitesse": 1.1}})
    reel.setdefault("voix_gemini", {"volt": "Charon", "_perso": {
        "volt": "Volt, une mascotte calme et posée, pince-sans-rire, phrases nettes et sûres",
        "artisan": "un artisan de 40 ans, naturel et détendu, un peu sceptique"}})
    th = reel.setdefault("theme", {}); th["caption"] = {"top": 200, "size": 50, "weight": 700}
    reel.setdefault("musique", {"humeur": "nuit", "volume": 0.1})
    for sh in (reel.get("shots") or {}).values():
        sh["set"] = "nuit_modele"
        for k in ("bandeau", "compteur", "progression"):
            sh.pop(k, None)
        sh["textes"] = [t for t in sh.get("textes", []) if t.get("style") not in ("impact", "tampon", "lieu")]
        for m in sh.get("cast", []):
            if m.get("who") in ("artisan", "electricien_casque", "patron"):
                m["who"] = "artisan_sobre"
    return rep


def modele_2d(rep):
    """Le modèle 2D validé par Alexy le 28/11 (2d-reponse-avis) imposé quoi qu'écrive Gemini : décors illustrés selon la
    situation, Volt seulement dans son bureau, voix posée de Volt (Charon), sous-titres pop d'une ligne, dialogue d'une prise."""
    reel = rep["reel"]
    rep["script_txt"] = re.sub(r"^([A-ZÀ-Ý][A-ZÀ-Ý0-9_]{1,19})\s*\[[^\]]*\]\s*:", r"\1:", rep["script_txt"], flags=re.M)
    reel.update({"dialogue": True, "vitesse": 1.0, "accelere": {"apres": 3, "vitesse": 1.06}})
    reel["voix"] = {"marc": "artisan", "volt": "volt", "cliente": "cliente", **{k: v for k, v in (reel.get("voix") or {}).items() if k not in ("marc", "volt", "cliente")}}
    reel["voix_gemini"] = {"volt": "Charon", "_perso": {
        "volt": "Volt, la mascotte : voix posée, chaleureuse et souriante, qui donne un bon conseil à un ami artisan",
        "artisan": "Marc, un électricien de 40 ans, naturel, un peu pris en défaut puis convaincu",
        "cliente": "une cliente de 45 ans, naturelle, pressée puis rassurée"}}
    reel["direction_dialogue"] = ("Joue ce dialogue en français de France, naturellement, comme des personnes qui se parlent vraiment : ton posé et chaleureux, "
                                  "sourire dans la voix, débit fluide et vivant, bien articulé, aucune voix de pub ni d'exagération. Ne dis rien d'autre que les répliques.")
    reel["noms"] = {"marc": "MARC", "volt": "VOLT", "cliente": "LA CLIENTE"}
    reel["theme"] = {"handover": 0.05, "caption": {"style": "pop", "top": 1060, "size": 92, "weight": 900}}
    reel.setdefault("musique", {"humeur": "positif", "volume": 0.14})
    # la couverture 2D (Alexy 28/11) : affiche pop, thème en étiquette, titre énorme sans guillemets, l'objet VS (ou l'avis) du film, Volt
    mini = reel.get("miniature") or {}
    shots = list((reel.get("shots") or {}).values())
    objet = next((("vs", sh["vs"]) for sh in shots if sh.get("vs")), None) or next((("avis", sh["avis"]) for sh in shots if sh.get("avis")), None)
    nv = {"style": "pop", "etiquette": mini.get("etiquette") or "", "titre": re.sub(r"[«»“”\"]", "", str(mini.get("titre") or "")).replace("<br/>", " | ")}
    if objet:
        nv[objet[0]] = {k: v for k, v in objet[1].items() if k in ("gauche", "droite", "nom", "etoiles", "texte", "reponse", "tampon")}
    reel["miniature"] = nv
    for sh in (reel.get("shots") or {}).values():
        sh["set"] = "sk_studio"
        who = {m.get("who") for m in sh.get("cast", [])}
        if sh.get("decor") not in ("bureau", "chantier", "cuisine", "salon_nuit"):
            sh["decor"] = "chantier" if "artisan" in who else "cuisine" if "cliente" in who else "bureau"
        if sh["decor"] != "bureau":
            sh["cast"] = [m for m in sh.get("cast", []) if m.get("who") != "volt"]
        for m in sh.get("cast", []):
            if m.get("who") in ("artisan_sobre", "electricien_casque", "patron"):
                m["who"] = "artisan"
    return rep


HUMEURS_DU_FORMAT = {"3D provocation": ["suspense", "entrainant", "motivant"], "3D scène vécue": ["chill", "lofi", "piano"],
                     "3D conseil": ["lofi", "motivant", "chill"], "3D plan": ["motivant", "entrainant", "piano"]}


def choisir_musique(slug, format_=""):
    """Alexy 12/12 : « il faut des musiques, et pas tout le temps la même ». Un vrai morceau de music/musiques.json,
    dans une humeur qui va avec le format, jamais un des 6 derniers films."""
    try:
        morceaux = json.loads((ROOT / "music" / "musiques.json").read_text(encoding="utf-8"))["morceaux"]
    except Exception:
        return {"humeur": "nuit", "volume": 0.1}
    recents = []
    for d in sorted((ROOT / "reels").glob("20*"), reverse=True):
        if d.name == slug or d.name.endswith("-2d"):
            continue
        try:
            f = (json.loads((d / "reel.json").read_text(encoding="utf-8")).get("musique") or {}).get("fichier")
        except Exception:
            continue
        if f:
            recents.append(f)
        if len(recents) >= 6:
            break
    libres = [m for m in morceaux if m["fichier"] not in recents] or morceaux
    voulues = HUMEURS_DU_FORMAT.get(format_, [])
    choix = [m for m in libres if m["humeur"] in voulues] or libres
    m = choix[sum(map(ord, slug)) % len(choix)]
    return {"fichier": m["fichier"], "humeur": m["humeur"], "volume": 0.13}


def poser(slug, rep, format_=""):
    rep = modele_2d(rep) if rep.pop("_2d", False) else modele_video(rep)
    rep["reel"]["musique"] = choisir_musique(slug, format_)
    d = ROOT / "reels" / slug
    d.mkdir(parents=True, exist_ok=True)
    (d / "script.txt").write_text(rep["script_txt"].strip() + "\n", encoding="utf-8")
    (d / "reel.json").write_text(json.dumps(rep["reel"], ensure_ascii=False, indent=2), encoding="utf-8")
    (d / "publication.json").write_text(json.dumps(rep["publication"], ensure_ascii=False, indent=1), encoding="utf-8")


def fabriquer(slug, garder_voix=False):
    cmd = [PY, "scripts/fabrique.py", slug] + (["--garder-voix"] if garder_voix else [])
    r = subprocess.run(cmd, cwd=ROOT, capture_output=True, text=True, encoding="utf-8", errors="replace")
    print(r.stdout[-2500:])
    if r.returncode != 0:
        print(r.stderr[:4000])
        raise RuntimeError(r.stderr.strip()[:700])
    pub = json.loads((PROJET / "sortie" / slug / "publication.json").read_text(encoding="utf-8"))
    return pub


def controler(slug):
    video = PROJET / "sortie" / f"{slug}.mp4"
    dur = float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(video)],
                               capture_output=True, text=True).stdout.strip() or 30)
    dossier = ROOT / "out" / f"{slug}-controle"; dossier.mkdir(parents=True, exist_ok=True)
    imgs = []
    for i, t in enumerate([dur * x for x in (0.04, 0.15, 0.28, 0.4, 0.52, 0.65, 0.78, 0.92)]):
        p = dossier / f"{i}.jpg"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", f"{t:.2f}", "-i", str(video), "-frames:v", "1", "-vf", "scale=540:-1", str(p)], check=True)
        imgs.append(p)
    imgs.append(PROJET / "sortie" / slug / "couverture.jpg")
    ctl = lire(".claude/agents/controleur.md").split("---", 2)[-1]
    consigne = f"""{ctl}
Voici 8 images d'un Reel vertical (dans l'ordre) puis sa couverture. Tu juges comme un directeur artistique exigeant :
texte coupé ou qui chevauche un autre texte, élément important hors cadre ou caché, plan vide ou cassé (écran noir, objets
absents), personnage mal cadré, couverture illisible. Les petits détails esthétiques ne comptent pas.
Normal, PAS un défaut : une image floue ou à moitié fondue (prise pendant une transition), un élément en train d'apparaître,
une phrase en gris clair dont les mots passent en noir quand ils sont dits (karaoké), une carte qui n'a pas encore toutes ses lignes.
Réponds en JSON : {{"ok": true|false, "problemes": ["image N : …"]}}"""
    return demander(consigne, json_out=True, images=imgs, temperature=0.2)


def spectateur(slug):
    """Gemini regarde la vidéo ENTIÈRE avec le son, comme un artisan qui scrolle (bilan du 01/12 : il faut des vidéos
    qu'on regarde jusqu'au bout et qu'on envoie à un collègue). Rangé dans sortie/<slug>/publication.json > spectateur ;
    reel-bilan compare ce pronostic aux vraies stats. N'arrête jamais l'usine."""
    video = PROJET / "sortie" / f"{slug}.mp4"
    petit = ROOT / "out" / f"{slug}-spectateur.mp4"
    try:
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(video), "-vf", "scale=360:-2", "-r", "15", "-c:v", "libx264",
                        "-crf", "32", "-preset", "veryfast", "-c:a", "aac", "-b:a", "48k", str(petit)], check=True)
        avis = demander(f"""Tu es électricien à ton compte, 38 ans, tu scrolles Instagram le soir. Regarde ce Reel en entier, avec le son.
Réponds honnêtement, comme un vrai spectateur pressé, pas comme un critique bienveillant.
{lire('brand/apprentissages.md')[:2000]}
Réponds en JSON : {{"reste_3s": true|false, "decroche_a": <seconde où tu scrollerais, ou null si tu regardes jusqu'au bout>,
"pourquoi": "1 phrase", "partage": <0 à 10 : envie de l'envoyer à un collègue>, "a_qui": "à qui tu l'enverrais, ou personne",
"commente": true|false, "a_corriger": ["1 à 3 corrections précises pour la PROCHAINE vidéo"]}}""",
                        json_out=True, images=[petit], temperature=0.3)
    except Exception as e:  # pas de quota, ffmpeg, réponse illisible : on publie quand même
        print(f"  spectateur indisponible : {e}")
        return None
    f = PROJET / "sortie" / slug / "publication.json"
    pub = json.loads(f.read_text(encoding="utf-8"))
    pub["spectateur"] = avis
    f.write_text(json.dumps(pub, ensure_ascii=False, indent=2), encoding="utf-8")
    print("  spectateur :", json.dumps(avis, ensure_ascii=False)[:400])
    return avis


def retoucher(slug, problemes):
    d = ROOT / "reels" / slug
    reel = json.loads((d / "reel.json").read_text(encoding="utf-8"))
    mouth = reel.pop("mouth", None)
    consigne = f"""Tu corriges le reel.json d'un Reel (sans changer le texte dit). Problèmes vus à l'image :
{chr(10).join('- ' + p for p in problemes)}
Règles et éléments disponibles :
{lire('motion/docs/catalogue.md')}
{lire('motion/docs/histoires.md').split('## Format « Explicatif »')[-1][:6000]}
Script (ne change pas) :
{(d / 'script.txt').read_text(encoding='utf-8')}
reel.json actuel :
{json.dumps(reel, ensure_ascii=False)}
Réponds en JSON : le reel.json corrigé complet."""
    neuf = demander(consigne, json_out=True, temperature=0.3)
    if mouth is not None:
        neuf["mouth"] = mouth
    (d / "reel.json").write_text(json.dumps(neuf, ensure_ascii=False, indent=2), encoding="utf-8")


# ---------------------------------------------------------------- 4. une ligne de bout en bout
def journal_ajouter(slug, ligne, statut):
    if not JOURNAL.exists():
        return
    with JOURNAL.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f)); cols = list(rows[0].keys()) if rows else []
    rows = [r for r in rows if r.get("id") != slug]
    rows.append({c: "" for c in cols} | {"id": slug, "date_prevue": ligne["date"], "format": ligne["format"], "brique": ligne["brique"],
                                         "accroche": ligne["accroche"], "statut": statut})
    with JOURNAL.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols); w.writeheader(); w.writerows(rows)


def faire(ligne, deposer=True):
    print(f"== {ligne['date']} · {ligne['format']} · {ligne['brique']} · {ligne['accroche']}")
    deja = ROOT / "reels" / (ligne.get("slug") or "_") / "publication.json"
    if ligne.get("slug") and deja.exists() and (json.loads(deja.read_text(encoding="utf-8")).get("viralite") or {}).get("note", 0) >= 90:
        slug = ligne["slug"]  # script déjà écrit et validé lors d'un passage précédent : on reprend à la fabrication
        print(f"  reprise de {slug} (script déjà validé)")
    else:
        rep = ecrire(ligne)
        if not rep:
            return "a_revoir", "", "le script n'atteint pas 8/10 et 90/100 après 4 tours"
        mot = re.sub(r"[^a-z0-9]+", "-", sans_accents(str(rep.get("mot") or "reel").lower())).strip("-")[:24] or "reel"
        slug = f"{ligne['date']}-{mot}" + ("-2d" if deux_d(ligne) else "")  # deux vidéos le même jour (3D + 2D) : jamais le même slug
        while (ROOT / "reels" / slug).exists() and slug != ligne.get("slug"):  # un nouvel essai de la même ligne réutilise son dossier
            slug += "-b"
        poser(slug, rep, ligne.get("format", ""))
        ligne["slug"] = slug
        prog_ecrire(PROG_ROWS)
    pub = fabriquer(slug)
    if any("synchro" in p for p in pub.get("controle", {}).get("problemes", [])):
        # sous-titres pas calés sur la voix (Alexy, 02/12) : une nouvelle prise de voix, souvent mieux comprise par Whisper
        print("  sous-titres pas synchro : nouvelle voix")
        pub = fabriquer(slug)
    if pub.get("statut") != "pret":
        return "a_revoir", slug, "paquet à corriger : " + "; ".join(pub.get("controle", {}).get("problemes", []))
    ctl = controler(slug)
    for retouche in range(3):
        if ctl.get("ok") and pub.get("statut") == "pret":
            break
        if time.time() - DEBUT > 4 * 3600:  # GitHub coupe à 5 h : on garde le temps de déposer ce qui est prêt
            break
        print(f"  contrôle image (retouche {retouche + 1}/3) :", ctl.get("problemes"))
        retoucher(slug, ctl.get("problemes", []) or pub.get("controle", {}).get("problemes", []))
        pub = fabriquer(slug, garder_voix=True)
        ctl = controler(slug)
    if not ctl.get("ok") or pub.get("statut") != "pret":
        return "a_revoir", slug, "images : " + "; ".join(ctl.get("problemes", []))[:600]
    spectateur(slug)
    if deposer:
        r = subprocess.run([PY, "scripts/publier.py", "programmer", slug, ligne["date"]], cwd=ROOT, capture_output=True, text=True,
                           encoding="utf-8", errors="replace")
        print(r.stdout[-800:])
        if r.returncode != 0:
            return "erreur_depot", slug, (r.stdout + r.stderr)[-600:]
    return "programme", slug, ""


def stock(rows, jour0):
    """jours d'avance dans le stock du serveur : un jour compte quand toutes ses vidéos (une, ou 3D + 2D) y sont"""
    jours = {}
    for r in rows:
        if r["date"] >= jour0.isoformat():
            jours.setdefault(r["date"], []).append(r["statut"] == "programme")
    return sum(1 for v in jours.values() if all(v))


def candidats(rows, jour0):
    """lignes à fabriquer : à faire, ou ratées avec moins de ESSAIS_MAX essais (jusqu'à 7 jours en arrière, pour rattraper)"""
    mini = (jour0 - dt.timedelta(days=7)).isoformat()
    return [r for r in rows if r["statut"] in ("a_faire", "a_revoir", "erreur", "erreur_depot")
            and int(r.get("essais") or 0) < ESSAIS_MAX and r["date"] >= mini]


def sauver(message):
    """sur GitHub : on pousse le programme après chaque vidéo (si le passage est coupé, rien n'est perdu)"""
    if not os.environ.get("GITHUB_ACTIONS"):
        return
    subprocess.run(["git", "add", "brand/programme.csv", "journal.csv", "motion/reels", "motion/public"], cwd=PROJET)
    if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=PROJET).returncode != 0:
        subprocess.run(["git", "commit", "-q", "-m", message], cwd=PROJET)
        for _ in range(3):
            subprocess.run(["git", "fetch", "-q", "origin", "main"], cwd=PROJET)
            subprocess.run(["git", "rebase", "-q", "-X", "theirs", "origin/main"], cwd=PROJET)
            prog_fusionner()  # le programme de GitHub gagne, sauf les lignes que ce passage a touchées
            subprocess.run(["git", "add", "brand/programme.csv"], cwd=PROJET)
            if subprocess.run(["git", "diff", "--cached", "--quiet"], cwd=PROJET).returncode != 0:
                subprocess.run(["git", "commit", "-q", "-m", message + " (fusion du programme)"], cwd=PROJET)
            if subprocess.run(["git", "push", "-q"], cwd=PROJET).returncode == 0:
                break


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--max", type=int, default=3); ap.add_argument("--sans-depot", action="store_true")
    ap.add_argument("--besoin", action="store_true", help="affiche seulement le nombre de vidéos à fabriquer (pour GitHub)")
    a = ap.parse_args()
    jour0 = aujourdhui()
    global PROG_ROWS, PROG_DEBUT
    rows = PROG_ROWS = prog_lire()
    PROG_DEBUT = {k: {c: r.get(c, "") for c in COLS} for k, r in cles(rows)}
    besoin = max(0, CIBLE - stock(rows, jour0))
    if a.besoin:
        print(besoin)
        if os.environ.get("GITHUB_OUTPUT"):
            with open(os.environ["GITHUB_OUTPUT"], "a") as f:
                f.write(f"n={besoin}\n")
        return
    debut = time.time()
    try:
        rows = PROG_ROWS = completer_programme(rows, jour0)
    except Epuise as e:
        print("programme non complété :", e)
    faits = 0
    while stock(rows, jour0) < CIBLE and faits < a.max and time.time() - debut < BUDGET_S:
        liste = candidats(rows, jour0)
        if not liste:
            print("plus rien à fabriquer dans le programme"); break
        ligne = liste[0]
        ligne["essais"] = str(int(ligne.get("essais") or 0) + 1)
        prog_ecrire(rows)
        try:
            statut, slug, cause = faire(ligne, deposer=not a.sans_depot)
        except Epuise as e:
            alerte("Usine à reels : quota Gemini", f"Quota gratuit épuisé, le prochain passage (dans 3 h) reprend. ({e})")
            ligne["essais"] = str(int(ligne["essais"]) - 1); prog_ecrire(rows)
            break
        except Exception as e:
            statut, slug, cause = "erreur", ligne.get("slug", ""), str(e)[:600]
        faits += 1
        ligne["statut"], ligne["slug"] = statut, slug or ligne.get("slug", "")
        prog_ecrire(rows)
        journal_ajouter(slug or ligne["date"], ligne, statut)
        if statut == "programme":
            print(f"OK {slug} déposé ({ligne['date']}) · stock {stock(rows, jour0)}/{CIBLE}")
        elif int(ligne["essais"]) >= ESSAIS_MAX:
            alerte(f"Usine à reels : {ligne['date']} abandonné après {ESSAIS_MAX} essais",
                   f"{ligne['accroche']}\n→ {cause}\nLa ligne suivante du programme prend sa place : le stock reste plein.")
        else:
            print(f"  {ligne['date']} raté ({statut}), essai {ligne['essais']}/{ESSAIS_MAX} : {cause[:300]}")
        sauver(f"usine : {ligne['date']} {statut}")
    print(f"stock : {stock(rows, jour0)}/{CIBLE}")


if __name__ == "__main__":
    main()
