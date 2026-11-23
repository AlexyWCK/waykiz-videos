// Written by the scripts (align.py): do not edit by hand.
import type { Reel, WordsData, ReelConfig } from "../src/context";

import avis_concurrent_words from "./avis-concurrent/words.json";
import avis_concurrent_config from "./avis-concurrent/reel.json";
import avis_explique_words from "./avis-explique/words.json";
import avis_explique_config from "./avis-explique/reel.json";
import chantier_perdu_words from "./chantier-perdu/words.json";
import chantier_perdu_config from "./chantier-perdu/reel.json";
import { scenes as demo_scenes } from "./demo/scenes";
import demo_words from "./demo/words.json";
import demo_config from "./demo/reel.json";
import devis_22h_words from "./devis-22h/words.json";
import devis_22h_config from "./devis-22h/reel.json";
import meme_journee_words from "./meme-journee/words.json";
import meme_journee_config from "./meme-journee/reel.json";
import trois_appels_words from "./trois-appels/words.json";
import trois_appels_config from "./trois-appels/reel.json";

export const reels: Record<string, Reel> = {
  "avis-concurrent": { scenes: {}, words: avis_concurrent_words as WordsData, config: avis_concurrent_config as ReelConfig },
  "avis-explique": { scenes: {}, words: avis_explique_words as WordsData, config: avis_explique_config as ReelConfig },
  "chantier-perdu": { scenes: {}, words: chantier_perdu_words as WordsData, config: chantier_perdu_config as ReelConfig },
  "demo": { scenes: demo_scenes, words: demo_words as WordsData, config: demo_config as ReelConfig },
  "devis-22h": { scenes: {}, words: devis_22h_words as WordsData, config: devis_22h_config as ReelConfig },
  "meme-journee": { scenes: {}, words: meme_journee_words as WordsData, config: meme_journee_config as ReelConfig },
  "trois-appels": { scenes: {}, words: trois_appels_words as WordsData, config: trois_appels_config as ReelConfig },
};
