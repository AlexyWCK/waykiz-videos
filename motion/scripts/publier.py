"""Publication Instagram d'un reel, APRÈS validation d'Alexy (voir brand/publication.md).

Ce script ne publie rien lui-même : il prépare la demande. C'est le « Oui » d'Alexy sur Telegram
qui déclenche la publication, faite par evorating.com (workflow n8n WAYKIZ_Reels_Publication_Instagram).

  python scripts/publier.py envoyer <slug> [--sans-envoi-fichiers]
      1. vérifie sortie/<slug>/publication.json (statut "pret")
      2. copie reel.mp4 et couverture.jpg sur le serveur d'evorating.com (scp, REELS_SCP_CIBLE)
      3. vérifie que les deux adresses répondent (REELS_URL_BASE/<slug>/...)
      4. prévient n8n : brouillon dans evorating, puis vidéo sur Telegram avec Oui / Non
      5. journal.csv : statut "a_valider"
  python scripts/publier.py programmer <slug> <AAAA-MM-JJ> [--sans-envoi-fichiers]
      comme envoyer, mais la vidéo est rangée dans le stock du serveur (n8n WAYKIZ_Reels_Programmation) :
      le serveur l'envoie lui-même ce jour-là à 11h30 sur Telegram (🎬 Reels avec Oui/Non, 💼 LinkedIn avec
      « Publier sur LinkedIn »), même PC éteint. Texte LinkedIn : publication.json > "linkedin".
  python scripts/publier.py synchro
      lit l'état des reels dans n8n et met journal.csv à jour (publie + date, refuse, erreur...)

Réglages dans motion/.env (exclu de git) :
  REELS_SCP_CIBLE=utilisateur@serveur:/chemin/public/reels    (dossier servi en https)
  REELS_SSH_CLE=~/.ssh/<clé>   REELS_SSH_PORT=22             (facultatifs)
  REELS_URL_BASE=https://evorating.com/reels
  N8N_REELS_DEMANDE_URL=<adresse du webhook « Reel à valider » (secrète)>
  N8N_REELS_ETAT_URL=<adresse du webhook « État des reels » (secrète)>
  N8N_REELS_PROGRAMME_URL=<adresse du webhook « Reel programmé » (secrète)>
"""
import csv
import json
import re
import subprocess
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent          # motion/
PROJET = ROOT.parent
SORTIE = PROJET / "sortie"
JOURNAL = PROJET / "journal.csv"


def reglages():
    env = {}
    f = ROOT / ".env"
    if f.exists():
        for ligne in f.read_text(encoding="utf-8").splitlines():
            if "=" in ligne and not ligne.lstrip().startswith("#"):
                k, v = ligne.split("=", 1)
                env[k.strip()] = v.strip()
    manque = [k for k in ("REELS_URL_BASE", "N8N_REELS_DEMANDE_URL", "N8N_REELS_ETAT_URL") if not env.get(k)]
    if manque:
        sys.exit(f"Réglages manquants dans motion/.env : {', '.join(manque)} (voir brand/publication.md)")
    return env


def appel(url, data=None):
    req = urllib.request.Request(url, data=data, method="POST" if data else "GET")
    if data:
        req.add_header("Content-Type", "application/json; charset=utf-8")
    with urllib.request.urlopen(req, timeout=30) as r:
        return r.read().decode("utf-8")


def repond(url):
    try:
        req = urllib.request.Request(url, method="HEAD")
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status == 200
    except Exception:
        return False


def journal_maj(slug, **champs):
    if not JOURNAL.exists():
        return
    with JOURNAL.open(encoding="utf-8-sig", newline="") as f:
        lignes = list(csv.DictReader(f))
        cols = list(lignes[0].keys()) if lignes else []
    trouve = False
    for l in lignes:
        if l.get("id") == slug:
            l.update({k: v for k, v in champs.items() if k in cols})
            trouve = True
    if not trouve:
        print(f"  (pas de ligne « {slug} » dans journal.csv, rien changé)")
        return
    with JOURNAL.open("w", encoding="utf-8", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols)
        w.writeheader()
        w.writerows(lignes)


