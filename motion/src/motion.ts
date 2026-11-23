// A small motion kit: every move is a start frame (taken from a cue) and a duration in frames.
import type React from "react";

export type Ease = (t: number) => number;
export const ease = {
  linear: ((t) => t) as Ease,
  out: ((t) => 1 - Math.pow(1 - t, 3)) as Ease,
  in: ((t) => t * t * t) as Ease,
  inOut: ((t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)) as Ease,
  back: ((t) => {
    const c = 1.70158;
    return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2);
  }) as Ease,
};

export const clamp01 = (x: number) => Math.max(0, Math.min(1, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** 0 before `at`, 1 after `at + dur`, eased in between */
export const prog = (f: number, at: number, dur: number, e: Ease = ease.out) => (dur <= 0 ? (f >= at ? 1 : 0) : e(clamp01((f - at) / dur)));

/** appears with a small overshoot (a logo, a badge, a number) */
export const pop = (f: number, at: number, dur = 10): React.CSSProperties => ({
  opacity: prog(f, at, Math.min(dur, 5), ease.linear),
  transform: `scale(${(0.6 + 0.4 * prog(f, at, dur, ease.back)).toFixed(4)})`,
});

/** fades in */
export const fadeIn = (f: number, at: number, dur = 10): React.CSSProperties => ({ opacity: prog(f, at, dur, ease.linear) });

/** fades out, starting at `at` */
export const fadeOut = (f: number, at: number, dur = 10): React.CSSProperties => ({ opacity: 1 - prog(f, at, dur, ease.linear) });

/** slides in from (dx, dy) px away and fades in */
export const slideIn = (f: number, at: number, dur = 14, dx = 0, dy = 60): React.CSSProperties => {
  const p = prog(f, at, dur, ease.out);
  return { opacity: prog(f, at, Math.min(dur, 8), ease.linear), transform: `translate(${(dx * (1 - p)).toFixed(2)}px, ${(dy * (1 - p)).toFixed(2)}px)` };
};

/** a number that counts from `from` to `to`, landing on `at + dur` */
export const countTo = (f: number, at: number, dur: number, to: number, from = 0) => lerp(from, to, prog(f, at, dur, ease.out));

/** the first characters of a text, typed at `cps` characters per second (fps frames per second) */
export const typeOn = (f: number, at: number, text: string, fps: number, cps = 18) => text.slice(0, Math.max(0, Math.floor(((f - at) / fps) * cps)));

/** a gentle sine wobble: use it to keep something alive between two events */
export const wobble = (f: number, period = 90, amp = 4, phase = 0) => amp * Math.sin((2 * Math.PI * f) / period + phase);

/** a value that goes a -> b between two frames */
export const between = (f: number, from: number, to: number, a: number, b: number, e: Ease = ease.inOut) => lerp(a, b, prog(f, from, to - from, e));
