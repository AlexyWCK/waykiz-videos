# Publier un Reel : la checklist complète (pour maximiser les vues et les commentaires)

Chaque film sort avec un **paquet contrôlé** dans `sortie/<slug>/` (fait par `motion/scripts/publication.py`, lancé à la fin de `fabrique.py`).
Statut `pret` = tous les contrôles passent. **Rien n'est publié sans la validation d'Alexy.**

## 1. La vidéo (`reel.mp4`) — contrôlé automatiquement
- 9:16, **1080 x 1920**, H.264 High, **yuv420p BT.709** (couleurs fidèles), 30 i/s, AAC 48 kHz, `faststart`.
- **20 à 45 s** idéalement (15 s mini, 90 s maxi). Son à -14 LUFS, pic sous -1 dBTP.
- Les 2 premières secondes portent l'accroche (le problème chiffré, dit et lisible). Rien d'important dans les 250 px du bas (légende et boutons Instagram) ni sur la droite (icônes).

## 2. La couverture (`couverture.jpg`) — contrôlé : titre présent
- Image de cinéma du film (plan à deux composé, voir `motion/docs/catalogue.md > Miniature`), **avec un titre accrocheur** de 2 lignes max.
- Le titre et les visages dans la **zone 3:4 du centre (1080 x 1440)** : c'est ce que la grille du profil montre.
- Titre = le problème ou la tension, concret, chiffré si possible (« 3 appels manqués, *3 clients perdus* »). Jamais la solution, jamais le nom de l'offre.

## 3. La légende (`legende.txt`) — contrôlé : longueur, CTA, hashtags
1. **Accroche** (1re ligne, 125 caractères max, c'est ce qu'on voit avant « plus ») : reprend le problème, crée la curiosité, 1 emoji max.
2. **Corps** (2-3 phrases courtes) : la situation vécue, puis ce que fait le système (jamais un résultat promis). Y glisser les **mots-clés** que les artisans tapent dans la recherche Instagram (métier, problème : « électricien », « appels manqués », « trouver des clients »…).
3. **CTA** : « 👉 Écris MOT en commentaire et je t'explique… » — le MOT est le même que sur l'écran de fin.
4. **3 à 5 hashtags** précis (métier + problème + marque), jamais des listes de 30.
- `publication.json > mots_cles` : le script vérifie qu'ils sont bien dans le texte.

## 4. Les à-côtés — dans `publication.json`
- **Texte alternatif** (`alt`) : la scène décrite simplement (accessibilité et référencement).
- **Commentaire épinglé** (`commentaire_epingle`) : relance le CTA (« Écris APPEL ici 👇 »), à épingler juste après la publication.
- **Réponse aux commentaires** : chaque « MOT » reçoit une réponse en privé (à automatiser avec la publication, voir plus bas). Répondre dans la première heure aide la diffusion.
- **Heure de publication** : à tester (tôt le matin, midi, 19-21 h) ; `reel-bilan` compare chaque semaine et l'écrit dans `brand/apprentissages.md`.

## 5. Publication (seulement après le « Oui » d'Alexy)
Alexy regarde la vidéo sur Telegram et répond **Oui** ou **Non**. C'est tout. La publication est faite par **evorating.com**, qui publie déjà sur Instagram : compte @alexywiciak connecté, jeton jusqu'au 28/12/2026 et renouvelé par le site, relances, quota et alertes Telegram. Il n'y a ni deuxième jeton ni app Meta à créer.

