# À ajouter dans evorating.com : 3 adresses internes pour les Reels

Pour : le workflow n8n `WAYKIZ_Reels_Publication_Instagram` (écrit contre ce contrat). evorating.com publie déjà sur Instagram (`src/Service/Social/InstagramPublisher.php`, `SocialPublishRunner`), on réutilise tout. À faire dans le dépôt `Projets/Evorating/Evorating`, sur une branche à part (pas sur la branche en cours). Ne rien déployer ni publier sans l'accord d'Alexy.

Toutes les adresses : en-tête `X-N8n-Api-Key` (variable `N8N_INTERNAL_API_KEY`, comparaison à temps constant comme `InternalN8nAgencyController::isAuthorized`), sinon 403.

## 1. Créer le brouillon
`POST /internal/n8n/social/instagram/reel`
```json
{"slug": "trois-appels", "video": "reels/trois-appels/reel.mp4", "couverture": "reels/trois-appels/couverture.jpg",
 "legende": "…", "commentaire_epingle": "…"}
```
- Chemins relatifs à `public/`, acceptés **uniquement sous `public/reels/`** (refuser `..`, chemins absolus, liens qui sortent du dossier : 400).
- Crée un `SocialPost` format `reel`, statut `draft`, compte principal, vidéo passée par le circuit média existant (`SocialMediaProcessor`, contrôles vidéo : MP4 H.264 + AAC, 9:16, 3 s à 15 min), légende.
- Même slug : met à jour le brouillon existant au lieu d'en créer un 2e ; déjà publié : 409.
- Réponse 201 (ou 200 si mise à jour) : `{"id": 123, "statut": "draft", "admin_url": "https://evorating.com/admin/…"}`

## 2. Publier (appelé seulement après le Oui d'Alexy sur Telegram)
`POST /internal/n8n/social/instagram/posts/{id}/publier`
- Comme « Publier maintenant » dans l'admin : `SocialPublishRunner`, verrou anti-doublon, relances, alertes Telegram existantes.
- 409 si le post n'est pas un brouillon / programmé.
- Réponse 202 : `{"id": 123, "statut": "scheduled" | "publishing" | "published"}`

## 3. Lire l'état
`GET /internal/n8n/social/instagram/posts/{id}`
- Réponse : `{"id": 123, "statut": "draft|scheduled|publishing|published|failed", "permalink": null, "published_at": null, "erreur": null}`

## En plus si c'est simple
- Couverture : ajouter `cover_url` (URL publique de `couverture.jpg`) au conteneur REELS dans `InstagramPublisher::reel()`, si l'entité peut porter une couverture.
- Tests PHPUnit des 3 adresses (accès refusé, chemin hors `reels/` refusé, création + même slug, publier avec une API Instagram simulée, lecture de l'état), un paragraphe dans `SOCIAL_CHANGELOG.md`.

## Sur le serveur
- Dossier `/var/www/evorating/public/reels/` (créé par Alexy, voir `brand/publication.md`).
