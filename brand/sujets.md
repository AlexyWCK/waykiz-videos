# La banque de sujets (Alexy 14/12 : « c'est toujours les mêmes thèmes, sois inventif »)

Jusqu'au 14/12, chaque vidéo partait d'une brique : appel manqué, devis sans réponse, avis Google, puis encore appel manqué.
Résultat : la même histoire racontée 20 fois, et des vues qui baissent sur les thèmes déjà vus (relance de devis 108 vues,
entretien annuel 117). La vidéo qui a le plus marché (rendez-vous lapin, 661 vues) parlait d'un **moment** que personne
n'avait encore montré : 40 minutes de route pour une porte fermée.

**La règle : on part d'un moment de la vie d'artisan, pas d'une brique.** Le spectateur doit se dire « c'est exactement
moi » dans les 3 premières secondes. La brique (la solution EvoRating) n'arrive qu'au dernier tiers, et seulement si
elle répond vraiment au moment ; sinon la vidéo donne juste un bon conseil (brique « aucune ») et garde le CTA.

- L'usine choisit un sujet de cette liste pour chaque jour (colonne `sujet` de `programme.csv`).
- **Un sujet ne revient pas avant 30 jours, une famille pas deux jours de suite.**
- **Une brique au plus une fois par semaine** (« aucune » peut revenir).
- On peut ajouter des sujets ici : un id en minuscules, la famille, la brique, puis le moment à montrer.
- Rien d'inventé : un moment vécu se raconte sans chiffre, ou avec une hypothèse dite comme telle (« si t'as… »).

## Argent et prix
- `moins-cher` (argent, B3) : le client dit « l'autre est moins cher ». Ce qu'on répond sans baisser son prix. (338 vues, le plus d'enregistrements)
- `deplacement-gratuit` (argent, aucune) : « Vous pouvez passer juste pour voir ? » : le devis gratuit qui coûte une demi-journée.
- `acompte` (argent, B4) : le chantier commencé sans acompte, et le client qui disparaît à la fin.
- `petit-dep` (argent, aucune) : « C'est juste un petit truc, vous en avez pour cinq minutes » : le petit dépannage qui prend trois heures.
- `facture-oubliee` (argent, B4) : la facture que t'as oublié d'envoyer, retrouvée trois mois après dans le camion.
- `remise-negociee` (argent, aucune) : le client qui négocie après la signature. La phrase qui l'arrête poliment.
- `paye-en-retard` (argent, B4) : le client pro qui paye à soixante jours « comme tout le monde ».
- `prix-au-telephone` (argent, B1) : « C'est combien pour changer un tableau ? » au téléphone, sans rien voir.

## Les clients
- `photo-23h` (clients, B8) : le client qui t'envoie des photos de sa prise à 23 h un dimanche.
- `client-voisin` (clients, aucune) : le voisin du client qui vient te demander « tant que vous êtes là… ».
- `change-avis` (clients, aucune) : le client qui change d'avis une fois les saignées faites.
- `beau-frere` (clients, aucune) : « Mon beau-frère m'a dit que… » : l'expert du dimanche sur ton chantier.
- `client-absent` (clients, B6) : t'arrives, personne. Le portail fermé, le téléphone qui sonne dans le vide. (661 vues)
- `client-fidele` (clients, B7) : le meilleur client que t'as jamais rappelé, et qui a appelé quelqu'un d'autre cette année.
- `avis-injuste` (clients, B2) : un avis une étoile d'un client que t'as jamais vu.
- `client-content-muet` (clients, B2) : le client ravi qui te serre la main… et ne dit rien à personne.
- `recommandation-perdue` (clients, B2) : on te recommande, l'ami tape ton nom sur Google, et trouve une fiche vide.

## Le terrain
- `echelle-telephone` (terrain, B1) : le téléphone qui sonne quand t'es en haut de l'échelle, les mains dans le tableau. (419 vues)
- `camion-bureau` (terrain, B8) : ton bureau, c'est le siège passager du camion, et la paperasse s'empile dessous.
- `oubli-piece` (terrain, aucune) : la pièce qui manque, l'aller-retour chez le grossiste qui mange ta matinée.
- `photo-avant-apres` (terrain, B2) : le chantier magnifique dont t'as aucune photo.
- `urgence-dimanche` (terrain, B1) : la panne du dimanche : tu décroches ou pas ? Et à quel prix ?
- `chantier-qui-deborde` (terrain, aucune) : le chantier prévu sur deux jours qui en prend cinq. Comment le dire au client.
- `meteo-hiver` (terrain, B7) : le premier grand froid : tout le monde appelle en même temps.

## Le temps et la vie perso
- `soir-devis` (temps, B8) : 21 h, la famille regarde un film, toi tu tapes des devis sur le canapé.
- `vacances` (temps, B1) : partir une semaine sans perdre les clients qui appellent pendant ce temps.
- `samedi-matin` (temps, B1) : samedi 8 h, numéro inconnu. Tu décroches ?
- `trop-de-boulot` (temps, aucune) : trop de travail, tu dis oui à tout, et les délais glissent.
- `dire-non` (temps, aucune) : le chantier qu'il faut refuser, et comment le refuser sans se griller.
- `carnet-vide` (temps, B5) : le carnet plein cet automne, vide en janvier. (185 vues)

## Se lancer et tenir
- `premiere-annee` (metier, aucune) : ta première année à ton compte : ce que personne te dit.
- `ancien-patron` (metier, aucune) : t'es parti de chez ton patron pour être libre, et t'es devenu secrétaire le soir.
- `apprenti` (metier, aucune) : ton apprenti qui fait mieux les vidéos que toi.
- `bouche-a-oreille` (metier, B5) : « J'ai pas besoin de pub, j'ai le bouche-à-oreille. » Jusqu'au jour où.
- `concurrent-jeune` (metier, B2) : le jeune qui s'installe, moins bon que toi, mais avec deux fois plus d'avis.
- `site-2012` (metier, B9) : ton site fait en 2012 par un cousin, que personne n'ose ouvrir sur un téléphone.
- `nom-entreprise` (metier, aucune) : le nom de ta boîte, celui qu'on retient… ou qu'on oublie.

## Les papiers et la loi
- `facture-electronique` (papiers, B4) : la facture électronique obligatoire à émettre au 1er septembre 2027 (faits.md).
- `devis-illisible` (papiers, B3) : ton devis sur une feuille Word, à côté d'un devis propre avec photos.
- `consuel` (papiers, aucune) : l'attestation Consuel que le client découvre la veille de la mise en service.
- `garantie-decennale` (papiers, aucune) : le client qui demande ton attestation décennale, et toi qui la cherches.

## Les saisons
- `entretien-chaudiere` (saison, B7) : l'automne, les chaudières qui ont pas été entretenues, les pannes en série.
- `clim-ete` (saison, B1) : la canicule, le téléphone sonne sans arrêt pour des clims, et t'en rates une partie.
- `fin-annee` (saison, B4) : décembre : les devis qui dorment, les factures à sortir avant la fin de l'année.
- `rentree` (saison, B3) : septembre : tous les devis de juin reviennent d'un coup.
