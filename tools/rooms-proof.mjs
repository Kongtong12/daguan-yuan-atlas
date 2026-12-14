// Day/night pairs at matched scale; use the decoded WebGL captures for final review.
import sharp from "sharp";
import { readFile, access, mkdir } from "node:fs/promises";
import { createHash } from "node:crypto";
import { names } from "./cast.mjs";
import assert from "node:assert/strict";
const root = "build/v5/";
await mkdir(root, { recursive: true });
const captures = process.argv.includes("--native");
const w = 1344,
  h = 756,
  gap = 10;
const frames = [];
const hash = (data) => createHash("sha256").update(data).digest("hex");
const parse = async (f) => JSON.parse(await readFile(f));
const verify = await parse(root + "portraits_13_audit.json");
for (const [i, key] of ["xiao", "yi", "heng"].entries()) {
  const main = "originals/" + names[i] + ".png";
  assert.equal(hash(await readFile(main)), verify[i].sha256);
  assert.deepEqual(
    (await parse("originals/prompts/" + key + "-study.json")).refs,
    [main],
  );
  for (const [j, period] of ["day", "night"].entries()) {
    const k = key + "_4_" + period;
    const source = "originals/scenes/" + k + ".png";
    const log = await parse("originals/prompts/" + k + ".json");
    if (j === 1) {
      assert.deepEqual(log.refs, ["originals/scenes/" + key + "_4_day.png"]);
    } else {
      // Follow the identity plate through the intermediate mirror/table take.
      const first = "originals/archive/before_rain/";
      const intermediate = key !== "xiao";
      const original = intermediate
        ? await parse(first + "prompts/" + key + "-first.json")
        : log;
      const portrait =
        key === "yi" ? "originals/negatives/baoyu_book/face.png" : main;
      if (key === "yi")
        assert.equal(
          hash(await readFile(portrait)),
          (await parse("originals/prompts/baoyu_book.json")).nativeLayers[0]
            .sha256,
        );
      assert.deepEqual(original.refs, [
        portrait,
        first + "scenes/" + k + ".png",
      ]);
      if (intermediate)
        assert.deepEqual(log.refs, [
          ...(key === "yi" ? [portrait] : []),
          first + "scenes/" + key + "-first.png",
        ]);
    }
    for (const ref of log.refs) await access(ref);
    const path = captures ? root + "M5/native-" + k + ".png" : source;
    const { width, height } = await sharp(path).metadata();
    if (captures) assert.deepEqual([width, height], [2560, 1440]);
    frames.push({
      input: await sharp(path).resize(w, h).png().toBuffer(),
      left: j * (w + gap),
      top: i * (h + gap),
    });
  }
}
await sharp({
  create: {
    width: w * 2 + gap,
    height: h * 3 + gap * 2,
    channels: 3,
    background: "#132220",
  },
})
  .composite(frames)
  .jpeg({ quality: 97, chromaSubsampling: "4:4:4" })
  .toFile(root + "rooms_v5_audit.jpg");
