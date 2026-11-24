# Écrire un court-métrage qui retient et qui vend (30 à 40 s)

Le modèle à copier : les vidéos de @theomenardi (le style qu'Alexy veut). Un film = **une conversation de nuit entre un artisan
et Volt**, dans UN seul décor. L'artisan a un problème concret, Volt lui montre comment le système le règle, l'artisan finit
convaincu (chute courte). Test qui prime sur tout : **coupé à 2 secondes, un artisan comprend le problème et se dit « c'est moi »**.

## La recette visuelle (toujours la même)
- **Un seul décor : `appart_nuit`** (baie vitrée, ville, pluie, table ronde et lampe chaude). Patron assis au fauteuil, Volt posé sur la table.
- **Champ / contrechamp** : gros plan de l'artisan (de trois quarts, `angle` -18) ↔ gros plan de Volt ↔ plan à deux (`deux`) ; un plan `large` pour les hologrammes.
- **L'explication passe par l'écran** : une **fenêtre d'application** sombre (`fenetre`) ou une carte en **hologramme** (`"holo": true`, un faisceau cyan sort de la table), puis la **preuve en plein écran** (`sms` avec `"plein": true`).
- **Sous-titres façon film** : petits, blancs, en haut, sans fond (style `film`, par défaut). Pas de bandeau ni de compteur dans ce format.
- Coupes franches (`coupe`), pas d'effets de transition sauf `zoom` vers la preuve et `flash` vers la fin.

## La structure « Le conseil de Volt » (8-10 plans, 28-36 s)
| Plan | Qui | Rôle |
|---|---|---|
| 1 | gros plan artisan | **l'accroche = le problème chiffré, dans sa bouche** : « Trois appels manqués aujourd'hui… trois clients partis. » |
| 2 | gros plan Volt | une question courte, curieuse (« Ils ont laissé un message ? ») |
| 3 | gros plan artisan | la vérité qui fait mal (« Jamais. Ils appellent le suivant. ») |
| 4 | plan à deux | Volt prend la main (« Alors on change ça. Regarde. ») |
| 5 | large + `fenetre` ou hologramme | **ce que fait le système**, ligne par ligne sur les mots |
| 6 | preuve plein écran | ce que voit le client (SMS) |
| 7 | gros plan artisan | l'objection ou la question pratique (« Et moi, je rappelle quand ? ») |
| 8 | gros plan Volt | la réponse simple |
| 9 | plan à deux | **la chute** de l'artisan, courte et drôle (« OK. T'es embauché. ») |
| fin | carte `fin` | « Écris MOT en commentaire » (logo EvoRating) |

Autre format possible (ancien) : « Même journée » avant/après avec bandeau et compteur (`reels/meme-journee/`).

## L'accroche (la 1re seconde) : comme les meilleurs créateurs (consigne d'Alexy, 22/11/2026)
L'accroche est ce qui fait ou défait la vidéo. Elle **parle directement au spectateur** (« tu »), **face caméra**, dès la première image :
Volt en gros plan qui regarde l'objectif (`rot: 0`, caméra de face), ou l'artisan qui s'adresse à nous. Elle tient en une phrase, 12 mots max.
Les modèles qui marchent (à varier d'une vidéo à l'autre) :
- **La perte chiffrée + la condition** : « Tu perds 3 000 € par mois… si ton concurrent a plus d'avis que toi. »
- **Le « si tu es » + la promesse** : « Si t'es électricien et que tu laisses sonner sur le chantier, regarde ça. »
- **L'erreur** : « Arrête de faire ça avec tes devis. Ça te coûte des chantiers. »
- **Le contre-intuitif** : « Ton meilleur commercial, c'est ton téléphone. Pas toi. »
Ensuite, en moins de 3 s, **la tension** : l'artisan conteste ou réagit (« N'importe quoi. »), Volt répond (« Fais le calcul. ») : le spectateur reste pour voir qui a raison.
- **Un chiffre en euros = un calcul montré à l'écran**, avec des hypothèses annoncées et simples (carte `liste` « Le calcul (hypothèse) » : demandes par mois, part perdue, prix d'un chantier, total qui compte). Jamais un chiffre sorti de nulle part (règle waykiz-base « rien d'inventé »).
- À bannir : salutation, « Tu savais que… ? », présentation, faux suspense, promesse de résultat, « IA » dans l'accroche.

## L'artisan à l'écran
Un gars normal en veste de travail (look `artisan` : veste bleue, petit logo sur la poitrine, liseré orange discret). **Pas de casque jaune, pas de gilet fluo, pas de caricature** : l'artisan qui regarde doit se reconnaître (consigne d'Alexy, 22/11/2026). On reste en 3D (la 2D a été testée et refusée).

