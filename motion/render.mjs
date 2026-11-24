// Render a reel (1080 x 1920), or look at a few frames of it first.
//   node render.mjs <slug>                     -> out/<slug>.mp4
//   node render.mjs <slug> --still 1.2,3.5,9   -> out/<slug>-stills/t_01.20.png ... (seconds)
// Remotion downloads its own headless Chrome on the first render. Where that download is blocked, point
// REMOTION_BROWSER at an installed Chrome / Chromium (the script also looks for one by itself).
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import fs from "fs";
import os from "os";
import path from "path";
import { fileURLToPath } from "url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const slug = args[0];
const opt = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
if (!slug || !fs.existsSync(path.join(dir, "reels", slug, "words.json"))) {
  console.error("usage: node render.mjs <slug> [--still s,s]\n(needs reels/<slug>/words.json: run python3 scripts/align.py <slug> first)");
  process.exit(1);
}

function findBrowser() {
  if (process.env.REMOTION_BROWSER) return process.env.REMOTION_BROWSER;
  const candidates = [
    "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  ];
  const pw = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(pw)) {
    for (const d of fs.readdirSync(pw).filter((d) => d.startsWith("chromium")).sort().reverse()) {
      for (const sub of ["chrome-linux/chrome", "chrome-linux64/chrome", "chrome-headless-shell-linux64/chrome-headless-shell"]) {
        candidates.push(path.join(pw, d, sub));
      }
    }
  }
  return candidates.find((c) => fs.existsSync(c)) ?? null;
}

// One browser for the whole run. Remotion's own browser first; a local one when asked (REMOTION_BROWSER), or when
// Remotion's download already failed once on this machine (remembered in .use-local-browser).
const marker = path.join(dir, ".use-local-browser");
let executable = process.env.REMOTION_BROWSER || (fs.existsSync(marker) ? findBrowser() : null);
let browser;
try {
  browser = await openBrowser("chrome", { browserExecutable: executable, chromiumOptions: { gl: process.env.REMOTION_GL || "angle" } });
} catch (e) {
  const local = findBrowser();
  if (executable || !local) throw e;
  console.error(`Remotion's browser failed (${String(e.message).slice(0, 120)}...), using ${local}`);
  fs.writeFileSync(marker, local);
  executable = local;
  browser = await openBrowser("chrome", { browserExecutable: local, chromiumOptions: { gl: process.env.REMOTION_GL || "angle" } });
}

const inputProps = { slug };
try {
  const serveUrl = await bundle({ entryPoint: path.join(dir, "src/index.ts"), publicDir: path.join(dir, "public") });
  const composition = await selectComposition({ serveUrl, id: "Reel", inputProps, puppeteerInstance: browser });
  const fps = composition.fps;
  fs.mkdirSync(path.join(dir, "out"), { recursive: true });

  if (args.includes("--miniature")) {
    const comp = await selectComposition({ serveUrl, id: "Miniature", inputProps, puppeteerInstance: browser });
    const output = path.join(dir, "out", `${slug}-miniature.png`);
    const words = JSON.parse(fs.readFileSync(path.join(dir, "reels", slug, "words.json"), "utf8"));
    const cfg = JSON.parse(fs.readFileSync(path.join(dir, "reels", slug, "reel.json"), "utf8")).miniature ?? {};
    const sc = words.scenes.find((x) => x.id === cfg.plan) ?? words.scenes[0];
    const frame = Math.min(comp.durationInFrames - 1, Math.round((sc.from + (sc.to - sc.from) * (cfg.moment ?? 0.6)) * comp.fps));
    await renderStill({ serveUrl, composition: comp, inputProps, frame, output, puppeteerInstance: browser });
    console.log(output);
  } else if (opt("--still")) {
    const out = path.join(dir, "out", `${slug}-stills`);
    fs.mkdirSync(out, { recursive: true });
    for (const s of opt("--still").split(",").map(Number)) {
      const output = path.join(out, `t_${s.toFixed(2).padStart(5, "0")}.png`);
      await renderStill({ serveUrl, composition, inputProps, frame: Math.min(composition.durationInFrames - 1, Math.round(s * fps)), output, puppeteerInstance: browser });
      console.log(output);
    }
  } else {
    const outputLocation = path.join(dir, "out", `${slug}.mp4`);
    await renderMedia({
      serveUrl, composition, inputProps, outputLocation, puppeteerInstance: browser,
      codec: "h264", crf: 18, pixelFormat: "yuv420p", concurrency: process.env.REMOTION_CONCURRENCY ? (process.env.REMOTION_CONCURRENCY.endsWith("%") ? process.env.REMOTION_CONCURRENCY : Number(process.env.REMOTION_CONCURRENCY)) : null,
      onProgress: ({ progress }) => process.stdout.write(`\r${Math.round(progress * 100)}%`),
    });
    console.log(`\n${outputLocation}`);
  }
} finally {
  await browser.close({ silent: true }).catch(() => {});
}
