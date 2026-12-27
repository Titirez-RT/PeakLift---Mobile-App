// npm run render: writes ../assets/demo.mp4 and ../assets/demo.gif
// npm run render -- gif: only makes the gif again, from the mp4
// npm run render -- stills 30,130 out: only saves these frames as pictures, for checking
import { bundle } from "@remotion/bundler";
import { openBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { execFileSync } from "node:child_process";
import { mkdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";

const here = import.meta.dirname;
const assets = path.join(here, "..", "assets");
const [mode, frames, out] = process.argv.slice(2);

// the 3D body needs webgl
const chromiumOptions = { gl: "angle" };

async function open() {
  const serveUrl = await bundle({ entryPoint: path.join(here, "src", "index.jsx"), publicDir: path.join(here, "..", "src", "assets") });
  return { serveUrl, composition: await selectComposition({ serveUrl, id: "demo" }) };
}

if (mode === "stills") {
  const video = await open();
  const browser = await openBrowser("chrome", { chromiumOptions });
  const queue = frames.split(",");
  const worker = async () => {
    for (let f = queue.shift(); f; f = queue.shift()) {
      await renderStill({ ...video, puppeteerInstance: browser, frame: Number(f), output: path.join(out, `f${f.padStart(3, "0")}.png`) });
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await browser.close({ silent: true });
  process.exit();
}

mkdirSync(assets, { recursive: true });
const mp4 = path.join(assets, "demo.mp4");
const gif = path.join(assets, "demo.gif");
const palette = path.join(assets, "palette.png");
if (mode !== "gif") {
  await renderMedia({ ...(await open()), chromiumOptions, codec: "h264", crf: 20, pixelFormat: "yuv420p", muted: true, imageFormat: "png", outputLocation: mp4 });
}

const ffmpeg = (...args) => execFileSync("npx", ["remotion", "ffmpeg", "-y", "-loglevel", "error", ...args], { cwd: here, stdio: "inherit", shell: process.platform === "win32" });
// the ffmpeg that comes with remotion has no fps filter, so -r sets the 15 frames per second
const scale = "scale=480:-2:flags=lanczos";
const quote = (s) => (process.platform === "win32" ? `"${s}"` : s);
ffmpeg("-i", quote(mp4), "-vf", quote(`${scale},palettegen=max_colors=160:stats_mode=full`), "-update", "1", quote(palette));
ffmpeg("-i", quote(mp4), "-i", quote(palette), "-lavfi", quote(`${scale}[v];[v][1:v]paletteuse=dither=none:diff_mode=rectangle`), "-r", "15", "-loop", "0", quote(gif));
rmSync(palette);
for (const file of [mp4, gif]) console.log(path.basename(file), `${(statSync(file).size / 1e6).toFixed(2)} MB`);
