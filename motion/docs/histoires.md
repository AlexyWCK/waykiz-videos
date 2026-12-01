# Écrire un court-métrage qui retient et qui vend (30 à 40 s)

Le modèle à copier : les vidéos de @theomenardi (le style qu'Alexy veut). Le film de base = **une conversation de nuit entre un artisan
et Volt**, dans UN seul décor ; mais chaque vidéo change de structure et d'accroche (voir la dernière section, « innover, être clair, varier »). L'artisan a un problème concret, Volt lui montre comment le système le règle, l'artisan finit
convaincu (chute courte). Test qui prime sur tout : **coupé à 2 secondes, un artisan comprend le problème et se dit « c'est moi »**.

## La recette visuelle de la structure « Le conseil de Volt »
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

## L'atelier d'accroche (Alexy 30/11 : « on veut le million de vues, travaille le hook, analyse constamment »)
**Avant d'écrire le reste, on passe par `brand/accroches.md`** : 10 accroches de modèles différents, notées sur 100 (arrêt du
pouce, « c'est moi », enjeu, boucle ouverte, clair en 2 s), on garde la meilleure, 90 minimum. Le hook a 3 couches qui disent
la même chose dès la 1re image : la phrase dite, **le titre énorme à l'écran** (`"accroche": {"texte": "…"}` sur le plan 1,
catalogue.md) et l'image qui montre l'enjeu (plan serré, objet du problème visible). Un script d'Alexy garde son corps, mais son
hook n'est qu'une candidate : s'il ne gagne pas, il passe en 2e ou 3e réplique. L'usine le fait seule (`atelier_accroche`), le
relecteur donne une `note_accroche` et rien ne part sous 90.
**Large puis niché** (Alexy 01/12) : le hook vise le public le plus large, puis la vidéo se resserre plan après plan jusqu'à
l'électricien et son appel. D'un jour à l'autre, on alterne un sujet large et un sujet niché (`brand/accroches.md`).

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
> **RETIRÉ le 26/11/2026** (Alexy : « catastrophique », « que des vidéos 3D »). Ne plus utiliser le set `explication`. Les sujets éducatifs se font en 3D : mêmes structures (la liste, avant / après, le calcul en direct, la question du commentaire, le pas-à-pas, le vrai / faux, POV client) jouées par les personnages et Volt dans un décor du catalogue, chiffres et étapes sur des cartes. Varier décor, musique et lumière d'une vidéo à l'autre. Section gardée pour mémoire.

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

## Retours d'Alexy du 24/11/2026 au soir : innover, être clair, varier (règles permanentes, vérifiées par l'usine)
« Faut que t'innoves niveau script, des fois c'est pas très clair ce qu'il dit, pas très fluide, le hook c'est toujours pareil. »

