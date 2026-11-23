# Claude Motion Reels Mini : installer la compétence

Une compétence (« skill ») pour Claude qui fabrique des reels Instagram en motion design : script, voix
ElevenLabs avec le temps de chaque mot, sous-titres mot à mot, scènes animées. Tu donnes le sujet, tu valides le
script, Claude fait le reste.

## Ce qu'il te faut

- **Claude Code** : l'onglet « Code » de l'application Claude (Mac ou Windows), ou Claude Code dans un terminal.
- **Node.js 20 ou plus** (nodejs.org) et **Python 3.9 ou plus**.
- **Un compte ElevenLabs** (ta voix clonée ou une voix de la bibliothèque).

## Installer

**Dans Claude Code (recommandé)** : décompresse le ZIP et place le dossier `claude-motion-reels-mini` dans
`~/.claude/skills/` (Mac / Linux) ou `C:\Users\<toi>\.claude\skills\` (Windows). Ou demande à Claude Code :
« installe la compétence du fichier claude-motion-reels-mini.zip dans mes skills ».

**Sur claude.ai** : Customize (Personnaliser) > Skills > « + » > Create skill > Upload a skill, choisis le ZIP
tel quel, puis active la compétence. Claude y écrit le script et les scènes ; la voix et le rendu vidéo se
font dans Claude Code.

## Démarrer

Dans Claude Code, dis : « fais-moi un reel sur ... ». La première fois, Claude crée ton projet, te demande de
coller ta clé ElevenLabs dans le fichier `.env` du projet (jamais dans le chat), puis on enchaîne : script,
voix, scènes, rendu. Le premier rendu télécharge un navigateur (environ 90 Mo, une seule fois).
