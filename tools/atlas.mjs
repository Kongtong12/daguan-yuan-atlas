import {
  water,
  widths,
  points,
  coord,
  paths,
  ponds,
  galleries,
  backBridge,
  stairs,
} from "../src/garden.js";
import { mkdir, writeFile, readFile, stat, cp, unlink } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import sharp from "sharp";
import { createHash } from "node:crypto";
const dir = "build/atlas";
const list = (a) => JSON.stringify(a).replaceAll("[", "{").replaceAll("]", "}");
const data =
  [
    "Line sites=" + list(points),
    "vector<Line> canals=" + list(water.map((a) => a.map(coord))),
    "vector<vector<double>> widths=" + list(widths),
    "vector<array<double,4>> lakes=" + list(ponds),
    "vector<Line> roads=" + list(paths.map((a) => a.map(coord))),
    "vector<Line> galleries=" + list(galleries.map((a) => a.map(coord))),
    "Line bamboo=" + list(backBridge.slice(0, 6).map(coord)),
    "Line stairs=" + list(stairs.map(coord)),
  ].join(";\n") + ";\n";
const plates = JSON.parse(await readFile("tools/plates.json", "utf8"));
async function mount(s) {
  const parts = [];
  for (const [name, [x, y, w, h, close = 0]] of Object.entries(plates)) {
    const src = "originals/atlas/" + name + ".png";
    if (!(await stat(src).catch(() => null))) {
      if (process.argv.includes("--proof")) continue;
      throw new Error("缺少分区画稿 " + name);
    }
    const width = Math.ceil(w * s),
      height = Math.ceil(h * s);
    const path = dir + "/" + name + ".raw";
    await sharp(src)
      .resize(width, height, { fit: "fill", kernel: "lanczos3" })
      .removeAlpha()
      .raw()
      .toBuffer()
      .then((buf) => writeFile(path, buf));
    parts.push([name, x, y, w, h, width, height, close].join(" "));
  }
  await writeFile(dir + "/plates.txt", parts.join("\n"));
}
async function render(scale, paint = true) {
  await mkdir(dir, { recursive: true });
  await writeFile(dir + "/layout.inc", data);
  execFileSync(
    "g++",
    [
      "-std=c++17",
      "-O3",
      "-fopenmp",
      "-I" + dir,
      "tools/garden.cpp",
      "-l:libcairo.so.2",
      "-o",
      dir + "/garden",
    ],
    { stdio: "inherit" },
  );
  if (paint) await mount(scale);
  execFileSync("./" + dir + "/garden", [String(scale)], {
    stdio: "inherit",
    env: { ...process.env, ...(paint ? { DGY_PRINT: "1" } : {}) },
  });
  if (paint)
    for (const n of Object.keys(plates))
      await unlink(dir + "/" + n + ".raw").catch(() => {});
}
const input = (s) => ({
  raw: { width: 2048 * s, height: 1152 * s, channels: 3 },
});
if (process.argv.includes("--study") || process.argv.includes("--proof")) {
  const s = Number(process.argv.at(-1)) || 1;
  await render(s, process.argv.includes("--proof"));
  for (const name of ["day", "night"])
    await sharp(await readFile(dir + "/" + name + ".rgb"), input(s))
      .png()
      .toFile(
        dir +
          "/" +
          name +
          (process.argv.includes("--proof") ? "-proof" : "") +
          ".png",
      );
}
// Two pixels of overlap allow bilinear sampling at independent tile edges.
async function pyramid(name, src, out) {
  const raw = await readFile(src);
  for (const width of [16384, 8192, 4096]) {
    const height = (width * 9) / 16;
    const bytes =
      width === 16384
        ? raw
        : await sharp(raw, input(8)).resize(width).raw().toBuffer();
    const folder = out + "/tiles/" + name + "/" + width;
    await mkdir(folder, { recursive: true });
    const tasks = [];
    for (let y = 0; y < height; y += 512)
      for (let x = 0; x < width; x += 512) tasks.push([x, y]);
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        while (tasks.length) {
          const [x, y] = tasks.pop();
          const tile = Buffer.allocUnsafe(516 * 516 * 3);
          for (let j = 0; j < 516; j++) {
            const row = Math.max(0, Math.min(y + j - 2, height - 1)) * width;
            const start = row + Math.max(0, x - 2),
              stop = row + Math.min(width, x + 514);
            const pos = 516 * j;
            bytes.copy(tile, (pos + (x ? 0 : 2)) * 3, start * 3, stop * 3);
            if (!x)
              tile.fill(
                bytes.subarray(start * 3, start * 3 + 3),
                pos * 3,
                pos * 3 + 6,
              );
            if (x + 512 === width)
              tile.fill(
                bytes.subarray(stop * 3 - 3, stop * 3),
                (pos + 514) * 3,
                (pos + 516) * 3,
              );
          }
          await sharp(tile, { raw: { width: 516, height: 516, channels: 3 } })
            .webp({ quality: 92, effort: 3 })
            .toFile(folder + "/" + x / 512 + "-" + y / 512 + ".webp");
        }
      }),
    );
  }
  await sharp(raw, input(8))
    .resize(2560)
    .webp({ quality: 96, effort: 5 })
    .toFile(out + "/ink_" + name + ".webp");
}
export async function prepareAtlas() {
  const key = createHash("sha256")
    .update(data)
    .update(await readFile("tools/garden.cpp"))
    .update(await readFile("tools/atlas.mjs"))
    .update(await readFile("tools/mosaic.h"))
    .update(JSON.stringify(plates));
  for (const name in plates)
    key.update(await readFile("originals/atlas/" + name + ".png"));
  const tag = key.digest("hex");
  const out = dir + "/print";
  if (
    (await readFile(out + "/version", "utf8").catch(() => "")) !== tag ||
    !(await stat(out + "/tiles/night/16384/31-17.webp").catch(() => null))
  ) {
    console.log("绘制十倍园域 · 昼夜同版");
    await render(8);
    await mkdir(out, { recursive: true });
    for (const name of ["day", "night"]) {
      console.log("分幅 · " + name);
      const file = dir + "/" + name + ".rgb";
      await pyramid(name, file, out);
      await unlink(file);
    }
    await sharp(await readFile(dir + "/normal.rgb"), {
      raw: { width: 2560, height: 1440, channels: 3 },
    })
      .webp({ lossless: true })
      .toFile(out + "/jade-normal.webp");
    await cp(dir + "/ink.r8", out + "/ink.r8");
    await writeFile(out + "/version", tag);
  }
  return out;
}
if (process.argv.includes("--print")) await prepareAtlas();
