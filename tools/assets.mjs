import sharp from "sharp";
import assert from "node:assert/strict";
import { names } from "./cast.mjs";
for (const key of names) {
  const src = sharp("originals/" + key + ".png");
  const { width, height } = await src.metadata();
  assert(width >= 1536 && height >= 2048 && width * 4 === height * 3, key);
  await src
    .webp({ quality: 96, effort: 5, smartSubsample: true })
    .toFile("public/" + key + ".webp");
}
