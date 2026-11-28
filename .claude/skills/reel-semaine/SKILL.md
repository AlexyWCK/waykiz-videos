---
name: reel-semaine
description: Prépare et fabrique les 7 Reels Instagram de la semaine pour Waykiz (courts-métrages 3D dialogués), en dépensant peu de tokens. À utiliser pour : les vidéos de la semaine, lance la semaine, prépare les Reels, nouveau lot.
---

# Les 7 courts-métrages de la semaine

1. **Contexte minimal** : les 30 dernières lignes de `journal.csv`, `brand/apprentissages.md` et `brand/veille.md` s'ils existent. Rien d'autre.
2. **La grille** : `brand/strategie-contenu.md`. Chaque semaine compte 4 vidéos 3D (modèle `si-jetais-electricien`) et 3 vidéos 2D (modèle `2d-reponse-avis`), sans jamais deux jours de suite dans le même style. `format` commence par `3D` ou `2D`. Les scripts écrits pour la grille vont dans `brand/scripts-programme.md` (à valider par Alexy).
   **Les scripts d'Alexy d'abord** : ceux de `brand/scripts-alexy.md` qui ne sont pas encore au programme passent en premier. Une ligne de `brand/programme.csv` avec `angle` = `script:<id>`, format « 3D dialogue (script d'Alexy) ». Le modèle est toujours celui de `si-jetais-electricien` (voir l'agent `scenariste`).
   **7 pitchs** (pour les jours restants) : suis la grille de `brand/strategie-contenu.md` (lundi calcul, mardi 3D, mercredi astuce, jeudi mythe, vendredi 3D, samedi démo, dimanche analyse ; tout se joue au modèle dialogue du 27/11) et ses rotations (briques, métiers, angles, modèles d'accroche, saison). Pas un problème déjà traité il y a moins de 2 semaines avec le même angle (regarde `brand/programme.csv` et `journal.csv`). Écris les 7 lignes dans `brand/programme.csv` (statut `a_faire`) : date, jour, format, brique, mot, métier, angle, accroche.
3. **Validation** : tableau court à Alexy, il change ce qu'il veut.
4. **Écriture** : un seul appel à l'agent `scenariste` avec les 7 pitchs, puis un seul appel à l'agent `relecteur` avec les 7 slugs ; applique les correctifs des scripts sous 8/10.
5. **Validation des textes** : pour chaque reel, les répliques à la suite (sans balisage). Feu vert d'Alexy avant toute voix.
6. **Fabrication** (en arrière-plan, ~3 min par reel, zéro token) :
   ```powershell
   cd motion; $env:PYTHONIOENCODING='utf-8'; ..\.venv-ia\Scripts\python scripts\fabrique.py <slug1> <slug2> ...
   ```
7. **Contrôle** : agent `controleur` sur chaque slug si un plan semble raté (ou d'office sur le premier de la semaine) ; refabrique avec `--garder-voix` ce qu'il a corrigé.
8. `journal.csv` : une ligne par reel, statut `rendu_ok`. Préviens Alexy sur Telegram (workflow n8n `WAYKIZ_Notif_Telegram`, id `5fqJqGk0rkmTvtDJ`) : nombre de reels prêts dans `sortie/`. Il publie lui-même, un par jour, avec une musique tendance ajoutée dans Instagram.

## Le paquet de publication (obligatoire, voir `brand/publication.md`)
`fabrique.py` finit par `scripts/publication.py <slug>` : `sortie/<slug>/` = `reel.mp4` (format Reels vérifié), `couverture.jpg` (image de cinéma + titre accrocheur), `legende.txt` (accroche, corps avec mots-clés, CTA avec le MOT, 3-5 hashtags), `publication.json` (alt, commentaire épinglé, statut).
Statut `a_corriger` : corrige `reels/<slug>/publication.json` ou `reel.json > miniature`, puis relance `..\.venv-ia\Scripts\python scripts\publication.py <slug>`.
Montre à Alexy la couverture, l'accroche et le CTA avec la vidéo. **Il valide, puis seulement on publie.**

## Publication après validation (voir `brand/publication.md > 5`)
Une fois les prérequis en place (adresses internes dans evorating.com, dossier `reels/` sur le serveur, workflow n8n `WAYKIZ_Reels_Publication_Instagram` activé **par Alexy**). Un reel par jour, le jour prévu :
```powershell
cd motion; $env:PYTHONIOENCODING='utf-8'; ..\.venv-ia\Scripts\python scripts\publier.py envoyer <slug>
```
Le script copie la vidéo sur le serveur d'evorating.com, qui la met en brouillon, puis Alexy reçoit la vidéo sur Telegram avec **Oui / Non**. Sur Oui, evorating.com publie. **Tu ne cliques jamais à la place d'Alexy et tu n'appelles jamais l'API Instagram ni les adresses `/publier` toi-même.** Pour une musique tendance, il répond Non et publie à la main. Le dimanche (ou après sa confirmation « Reel publié »), `publier.py synchro` met `journal.csv` à jour (`publie` + date) avant `reel-bilan`.
