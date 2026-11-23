# La méthode courte

## Le script

- 30 à 60 s : 90 à 170 mots. Quatre à six scènes, une à trois phrases chacune.
- **La première phrase** se comprend tout de suite et pose la question : une question simple, puis « Laisse-moi
  t'expliquer ». Jamais une affirmation abstraite en ouverture : le spectateur n'a pas encore le contexte.
- **Une idée par phrase**, des phrases courtes et entières, comme on parle. Des points : c'est dans les
  silences que les scènes changent.
- **Compréhensible par un enfant de 10 ans** : une comparaison avec la vie de tous les jours, un seul mot
  technique à la fois, expliqué quand il arrive.
- **Un chiffre vérifié** à sa source, jamais inventé.
- **La fin** : « Commente MOT et je t'envoie ... ».
- **Les mots clés** : un par ligne au plus, entre étoiles, sur le chiffre, le nom ou le verbe qui compte.
  Jamais un adjectif.

## L'écran

- Le sous-titre en haut, la scène au milieu (1000 x 830 px), le bas libre (Instagram y met sa légende).
- **Une seule chose à l'écran, grande, au centre.** Elle change sur le mot qui la change.
- **Tout mouvement part d'un mot** (`cue("mot")`) ; une construction se termine sur son mot
  (`endsOn("mot", durée)`).
- **Un chiffre n'est jamais immobile** : il compte et atterrit sur son mot (`countTo`).
- **Il se passe toujours quelque chose** : rien ne reste figé plus d'une seconde (`wobble` pour faire respirer).
- Les couleurs du sujet (celles de la marque), jamais de texte sous 36 px.
- Une scène change dans un silence entre deux phrases : le moteur fait le fondu, on ne le code pas.

## Régler le look

Les couleurs, la police et la taille du sous-titre sont dans `src/theme.ts` (pour tous les reels) ; un reel peut
en changer dans son `reel.json` : `{ "theme": { "marker": { "color": "#FF6B00" }, "ground": "#0B0F17" } }`.