```
sortie/<slug>/ (statut pret)
  └─ motion/scripts/publier.py envoyer <slug>
       ├─ scp reel.mp4 + couverture.jpg → serveur : /var/www/evorating/public/reels/<slug>/
       └─ n8n « Reel à valider » (adresse secrète)                         → journal.csv : a_valider
n8n WAYKIZ_Reels_Publication_Instagram (id n6hxixUuqglwOUh2, BROUILLON INACTIF)
  → evorating : POST /internal/n8n/social/instagram/reel   → Reel en brouillon (rien ne part)
  → Telegram : la vidéo + ✅ Oui, publier / ❌ Non   (si la vidéo pèse plus de 20 Mo : un lien « Voir la vidéo »)
  ✅ Oui → evorating : POST /internal/n8n/social/instagram/posts/{id}/publier → evorating publie
         → toutes les minutes : GET …/posts/{id} jusqu'à published (90 min max) → table n8n : publie
         → Telegram : lien du reel + rappel « poste et épingle le commentaire CTA »
  ❌ Non → reste en brouillon · pas de réponse en 7 jours → rien ne part · erreur → Telegram avec la cause
motion/scripts/publier.py synchro → journal.csv : publie + date_publiee (ou refuse / erreur)
```

Les boutons sont des liens à usage unique, valables 7 jours. Telegram demande « Ouvrir ce lien ? » avant de les ouvrir : c'est la confirmation. Ce ne sont pas des boutons « callback » : `LI_06_Bot_Telegram` tient déjà le déclencheur du bot, et un deuxième le casserait.

### Ce qui manque avant d'activer
1. **Dans evorating.com : les 3 adresses internes** décrites dans `brand/evorating-api-reels.md` (à coder dans le dépôt Evorating, tester, puis déployer avec l'accord d'Alexy). Le workflow n8n est déjà écrit pour elles.
2. **Sur le serveur** (le serveur d'evorating.com, accès dans les secrets du dépôt), Alexy crée une fois le dossier `/var/www/evorating/public/reels` et autorise la clé `~/.ssh/reels_evorating` (commandes dans la conversation du 22/11/2026). La connexion se fait par mot de passe : Claude ne s'y connecte pas.
3. **`motion/.env`** (exclu de git) : `REELS_SCP_CIBLE`, `REELS_SSH_CLE`, `REELS_URL_BASE`, `N8N_REELS_DEMANDE_URL`, `N8N_REELS_ETAT_URL`. C'est déjà rempli. Les deux adresses n8n sont secrètes : elles ne doivent pas aller dans git.
4. Un test sur un reel, puis l'activation du workflow, **par Alexy**.

### Héberger la vidéo
Le dossier `reels/` public d'evorating.com (`https://evorating.com/reels/<slug>/reel.mp4`), rempli par `scp`. C'est gratuit et sur le même domaine que la marque. Le serveur web doit servir le fichier tel quel (`Content-Type: video/mp4`). evorating en refait une copie dans ses médias au moment du brouillon. Les fichiers de `reels/` peuvent donc être supprimés une fois le reel publié. Les adresses ne sont listées nulle part, mais elles sont publiques : n'y mettre que des reels prêts.

### Limites (API Instagram, gérées par evorating)
- **25 publications par 24 h glissantes** (evorating vérifie le quota avant chaque publication). Avec 1 reel par jour, on reste très loin de la limite.
- Vidéo : MP4, H.264 + AAC, 3 s à 15 min, 9:16 (le paquet `publication.py` est déjà conforme). Légende : 2 200 caractères et 30 hashtags maximum.
- **L'API ne permet pas** d'ajouter une musique tendance Instagram, d'épingler un commentaire ni de programmer une publication à une heure précise. Le commentaire CTA est à poster et épingler à la main (Telegram le rappelle). Pour un reel qui doit avoir une musique tendance : répondre Non et le publier à la main.
- Couverture : evorating ne l'envoie pas encore à Instagram (`cover_url`, prévu dans `brand/evorating-api-reels.md`). Sans elle, Instagram prend la première image.

## 6. Programmation quotidienne (depuis le 23/11/2026, fonctionne PC éteint)
- **Le PC fabrique d'avance** : tâche programmée « Reels : fabriquer les vidéos d'avance » (7h et 19h, ou au rallumage du PC), jusqu'à 5 vidéos par passage, stock visé 14 jours. Le programme est `brand/programme.csv` (grille de `brand/strategie-contenu.md`).
- `motion/scripts/publier.py programmer <slug> <AAAA-MM-JJ>` : copie la vidéo sur evorating.com et la range dans la table n8n `reels_programme` (webhook secret `N8N_REELS_PROGRAMME_URL` dans `motion/.env`).
- **Le serveur envoie** : n8n `WAYKIZ_Reels_Programmation` (id qsmTmiHWNDfcWFfZ), chaque jour à 9h00, prend la plus ancienne vidéo due, l'envoie au workflow Reels (🎬 Oui/Non, publication par evorating sur Oui) et poste la même vidéo dans 💼 LinkedIn avec le texte `publication.json > linkedin` et le bouton « Publier sur LinkedIn ».
- LinkedIn : au bouton (traité par LI_06 comme les Reels, ligne `linkedin-<slug>` dans `reels_publication`), n8n envoie la vidéo par morceaux à l'API LinkedIn (credential « LinkedIn Alexy », version d'API `202609` à monter quand LinkedIn la retire) puis publie le post sur le profil d'Alexy et confirme avec le lien.
- Alertes dans 🎬 : « stock faible » sous 3 vidéos d'avance, « stock vide » si rien à envoyer.
- Envoyer tout de suite la vidéo due (test ou rattrapage) : GET `N8N_REELS_DU_JOUR_URL` (dans `motion/.env`).

