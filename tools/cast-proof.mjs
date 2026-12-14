import { names } from "./cast.mjs";
import sharp from "sharp";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import assert from "node:assert/strict";
import { people } from "../src/book.js";
const out = "build/v5/";
await mkdir(out, { recursive: true });
const sheets = [],
  report = [];
const gap = 12;
const cell = 450;
const hash = (x) => createHash("sha256").update(x).digest("hex");
for (const [i, key] of names.entries()) {
  const path = "originals/" + key + ".png";
  const raw = await readFile(path);
  const src = sharp(raw);
  const { width, height } = await src.metadata();
  const log = JSON.parse(await readFile("originals/prompts/" + key + ".json"));
  assert(
    width >= 1536 &&
      height >= 2048 &&
      width * 4 === height * 3 &&
      log.sha256 === hash(raw),
  );
  const plate = log.nativeLayers[0];
  const [x, y] = log.faceOrigin;
  const [w, h] = plate.native;
  const cropped = { left: x + 36, top: y + 36, width: w - 72, height: h - 72 };
  const check = await sharp(plate.asset)
    .removeAlpha()
    .extract({ ...cropped, left: 36, top: 36 })
    .raw()
    .toBuffer();
  assert(
    check.equals(
      await sharp(raw).removeAlpha().extract(cropped).raw().toBuffer(),
    ),
  );
  for (const layer of log.nativeLayers)
    assert.equal(layer.sha256, hash(await readFile(layer.asset)));
  const integrity = {};
  if (i === 0 || i === 2) {
    const mother = "originals/archive/portraits/" + key + ".png";
    if (i === 0) assert.equal(hash(await readFile(mother)), plate.sha256);
    for (const [part, left, top, width, height] of i === 0
      ? [["face", 238, 287, 640, 630]]
      : [
          ["face", 430, 298, 420, 540],
          ["lock", 480, 960, 360, 402],
        ]) {
      const template = await sharp(mother)
        .extract({ left, top, width, height })
        .raw()
        .toBuffer();
      const final = await sharp(raw)
        .extract({ left: x + left, top: y + top, width, height })
        .raw()
        .toBuffer();
      assert.deepEqual(hash(template), hash(final), key + " / " + part);
      integrity[part] = { left, top, width, height, sha256: hash(template) };
    }
  } else if ([1, 4, 6, 7].includes(i)) {
    const draft = i === 4 ? "4-first" : key;
    assert.deepEqual(plate.refs, [
      "originals/archive/before_rain/" + draft + ".png",
    ]);
    assert.notEqual(
      hash(raw),
      hash(await readFile("originals/archive/before_rain/" + key + ".png")),
    );
  } else {
    assert.deepEqual(
      plate.refs.slice(0, 2),
      ["daiyu", "baochai"].map(
        (n) => "originals/archive/portraits/" + n + "_book.png",
      ),
    );
  }
  for (const row of log.nativeLayers) {
    assert(
      !/1980|vintage|retro TV|87版|v5_80s_rejected|80 年代/i.test(
        JSON.stringify(row),
      ),
    );
    for (const ref of row.refs) await readFile(ref);
  }
  report.push({
    integrity,
    key,
    name: people[i].name,
    width,
    height,
    sha256: hash(raw),
    nativeCentre: cropped,
  });
  const big = i < 3;
  const cw = big ? 762 : cell,
    ch = (cw * 4) / 3;
  const start = big ? i * (cw + gap) : ((i - 3) % 5) * (cw + gap);
  const top = big ? 0 : 1028 + Math.floor((i - 3) / 5) * (ch + gap);
  sheets.push({
    input: await src.resize(cw, ch).png().toBuffer(),
    left: start,
    top,
  });
}
assert.equal(new Set(report.map((r) => r.sha256)).size, 13);
await sharp({
  create: { width: 2310, height: 2240, channels: 3, background: "#1c2420" },
})
  .composite(sheets)
  .jpeg({ quality: 97, chromaSubsampling: "4:4:4" })
  .toFile(out + "portraits_13_audit.jpg");
await writeFile(
  out + "portraits_13_audit.json",
  JSON.stringify(report, null, 2),
);
