# Format d'un script de Reel (JSON)

Un fichier par Reel : `scripts/AAAA-MM-JJ-slug.json`. Le pipeline le transforme en vidéo sans IA.

```json
{
  "id": "2026-11-21-appel-rate",          // = nom du fichier, unique
  "titre": "L'appel raté sur l'échelle",
  "brique": "B1",                          // brique Waykiz mise en avant (B1..B9, ou "pack")
  "pilier": "douleur",                     // voir brand/strategie.md
  "voix": "edge-henri",                    // optionnel, sinon pipeline/voix.json -> defaut
  "scenes": [
    { "dit": "Phrase dite par Volt.", "pose": "inquiet", "visuel": { ... } }
  ],
  "legende": "Texte du post Instagram (sans hashtags).",
  "hashtags": ["electricien", "artisan"]
}
```

## Règles de longueur
- 4 à 7 scènes, **20 à 40 s au total** (≈ 2,6 mots/s : 50 à 100 mots dits en tout).
- Une scène = 1 phrase, 6 à 18 mots. La scène 1 est l'accroche : moins de 2 s, elle pose le problème ou la question.
- `dit` est écrit comme on parle (tutoiement, élisions : « t'es », « tu peux pas »). Pas d'abréviations, pas de chiffres en symboles dans `dit` (écrire « quarante-huit heures »).

## Poses de Volt (`pose`)
`neutre` · `explique` (main tendue) · `pointe` (montre la carte) · `inquiet` (mains sur la tête) · `surpris` · `content` (deux bras en l'air) · `pouce` · `serieux` (sourcils froncés)

## Visuels (`visuel.type`)
Texte court : la carte se lit en 1 seconde. `*mot*` = mot surligné en jaune. `\n` = retour à la ligne.

| type | champs | limite |
|---|---|---|
| `titre` | `texte` | 2-3 lignes, ≤ 22 caractères par ligne |
| `chiffre` | `valeur`, `label`, `source` (obligatoire si c'est un chiffre de marché) | valeur ≤ 7 caractères |
| `liste` | `items` (2 à 4) | ≤ 28 caractères par item |
| `sms` | `messages` : `[{sens: manque\|envoye\|recu, texte}]` (2 à 4) | ≤ 40 caractères |
| `avant_apres` | `avant`, `apres` | ≤ 45 caractères chacun |
| `cta` | `texte`, `bouton` (optionnel) | dernière scène seulement |

## Contrôle
`.venv\Scripts\python pipeline\make_reel.py scripts\<id>.json --no-render` construit sans rendre (rapide) ; sans `--no-render`, sort `sortie/<id>.mp4` + `sortie/<id>.txt`.