## 7. L'usine sans PC (depuis le 23/11/2026, remplace la tâche du PC)
- **Où** : dépôt privé github.com/AlexyWCK/waykiz-videos, workflow « Usine à reels » (`.github/workflows/usine.yml`), **toutes les 3 heures** ; un passage s'arrête en quelques secondes si le stock a déjà 4 jours d'avance, sinon il fabrique jusqu'à 3 vidéos (budget 3h30). Lancer à la main : onglet Actions > Usine à reels > Run workflow.
- **Quoi** (`motion/scripts/usine.py`) : complète `brand/programme.csv` à 14 jours (Gemini, grille de `strategie-contenu.md`) ; pour chaque ligne, Gemini écrit avec les consignes du scénariste, relit avec la grille du relecteur (≥ 8/10, ≥ 90/100) et vérifie les faits contre `brand/faits.md` ; voix Gemini ; rendu Remotion sur processeur (`REMOTION_GL=swiftshader`) ; Gemini regarde 8 images + la couverture (une retouche possible) ; `publier.py programmer`. Programme et journal recommités dans le dépôt.
- **Photos** : banque fixe `motion/public/banque/` (40 photos SDXL, décrites dans `banque.json`) ; reel.json > photos = `"banque:<nom>"`. Pour l'agrandir : ajouter une ligne dans banque.json puis `photos.py --banque` sur le PC.
- **Secrets** : clés Gemini, clé SSH du serveur et adresses n8n dans les secrets du dépôt (jamais dans le code).
- **Ce qui garantit une vidéo par jour** (depuis le 24/11, après le jour sans vidéo) :
  1. stock visé 4 jours d'avance (`CIBLE` dans usine.py), pas seulement le lendemain ;
  2. une vidéo refusée au contrôle image est retouchée jusqu'à 3 fois ; une ligne ratée est retentée à 3 passages (colonne `essais`), puis la ligne suivante du programme prend sa place ;
  3. le serveur envoie la plus ancienne vidéo due, sinon la suivante du stock (jamais de jour vide tant qu'il reste une vidéo) ;
  4. n8n `WAYKIZ_Reels_Veille_Stock` (20h) alerte si le stock est vide pour le lendemain.
- **Pannes** : message dans 🚨 Alertes (quota Gemini, ligne abandonnée après 3 essais, dépôt impossible).
- Modèles Gemini « flash » seulement (les « pro » n'ont pas de quota gratuit), liste dans `motion/scripts/gemini.py`.