## La note de viralité (obligatoire, 90/100 minimum)
Chaque film reçoit une note de viralité sur 100 donnée par l'agent `relecteur` (grille dans `.claude/agents/relecteur.md`). **Sous 90, on réécrit** (accroche d'abord) et on relit, jusqu'à 90. La note et sa justification d'une ligne vont dans `publication.json > viralite` (`{"note": 92, "pourquoi": "..."}`) et s'affichent dans le message Telegram de validation, avec le titre, la description, la miniature et la vidéo. C'est une estimation de qualité, pas une promesse de vues.

## Écrire pour l'oreille (la voix lit tout à la lettre)
- **Du vrai français parlé, qui a un sens** : chaque réplique doit être une phrase qu'un artisan ou un client dirait vraiment, à voix haute, sans expression inventée ni traduite (« je rappelle avec tout en main » ne veut rien dire ; « je la rappelle, et je sais déjà pour sa panne » oui). Test : lis-la à voix haute ; si tu dois l'expliquer, réécris-la.
- Chaque réplique fait avancer l'histoire et reste logique avec la précédente (qui parle à qui, de quoi, pourquoi maintenant).
- 70 à 95 mots en tout, 2 lignes par plan, 8 mots max par ligne, aucune phrase au-dessus de 14 mots.
- Pas d'abréviation ni de symbole dans une réplique : « deux jours après », pas « J+2 ». Les cartes, elles, affichent « J+2 ».
- Évite les mots ambigus à l'oral (« plus ») : reformule. Ponctuation = respiration (« … » hésite, « . » coupe).
- Le mot clé de chaque plan entre `*étoiles*` : c'est lui que la caméra et les sons soulignent.