**1. Jamais deux fois la même vidéo.** Chaque vidéo choisit une **structure** et un **modèle d'accroche** DIFFÉRENTS de ceux des
6 dernières vidéos (l'usine donne la liste). « Le conseil de Volt » n'est qu'une structure parmi d'autres, plus le défaut.
Structures 3D (décors du catalogue : `appart_nuit`, `bureau_nuit`, `chantier`, `cuisine`, `rue`, `atelier`, `salon`) :
- **Côté client** : on vit la scène du point de vue de la cliente (`cuisine`), elle appelle, ça sonne dans le vide, elle appelle le suivant. L'artisan n'apparaît qu'à la fin.
- **Deux artisans** : deux collègues au camion (`rue`) ou à l'atelier ; l'un galère, l'autre a le système et le montre sur son téléphone. Volt n'intervient qu'au CTA.
- **Le compte à rebours** : une même journée en 3 moments (8 h, 13 h, 22 h) avec l'étiquette `lieu` comme horloge ; le problème grossit, le système le règle d'un coup.
- **La fausse bonne idée** : l'artisan explique sa méthode (« je rappelle tout le monde le soir »), Volt la démonte en une question, puis montre mieux.
- **Pris sur le fait** : en plein chantier (`chantier`), le problème arrive en direct (téléphone qui vibre, client qui attend), Volt surgit.
- **Le conseil de Volt** : la conversation de nuit (`appart_nuit`). Pas plus d'une fois sur trois vidéos 3D.
Structures éducatives (en 3D depuis le 26/11 : cartes et hologrammes dans un décor) : **la liste** (« trois erreurs qui… », un élément par plan) · **avant / après** côte à côte · **le calcul en direct** (le compteur monte) ·
**la question du commentaire** (« On m'a demandé : … ») · **le pas-à-pas** (astuce, étapes numérotées) · **le vrai / faux** (une idée reçue, verdict tamponné) · **POV client** (« Tu es le client. Tu appelles… »).

**2. L'accroche change à chaque fois.** Modèles (jamais le même que les 6 dernières, jamais deux fois de suite une accroche qui commence par le métier suivi de « : ») :
situation vécue au présent (« Il est 22 h, t'as encore trois devis à relancer. ») · question qui pique (« Combien de clients t'as rappelés trop tard ce mois-ci ? ») ·
contre-intuitif (« Ton pire concurrent, c'est ta messagerie. ») · l'erreur (« Arrête de relancer tes devis à la main. ») · l'ordre (« Copie ce message. ») ·
le POV (« POV : t'es sur l'échelle et ton téléphone vibre. ») · la phrase de client (« "Je vous rappelle." Tu sais ce que ça veut dire. ») · la confidence (« Personne te dit ça quand tu montes ta boîte. »).
Interdit en accroche : un chiffre qui n'est pas dans `brand/faits.md` ni posé comme hypothèse (pas de « payé sous 48 h », « 20 clients », « 50 avis »).

**3. Clair et fluide, comme une vraie conversation.**
- Une seule idée par réplique, dite avec des mots simples ; le spectateur comprend sans l'image.
- Les répliques **s'enchaînent** : chacune répond à la précédente ou en découle (« Sauf que… », « Du coup… », « Résultat : … », « Et c'est là que… »). Pas de suite de phrases-slogans posées les unes après les autres.
- Pas de béquille artificielle : « Disons que… » est interdit ; une hypothèse se dit naturellement (« Imagine : … », « Si t'en rates un par semaine… »).
- Interdit : les phrases qu'il faut relire pour comprendre, les mots d'un sous-titre coupés de leur sens, le jargon (« automatisation », « workflow », « process ») sans le montrer, « EvoRating » au milieu d'une phrase longue.
- Test : lis le script à voix haute d'une traite. Si une réplique sonne écrite, ou si tu ne sais plus qui parle à qui, réécris-la.

## Retours d'Alexy du 27/11/2026 (règles permanentes)
- **La 1re image = le script.** Le film s'ouvre sur le personnage qui dit la 1re réplique et sur le texte d'accroche. Rien d'autre avant : pas de cartouche « MARDI · 17H30 » (`style: lieu`) au plan 1, pas de pastille, pas d'élément qui ressemble à un bouton.
- **Le style des vidéos modèles (2e retour du 27/11, remplace ce qui suit)** : Alexy a donné 2 vidéos modèles (Claude et un patron, bureau de nuit). On fait **exactement ce style** :
  - **Une conversation**, pas un monologue : l'artisan parle à Volt par son nom (« Volt, je lance de la pub ce mois-ci. »), Volt répond court et sec (« Pas encore. »), l'artisan relance (« Pourquoi ? », « C'est tout ? », « Et la pub, alors ? »). Répliques de 1 à 12 mots, un plan par réplique, champ / contrechamp.
  - **La voix : une seule prise pour tout le film** (`"dialogue": true` dans reel.json, deux voix Gemini) : intonation constante, posée, naturelle, enchaînements serrés. **Aucune direction `[ton]` par réplique** (elles faisaient changer d'intonation d'une phrase à l'autre). Débit d'une vraie conversation, ~3,5 mots/s : ni accéléré (plus jamais `vitesse` 1.18, « ça va trop vite on comprend pas »), ni lent ; les blancs sont ramenés à ~0,2 s. **Après les 4 premières secondes, la voix passe en ×1,1** (`"accelere": {"apres": 4, "vitesse": 1.1}`, Alexy 27/11) : l'accroche est posée, la suite plus vive. Volt : voix calme et posée (Charon), jamais une voix de pub.
  - **L'image** : décor `nuit_modele` (pièce très sombre, ville la nuit sans pluie, lampe chaude sur la table, pile de dossiers), artisan `artisan_sobre` (tête à grosses facettes, petits yeux sombres, pull marine uni), Volt bleu (jamais orange). Caméra douce (`avance`, `fixe`, `recule`) : le rythme vient des coupes, pas des mouvements. Cartes en hologramme (`holo: true`) ou fenêtre sombre ; pas de barre de progression, pas de gros texte choc ni de tampon.
  - **Sous-titres parfaits** (Alexy 27/11) : **toujours sur une seule ligne**, bien mis en valeur : pastille sombre, texte blanc gras, le mot pas encore dit atténué, le `*mot clé*` en bleu clair (`"caption": {"top": 200, "size": 50, "weight": 700}`). Les temps des mots viennent de la prise complète : vérifier qu'aucun sous-titre ne reste affiché trop longtemps ni ne défile d'un coup.
  - **Jamais de guillemets** (Alexy 28/11) : ni « », ni "", ni “ ” dans les répliques de script.txt ni dans les sous-titres, en 2D comme en 3D. Une phrase citée (un SMS, une réponse à un avis) s'écrit sans guillemets, c'est l'image (téléphone, carte) qui montre que c'est un message. Le moteur les retire de toute façon des sous-titres (`Caption.tsx > sansGuillemets`).
  - **On voit son métier, sans cliché** : l'artisan électricien porte un testeur de tension dans la poche de poitrine et un petit éclair brodé (`artisan_sobre`) ; un multimètre sur la table, une caisse à outils et une bobine de câble au pied du fauteuil. Jamais de casque, de gilet fluo ni d'éclair géant.
  - **Réécouter avant d'envoyer** : transcrire la vidéo finie (whisper), vérifier le débit (mots/s), les blancs et qu'aucune phrase n'est coupée ou avalée.
- **Même un monologue est un dialogue** : si Volt déroule un plan, l'artisan l'interrompt au moins une fois dans les 5 premières secondes (l'objection du spectateur, « Sans pub ? Moi, je vis du bouche-à-oreille. ») et relance avant la chute (« Et la pub, alors ? »). La réponse arrive à la fin.
- **Structure « Le plan en N étapes »** (ex. `si-jetais-electricien`, script d'Alexy) : accroche « Si j'étais [métier] aujourd'hui… », objection de l'artisan, une étape = un plan = une preuve différente (SMS plein écran, liste, fenêtre, fiche), `progression` en haut, chute en dialogue, appel.
- **Quand Alexy donne son script**, on garde son plan et ses phrases clés ; on resserre pour l'oreille (≤ 100 mots) et on ajoute la tension. Les changements de fond (mot-clé, angle) sont un arbitrage pour lui, pas une décision prise à sa place.
