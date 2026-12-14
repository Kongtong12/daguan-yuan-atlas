import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import sharp from "sharp";
import { names } from "../tools/cast.mjs";
import { inscriptions } from "../src/plaques.js";
const data = async (name) => JSON.parse(await readFile(name));
const hash = async (name) =>
  createHash("sha256")
    .update(await readFile(name))
    .digest("hex");
test("三主角及十钗的原片、封面、微动、归档互相校验", async () => {
  const cast = await data("build/v5/portraits_13_audit.json");
  const frames = await data("build/v5/cast-motion.json");
  assert.deepEqual(
    cast.map((x) => x.key),
    names,
  );
  for (const { key, sha256, integrity } of cast) {
    const file = "originals/" + key + ".png";
    assert.equal(await hash(file), sha256);
    assert.notEqual(
      await hash("originals/archive/v5_80s_rejected/" + key + ".png"),
      sha256,
    );
    for (const path of [file, "public/" + key + ".webp"]) {
      const { width, height } = await sharp(path).metadata();
      assert.deepEqual([width, height], [1536, 2048]);
    }
    assert.equal(await hash("public/" + key + ".webm"), frames[key].sha256);
    assert.deepEqual(frames[key].pixels, [768, 1024]);
    assert.equal(frames[key].duration, 4);
    assert(frames[key].first_frame_psnr > 31);
    if (key === names[0] || key === names[2]) assert(integrity.face);
    if (key === names[2]) assert(integrity.lock);
  }
});
test("四幕分院与水榭、雪阁逐一匹配对应原片", async () => {
  const original = await data("originals/archive/v4_scenes/credits.json");
  const current = await data("public/movies/credits.json");
  const renewed = new Set(
    [
      "xiao_4_day",
      "xiao_4_night",
      "yi_4_day",
      "yi_4_night",
      "heng_4_day",
      "heng_4_night",
      "ouxiang",
      "luxue",
      "qinfang",
      "daoxiang",
      "taixu",
      "heng_2",
    ].map((x) => x + "_loop"),
  );
  assert.equal(Object.keys(current).length, 26);
  for (const [key, record] of Object.entries(current)) {
    assert.equal(
      renewed.has(key),
      record.sha256 !== original[key]?.sha256,
      key,
    );
    assert.equal(await hash("public/movies/" + key + ".webm"), record.sha256);
    for (const [stem, checksum] of Object.entries(record.inputs))
      assert.equal(
        await hash("originals/scenes/" + stem + ".png"),
        checksum,
        stem,
      );
  }
  assert.deepEqual(Object.keys(current.ouxiang_loop.inputs), ["ouxiang_night"]);
  assert.deepEqual(Object.keys(current.luxue_loop.inputs), ["luxue_night"]);
  assert.equal(
    await hash("originals/scenes/ouxiang_day.png"),
    await hash("originals/archive/v4_scenes/ouxiang_day.png"),
  );
  assert.deepEqual(
    Object.values(inscriptions)
      .flat()
      .map((row) => row[0]),
    ["有凤来仪", "省亲别墅", "顾恩思义"],
  );
});

test("潇湘馆以原图册黛玉为面容依据，八幅新作各有出处和交付件", async () => {
  const ref = "originals/archive/portraits/daiyu_book.png";
  assert.equal(
    await hash(ref),
    "d203007211d48418dee474b065490f395302c40c4a9cfbe990c2e457bbd93911",
  );
  assert.equal(
    await hash("dist/daiyu_book.webp"),
    "71941f187ea591ec3c3200fe944373e4a33e02eff9a0325d53a72473852a3520",
  );
  const { books, plates, imagePath, startAt } = await import("../src/acts.js");
  const fresh = new Set();
  for (const [id, book] of Object.entries(books)) {
    for (const [n, step] of book.steps.entries()) {
      assert.deepEqual(startAt("#" + id + "-" + (n + 1)), {
        mode: id,
        index: n,
      });
      const [name, x, w] = plates[step.key];
      assert((x >= w / 2 && x <= 1 - w / 2) || step.key === "sunCourt");
      assert((await readFile("dist/" + imagePath(step.key))).length > 10000);
      if (name.startsWith("xiao_")) continue;
      const prompt = await data("originals/prompts/rain-" + name + ".json");
      if (["arrival", "look", "parrot"].includes(name))
        assert.equal(prompt.refs[0], ref);
      for (const file of prompt.refs) assert((await readFile(file)).length > 0);
      const pic = await sharp("dist/" + imagePath(step.key)).metadata();
      assert(
        pic.width >= 1500 && Math.abs(pic.width / pic.height - 16 / 9) < 0.05,
      );
      fresh.add(name);
    }
  }
  assert.equal(fresh.size, 8);
  assert.equal(
    books.rain.steps.reduce((v, x) => v + x.seconds, 0),
    211,
  );
  for (const bad of ["#rain-0", "#rain-15", "#memory-4", "#spring-5", "#rainy"])
    assert.equal(startAt(bad), undefined);
});