## Le rythme (consigne permanente d'Alexy)
- **Ça doit aller vite** : on ne laisse jamais le temps de swiper. Voix accélérée par défaut, mais chaque mot doit rester net : à 1.20 Volt « mâchait » ses mots (retour d'Alexy, 23/11/2026), défaut 1.14 (`vitesse` dans voice_qwen.py, `reel.json > "vitesse"` pour ajuster), silences courts entre répliques (0,1 s) et entre plans (0,2 s).
- Un film de **25 s** est très bien : mieux vaut court et vif que long et lent.
- Sous-titres lisibles : style `film` à 54 px (ne pas descendre en dessous).
- **Tout personnage qui parle bouge la bouche** sur sa voix (artisan, client, Volt) : c'est automatique ; un nouveau personnage ou une nouvelle mascotte doit avoir une bouche animée avant d'être utilisé.

## Le son (voir aussi catalogue.md > Son)
- Musique douce dès la première image, sous la voix (volume 0,14 à 0,2) ; `nuit` pour le décor de nuit, `positif` ou `calme` ailleurs.
- Les bruitages sont automatiques (palette propre : papier, clics, coche, tampon, sonnerie douce). Jamais de glitch ni de souffle électrique, jamais deux sons à la fois.

## Les règles Waykiz
- Rien d'inventé présenté comme vrai : l'histoire est une fiction évidente (prénoms simples), mais ce que fait le système doit être exact (SMS à chaque appel manqué, relances J+2/J+7/J+15, demande d'avis après chantier…).
- On promet ce que le système fait, jamais un résultat (« +10 clients »). Un chiffre de marché = une source.
- L'humour vise la situation, jamais l'artisan.

## Avant de rendre : la relecture (agent `relecteur`)
Note sur 10 (accroche 25, clarté 25, rétention 20, appel 15, ton 15). Moins de 8 = on réécrit avant de fabriquer.

## Exemple de référence
`motion/reels/trois-appels/` (format « Le conseil de Volt ») : à copier pour la structure, les places, les cadres et les cartes, pas pour le texte.

## La couverture (consigne d'Alexy, 23/11/2026)
Quand l'accroche contient un chiffre, la couverture doit **le montrer en énorme** et donner envie de cliquer : style `choc` de `reel.json > miniature`
(`"style": "choc"`, `pastille` = le métier, `haut` = « TU PERDS », `chiffre` = « 3 000 € » en rouge, `unite` = « PAR MOIS », `sous` = la condition, `note` = « le calcul est dans la vidéo »),
le personnage qui regarde l'objectif au-dessus (`plan` de l'accroche, `cam` gros plan face, `decalage` -250). Exemple : `reels/avis-concurrent/reel.json`.
Sans chiffre : l'ancien style (image de cinéma + `titre` court de 2 lignes), jamais un titre qui cache un visage.

## Zéro grésillement (consigne d'Alexy, 23/11/2026)
Sur avis-concurrent, « toutes les 7 secondes dès qu'on passe au motion design il y a un grésillement » : c'étaient les bruitages à base de bruit (papier quand une carte arrive, clic sec, frappe au clavier). Ils sont retirés (`src/Sfx.tsx > OV`) : seulement des sons tonals et doux (whoosh, pop, notes). Tout nouveau son passe `python scripts/sfx_controle.py` (« NON » = interdit d'usage).

## Format « Explicatif » (motion design clair, référence d'Alexy du 23/11/2026)
Pour la pédagogie, les astuces et les analyses (en alternance avec les films 3D d'identification). Pas de personnage : **Volt en voix off**, une phrase par plan.
- Décor : `"set": "explication"` sur chaque plan, `theme.caption.style: "aucun"` (la phrase s'écrit en haut, mot par mot, mot clé `*mot*` en couleur ou en pastille noire : `accent` = `rouge` | `bleu` | `vert` | `pastille`).
- Fond clair : un dégradé propre, différent à chaque plan, rien de dessiné (retour d'Alexy, 23/11 : le soleil, les maisons et les poteaux « c'est bizarre, toujours le même, pas d'utilité »). Pour donner du contexte, `fond_photo` : la photo du sujet du plan (`photos`), très floue derrière un voile clair. Pas sur tous les plans, et jamais sur un plan déjà chargé.
- Phrases dites : naturelles, comme à l'oral (« Une sur trois file chez le mieux noté », pas « un tiers part chez »). Les sous-titres arrivent d'un bloc et ne bougent plus jamais : seul la couleur du mot dit change.
- Au centre, 1 à 3 éléments par plan qui arrivent sur leur mot (`quand`) avec un rebond : `telephone` (écrans `google` avec `fiches`, `sms` avec `messages`, `avis` avec `etoiles_quand`), `compteur` (valeur qui défile, `grand` pour le chiffre choc), `carte` (titre + valeur), `icone` (emoji dans une bulle colorée), `bulle` (pastille de texte), `texte`, `emojis` (qui s'envolent), `logo`. Positions en px (x, y) dans l'écran 1080 x 1920, la phrase occupe le haut (y < 450).
- Rythme : un nouvel élément environ chaque seconde, 9-10 plans pour 25-30 s, une phrase courte par plan.
- Fin : plan `"set": "explication"` avec `"card": {"type": "fin", ...}`.
- Exemple : `reels/avis-explique/`. Code : `src/explainer/Explainer.tsx`.
Couverture du format explicatif : style `choc_clair` (fond clair du décor, une vraie photo inclinée, le chiffre en énorme rouge), jamais le style sombre `choc`.

## Retours d'Alexy du 24/11/2026 (règles permanentes, vérifiées par l'usine)
- **Zéro son aux changements de plan** : plus de whoosh de transition (supprimés dans `src/Sfx.tsx`). Le vrai grésillement venait
  de la voix : Gemini renvoie un WAV complet (en-tête + métadonnées) qui était écrit comme du son ; `tts_gemini.py` ne garde plus
  que le bloc « data », et `voice_qwen.py` coupe l'avant-voix sur l'énergie (plus de clic avant chaque réplique).
- **Sous-titres sur UNE seule ligne** : 2 à 4 mots (22 caractères max), coupés par `align.py`, qui s'enchaînent avec un rebond.
  N'écris pas de mise en forme qui suppose plusieurs lignes à l'écran.
- **Couleurs du site evorating.com** dans le format explicatif : fonds blancs / gris très clair / bleu très pâle, encre #09090B,
  bleu EvoRating #0066FF pour les mots clés ; rouge #EF4444 seulement pour une perte, vert pour ce qui réussit. Accent par défaut : `bleu`.
- **Jamais un plan vide** : dans le format explicatif, au moins 2 éléments par plan, dont un visible dès le début du plan
  (sans `quand`, ou sur un de ses 2 premiers mots). Une photo de la banque est le moyen le plus simple de remplir un plan.
