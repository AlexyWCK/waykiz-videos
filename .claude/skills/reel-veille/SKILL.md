---
name: reel-veille
description: Veille sur ce qui marche en vidéo courte auprès des artisans (histoires, accroches, formats, pubs qui durent) et mise à jour de brand/veille.md. À utiliser pour : veille, qu'est-ce qui marche, trouve des idées d'histoires, analyse cette vidéo.
---

# Veille

- **Une vidéo envoyée par Alexy** : analyse-la toi-même à moindre coût : une planche de 24 images (`ffmpeg -vf "fps=24/DUREE,scale=200:-1,tile=8x3"`) + la transcription (faster-whisper `small`, CPU, depuis `.venv-ia`). Note : accroche, structure, nombre de plans, durée, cartes, chute, CTA. Ajoute ce qui est réutilisable à `brand/veille.md` et, si c'est un nouveau format, au tableau de `motion/docs/histoires.md`.
- **Veille générale (1 fois par mois)** : lance l'agent `veilleur`. Il réécrit `brand/veille.md` (40 lignes max, sources à l'appui).
- Pubs actives dans la niche : l'outil `ads_library_search` du connecteur Meta Ads, si disponible (artisan, électricien, logiciel artisan, avis Google, devis). Une pub qui tourne depuis longtemps est rentable : note son accroche.
On s'inspire des structures, jamais des textes ni des personnages des autres.
