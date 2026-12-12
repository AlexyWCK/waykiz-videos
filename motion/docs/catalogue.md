# Catalogue : tout ce qu'un plan peut utiliser (reel.json > shots)

Un reel = `reels/<slug>/script.txt` (les répliques) + `reels/<slug>/reel.json` (un plan 3D par scène). Aucun code à écrire.

## script.txt
```
== s1                         <- une scène = un plan (une coupe). 1 à 2 répliques par plan.
MARC: Vingt-deux heures.      <- "NOM: texte" (nom en MAJUSCULES) = qui parle (sa voix, sa bouche bouge)
Et j'ai encore *douze* devis. <- une ligne = un sous-titre (2 à 8 mots). *mot* = mot clé jaune (un par ligne max)
```
- Les chiffres s'écrivent en lettres dans le texte dit (« vingt-deux heures », « J plus sept »).
- Une phrase finit par un point : la coupe tombe dans le silence qui suit.

## reel.json
```json
{ "voix": { "marc": "artisan", "volt": "volt" },          // nom du script -> voix (voices/*.wav)
  "theme": { "handover": 0.05 },
  "shots": { "s1": { "set": "...", "cast": [...], "cam": {...}, "card": {...}, "flou": 0.6 } } }
```

### Voix disponibles (voices/)
`volt` (la mascotte, vive et espiègle) · `artisan` (homme 45 ans, grave, populaire) · `cliente` (femme 50 ans) · `client` (homme 65 ans) · `concurrent` (homme 35 ans, commercial) · `narrateur`. Nouvelle voix : `scripts/voices_design.py`.

### Décors (`set`)
| set | lieu | places utiles (x, z) |
|---|---|---|
| `bureau_nuit` | bureau le soir, baie vitrée sur la ville, neige, portable, pile de devis | assis derrière le bureau : (0, -1.15) ; Volt au-dessus du bureau : (0.7, -0.5) |
| `chantier` | pièce en rénovation, tableau électrique ouvert, échelle, câbles | devant le tableau : (1.2, -2.2) rot 180 = de dos ; face caméra : (0.3, -1.6) |
| `cuisine` | cuisine de cliente, fenêtre, plan de travail, table | (-0.3, -1.2) ; à table : (1.2, 0.3) |
| `rue` | rue de village, maisons, le camion de l'artisan | à côté du camion : (0.2, -0.6) ; (-1.5, 0) |
| `atelier` | atelier, outils au mur, établi, bobines de câble | (0, -1.6) |
| `salon` | salon le soir, canapé, lampe | assis : (0, -2.1) pose `assis` |

### Personnages (`cast[].who`)
Style des références : grosse tête ronde à facettes, mèches en pointes, grands yeux. `artisan` (l'électricien : casque jaune, gilet orange, barbe) · `concurrent` (casque blanc) · `cliente` · `client` · `patron` · `volt` (la mascotte : bloc bleu EvoRating à petites pattes, yeux rectangulaires, bouche qui s'ouvre au rythme de sa voix (automatique), petite étoile ; se pose, `y` = hauteur, 0.74 = sur la table).
Champs : `id` (= le nom dans le script, en minuscules), `who`, `x`, `z`, `rot` (degrés, 0 = face caméra),
`pose`, `mood`, `regarde` (id), `actions: [{ "quand": "mot", "pose": "...", "mood": "..." }]` (change sur un mot dit dans le plan).

- **Poses** : `debout` · `assis` · `tape_clavier` · `telephone` · `pointe` · `bras_croises` · `tete_mains` · `bras_leves` · `explique` · `pouce`
- **Humeurs** : `neutre` · `content` · `triste` · `surpris` · `fache`

### Jeu d'acteur (dans `cast[]`)
- `entre`: `gauche` | `droite` | `fond` : arrive en marchant au début du plan.
- `va`: `{ "x": 1.2, "z": -0.8, "quand": "mot", "duree": 1.2 }` : marche jusque-là à partir d'un mot.
- `actions[]` : `{ "quand": "mot", "pose", "mood", "regarde": "id", "reaction", "emote" }`
  - `reaction` : `sursaut` · `hoche` (oui) · `non` · `soupir` · `rit` · `tremble`
  - `emote` : une icône dans une bulle à côté de la tête, 1,5 s (📞 ⚡ 💬 ✅ ⏪ 😎 ❓ ❗ 💤 💶 ⭐)
