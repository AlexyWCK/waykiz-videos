---
name: court-metrage
description: Fabrique UN Reel Instagram Waykiz en court-métrage 3D dialogué (personnages cartoon + Volt, voix locales gratuites, cartes animées, sous-titres, CTA). À utiliser pour : fais-moi un reel sur X, une vidéo, un court-métrage, refais cette vidéo.
---

# Un court-métrage, de l'idée au MP4

Tout se passe dans `motion/` (moteur Remotion + 3D). Python IA : `..\.venv-ia\Scripts\python`. Toujours `$env:PYTHONIOENCODING='utf-8'`.

1. **Pitch** (toi, court) : format (tableau de `motion/docs/histoires.md`), brique, mot-clé CTA (`brand/strategie.md`), slug en minuscules avec tirets. Montre-le à Alexy en 3 lignes : accroche, chute, CTA.
2. **Écriture** : lance l'agent `scenariste` avec le pitch. Ne lis pas `catalogue.md` ni `histoires.md` toi-même : l'agent le fait.
   Puis l'agent `relecteur` sur le slug : sous 8/10 **ou sous 90/100 de viralité**, applique ses correctifs (ou relance le scenariste avec) et relis, jusqu'à passer les deux seuils. Écris la note dans `reels/<slug>/publication.json > viralite` (`{"note": 92, "pourquoi": "une ligne"}`) : elle part dans le message Telegram.
3. **Validation du texte** : affiche la note de viralité et les répliques de `script.txt` (sans les `==`). **Rien n'est voisé avant le feu vert d'Alexy.** Corrige le script s'il le demande.
4. **Voix + minutage** :
   ```powershell
   ..\.venv-ia\Scripts\python scripts\voice_qwen.py <slug>
   ..\.venv-ia\Scripts\python scripts\align.py <slug>
   ```
   `voice_qwen` fait jusqu'à 3 prises par réplique et garde la mieux comprise ; une ligne marquée « à réécouter » = reformule la réplique
   ou ajoute la prononciation dans `scripts/prononciation.json`. Lis aussi les lignes `!` d'align.
5. **Contrôle image** : lance l'agent `controleur` avec le slug (il fait la planche, la regarde et corrige `reel.json`).
6. **Rendu** :
   ```powershell
   ..\.venv-ia\Scripts\python scripts\fabrique.py <slug> --garder-voix
   ```
   Musique douce composée (humeur dans `reel.json > musique`), mixée sous la voix, son au niveau Instagram.
   Sortie : `sortie/<slug>.mp4` + `sortie/<slug>.txt` (légende). Environ 2 min.
7. Ajoute la ligne dans `journal.csv` (statut `rendu_ok`) et envoie le MP4 à Alexy. **Il publie lui-même.**

## Si ça ne suffit pas
- Un décor, une pose ou une carte qui n'existe pas : ajoute-le dans `motion/src/three/sets.tsx`, `kit.tsx` ou `motion/src/ui/Cards.tsx`, puis documente-le dans `motion/docs/catalogue.md` (sinon l'agent ne le connaîtra pas). `npx tsc --noEmit -p .` avant de rendre.
- Une nouvelle voix de personnage : `scripts/voices_design.py` (description dans le fichier).

## Le paquet de publication (obligatoire, voir `brand/publication.md`)
`fabrique.py` finit par `scripts/publication.py <slug>` : `sortie/<slug>/` = `reel.mp4` (format Reels vérifié), `couverture.jpg` (image de cinéma + titre accrocheur), `legende.txt` (accroche, corps avec mots-clés, CTA avec le MOT, 3-5 hashtags), `publication.json` (alt, commentaire épinglé, statut).
Statut `a_corriger` : corrige `reels/<slug>/publication.json` ou `reel.json > miniature`, puis relance `..\.venv-ia\Scripts\python scripts\publication.py <slug>`.
Montre à Alexy la couverture, l'accroche et le CTA avec la vidéo. **Il valide, puis seulement on publie.**
