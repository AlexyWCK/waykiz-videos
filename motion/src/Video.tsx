// The reel (1080 x 1920, Instagram): a ground, the scenes (one at a time, crossfading in the silence between two
// sentences), the caption, the voice. Scenes draw inside the stage band in their own coordinates.
import React from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame } from "remotion";
import { reels } from "../reels";
import { Caption } from "./Caption";
import { Ground } from "./Ground";
import { Shot } from "./three/Shot";
import { FlatShot, isFlat } from "./flat/FlatShot";
import { ExplainerShot, isExplainer } from "./explainer/Explainer";
import { SketchShot, isSketch } from "./sketch/SketchShot";
import { Sfx } from "./Sfx";
import { Habillage } from "./ui/Habillage";
import { usePreloadGlbs } from "./three/Glb";
import { glbOf } from "./three/Shot";
import { ReelContext, SceneContext } from "./context";
import { clamp01 } from "./motion";
import { H, W, theme as baseTheme, withOverrides } from "./theme";

export type VideoProps = { slug: string; noCaption?: boolean };

export const Video: React.FC<VideoProps> = ({ slug, noCaption }) => {
  const reel = reels[slug];
  if (!reel) throw new Error(`unknown reel "${slug}": add it to reels/index.ts`);
  const theme = withOverrides(baseTheme, reel.config.theme);
  const fps = theme.fps;
  const frame = useCurrentFrame();
  const t = frame / fps;
  const scenes = reel.words.scenes;
  const stage = theme.stage;
  // les personnages 3D sont chargés avant le premier plan (sinon le canevas dessine avant eux)
  const files = Object.values(reel.config.shots ?? {}).flatMap((sh: any) => (sh.cast ?? []).map(glbOf)).filter(Boolean) as string[];
  if (!usePreloadGlbs(files)) return null;
  return (
    <ReelContext.Provider value={{ slug, reel, theme, fps }}>
      <AbsoluteFill style={{ background: theme.ground, fontFamily: theme.font, color: theme.ink, width: W, height: H }}>
        {/* pas de mot seul sur la dernière ligne (contrôle du 24/11 : « saut de ligne orphelin ») */}
        <style>{`div, span, p { text-wrap: balance; }`}</style>
        <Ground theme={theme} />
        {scenes.map((sc, i) => {
          const fadeIn = clamp01((t - sc.from) / theme.handover);
          const fadeOut = i + 1 < scenes.length ? 1 - clamp01((t - scenes[i + 1].from) / theme.handover) : 1;
          const opacity = Math.min(fadeIn, fadeOut);
          const Comp = reel.scenes[sc.id];
          const shot = reel.config.shots?.[sc.id];
          if (shot && !Comp) {
            // plan 3D plein écran : coupe franche, comme au cinéma (un seul plan 3D rendu à la fois)
            const on = t >= sc.from && (i + 1 >= scenes.length || t < scenes[i + 1].from);
            if (!on) return null;
            return (
              <SceneContext.Provider value={{ index: i }} key={sc.id}>
                <div style={{ position: "absolute", inset: 0 }}>{isSketch(shot) ? <SketchShot spec={shot} /> : isExplainer(shot) ? <ExplainerShot spec={shot} /> : isFlat(shot) ? <FlatShot spec={shot} /> : <Shot spec={shot} />}</div>
              </SceneContext.Provider>
            );
          }
          if (opacity <= 0) return null;
          const rise = (1 - fadeIn) * 40 - (1 - fadeOut) * 40;
          return (
            <SceneContext.Provider value={{ index: i }} key={sc.id}>
              <div style={{ position: "absolute", left: (W - stage.width) / 2, top: stage.top, width: stage.width, height: stage.bottom - stage.top, opacity, transform: `translateY(${rise.toFixed(2)}px)` }}>
                {Comp ? (
                  <Comp />
                ) : (
                  <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", color: theme.dim, fontSize: 40, textAlign: "center" }}>
                    scène « {sc.id} » : pas encore de composant (reels/{slug}/scenes/)
                  </div>
                )}
              </div>
            </SceneContext.Provider>
          );
        })}
        {!noCaption && <Habillage />}
        {!noCaption && <Caption />}
        <Audio src={staticFile(`${slug}/voice.wav`)} />
        <Sfx reel={reel} fps={fps} />
      </AbsoluteFill>
    </ReelContext.Provider>
  );
};