def preparer(slug, sans_fichiers=False):
    """vérifie le paquet, copie la vidéo et la couverture sur le serveur, renvoie (env, pub, demande)"""
    env = reglages()
    dossier = SORTIE / slug
    pub = json.loads((dossier / "publication.json").read_text(encoding="utf-8"))
    if pub.get("statut") != "pret":
        sys.exit(f"{slug} : statut « {pub.get('statut')} », pas « pret ». Corrige le paquet d'abord.")
    for nom in (pub.get("video", "reel.mp4"), pub.get("couverture", "couverture.jpg")):
        if not (dossier / nom).exists():
            sys.exit(f"{slug} : {nom} manquant dans {dossier}")

    base = env["REELS_URL_BASE"].rstrip("/") + f"/{slug}"
    video_url = f"{base}/{pub.get('video', 'reel.mp4')}"
    cover_url = f"{base}/{pub.get('couverture', 'couverture.jpg')}"

    if not sans_fichiers:
        cible = env.get("REELS_SCP_CIBLE")
        if not cible:
            sys.exit("REELS_SCP_CIBLE manquant dans motion/.env (ou copie les fichiers à la main et relance avec --sans-envoi-fichiers)")
        hote, chemin = cible.split(":", 1)
        opts = []
        if env.get("REELS_SSH_CLE"):
            opts += ["-i", str(Path(env["REELS_SSH_CLE"]).expanduser())]
        if env.get("REELS_SSH_PORT"):
            opts_ssh, opts_scp = opts + ["-p", env["REELS_SSH_PORT"]], opts + ["-P", env["REELS_SSH_PORT"]]
        else:
            opts_ssh = opts_scp = opts
        subprocess.run(["ssh", *opts_ssh, hote, f"mkdir -p '{chemin.rstrip('/')}/{slug}'"], check=True)
        subprocess.run(["scp", *opts_scp, str(dossier / pub.get("video", "reel.mp4")), str(dossier / pub.get("couverture", "couverture.jpg")),
                        f"{cible.rstrip('/')}/{slug}/"], check=True)

    for u in (video_url, cover_url):
        if not repond(u):
            sys.exit(f"Adresse injoignable : {u} (Instagram doit pouvoir la télécharger)")

    demande = {
        "slug": slug,
        "legende": pub["legende"],
        "commentaire_epingle": pub.get("commentaire_epingle", ""),
        "titre": re.sub(r",\s*", ", ", pub.get("titre_couverture", "")),
        "duree_s": pub.get("duree_s", 0),
        "viralite": (pub.get("viralite") or {}).get("note", 0),
        "viralite_pourquoi": (pub.get("viralite") or {}).get("pourquoi", ""),
    }
    return env, pub, demande


def envoyer(slug, sans_fichiers=False):
    env, pub, demande = preparer(slug, sans_fichiers)
    print(appel(env["N8N_REELS_DEMANDE_URL"], json.dumps(demande, ensure_ascii=False).encode("utf-8")))
    journal_maj(slug, statut="a_valider")
    print(f"{slug} : vidéo envoyée sur Telegram. Rien n'est publié tant qu'Alexy n'a pas répondu Oui.")


def programmer(slug, date, sans_fichiers=False):
    if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", date):
        sys.exit("Date attendue : AAAA-MM-JJ")
    env, pub, demande = preparer(slug, sans_fichiers)
    url = env.get("N8N_REELS_PROGRAMME_URL")
    if not url:
        sys.exit("N8N_REELS_PROGRAMME_URL manquant dans motion/.env")
    linkedin = pub.get("linkedin", "")
    if isinstance(linkedin, dict):
        linkedin = linkedin.get("texte", "")
    corps = {"slug": slug, "date_envoi": date, "demande": demande, "linkedin": linkedin}
    print(appel(url, json.dumps(corps, ensure_ascii=False).encode("utf-8")))
    journal_maj(slug, statut="programme", date_prevue=date)
    print(f"{slug} : rangé dans le stock du serveur, part sur Telegram le {date} à 11h30"
          + ("" if linkedin else " (pas de texte LinkedIn : seulement Instagram)") + ".")


def synchro():
    env = reglages()
    etats = json.loads(appel(env["N8N_REELS_ETAT_URL"]) or "[]")
    for e in etats:
        champs = {"statut": e.get("statut", "")}
        if e.get("statut") == "publie" and e.get("date_publiee"):
            champs["date_publiee"] = e["date_publiee"][:10]
        journal_maj(e["slug"], **champs)
        print(f"{e['slug']:<30} {e.get('statut', ''):<10} {e.get('permalink') or e.get('erreur') or ''}")


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "envoyer":
        envoyer(sys.argv[2], "--sans-envoi-fichiers" in sys.argv)
    elif len(sys.argv) >= 4 and sys.argv[1] == "programmer":
        programmer(sys.argv[2], sys.argv[3], "--sans-envoi-fichiers" in sys.argv)
    elif len(sys.argv) == 2 and sys.argv[1] == "synchro":
        synchro()
    else:
        print(__doc__)