- L'humeur change aussi la posture (triste = dos voûté, tête basse ; surpris = recule ; fâché = penché en avant) et la bouche.
Règle : **chaque réplique a au moins une action** (réaction, emote, pose ou humeur qui change sur un mot).

### Accessoires (`objets`)
`{ "type": "telephone", "x", "y", "z", "sonne": ["mot début", "mot fin"] }` (vibre, s'allume, sonne) ·
`{ "type": "lumiere", "x", "y", "z", "couleur", "quand" }`.
Sol à y = 0 ; sur la caisse à outils du chantier y ≈ 0.32 ; sur le bureau y ≈ 0.8.

### Textes à l'écran (`textes`)
`{ "texte": "MARDI · 18H04", "style": "lieu" }` (cartouche lieu/heure, façon film ; **jamais dans le plan 1** : Alexy l'a pris pour un bouton parasite, la 1re image = le personnage qui parle + le texte d'accroche, 27/11) ·
`{ "texte": "LE *CONCURRENT*", "style": "etiquette", "quand": "mot" }` ·
`{ "texte": "CHANTIER PERDU", "style": "tampon", "quand": "mot", "y": 1200 }` (claque + secousse) ·
`{ "texte": "22H", "style": "impact", "quand": "mot" }` (mot choc au centre). `*mot*` = en bleu.

### Transitions (`transition`, à l'entrée du plan)
`coupe` (défaut) · `fouet` (filé rapide : changement de lieu) · `zoom` · `flash` (coup dur, révélation) · `noir` · `rembobine` (effet VHS « ◀◀ ON REMBOBINE » : la même scène rejouée).
Les bruitages se posent tout seuls (transitions, cartes, téléphone, tampons, emotes).

### Caméra (`cam`)
`on` : un id ou une liste d'ids (cadrés ensemble) · `cadre` : `gros_plan` | `plan_taille` | `deux` | `large` | `plongee` ·
`angle` : degrés en plus de l'axe du regard (0 = on voit le visage, ±20 = trois quarts) ·
`move` : `avance` | `recule` | `gauche` | `droite` | `orbite` (tourne autour) | `monte` | `descend` | `fixe` (jamais vraiment fixe : caméra à l'épaule) ·
`punch` : un mot du plan sur lequel la caméra pousse d'un coup vers le visage (la chute, le mot fort) · `hauteur` : décalage en mètres.
Règles : jamais deux plans de suite avec le même `move` ; champ / contrechamp ; un `gros_plan` + `punch` sur la chute.

### Musique (`musique`)
`{"humeur": "nuit" | "calme" | "positif" | "tension", "volume": 0.22}` : musique douce composée par le code (aucun droit), qui baisse quand on parle.
**Depuis le 12/12 (Alexy : « il faut des musiques, et pas tout le temps la même »), l'usine pose un VRAI morceau** de
`music/musiques.json` (Pixabay, sans badge Content ID ; humeurs lofi, chill, piano, motivant, entrainant, suspense) :
humeur selon le format, jamais un des 6 derniers films (`usine.py > choisir_musique`), volume égalisé, boucle si trop court.
Les MP3 ne sont pas dans le dépôt public : `musique.py` les télécharge depuis leur `url` la 1re fois.
Ajouter un morceau : l'ajouter à `musiques.json` (`fichier`, `humeur`, `url`, `page`).

### Prononciation
`scripts/prononciation.json` (pour tous) et `reel.json > "prononciation"` (pour un reel) : ce que la voix doit DIRE à la place d'un mot écrit
(`"J+2": "deux jours après"`, `"SMS": "esse-emme-esse"`). Les sous-titres gardent l'écriture.

### Cartes (`card`) : l'écran passe en sombre (`flou` 0 à 1) et une carte en verre apparaît
| type | champs | usage |
|---|---|---|
| `liste` | titre, sous, lignes[{gauche, texte, ok, quand}], compteur{label, de, a, quand} | relances, commandes, appels manqués |
| `chiffre` | titre, sous, valeur, suffixe, label, anneau (0-1), note, quand | un chiffre qui compte jusqu'à son mot |
| `sms` | titre, messages[{sens: recu/envoye/systeme, texte, quand}] ; `"plein": true` + `contact`, `sous` = téléphone en plein écran, gros texte (**la preuve, toujours en plein**) | la vraie conversation qui arrive |
| `appel` | nom, statut, manque (texte), quand | appel entrant, puis manqué sur son mot |
| `avis` | nom, etoiles_de, etoiles_a, avis_de, avis_a, note, quand | fiche Google qui monte |
| `badges` | titre, sous, items[{texte, sous, couleur, quand}], note | les briques, le mot à commenter (CTA) |
| `devis` | titre, client, montant, statut, couleur, quand | le tampon SIGNÉ / RELANCÉ |
| `annonce` | etiquette, titre, points[{texte, quand}] | une fiche, une liste de points |
| `fin` | mot, quand, promesse | **le plan CTA, plein écran** : logo dans un halo, « EvoRating » lettre par lettre, le mot qui se tape, un curseur clique Envoyer puis « + Suivre » → « ✓ Abonné ». Mettre `"flou": 1, "cast": []`. |

### Miniature (`miniature`, à la racine de reel.json) : une IMAGE DE CINÉMA, comme la grille des références
Pas de logo ni d'affiche. Un plan large et composé du décor qui donne envie : les deux personnages, la lampe chaude, la ville la nuit.
`{ "plan": "s4", "moment": 0.15, "cam": { "on": ["marc","volt"], "cadre": "deux", "angle": -6, "move": "fixe", "visee": 0.15 }, "texte": "Trois appels manqués aujourd'hui…" }`
- `cam` : un cadrage propre à la miniature (le film n'est pas touché) ; `move: "fixe"`. Les deux personnages entiers ou presque, visages lisibles.
- `titre` (obligatoire) : le titre accrocheur, 2 lignes max (`<br/>` pour couper), `*mot*` en bleu clair : le problème, concret et chiffré (« 3 appels manqués,<br/>*3 clients perdus* »).
- `texte` (facultatif) : une réplique du film, en petit sous le titre.
- La carte du plan est cachée (`"carte": true` pour la garder). Ancien style affiche : `"style": "titre"`.
→ `sortie/<slug>-miniature.jpg`. Tout l'important dans la zone 1080 x 1350 du centre (grille du profil).

### Couleurs (DA evorating.com)
Bleu `#0066FF`, bleu clair `#6EA8FF`, encre `#0B0D12`, sombre `#08080C`, police Poppins. Volt est bleu EvoRating avec l'étoile du logo.
`quand` = un mot dit dans ce plan : l'élément apparaît (ou le compteur atterrit) pile sur ce mot.

## Vérifier puis rendre
```
..\.venv-ia\Scripts\python scripts\voice_qwen.py <slug>
..\.venv\Scripts\python scripts\align.py <slug>
node render.mjs <slug> --still 0.5,4,9        # regarder les images
node render.mjs <slug>
..\.venv\Scripts\python scripts\finish.py out\<slug>.mp4
```

### Titre d'accroche (obligatoire au plan 1, 3D et 2D ; Alexy 30/11 et 12/12)
`"accroche": { "texte": "Plus personne | *ne t'appelle* ?" }` dans le plan s1 : un énorme texte blanc contour noir,
le `*mot fort*` en jaune, `|` = retour à la ligne, là dès la 1re image (petit coup de zoom), effacé à la fin du plan.
**Pendant ce plan, le titre est SEUL à l'écran** : pas de sous-titre (Alexy 12/12 : les deux ensemble « font un truc bizarre »).
Donc : le titre doit se comprendre sans le son ; **4 à 7 mots**, lignes de 13 signes max (le moteur recoupe, mais un titre
court est énorme) ; le plan s1 = UNE réplique courte (la phrase d'accroche, 12 mots max, 3 s max) puis on coupe.
En 2D, pas d'écran VS au plan 1. Code : `src/ui/Accroche.tsx`. Grille et modèles : `brand/accroches.md`.

### Ambiances (décor nuit_modele ; Alexy 12/12 : « améliorer le fond, quelques changements d'ambiance proprement »)
Sans rien préciser, le film suit son histoire : **nuit** (1er tiers, le problème), **heure_bleue** (le milieu, on comprend),
**aube** (la fin, la solution et le CTA) : ciel en dégradé, ville, contre-jour et halo changent avec.
Un plan peut forcer la sienne : `"ambiance": "nuit" | "heure_bleue" | "aube" | "neon" | "lampe"` (lampe = intime, gros plan
sur un aveu ; neon = la révélation, le chiffre qui choque). 3 ambiances max par film, on change à un tournant de l'histoire,
jamais à chaque plan. Code : `src/three/sets.tsx > AMBIANCES`.

### Bandeau et compteur (la clarté en 2 s, voir histoires.md)
Dans un plan, hérités par les plans suivants tant qu'on ne les change pas ; cachés sur la carte `fin`.
- `"bandeau": { "titre": "Tous les jours", "sous": "la même galère" }` : 2 pastilles en haut (blanche puis bleue). `"bandeau": false` le cache.
- `"compteur": { "label": "Clients perdus", "valeur": 2, "quand": "ailleurs.", "bon": false }` : carte blanche en haut à droite ; la valeur change sur le mot `quand` (rouge + secousse si `bon: false`, vert si `bon: true`). `"compteur": false` le cache.
- Les cartes (`card`) commencent sous le compteur (y 520).
- `"progression": { "etapes": ["Semaine 1", "Semaine 2", "Semaine 3", "Semaine 4"], "actuelle": 1 }` : pour une liste en étapes (plan en 4 semaines, 3 erreurs, 5 étapes) : une étiquette bleue (« SEMAINE 1 ») + une barre en segments en haut, l'étape en cours se remplit pendant le plan. On veut voir la suite, on ne swipe pas. Remplace bandeau et compteur ; `"progression": false` la cache. Avec elle, mettre `"theme": {"caption": {"top": 300}}`.

### Sous-titres
Par défaut `pilule` : 2 à 4 mots en majuscules dans une pastille bleue, vers y 1330 ; le `*mot clé*` en blanc. `"theme": {"caption": {"style": "ligne"}}` pour l'ancien style.
**Synchro avec la voix** (Alexy, 02/12 : « les sous-titres sont pas synchro avec la voix ») : chaque mot s'affiche au moment où
il est dit, 0,06 s avant au plus. `scripts/recale_soustitres.py` (lancé par `fabrique.py`) réécoute la voix avec Whisper et cale
chaque mot du script sur le mot entendu. Il écoute d'abord sans le texte du script en amorce : avec l'amorce, Whisper avait
sauté 11 s de voix sur devis-3d. Il recolle aussi les élisions coupées (« t » + « 'as ») et lit les chiffres en lettres. Il note
dans `words.json > synchro` la part des mots calés. `publication.py` refuse le paquet sous 85 %, et l'usine refait alors la voix
une fois. Pour éviter les ratés : écrire les nombres en lettres dans le script, sans sigles collés.

### Son
Bruitages automatiques, palette propre `public/sfx/palette/` (Kenney CC0, Mixkit, sons générés ; `LICENCES.md`) + `sonnerie.wav` et `rate.wav` (générés par `scripts/sons.py`).
Grammaire : transition (sauf coupe) → souffle court discret ; texte `tampon` → tampon ; `impact` → impact ; `lieu`/`etiquette` → petit clic ; carte → carte posée ; ligne de liste → coche ; SMS → notification ; compteur → `rate` (bon: false) ou coche (bon: true) ; téléphone qui sonne → sonnerie douce ; carte `fin` → frappe. Jamais deux sons à la fois. Pas de glitch, pas de riser.

### Moteur de voix
Par défaut **Kyutai TTS** (labo français, voix natives, `scripts/voix_kyutai.json` : quelle voix Kyutai pour chaque personnage ; `tts_kyutai.py`). Autre choix : **Chatterbox Multilingual** (Resemble AI, MIT, local, environnement `..\.venv-voix`) : clone le timbre de `voices/<voix>.wav` avec un français plus naturel que Qwen. 3 prises par réplique, Whisper garde la mieux comprise.
`reel.json > "jeu_voix": {"exag": 0.55, "cfg": 0.4, "temp": 0.8}` (ou par voix : `{"volt": {"exag": 0.7}}`) : `exag` = expressivité, `cfg` bas = débit plus posé. `"moteur": "qwen"` pour revenir à l'ancien moteur.

### Personnages 3D (défaut)
Modèles Quaternius (CC0, `public/persos/`) : `artisan` = marc-ouvrier, `cliente` = femme-robe, `client` = homme-chapeau, `concurrent` = homme-barbe, `patron` = homme-costume ; autres : `ouvriere`, `cliente2` (femme-blonde), `client2` (homme-tshirt). `"modele": "femme-blonde.glb"` dans un cast pour forcer un modèle.
Jeu : `pointe` = travaille (anim Interact), `telephone` = téléphone à l'oreille, `pouce`/`bras_leves` = salut, `sursaut` = réaction, marche automatique. **Pas de pose assise** : tout le monde est debout. Visage automatique : bouche calée sur la voix, sourcils et paupières selon `mood` (content, triste, surpris, fache), clignements ; la tête reste droite (l'animation ne la fait plus plonger). Nouveau modèle = mesurer son visage (table `FACE` dans `src/three/Glb.tsx`). Cadres conseillés : `plan_taille` (par défaut), `gros_plan` pour l'émotion.

### Voix (défaut : Gemini)
Chaque réplique porte sa direction de jeu : `MARC [débordé et agacé, il parle en travaillant]: texte`. Voix et portraits : `scripts/voix_gemini.json`. Clé dans `motion/.env`.
Quota gratuit : ~10 répliques / jour / modèle ; la chaîne passe au modèle suivant et garde un cache (`out/voix_cache/`). Un film = 9-10 répliques : **un film par jour**, pas plus.

### Bruitages (Openverse)
`scripts/sfx_openverse.py [rôle]` cherche des sons CC0, les mesure (attaque, aigus agressifs, souffle, saturation) et garde le meilleur dans `public/sfx/ov/` (+ `sources.json`). Ambiance de fond automatique par décor.

### Le décor par défaut : `appart_nuit` (style des références)
Baie vitrée sur la ville sous la pluie, table ronde (centre 0, -1.1) et sa lampe, fauteuil.
Places : artisan assis `{"x": -0.78, "z": -1.3, "rot": 35, "pose": "assis"}` ; Volt sur la table `{"x": 0.15, "z": -1.0, "y": 0.74, "rot": -30}`.
Cadres : gros plan artisan `{"cadre": "gros_plan", "angle": -18}` ; gros plan Volt `{"cadre": "gros_plan", "angle": 10}` ; à deux `{"on": ["marc","volt"], "cadre": "deux"}` ; `large` pour les cartes.

### Cartes du format « Le conseil de Volt »
- `fenetre` : fenêtre d'application sombre (façon macOS) `{ "type": "fenetre", "titre": "EvoRating · Appels", "lignes": [{ "icone": "📵", "texte": "Appel manqué", "sous": "Sophie · 18:04", "etat": "rate|ok|on|off", "quand": "mot" }] }` avec `"flou": 0.25`.
- n'importe quelle carte avec `"holo": true` : verre bleu translucide + faisceau cyan depuis la table (`"projecteur": [x, y, z]`, défaut le centre de la table), la scène reste visible.
- Sous-titres : style `film` par défaut (blanc, 54 px, en haut, sans fond). `"theme": {"caption": {"style": "pilule"}}` pour l'ancien style.
- Caméra : `"visee": 0.75` vise plus haut, pour que les personnages passent sous une fenêtre ou une carte (plan 5 de trois-appels).

- Voix : accélérée par défaut (`vitesse` 1.12, consigne d'Alexy : jamais lent) ; `reel.json > "vitesse"` pour ajuster.

## Le modèle par défaut depuis le 27/11 (vidéos modèles d'Alexy, exemple `si-jetais-electricien`)
- `"dialogue": true` : toute la voix jouée d'une seule prise par Gemini à deux voix (deux personnages au plus), découpée réplique par réplique ; pas de `[ton]`. `"voix_gemini": {"volt": "Charon", "_perso": {...}}` pour la voix posée de Volt. `"vitesse": 1.0` et `"accelere": {"apres": 4, "vitesse": 1.1}`.
- Décor `nuit_modele` (pièce sombre, ville la nuit, lampe chaude, dossiers, multimètre, caisse à outils) : mêmes places que `appart_nuit`.
- Artisan `artisan_sobre` (tête à facettes, petits yeux sombres, pull marine, testeur de tension, éclair brodé).
- Sous-titres `"theme": {"caption": {"top": 200, "size": 50, "weight": 700}}` : une ligne, pastille sombre, mot clé en bleu.
- L'usine (`scripts/usine.py > modele_video`) impose tout ça à chaque script.

## Le style 2D « saynète » (vidéos modèles d'Alexy du 27/11, exemple `2d-appel-3-raisons`)
Un style **à part** : un film est soit tout en 3D (modèle `si-jetais-electricien`), soit tout en 2D, jamais les deux. Les scripts, les hooks, le CTA et les règles d'écriture sont les mêmes ; seul le rendu change, pour expliquer autrement.
- **Le principe** : une petite comédie dessinée à plat, avec 3 personnages.
  - La cliente vit le problème (`cliente`, manteau rouge, chez elle).
  - L'électricien est sur le chantier (`artisan` : pull marine, écusson à éclair, testeur).
  - Volt répond au comptoir (`volt`, casque micro). Le compteur « clients gardés » monte.
- **Décors** (`set`) :
  - `sk_maison` (salon ; `"nuit": true` = panne de courant) ;
  - `sk_chantier` (carrelage clair, tableau électrique ouvert, escabeau) ;
  - `sk_comptoir` (comptoir de Volt, enseigne `"enseigne": "ÉLECTRICITÉ MARC"`).
- **Personnages** (`cast[].who`) : `artisan`, `cliente`, `client`, `volt`.
  - Poses : `debout`, `telephone`, `occupe` (au tableau), `explique`, `tete` (perplexe), `pouce`.
  - Humeurs : `neutre`, `content`, `triste`, `surpris`, `fache`.
  - `sueur: true` ; `actions` sur un mot : `pose`, `mood`, `reaction` (`sursaut`, `hoche`, `non`).
- **Caméra** : `cadre` `large` | `plan_taille` | `gros_plan`, `move` `avance` | `recule` | `fixe`, `punch` sur un mot.
- **Transitions** : `coupe`, `glisse` (glissé flou, entre deux lieux), `rembobine` (« ◀◀ ON REMBOBINE » : on rejoue la scène avec la solution).
- **Habillage** :
  - `titre` : l'accroche en haut, une case blanche par ligne et `*ligne*` en rouge ;
  - `compteur` : `{"label": "CLIENTS GARDÉS", "valeur": 1, "quand": "mot"}`, hérité par les plans suivants, `false` pour le cacher ;
  - `notif` : la carte blanche du haut (titre + lignes qui tombent sur leur mot ; même titre au plan suivant = elle reste) ;
  - `tampon` : `{"texte": "CLIENT PERDU", "quand": "mot"}` ;
  - `telephone` : `{"sonne": true}` ;
  - `cta` : `{"question": "T'ES ÉLECTRICIEN ?", "mot": "APPEL", "sous": "…", "quand": "mot"}`.
- **Voix** :
  - `"dialogue": true` : les prises se coupent seules en morceaux de 2 voix au plus (limite de Gemini) ;
  - `direction_dialogue` « petite comédie, rythme vif, réactions franches » ;
  - `noms` donne le nom affiché au-dessus du sous-titre (`{"cliente": "MME DURAND", "marc": "MARC · ÉLECTRICIEN", "volt": "VOLT · ASSISTANT"}`).
- **Sous-titres** : `"theme": {"caption": {"style": "boite", "top": 1250, "size": 68}}`, en MAJUSCULES serrées (Oswald). La case est bleue pour Volt et noire pour les autres, avec le nom de celui qui parle au-dessus, sur une seule ligne.
- **Code** : `src/sketch/` (`SketchShot.tsx`, `persos.tsx`, `decors.tsx`) ; décor `sk_*` = ce moteur.

## Le style 2D v2 « EvoRating pop » (Alexy 28/11, remplace la saynète copiée ; exemple `2d-reponse-avis`)

**La couverture 2D** (Alexy 28/11 : « on voit pas bien le thème, l'écriture ressort pas ») : `"miniature": {"style": "pop", "etiquette": "Tes avis Google", "titre": "Arrête de | répondre | *Merci beaucoup*", "vs": {...}}` (`src/sketch/MiniaturePop.tsx`).
- Fond bleu vif, une étiquette jaune qui dit le thème, puis un titre énorme en blanc contour marine, avec le mot fort en jaune.
- Dessous : l'objet du film (l'écran VS, ou l'avis Google), puis Volt.
- `|` force un retour à la ligne, et la taille s'ajuste à la ligne la plus longue.
- Jamais de guillemets, jamais de titre posé sur un objet. L'usine impose ce style et reprend le VS ou l'avis du film.
Consigne d'Alexy : « différencie-toi niveau design, du contenu viral, presque aussi fluide qu'un dessin animé, le hook doit attirer à la première seconde par tous les moyens ».
- **Décor** `"set": "sk_studio"`, `"fond"` : `bleu` (défaut), `jaune`, `rouge` ou `nuit`.
  - Fond v2 (Alexy 28/11 : « plus détaillé, plus dynamique, plus pro ») : dégradé qui bouge, faisceaux de lumière, sol en perspective lumineux qui défile, icônes en verre qui flottent en profondeur, poussières, vignettage.
  - `"decor"` : `ville` (Volt, défaut), `chantier` (Marc) ou `maison` (la cliente), une silhouette floue qui dit où l'on est.
  - **Par défaut, un VRAI décor illustré selon la situation** (Alexy 28/11, avec sa grille de miniatures en référence : « il faut des fonds détaillés suivant la situation, pas juste un fond bleu »). `"decor"` = `bureau` (le bureau de Volt : fenêtre sur la ville, étagère, affiche EvoRating, écran avec avis), `chantier` (tableau électrique ouvert, escabeau, gaines, projecteur), `cuisine` (la cliente : carrelage, placards, frigo) ou `salon_nuit` (le soir : lune, lampe, canapé). Code : `src/sketch/decors2.tsx`. Un décor par lieu de l'histoire ; `fond` `jaune` ou `rouge` devient un léger voile d'humeur. Volt n'apparaît que dans son bureau (ailleurs, il parle hors champ).
  - Voix de Volt en 2D : **Charon** (posée, chaleureuse, comme en 3D ; Puck refusée par Alexy le 28/11 : « pas agréable à écouter »).
  - Un fond plein qui vit : dégradé, points qui défilent, grands ronds qui flottent.
  - Changer de `fond` sur un coup de théâtre (« Bah… c'est poli, non ? » en jaune, le mauvais avis en rouge).
- **Personnages** : des autocollants détourés de blanc avec une ombre.
  - Placement : `x`, `y` (les pieds), `taille`.
  - Entrée en ressort : `"entre": "bas" | "gauche" | "droite"`.
  - En studio, Volt a des pattes et pas de casque.
- **Grands objets** (au-dessus, en ressort) :
  - `avis` : un téléphone avec l'avis Google `{nom, etoiles, texte, reponse, reponse_quand, tampon, tampon_quand, bon, y}`. La réponse s'écrit lettre par lettre, puis le tampon claque.
  - `vs` : `{gauche: {titre, texte}, droite: {…}, droite_quand}`, la mauvaise carte ✕ contre la bonne ✓ avec la pastille VS.
  - `liste` : `{titre, lignes: [{texte, quand}]}`, une ligne qui se coche par mot.
  - `cta` : `{question, mot, sous, quand}`, le mot dans une grosse pastille jaune qui rebondit.
- **Caméra** : dérive continue, `move: avance`, `punch` sur le mot fort, `cadre: gros_plan` pour une réaction.
- **Transitions** : `whip` (filé, par défaut), `rond` (ouverture en cercle), `tombe` (le plan tombe d'en haut). Jamais deux fois la même de suite.
- **Sous-titres** `"caption": {"style": "pop", "top": 1060, "size": 92}`.
  - 1 à 4 mots au centre, chaque mot surgit quand il est dit.
  - Blanc très gras à contour marine, `*mot clé*` en jaune.
  - Toujours une ligne.
- **Voix** : `"dialogue": true`, Volt = Charon (posé, chaleureux), `direction_dialogue` « deux personnes qui se parlent vraiment, posé, chaleureux, fluide », `"accelere": {"apres": 3, "vitesse": 1.08}`.
- **Le hook** : un objet qui raconte le problème est à l'écran dès l'image 0 (ex. l'avis + « Merci beaucoup ! »), et un tampon qui claque avant 1 s (« ÇA SERT À RIEN »).
  - La 1re réplique est une question qui pique, en « tu ».
  - Une réaction de l'artisan dans les 3 s.
- **Rythme** : une nouveauté toutes les 1 à 2 s (objet, mot, fond, transition) et une réplique par plan.
