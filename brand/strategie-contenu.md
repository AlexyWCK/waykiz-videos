# Stratégie de contenu : 7 vidéos par semaine (Instagram + LinkedIn)

Complète `strategie.md` (cible, douleurs → briques, mots-clés CTA, ton, règles). Ici : **quoi publier quel jour, dans quel format, et comment trouver les sujets**.
Le programme concret est dans `programme.csv` (une ligne par jour) ; la tâche du jour prend la prochaine ligne `a_faire`.

## Pourquoi ce mélange
Une vidéo n'a qu'un seul travail. Sur une semaine on couvre les quatre :
| Travail | Ce que ça rapporte | Formats |
|---|---|---|
| **Portée** (arrêter le pouce d'un inconnu) | vues, nouveaux abonnés | calcul choc, mythe |
| **Identification** (« c'est moi, ça ») | partages entre artisans, commentaires | 3D identification |
| **Valeur** (utile même sans nous) | enregistrements, confiance | astuce gratuite, analyse |
| **Conversion** (montrer ce que le système fait) | commentaires MOT-CLÉ, demandes de démo | démo |

Ratio : **3 vidéos 3D, 4 explicatives** (motion design clair). Pas plus de 2 jours de suite dans le même format.
**Que du 3D (consigne d'Alexy, 26/11/2026)** : le motion design 2D (« explicatif ») est retiré, jugé « catastrophique ». Tous les jours un film 3D ; même les sujets éducatifs (calcul, astuce, mythe, démo, analyse) se jouent en 3D, avec personnages, Volt, cartes et hologrammes. On varie les décors, la musique, la lumière et les sujets : tout le monde doit comprendre du premier coup.

## La grille de la semaine
| Jour | Format | Travail | Exemple d'accroche |
|---|---|---|---|
| Lundi | **Calcul choc** (3D : le chiffre se construit sur des cartes) | portée | « Un RDV oublié par semaine. Ça te coûte combien sur un an ? » |
| Mardi | **3D identification** (court-métrage) | identification | « Si t'es électricien et que ton téléphone sonne quand t'es sur l'échelle… » |
| Mercredi | **Astuce gratuite** (3D : Volt montre les étapes) | valeur | « Copie ce message, envoie-le à tes cinq derniers clients ce soir. » |
| Jeudi | **Mythe** (3D) | portée | « Ton devis sans réponse, c'est pas un non. » |
| Vendredi | **3D identification** (court-métrage) | identification | « Plombier : t'envoies le devis lundi, il signe chez un autre jeudi. » |
| Samedi | **Démo** « ce que reçoit ton client » (3D, téléphone à l'écran) | conversion | « Voilà ce que reçoit ton client quand tu rates son appel. » |
| Dimanche | **Analyse / décryptage** (3D) | valeur, autorité | « Pourquoi ton concurrent passe avant toi sur Google Maps. » |

Le dimanche, `reel-bilan` regarde les stats : si un format a nettement mieux marché, il prend la place du format le plus faible la semaine suivante (jamais plus de 3 fois le même format par semaine).

## Les rotations (pour ne jamais se répéter)
- **Briques** : B1 (appels), B2 (avis), B3 (devis) en priorité, au moins 2 sur 7 chacune par quinzaine ; B4 à B9 une à deux fois par semaine.
- **Métiers** : électricien 3-4 fois sur 7, puis plombier, chauffagiste, climaticien (un par semaine au moins). Le métier est dit dans les 2 premières secondes.
- **Angles** sur un même problème : la perte (calcul), la scène vécue (3D), l'erreur, l'idée reçue, l'astuce, la preuve (démo), le pourquoi (analyse). Un même problème revient au plus toutes les 2 semaines, **avec un angle différent**.
- **Accroches** : jamais deux fois le même modèle dans la semaine (situation, question qui pique, chiffre, « si t'es… », contre-intuitif, erreur, ordre « copie ça »).

## D'où viennent les sujets
1. **Le stock** : `programme.csv` a toujours au moins 7 jours d'avance. Chaque dimanche, la tâche « semaine » ajoute 7 lignes (grille ci-dessus + rotations + `apprentissages.md` + `veille.md`).
2. **La veille** (`reel-veille`, une fois par mois) : formats et accroches qui marchent en vidéo courte chez les artisans et les TPE, vraies questions posées en commentaire, sujets d'actualité métier (facture électronique 2026-2027, RE2020, primes, saisons : clim en été, chauffage à l'automne).
3. **Les commentaires** : une question posée sous un reel devient une astuce ou un mythe la semaine suivante.
4. **La saison** : novembre-février chauffage et dépannages, mars-mai rénovation et devis, juin-août clim, septembre rentrée et entretien.

## Les seuils (inchangés)
- Relecteur : **8/10** et **90/100 de viralité** minimum, sinon on réécrit (voir `motion/docs/histoires.md`).
- **Rien d'inventé** : un chiffre est une hypothèse posée à l'écran (« disons quinze demandes ») ou une source avec date. Une astuce doit marcher vraiment (une fonction Google qui existe, un message qu'on peut copier).
- Voix Gemini uniquement, zéro grésillement, sous-titres fixes.

## LinkedIn (même vidéo, autre texte)
Même fichier vidéo et même couverture, avec un texte réécrit pour LinkedIn : à la première personne d'Alexy (fondateur d'EvoRating), 5 à 8 lignes courtes, une observation de terrain, le mécanisme, une question à la fin pour lancer les commentaires, 3 hashtags maximum, pas de mot-clé « écris AVIS » (sur LinkedIn : « dites-le-moi en commentaire »). Champ `publication.json > linkedin`.

## La journée type (une fois la programmation activée)
1. Le matin, le PC d'Alexy fabrique la vidéo du jour : ligne suivante de `programme.csv` → scénariste → relecteur (≥ 8/10, ≥ 90) → voix Gemini → rendu → contrôle des images.
2. Vers 9 h 00 sur Telegram : 🎬 **Reels** (vidéo, couverture, légende, note de viralité, Oui / Non) et 💼 **LinkedIn** (même vidéo, texte LinkedIn, bouton Publier).
3. Alexy appuie sur Oui à l'heure où il veut publier (midi ou 19 h, à comparer dans `reel-bilan`). Non = rien ne part, il peut demander une retouche.
