import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const dest = "originals/iterations/references/";
await mkdir(dest, { recursive: true });
for (const name of process.argv.slice(2)) {
  assert(/^[a-z0-9_]+$/.test(name));
  for (const t of ["day", "night"]) {
    const k = name + "_" + t;
    await sharp("originals/scenes/" + k + ".png")
      .resize(1280, 720, { fit: "fill" })
      .extend({
        left: 224,
        right: 224,
        top: 0,
        bottom: 0,
        background: "#838382",
      })
      .png()
      .toFile(dest + k + "-guide.png");
  }
}
