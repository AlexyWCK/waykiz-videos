---
name: reel-bilan
description: Bilan hebdo des Reels Instagram Waykiz — récupère les stats de chaque Reel publié, trouve ce qui marche et met à jour brand/apprentissages.md pour la semaine suivante. À utiliser pour : bilan des vidéos, stats Instagram, qu'est-ce qui a marché.
---

# Bilan de la semaine

1. **Stats** : EvoRating les relève chaque nuit. Ouvre `https://evorating.com/admin/reseaux-sociaux/instagram/statistiques` dans le navigateur de Claude (Alexy s'y connecte lui-même s'il voit la page de connexion ; jamais de mot de passe tapé par Claude) et lis le tableau « Détail des posts » : vues, portée, j'aime, commentaires, enregistrements, partages par Reel. Le connecteur Meta Ads ne voit pas le compte (aucun Instagram relié au compte pub, vérifié le 01/12). LinkedIn : EvoRating ne relève pas les vidéos publiées par n8n, demande à Alexy une capture de ses statistiques LinkedIn.
   Compare aussi le pronostic de Gemini (`sortie/<slug>/publication.json > spectateur` : décroche à, partage) aux vraies vues : si le pronostic se trompe souvent, dis-le.
2. Fais correspondre chaque Reel à sa ligne de `journal.csv` (par date ou légende) et remplis les colonnes de stats.
3. **Analyse courte** : classe les Reels par (commentaires + partages + enregistrements) / vues. Regarde quel pilier, quelle brique, quel type d'accroche et quelle durée gagnent. **Le hook d'abord** (Alexy 30/11) : pour chaque Reel, la rétention à 3 s (ou vues / impressions) en face de son accroche et de son modèle ; écris ce qui a marché et ce qui a raté dans `brand/accroches.md > Ce qui a marché`, pour que l'atelier d'accroche s'améliore chaque semaine. Compte les commentaires avec un mot-clé CTA : c'est le seul chiffre qui compte vraiment (des prospects).
4. Réécris `brand/apprentissages.md` (**25 lignes maximum**) : ce qui marche, ce qui ne marche pas, 3 consignes pour la semaine suivante. C'est ce fichier que lisent `reel-semaine` et l'agent scénariste.
5. Envoie à Alexy un résumé de 5 lignes sur Telegram (workflow `WAYKIZ_Notif_Telegram`).

Ne tire pas de conclusion sur moins de 5 Reels : dis « pas assez de données » et garde les consignes actuelles.
