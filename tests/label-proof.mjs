import sharp from "sharp";
import { labels, anchors, sites } from "../src/stops.js";
import assert from "node:assert/strict";
const plates = await Promise.all(
  ["day", "night"].map(async (l) =>
    sharp("dist/scenes/ink_" + l + ".webp")
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true }),
  ),
);
const composite = [];
const w = 208,
  h = 86;
for (const [i, id] of labels.entries()) {
  const [x, y] = anchors[id];
  for (const [k, im] of plates.entries()) {
    const { width, height, channels } = im.info;
    const left = Math.round(x * width) - w / 2,
      top = Math.round(y * height) - h / 2;
    assert(left >= 0 && top >= 0 && left + w <= width && top + h <= height);
    const input = await sharp(im.data, { raw: { width, height, channels } })
      .extract({ left, top, width: w, height: h })
      .composite([
        {
          input: Buffer.from(
            '<svg width="18" height="18"><circle cx="9" cy="9" r="5" stroke="#fff8e7" stroke-width="1.5" fill="#ab2815" /></svg>',
          ),
        },
      ])
      .png()
      .toBuffer();
    composite.push({
      input,
      left: ((i % 4) * 2 + k) * w,
      top: Math.floor(i / 4) * h,
    });
  }
}
console.log(labels.map((i) => sites[i][0]).join(" · "));
await sharp({
  create: { width: 8 * w, height: 4 * h, channels: 3, background: "#102322" },
})
  .composite(composite)
  .jpeg({ quality: 97 })
  .toFile("build/anchors.jpg");
