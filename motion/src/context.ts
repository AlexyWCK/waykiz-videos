// What a scene can read: the reel's data (words, scenes, config) and its own clock.
import React, { createContext, useContext } from "react";
import { useCurrentFrame } from "remotion";
import type { Theme } from "./theme";

export type Word = { w: string; start: number; end: number; scene: number; block: number; key?: boolean; emoji?: string; spk?: string };
export type Scene = { id: string; from: number; to: number; firstWord: number };
export type WordsData = { duration: number; words: Word[]; blocks: number[][]; slots?: ("top" | "bottom")[]; scenes: Scene[] };
// shots : un plan 3D par scène (src/three/Shot.tsx) ; mouth : ouverture de bouche par personnage et par image (voice_qwen.py)
export type ReelConfig = { theme?: Partial<Theme> | Record<string, any>; shots?: Record<string, any>; mouth?: { fps: number; data: Record<string, number[]> } };
export type Reel = { scenes: Record<string, React.FC>; words: WordsData; config: ReelConfig };

export type ReelCtx = { slug: string; reel: Reel; theme: Theme; fps: number };
export const ReelContext = createContext<ReelCtx | null>(null);
export const SceneContext = createContext<{ index: number }>({ index: 0 });

export const useReel = (): ReelCtx => {
  const v = useContext(ReelContext);
  if (!v) throw new Error("useReel() outside of <Video>");
  return v;
};

/** "Zoom." and "zoom" are the same word: lowercase, letters, digits, % and currency signs only */
export const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}%€$]/gu, "");

/** "mot#2" -> ["mot", 2] */
export const parseRef = (ref: string): [string, number] => {
  const m = ref.match(/^(.*)#(\d+)$/);
  return m ? [m[1], Number(m[2])] : [ref, 1];
};

/** the frame (whole reel) on which the nth occurrence of a word starts; -1 when absent */
export function wordFrame(reel: Reel, word: string, nth: number, fps: number, sceneIndex?: number, end = false): number {
  const key = norm(word);
  let seen = 0;
  for (const w of reel.words.words) {
    if (sceneIndex !== undefined && w.scene !== sceneIndex) continue;
    if (norm(w.w) !== key) continue;
    seen += 1;
    if (seen === nth) return Math.round((end ? w.end : w.start) * fps);
  }
  return -1;
}

/** the clock of the scene being drawn: f = frames since the scene started, cue("word") = the frame that word starts */
export function useScene() {
  const { reel, theme, fps, slug } = useReel();
  const { index } = useContext(SceneContext);
  const frame = useCurrentFrame();
  const scene = reel.words.scenes[index];
  const from = Math.round(scene.from * fps);
  const f = frame - from;
  const sceneWords = reel.words.words.filter((w) => w.scene === index).map((w) => w.w).join(" ");
  const lookup = (word: string, nth: number, end: boolean) => {
    const at = wordFrame(reel, word, nth, fps, index, end);
    if (at < 0) throw new Error(`cue("${word}"): this word is not in scene "${scene.id}" (its words: ${sceneWords})`);
    return at - from;
  };
  return {
    f,
    frame,
    /** the reel's folder name: files of this reel are staticFile(`${slug}/...`) */
    slug,
    fps,
    theme,
    scene,
    index,
    /** absolute frame on which this scene starts */
    from,
    /** frame (in this scene) on which the word starts; nth for a word said twice in the scene */
    cue: (word: string, nth = 1) => lookup(word, nth, false),
    /** frame on which the word ends */
    cueEnd: (word: string, nth = 1) => lookup(word, nth, true),
    /** where a build of `dur` frames must start to land on the word */
    endsOn: (word: string, dur: number, nth = 1) => lookup(word, nth, false) - dur,
    /** length of the scene in frames */
    length: Math.round((scene.to - scene.from) * fps),
    /** seconds to frames */
    s: (seconds: number) => Math.round(seconds * fps),
  };
}
