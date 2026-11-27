import React from "react";
import { Composition } from "remotion";
import { loadFont } from "@remotion/google-fonts/Poppins";
import { loadFont as loadOswald } from "@remotion/google-fonts/Oswald";
import { reels } from "../reels";
import { Video, type VideoProps } from "./Video";
import { Miniature } from "./Miniature";
import { Casting } from "./Casting";
import { H, W, theme } from "./theme";

loadFont("normal", { weights: ["500", "600", "700", "800", "900"], subsets: ["latin", "latin-ext"] });
loadOswald("normal", { weights: ["600", "700"], subsets: ["latin", "latin-ext"] }); // sous-titres du style 2D

export const Root: React.FC = () => (
  <>
  <Composition id="Casting" component={Casting} width={1920} height={1080} fps={30} durationInFrames={60} />
  <Composition id="Miniature" component={Miniature} width={W} height={H} fps={theme.fps} durationInFrames={theme.fps} defaultProps={{ slug: "demo" }}
    calculateMetadata={({ props }) => ({ durationInFrames: Math.max(1, Math.ceil((reels[props.slug].words.duration + 0.5) * theme.fps)) })} />
  <Composition
    id="Reel"
    component={Video}
    width={W}
    height={H}
    fps={theme.fps}
    durationInFrames={theme.fps}
    defaultProps={{ slug: "demo" } satisfies VideoProps}
    calculateMetadata={({ props }) => {
      const reel = reels[props.slug];
      if (!reel) throw new Error(`unknown reel "${props.slug}": add it to reels/index.ts`);
      const fps = reel.config.theme?.fps ?? theme.fps;
      return { fps, durationInFrames: Math.max(1, Math.ceil((reel.words.duration + 0.5) * fps)) };
    }}
  />
  </>
);
