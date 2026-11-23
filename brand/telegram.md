# Telegram : mode d'emploi

Toutes les notifications arrivent dans **un seul groupe Telegram** (nom actuel « EvoRating »), envoyées par le bot **@EvoratingAgencyBot**. Le groupe est découpé en **sujets** : chacun est comme un salon à part, et tu peux couper le son de l'un sans toucher aux autres.

| Sujet | Ce qui arrive dedans | Qui l'envoie (n8n) |
|---|---|---|
| 🎬 Reels Instagram | Chaque jour 11h30 : vidéo du jour avec ✅ Oui / ❌ Non, puis « publié » avec le lien, ou l'erreur ; alertes stock faible / vide | WAYKIZ_Reels_Programmation → WAYKIZ_Reels_Publication_Instagram |
| 💼 LinkedIn | Chaque jour 11h30 : la même vidéo avec son texte LinkedIn et ✅ Publier sur LinkedIn / ❌ Non ; to-do de 8h (cartes avec boutons) | WAYKIZ_Reels_Programmation, LI_03 |
| 💶 Clients & paiements | Nouveau client payé, prélèvement échoué, factures, virement, dossier client incomplet, garantie 7 jours | WAYKIZ v2 (Prévenir evorating, Automatisations, Encaisser, Onboarding) |
| 🎯 Prospection & ventes | Demandes reçues sur le site, rendez-vous, récap des commerciaux, pub Meta | evorating.com (une fois ses réglages changés, voir plus bas) |
| 📊 Bilans | Point du lundi matin, rapports | Claude (skills Waykiz) via WAYKIZ_Notif_Telegram |
| 🚨 Alertes | Ce qui est cassé : evorating ne répond pas, connexion expirée… | WAYKIZ_Notif_Telegram (`canal: alertes`) |

Plaud n'envoie rien sur Telegram (choix d'Alexy, 22/11/2026).

Le code du bot se change avec `/revoke` dans @BotFather. **Après chaque changement de code, éteins puis rallume LI_06_Bot_Telegram dans n8n** : sinon Telegram n'envoie plus les appuis sur les boutons (vu le 23/11/2026). Le nouveau code se colle à deux endroits, jamais dans une conversation : n8n (identifiant « Telegram account 2 ») et le serveur du site (`TELEGRAM_BOT_TOKEN` dans `/var/www/evorating/.env.local`, puis `composer dump-env prod` et `cache:clear`).

Il n'est pas encore branché : les workflows que Claude ne peut pas lire (Alertes Anomalies, Ingestion Stripe, SALES_*, PROSPECT_*, LI_09) envoient comme avant tant que leur accès MCP n'est pas ouvert.

## Les boutons
- Tous les boutons (LinkedIn et Reels) restent dans Telegram : un appui suffit, une petite fenêtre confirme.
- Reels : **Oui** fait publier evorating.com sur Instagram, **Non** laisse le Reel en brouillon. Un deuxième appui répond « déjà traité ».
- Seul le compte d'Alexy peut appuyer sur les boutons. Les autres membres du groupe n'ont aucun effet.
- Les commandes `/todo`, `/planning` et `/stats` marchent dans le groupe (de préférence dans 💼 LinkedIn) ou en privé avec le bot.

## Si un sujet disparaît
Le message part dans la **discussion privée** avec le bot : rien n'est perdu.

## Pour un automatisme
- Appeler le sous-workflow **WAYKIZ_Notif_Telegram** (ou son adresse secrète) avec `titre`, `message`, `canal`.
- `canal` = `reels`, `linkedin`, `clients`, `prospection`, `bilans` ou `alertes`. Sans `canal` : appel par webhook → `bilans`, appel par un autre workflow → `clients`.
- Les numéros sont rangés dans la table n8n `li_config` : `telegram_groupe_id`, `telegram_sujet_<canal>`. `telegram_chat_id` reste la discussion privée (et l'identifiant d'Alexy pour les boutons).
- Les boutons d'un nouveau workflow passent par **LI_06_Bot_Telegram**, le seul à recevoir les appuis. Préfixe du bouton : `reel:` pour les Reels, `pdec`/`ppau`/`prep`/`ptxt` pour les posts, et les codes des leads.

## evorating.com (fait le 22/11/2026, testé depuis /admin/telegram)
Le site envoie dans un sujet. Dans `/var/www/evorating/.env.local` : `TELEGRAM_BOT_TOKEN` = code du nouveau bot, `TELEGRAM_CHAT_ID_<PILIER>` = numéro du groupe, `TELEGRAM_THREAD_ID_<PILIER>` = numéro du sujet :
- ACQUISITION, VENTES, COMMERCIAUX → 🎯 Prospection & ventes
- DELIVERY → 💶 Clients & paiements
- REPORTING, OFFRE → 📊 Bilans

Les numéros exacts sont dans `li_config`. Les alertes Instagram du site partent avec le pilier ACQUISITION : pour qu'elles aillent dans 🎬 Reels, il faudra une petite modification du site (`SocialNotifier`).
