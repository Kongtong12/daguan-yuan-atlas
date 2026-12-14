// Register only the three small jewellery patches supplied by the retouch.
// All pixels outside these matte bounds remain on the original negative.
import sharp from "sharp";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import assert from "node:assert/strict";
const hand = "originals/iterations/baochai-retouch";
const source = "originals/archive/portraits/baochai_book.png";
const work = "build/v5/work/";
await mkdir(work, { recursive: true });
const { data, info } = await sharp(source)
  .raw()
  .toBuffer({ resolveWithObject: true });
const edit = await sharp(hand + ".png")
  .raw()
  .toBuffer();
assert.equal(data.length, edit.length);
const areas = [
  [138, 18, 413, 345, 22],
  [690, 72, 915, 249, 22],
  [344, 589, 429, 776, 12],
];
for (const [x0, y0, x1, y1, edge] of areas) {
  for (let y = y0; y < y1; y++)
    for (let x = x0; x < x1; x++) {
      const k = (y * info.width + x) * 3;
      const a = Math.min(1, Math.min(x - x0, y - y0, x1 - x, y1 - y) / edge);
      const opacity = a * a * (3 - 2 * a);
      for (let c = 0; c < 3; c++)
        data[k + c] = Math.round(
          edit[k + c] * opacity + data[k + c] * (1 - opacity),
        );
    }
}
const base = work + "baochai_book";
await sharp(data, { raw: info })
  .png()
  .toFile(base + ".png");
const { prompt } = JSON.parse(await readFile(hand + ".json"));
await writeFile(
  base + ".json",
  JSON.stringify(
    { name: "baochai_book", prompt, refs: [source, hand + ".png"], areas },
    null,
    2,
  ),
);
