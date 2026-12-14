# Stratégie de contenu : 7 vidéos par semaine, 4 en 3D et 3 en 2D (depuis le 28/11/2026)

**Depuis le 05/12 : plus de vidéos 2D** (Alexy : « t'as plus besoin de programmer des vidéos 2D pour moi » ; la 2D est passée dans un kit à part). Les 7 vidéos de la semaine sont en 3D : les jours 2D de la grille se font en 3D (méthode → 3D conseil, VS et POV client → 3D scène vécue). Le reste de la grille ne change pas.

Ce document complète `strategie.md` (cible, douleurs, briques, ton, règles). Ici, on trouve **quoi publier quel jour, dans quel style, et pourquoi**.
- Le programme concret est dans `programme.csv` : une ligne par jour, `format` commence par `3D` ou `2D`.
- Les scripts sont dans `scripts-alexy.md` (ceux d'Alexy) et `scripts-programme.md` (ceux écrits pour la grille, à valider par Alexy).

## Les deux styles, et ce que chacun fait le mieux (validés par Alexy le 27 et le 28/11)
| | 3D « Marc / Volt » (`motion/reels/si-jetais-electricien`) | 2D « décors illustrés » (`motion/reels/2d-reponse-avis`) |
|---|---|---|
| Ce que c'est | Un dialogue de nuit entre l'artisan et Volt, joué d'une seule prise, avec des hologrammes | Une petite comédie dessinée dans de vrais décors (bureau de Volt, chantier, cuisine, salon), avec de grands éléments d'interface |
| Ce qu'il fait le mieux | **L'émotion et l'objection** : l'artisan se reconnaît, conteste, puis se laisse convaincre | **Montrer** : un avis Google, un SMS, l'écran « VS », une liste qui se coche, ce que voit le client |
| Pour | Accroches provocantes, plans en semaines, calculs, mythes | Méthodes en étapes, erreur contre bonne pratique, POV du client, démos |
| On n'y touche plus | Le style est figé (Alexy, 28/11) | Le style est figé (Alexy, 28/11) |

**Jamais les deux styles dans un même film.** Les règles d'écriture, les sous-titres sur une ligne, le hook dès la première seconde et le CTA sont les mêmes pour les deux.

## La grille de la semaine (4 × 3D, 3 × 2D, jamais deux jours de suite dans le même style)
| Jour | Style | Format | Travail de la vidéo | Exemple |
|---|---|---|---|---|
| Lundi | 3D | **Le conseil de Volt** : un problème, sa perte, la solution | portée | « Ce client t'a jamais rappelé. Voilà les trois raisons. » |
| Mardi | 2D | **La méthode** : des étapes qui se cochent | valeur (enregistrements) | « On prend une photo de chantier ensemble. » |
| Mercredi | 3D | **La scène vécue** : l'artisan conteste, Volt répond | identification (partages) | « Prends ton dernier devis. Remplace ton nom par celui d'un concurrent. » |
| Jeudi | 2D | **Le VS** : la mauvaise façon contre la bonne | portée et valeur | « « Laissez-moi un avis » contre le lien direct. » |
| Vendredi | 3D | **La provocation** : une phrase qui pique, puis la preuve | portée (arrêt du pouce) | « Je m'en fous que t'aies pas le temps de t'occuper de Google. » |
| Samedi | 2D | **Le POV du client** : ce qu'il vit, ce qu'il reçoit | conversion (commentaires) | « POV : t'as une fuite, t'appelles un plombier… » |
| Dimanche | 3D | **Le plan** : en semaines, ou un calcul posé en hypothèse | autorité | « Si j'étais électricien à mon compte aujourd'hui… » |

Chaque dimanche, `reel-bilan` compare les vues, les enregistrements et les commentaires MOT-CLÉ de chaque format. Le format le plus fort gagne une place la semaine suivante et le plus faible en perd une, sans jamais passer à moins de 2 vidéos 2D ou 3D par semaine.

## Sujets larges et sujets nichés (Alexy 01/12)
« Des sujets larges aussi, faut alterner ; plus on avance dans la vidéo, plus faut être niché. »
- **Un jour sur deux, un sujet large**, qui touche tous les artisans et indépendants : prix, bouche-à-oreille, Google, avis, temps, devis. **Le lendemain, un sujet niché** d'électricien : tableau, borne, dépannage, Consuel. Jamais deux jours de suite du même type.
- **Dans chaque vidéo, l'entonnoir** : le hook parle à un public large, puis la vidéo se resserre jusqu'à l'électricien et son appel. Détails et exemples dans `brand/accroches.md`.

## Les règles qui font que ça marche (pour les deux styles)
1. **Le hook se voit et s'entend dans la 1re seconde.**
   - L'image 0 montre déjà le problème : l'avis tamponné, le téléphone qui sonne, Marc face caméra.
   - La 1re phrase est en « tu », fait 12 mots au plus, et prend la forme d'une question qui pique, d'une provocation ou d'une situation vécue.
2. **Une tension dans les 3 secondes** : quelqu'un conteste (« Bah… c'est poli, non ? », « Sans pub ? »). La réponse arrive tard.
3. **Une nouveauté toutes les 1 à 2 s** : une réplique par plan, une carte, un objet, un changement de décor.
4. **Le script d'Alexy est respecté** : on garde son hook, ses phrases et son ordre, et on l'adapte en dialogue.
5. **Un seul CTA, le même partout pour l'instant : « Commente APPEL »**, choisi par Alexy. Il est suivi de ce qu'on reçoit (« je t'envoie le SMS type », « les trois relances », « je te dis par quoi commencer »).
6. **Rien d'inventé** : un chiffre est une hypothèse dite comme telle (« si t'as cinq devis à deux mille euros… ») ou une source (`faits.md`). Les délais viennent de `faits.md` (SMS « dans la minute », relances « à deux, sept et quinze jours », rappels « la veille et deux heures avant »).
7. **Les métiers tournent** : électricien 4 fois sur 7, plombier et chauffagiste au moins une fois chacun par semaine. Le métier est dit ou montré dans les 2 premières secondes.
8. **On part d'un moment, pas d'une brique (Alexy 14/12 : « toujours les mêmes thèmes »)** : chaque jour prend un sujet de `sujets.md` (pas revu avant 30 jours, jamais la même famille deux jours de suite). Une brique au plus une fois par semaine, et des jours sans brique (« aucune ») : un vrai conseil de métier. Le film raconte le moment, se retourne au milieu, et la solution n'arrive qu'au dernier tiers.

## Calendrier
**Du 29/11 au 03/12 : deux vidéos par jour (Alexy, 28/11)**, le même script en 3D et en 2D. n8n envoie la première à 9h00 et la seconde à 9h06 (workflow `WAYKIZ_Reels_2e_video_du_jour`). Dans `programme.csv`, il y a deux lignes à la même date, une `3D …` et une `2D …`, et l'usine donne `-2d` au slug de la 2D. Le stock visé se compte en jours (6), et un jour ne compte que si toutes ses vidéos sont prêtes.

| Date | 3D | 2D |
|---|---|---|
| dim. 29/11 | reponse-avis | reponse-avis (2d-reponse-avis, programmée) |
| lun. 30/11 | appel-3-raisons (programmée) | appel-3-raisons |
| mar. 01/12 | photo-chantier | photo-chantier |
| mer. 02/12 | page-devis | page-devis |
| jeu. 03/12 | lien-avis | lien-avis |

À partir du 04/12, on revient à une vidéo par jour selon la grille ci-dessous.

| Date | Style | Script | Brique | Statut |
|---|---|---|---|---|
| sam. 28/11 | 3D | si-jetais-electricien (Alexy) | B2/B5 | programmé |
| dim. 29/11 | 2D | reponse-avis (Alexy) : le VS « Merci beaucoup » | B2 | programmé |
| lun. 30/11 | 3D | appel-3-raisons (Alexy) | B1 | à fabriquer |
| mar. 01/12 | 2D | photo-chantier (Alexy) : la méthode en 5 étapes | B2 | à fabriquer |
| mer. 02/12 | 3D | page-devis (Alexy) | B3 | à fabriquer |
| jeu. 03/12 | 2D | lien-avis (Alexy) : « Laissez-moi un avis » contre le lien | B2 | à fabriquer |
| ven. 04/12 | 3D | fiche-15-minutes (Alexy) : « Je m'en fous… » | B2 | à fabriquer |
| sam. 05/12 | 2D | bon-artisan-pub (Alexy) : POV de ce que fait le client avant d'appeler | B5 | à fabriquer |
| dim. 06/12 | 3D | devis-qui-dorment : le calcul en hypothèse | B3 | à fabriquer |
| lun. 07/12 | 3D | rdv-lapin | B6 | à fabriquer |
| mar. 08/12 | 2D | anciens-clients-3-messages | B7 | à fabriquer |
| mer. 09/12 | 3D | samedi-8h | B1 | à fabriquer |
| jeu. 10/12 | 2D | relance-devis-vs | B3 | à fabriquer |
| ven. 11/12 | 3D | facture-electronique (source à l'écran) | B4 | à fabriquer |
| sam. 12/12 | 2D | pov-client-sms (plombier) | B1 | à fabriquer |
| dim. 13/12 | 3D | si-jetais-plombier : le format qui a marché, autre métier | B2 | à fabriquer |

Le lundi 07/12 suit une 3D (le dimanche) : c'est la seule entorse à l'alternance, pour garder lundi en 3D dans la grille.

## La production (sans PC, sans tokens Claude)
- **L'usine GitHub** fabrique chaque ligne `a_faire` du programme. Elle prend le script indiqué dans `angle` (`script:<id>`) et l'adapte au style de la ligne :
  - 3D : modèle `si-jetais-electricien` ;
  - 2D : modèle `2d-reponse-avis`.
- Ensuite, elle relit, vérifie les faits, fait la voix, le rendu et le contrôle des images, puis dépose la vidéo dans le stock du serveur.
- **Chaque matin à 9h00**, n8n envoie la vidéo du jour sur Telegram (🎬 Oui/Non et 💼 LinkedIn). **Rien ne part sans le Oui d'Alexy.**
- **Le stock visé est de 4 jours d'avance.** Si une vidéo est recalée trois fois, la suivante prend sa place, et le serveur n'a jamais de jour vide tant qu'il reste une vidéo.
- **Les nouveaux scripts** : Alexy les envoie quand il veut, et on les range dans `scripts-alexy.md` puis dans le programme, au jour du bon format.
- **Les sujets restent riches** grâce aux commentaires, aux questions de la semaine, à la saison et à la veille mensuelle.

## La saison
- De novembre à février : panne, chauffage, dépannage du week-end, factures de fin d'année.
- De mars à mai : rénovation et devis.
- De juin à août : clim.
- En septembre : rentrée, entretien, et la facture électronique (septembre 2027).

## LinkedIn (même vidéo, autre texte)
Même fichier vidéo et même couverture, avec un texte réécrit pour LinkedIn (`publication.json > linkedin`) :
- à la première personne d'Alexy (fondateur d'EvoRating), en 5 à 8 lignes courtes ;
- une observation de terrain, puis le mécanisme ;
- une question à la fin, et 3 hashtags au maximum ;
- pas de « commente APPEL ».
