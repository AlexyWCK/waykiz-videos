# Waykiz-Videos : la machine à courts-métrages Instagram

1 Reel par jour, 28-38 s : un **dialogue 3D Marc / Volt** au modèle validé par Alexy le 27/11 (`motion/reels/si-jetais-electricien` : voix Gemini d'une seule prise, décor de nuit, artisan sobre, hologrammes, sous-titres sur une ligne, CTA) pour attirer des artisans vers les offres Waykiz / EvoRating. Tout est gratuit : l'usine tourne chaque nuit sur GitHub Actions (Gemini écrit, GitHub fabrique, n8n envoie), sans PC ni tokens Claude. Rien n'est publié sans la validation d'Alexy.

## Le cycle
| Quand | Skill | Tokens |
|---|---|---|
| Toutes les 3 h (GitHub, sans PC ni Claude ; stock visé 4 jours) | **usine** `.github/workflows/usine.yml` → `motion/scripts/usine.py` : programme 14 jours, Gemini écrit + relit (≥ 8/10, ≥ 90) + vérifie les faits (`brand/faits.md`), voix Gemini, rendu sur processeur, contrôle des images par Gemini, dépôt dans le stock du serveur. Dépôt privé github.com/AlexyWCK/waykiz-videos | 0 |
| Chaque jour 9h00 (serveur, PC éteint OK) | n8n `WAYKIZ_Reels_Programmation` : vidéo du jour dans 🎬 Reels (Oui/Non) et 💼 LinkedIn (bouton Publier) | 0 |
| Lundi | `reel-semaine` : 7 pitchs → Alexy valide → agent `scenariste` (Sonnet) écrit 7 reels → agent `relecteur` note → `fabrique.py` (local) | moyen, une fois |
| À la demande | `court-metrage` : un seul reel de bout en bout | faible |
| Dimanche | `reel-bilan` : stats Instagram → `brand/apprentissages.md` | faible |
| 1× / mois | `reel-veille` : agent `veilleur` → `brand/veille.md` | moyen |

## Où est quoi
- `motion/` : le moteur (Remotion + Three.js). `motion/docs/catalogue.md` = tout ce qu'un plan peut utiliser ; `motion/docs/histoires.md` = comment écrire.
- `brand/scripts-alexy.md` : les scripts donnés par Alexy, tournés tels quels sauf le hook (programme : `angle` = `script:<id>`).
- `brand/accroches.md` : l'atelier d'accroche (Alexy 30/11, « le million de vues ») : 10 hooks notés, 90 minimum, titre énorme à l'écran au plan 1 ; la grille, et ce qui a marché d'après les stats.
- `motion/reels/<slug>/` : `script.txt` (répliques `NOM: texte`), `reel.json` (un plan 3D par scène, voix), `publication.json` (légende, CTA, hashtags, alt).
- `motion/src/three/` : personnages et mascotte (`kit.tsx`), décors (`sets.tsx`), plan piloté par JSON (`Shot.tsx`) ; `motion/src/ui/Cards.tsx` : cartes.
- `motion/voices/` : une voix de référence par personnage (Qwen3-TTS VoiceDesign, `scripts/voices_design.py`).
- `motion/scripts/` : `voice_qwen.py` (voix + minutage + bouches), `align.py`, `planche.py` (contrôle), `fabrique.py` (tout d'un coup), `finish.py` (son -14 LUFS).
- `sortie/<slug>/` : le paquet prêt à publier (vidéo au format Reels, couverture avec titre, légende + CTA + hashtags, `publication.json`), voir `brand/publication.md`. `journal.csv` : un reel par ligne, statut et stats. `brand/` : stratégie, veille, apprentissages.
- `pipeline/` : anciennes versions (v1 mascotte 2D, v2 décors SDXL), gardées pour mémoire ; `pipeline/decor.py` peut encore générer des images SDXL.

## Règles
- Les règles de `waykiz-base` s'appliquent : rien d'inventé (pas de faux chiffre, faux client, faux témoignage) ; on promet ce que le système fait, pas un résultat.
- Python IA (Qwen, whisper, SDXL) : `.venv-ia` ; voix Gemini (défaut, clé dans `motion/.env`, 1 film/jour avec l'offre gratuite), Kyutai et Chatterbox : `.venv-voix` (appelé tout seul par `voice_qwen.py`) ; toujours `$env:PYTHONIOENCODING='utf-8'`.
- Ne lis pas en entier les fichiers générés (`words.json`, `voice.timestamps.json`, `reel.json > mouth`) : ils sont gros.
- Remotion : licence gratuite pour les indépendants et entreprises de 3 personnes ou moins (vérifier si Waykiz grandit).
