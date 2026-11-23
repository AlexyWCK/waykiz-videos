---
name: claude-motion-reels-mini
description: "Crée un reel Instagram 1080x1920 en motion design : script, voix ElevenLabs synchronisée, sous-titres mot à mot, scènes animées avec Remotion. Pour : fais-moi un reel sur X."
---

# Reels Instagram en motion design (version mini)

Un reel vertical de 30 à 60 s fait par Claude : une **voix** ElevenLabs qui explique, en haut le **sous-titre
mot à mot** (mots blancs, un mot clé par ligne qui passe en jaune), au milieu une **scène animée** en React
(Remotion) qui bouge sur les mots, et une fin qui demande « Commente MOT ».

`<SKILL>` est le dossier qui contient ce fichier. La méthode courte est dans `<SKILL>/references/methode.md` :
la lire avant d'écrire le script.

Il faut **Claude Code** (l'onglet Code de l'app Claude, ou le terminal), Node 20+, Python 3.9+ et un compte
ElevenLabs. Sur claude.ai dans le navigateur, Claude peut écrire le script et les scènes, mais la voix et le
rendu se font dans Claude Code.

## Étape 0 : le projet (une seule fois)

```bash
python3 <SKILL>/scripts/new_project.py ~/reels-instagram
cd ~/reels-instagram && npm install
```

Le créateur ouvre lui-même le fichier `.env` du projet et y colle sa clé ElevenLabs (elevenlabs.io > Developers
> API Keys) et l'id de sa voix (Voices > la voix > Copy voice ID). **Jamais de clé dans le chat.** Puis
`python3 scripts/doctor.py`, et `node render.mjs demo --still 1.5,5,9` : ouvrir les trois images pour vérifier
que tout marche. Toutes les commandes se lancent ensuite depuis le dossier du projet.

## Étape 1 : le script, validé

Écrire `reels/<slug>/script.txt` (slug en minuscules, tirets, sans accent) au format ci-dessous, en suivant
`references/methode.md`. Le montrer avec sa durée estimée (3 mots par seconde). **Rien n'est généré avant le
feu vert du créateur.**

```
== hook                         <- une scène (id sans espace)
Ne tape *jamais*                <- une ligne = une ligne de sous-titre (2 à 6 mots) ; *mot* = le mot clé
ton mot de 🔑 *passe*           <- un emoji devant un mot s'affiche avec lui
pendant un appel *Zoom.*        <- un point : la scène peut changer dans le silence qui suit
== explication
```

## Étape 2 : la voix et le temps des mots

```bash
python3 scripts/voice.py <slug> --takes 2     # deux prises
python3 scripts/voice.py <slug> --pick 1      # garder la meilleure, entière
python3 scripts/align.py <slug>               # le temps de chaque mot du script
```

Faire écouter les prises (`public/<slug>/voice.take1.wav`...). Lire chaque ligne `!` d'`align.py` : un mot que la
voix n'a pas dit se corrige dans le script, puis on régénère.

## Étape 3 : les scènes

Une scène = un composant React dans `reels/<slug>/scenes/`, et `scenes/index.tsx` qui relie chaque id de
`script.txt` à son composant (copier la structure de `reels/demo/scenes/`). La scène dessine dans une bande de
1000 x 830 px au milieu de l'écran et lit son horloge avec `useScene()` :

```tsx
import React from "react";
import { useScene } from "../../../src/context";
import { pop, countTo } from "../../../src/motion";

export const Chiffre: React.FC = () => {
  const { f, cue, endsOn, s } = useScene();   // f = image courante ; cue("mot") = l'image où le mot commence
  const n = Math.round(countTo(f, endsOn("jours", s(0.6)), s(0.6), 2));
  return <div style={{ position: "absolute", left: 0, right: 0, top: 300, textAlign: "center", fontSize: 180, fontWeight: 800, ...pop(f, cue("revoler")) }}>{n} jours</div>;
};
```

Les mouvements disponibles (`src/motion.ts`) : `prog`, `pop`, `fadeIn`, `fadeOut`, `slideIn`, `countTo`,
`typeOn`, `wobble`, `between`. Après chaque scène : `node render.mjs <slug> --still 1.2,3.4`, ouvrir les images
à taille réelle, corriger ce qui est coupé, trop petit ou immobile. `npm run typecheck` avant le rendu.

## Étape 4 : le rendu

```bash
node render.mjs <slug>                         # out/<slug>.mp4
python3 scripts/finish.py out/<slug>.mp4       # le son au niveau d'Instagram -> out/<slug>.final.mp4
```

Écrire la légende dans `reels/<slug>/post.txt` (une première ligne qui donne envie, « Commente MOT »), puis
livrer `out/<slug>.final.mp4`.

## Pièges

- Générer la voix avant le feu vert du script ; coller deux prises.
- Corriger `words.json` à la main au lieu du script.
- Un mouvement réglé en secondes au lieu d'un `cue("mot")` : il tombe à côté du mot.
- Trois choses à l'écran en même temps, ou une image où rien ne bouge.
- Livrer une scène jamais regardée en image fixe.

## Ce que cette version ne contient pas

Elle fait un reel simple de bout en bout. La liste de ce qui la dépasse (vraies images, avatar, effets sonores,
musique...) est dans `references/aller-plus-loin.md`.
