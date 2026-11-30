---
name: court-metrage
description: Fabrique UN Reel Instagram Waykiz au modèle validé par Alexy le 27/11 (dialogue Marc / Volt joué d'une seule prise, décor de nuit, hologrammes, sous-titres sur une ligne, CTA), à partir d'une idée ou d'un script d'Alexy. À utiliser pour : fais-moi un reel sur X, une vidéo, un court-métrage, refais cette vidéo.
---

# Un court-métrage, de l'idée au MP4

**Le modèle à reproduire** : `motion/reels/si-jetais-electricien`, validé par Alexy le 27/11. Les règles sont dans `motion/docs/histoires.md > Retours d'Alexy du 27/11`.
- Une conversation Marc / Volt, voix Gemini jouée d'une seule prise (`"dialogue": true`), en ×1,1 après 4 s.
- Décor `nuit_modele`, artisan `artisan_sobre` (écusson à éclair, testeur, ceinture porte-outils).
- Cartes en hologramme.
- Sous-titres sur une ligne, recalés sur la voix.
- Jamais de guillemets (« », "", “ ”) dans les répliques ni les sous-titres, en 2D comme en 3D (Alexy 28/11).

**Deuxième style, la 2D** : le modèle est `motion/reels/2d-reponse-avis`, validé le 28/11. Ce sont de vrais décors illustrés selon la situation, Volt seulement dans son bureau, la voix Charon et des sous-titres pop (`catalogue.md > Le style 2D v2`). Un film est soit tout en 3D, soit tout en 2D.

Si Alexy donne un script, range-le d'abord dans `brand/scripts-alexy.md` (`## script:<id>`), puis adapte-le sans le réécrire.

Tout se passe dans `motion/` (moteur Remotion + 3D). Python IA : `..\.venv-ia\Scripts\python`. Toujours `$env:PYTHONIOENCODING='utf-8'`.

1. **Pitch** (toi, court) : format (tableau de `motion/docs/histoires.md`), brique, mot-clé CTA (`brand/strategie.md`), slug en minuscules avec tirets. Montre-le à Alexy en 3 lignes : accroche, chute, CTA. **L'accroche sort de l'atelier** (`brand/accroches.md`) : 10 candidates notées, la meilleure (90 minimum), avec son titre à l'écran pour le plan 1.
2. **Écriture** : lance l'agent `scenariste` avec le pitch. Ne lis pas `catalogue.md` ni `histoires.md` toi-même : l'agent le fait.
   Puis l'agent `relecteur` sur le slug : sous 8/10 **ou sous 90/100 de viralité**, applique ses correctifs (ou relance le scenariste avec) et relis, jusqu'à passer les deux seuils. Écris la note dans `reels/<slug>/publication.json > viralite` (`{"note": 92, "pourquoi": "une ligne"}`) : elle part dans le message Telegram.
3. **Validation du texte** : affiche la note de viralité et les répliques de `script.txt` (sans les `==`). **Rien n'est voisé avant le feu vert d'Alexy.** Corrige le script s'il le demande.
4. **Voix + minutage** :
   ```powershell
   ..\.venv-ia\Scripts\python scripts\voice_qwen.py <slug>
   ..\.venv-ia\Scripts\python scripts\align.py <slug>
   ```
   En mode dialogue, `voice_qwen` joue tout le film d'une prise (1 requête Gemini) et le découpe réplique par réplique.
   Ensuite `fabrique.py` lance `recale_soustitres.py`, qui recale chaque sous-titre sur la voix entendue.
   **Réécoute toujours** la vidéo finie avec Whisper : débit d'environ 3,5 mots/s, aucun sous-titre décalé de plus de 0,2 s, aucun mot avalé.
5. **Contrôle image** : lance l'agent `controleur` avec le slug (il fait la planche, la regarde et corrige `reel.json`).
6. **Rendu** :
   ```powershell
   ..\.venv-ia\Scripts\python scripts\fabrique.py <slug> --garder-voix
   ```
   Musique douce composée (humeur dans `reel.json > musique`), mixée sous la voix, son au niveau Instagram.
   Sortie : `sortie/<slug>.mp4` + `sortie/<slug>.txt` (légende). Environ 2 min.
7. Envoie le MP4 à Alexy. Quand il dit « on est bon » :
   - ajoute `"valide_par_alexy": "AAAA-MM-JJ"` dans `publication.json` (sa validation vaut la note de viralité) ;
   - relance `publication.py <slug>` ;
   - lance `publier.py programmer <slug> <date>` (la vidéo part sur Telegram à 9h ce jour-là) ;
   - mets la ligne de `brand/programme.csv` à jour (statut `programme`, slug).

   Pour retirer une vidéo du stock, reprogramme son slug au 2099-12-31.

## Si ça ne suffit pas
- Un décor, une pose ou une carte qui n'existe pas : ajoute-le dans `motion/src/three/sets.tsx`, `kit.tsx` ou `motion/src/ui/Cards.tsx`, puis documente-le dans `motion/docs/catalogue.md` (sinon l'agent ne le connaîtra pas). `npx tsc --noEmit -p .` avant de rendre.
- Une nouvelle voix de personnage : `scripts/voices_design.py` (description dans le fichier).

## Le paquet de publication (obligatoire, voir `brand/publication.md`)
`fabrique.py` finit par `scripts/publication.py <slug>` : `sortie/<slug>/` = `reel.mp4` (format Reels vérifié), `couverture.jpg` (image de cinéma + titre accrocheur), `legende.txt` (accroche, corps avec mots-clés, CTA avec le MOT, 3-5 hashtags), `publication.json` (alt, commentaire épinglé, statut).
Statut `a_corriger` : corrige `reels/<slug>/publication.json` ou `reel.json > miniature`, puis relance `..\.venv-ia\Scripts\python scripts\publication.py <slug>`.
Montre à Alexy la couverture, l'accroche et le CTA avec la vidéo. **Il valide, puis seulement on publie.**
