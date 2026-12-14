import { names } from "./cast.mjs";
import { createWriteStream } from "node:fs";
import { pipeline } from "node:stream/promises";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
const path = "build/depth/";
execFileSync("g++", [
  "-O3",
  "-std=c++17",
  "tools/portrait.cpp",
  "-o",
  path + "portrait",
]);

const work = Array.from({ length: 13 }, (_, i) => i);
async function run() {
  while (work.length) {
    const i = work.shift(),
      n = names[i];
    const base = path + n;
    const img = sharp("public/" + n + ".webp");
    const { width, height } = await img.metadata();
    const w = 768;
    const h = Math.round((height * w) / width / 2) * 2;
    await writeFile(
      base + ".rgb",
      await img.resize(w, h, { fit: "fill" }).removeAlpha().raw().toBuffer(),
    );
    const render = spawn(
      path + "portrait",
      [base + ".rgb", base + ".f32", w, h, i],
      { stdio: ["ignore", "pipe", "inherit"] },
    );
    const target = createWriteStream(base + ".film");
    await Promise.all([
      pipeline(render.stdout, target),
      once(render, "close").then(([code]) => {
        if (code) throw Error(n);
      }),
    ]);
    await writeFile(base + ".size", w + " " + h);
    console.log(n, w, h);
  }
}
await Promise.all([run(), run()]);
