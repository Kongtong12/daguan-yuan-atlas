// Assemble a single native 1536 × 2048 negative. No layer is enlarged.
// The face and the middle of the costume are always the original film plate.
import sharp from "sharp";
import { readFile, writeFile, copyFile, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
const w = 1536,
  h = 2048;
const hash = async (file) =>
  createHash("sha256")
    .update(await readFile(file))
    .digest("hex");
const work = "build/v5/work/";
const targets = process.argv.slice(3);
const mode = process.argv[2];
assert(
  ["guides", "lower", "finish", "rebuild"].includes(mode),
  "guides | lower | finish | rebuild",
);
if (!targets.length && mode === "rebuild")
  targets.push(...(await import("./cast.mjs")).names);
assert(targets.length);
const smooth = (x) => {
  const a = Math.min(1, Math.max(0, x));
  return a * a * (3 - 2 * a);
};
const grey = { r: 126, g: 126, b: 126 };
const canvas = (width, height) =>
  sharp({ create: { width, height, channels: 3, background: grey } });
for (const spec of targets) {
  const [key, pick = key] = spec.split("=");
  const dir = "originals/negatives/" + key + "/";
  await mkdir(dir, { recursive: true });
  const take = async (dest, src) => {
    await copyFile(work + src + ".png", dir + dest + ".png");
    await copyFile(work + src + ".json", dir + dest + ".json");
  };
  if (mode === "guides") await take("face", pick);
  const face = dir + "face.png";
  const { width: fw, height: fh } = await sharp(face).metadata();
  assert(fw > 820 && fh > 1280 && fw < w && fh < h);
  const fx = Math.floor((w - fw) / 2),
    fy = Math.min(130, Math.round((h - fh) * 0.25));
  const vf = await sharp(face).removeAlpha().raw().toBuffer();
  const fill = async (X, Y, W, H, path) => {
    const l = Math.max(X, fx),
      t = Math.max(Y, fy),
      r = Math.min(X + W, fx + fw),
      b = Math.min(Y + H, fy + fh);
    const input = await sharp(face)
      .extract({ left: l - fx, top: t - fy, width: r - l, height: b - t })
      .png()
      .toBuffer();
    await canvas(W, H)
      .composite([{ input, left: l - X, top: t - Y }])
      .png()
      .toFile(path);
  };
  const tw = 1086,
    th = 1448;
  if (mode === "guides") {
    await fill(0, 0, tw, th, dir + "west-guide.png");
    await fill(w - tw, 0, tw, th, dir + "east-guide.png");
    continue;
  }
  if (mode === "lower")
    for (const side of ["west", "east"]) await take(side, key + "-" + side);
  if (mode === "finish") await take("lower", key + "-lower");
  const sheet = Buffer.alloc(w * h * 3, 126);
  const sizes = { face: [fw, fh] };
  async function layer(side) {
    const { data, info } = await sharp(dir + side + ".png")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const { width, height } = info;
    sizes[side] = [width, height];
    const bottom = side === "lower";
    const ww = bottom ? w : tw,
      hh = bottom ? 1024 : th;
    assert(
      Math.abs(width / height - ww / hh) < 0.035,
      side + " " + key + " " + width + " " + height,
    );
    const ox = side === "east" ? w - width : 0,
      oy = bottom ? h - height : 0;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const X = ox + x,
          Y = oy + y;
        if (X < 0 || X >= w || Y >= h) continue;
        const l = (y * width + x) * 3,
          k = (Y * w + X) * 3;
        const a = bottom
          ? smooth((Y - 1320) / 100)
          : side === "east"
            ? smooth((X - 700) / 136)
            : 1;
        for (let c = 0; c < 3; c++)
          sheet[k + c] = Math.round(data[l + c] * a + sheet[k + c] * (1 - a));
      }
    }
  }
  function centre() {
    for (let y = 0; y < fh; y++)
      for (let x = 0; x < fw; x++) {
        const j = (y * fw + x) * 3,
          k = ((fy + y) * w + fx + x) * 3;
        const a =
          mode === "lower" && fy + y > th - 20
            ? 1
            : smooth(Math.min(y, x, fw - 1 - x, fh - 1 - y) / 36);
        for (let c = 0; c < 3; c++)
          sheet[k + c] = Math.round(vf[j + c] * a + sheet[k + c] * (1 - a));
      }
  }
  await layer("west");
  await layer("east");
  if (mode === "lower") {
    centre();
    await sharp(sheet, { raw: { width: w, height: h, channels: 3 } })
      .resize(384)
      .jpeg({ quality: 94 })
      .toFile(work + key + "-draft.jpg");
    const input = await sharp(sheet, {
      raw: { width: w, height: h, channels: 3 },
    })
      .extract({ left: 0, top: 1024, width: w, height: 1024 })
      .png()
      .toBuffer();
    await canvas(w, 1024)
      .composite([{ input, top: 0, left: 0 }])
      .png()
      .toFile(dir + "lower-guide.png");
    continue;
  }
  await layer("lower");
  centre();
  const path = "originals/" + key + ".png";
  await sharp(sheet, { raw: { width: w, height: h, channels: 3 } })
    .png()
    .toFile(path);
  for (let y = 36; y < fh - 36; y++) {
    const len = (fw - 72) * 3,
      l = (y * fw + 36) * 3,
      k = ((fy + y) * w + fx + 36) * 3;
    assert(sheet.subarray(k, k + len).equals(vf.subarray(l, l + len)));
  }
  const records = [];
  for (const id of ["face", "west", "east", "lower"]) {
    const asset = dir + id + ".png";
    const log = JSON.parse(await readFile(dir + id + ".json"));
    records.push({
      ...log,
      asset,
      sha256: await hash(asset),
      native: sizes[id],
    });
  }
  await writeFile(
    "originals/prompts/" + key + ".json",
    JSON.stringify(
      {
        name: key,
        prompt: records[0].prompt,
        refs: records[0].refs,
        canvas: [w, h],
        faceOrigin: [fx, fy],
        nativeLayers: records,
        sha256: await hash(path),
      },
      null,
      2,
    ) + "\n",
  );
}
