import { chromium } from "playwright";
import { once } from "node:events";
import { readFile, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { serve } from "../tools/serve.mjs";
import { createHash } from "node:crypto";
const stems = JSON.parse(await readFile("build/v5/M5/audio.json"));
const names = Object.keys(stems);
assert.equal(names.length, 17);
const total = Object.values(stems).reduce((n, a) => n + a.bytes, 0);
assert(total < 4e6);
for (const [n, a] of Object.entries(stems)) {
  const bytes = await readFile("dist/audio/" + n + ".ogg");
  assert.equal(createHash("sha256").update(bytes).digest("hex"), a.sha256);
  if (a.loop) assert(a.wrap < a.p9999);
}
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const errors = [];
try {
  const page = await browser.newPage({
    viewport: { width: 1366, height: 768 },
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await page.addInitScript(() => {
    window.spatial = [];
    window.cues = [];
    const create = AudioContext.prototype.createPanner;
    AudioContext.prototype.createPanner = function () {
      const p = create.call(this);
      window.spatial.push(p);
      return p;
    };
    const start = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.cues.push([this.buffer.duration, this.loop]);
      return start.apply(this, args);
    };
  });
  await page.goto(
    "http://127.0.0.1:" + server.address().port + "/#qinfang-day",
  );
  await page.waitForSelector("#stage[data-status=ready]");
  const decoded = await page.evaluate(async (names) => {
    const ctx = new OfflineAudioContext(2, 48000, 48000);
    const result = {};
    for (const key of names) {
      const r = await fetch("audio/" + key + ".ogg");
      const b = await ctx.decodeAudioData(await r.arrayBuffer());
      result[key] = [b.numberOfChannels, b.sampleRate, b.duration];
    }
    return result;
  }, names);
  for (const n of names) {
    const [ch, rate, sec] = decoded[n];
    assert.equal(ch, 2);
    assert.equal(rate, 48000);
    assert(Math.abs(sec - stems[n].seconds) < 0.015, n);
  }
  await page.click("[data-act=sound]");
  await page.waitForFunction(() => window.spatial.length >= 2);
  const headings = [];
  for (const dir of [-1, 1]) {
    for (let i = 0; i < 4; i++)
      await page.keyboard.press(dir === 1 ? "ArrowRight" : "ArrowLeft");
    await page.waitForFunction(
      (d) => window.spatial[0].context.listener.forwardX.value * d > 0.15,
      dir,
    );
    headings.push(
      await page.evaluate(
        () => window.spatial[0].context.listener.forwardX.value,
      ),
    );
  }
  await page.keyboard.press("Home");
  await page.waitForFunction(
    () => Math.abs(+document.querySelector("#stage").dataset.turn) < 0.003,
  );
  await page.click('[data-act="artifact:petals"]');
  await page.waitForSelector("dialog.note");
  await page.click("[data-act=close]");
  await page.click('[data-act="walk:ouxiang"]');
  await page.waitForSelector(
    "body[data-room=ouxiang] #stage[data-status=ready]",
  );
  await page.waitForFunction(() => window.cues.some(([n]) => n === 8));
  const playing = await page.evaluate(() => ({
    cues,
    models: spatial.map((p) => p.panningModel),
    failed: document.querySelector("#stage").dataset.audioError,
  }));
  assert.deepEqual(errors, []);
  assert(!playing.failed);
  assert(playing.cues.filter(([d]) => Math.abs(d - 2.4) < 0.02).length >= 2);
  assert(playing.models.every((m) => m === "HRTF"));
  console.log(total, headings, playing.cues);
  await writeFile(
    "build/v5/M5/decode.json",
    JSON.stringify({ total, decoded, headings, playing, errors }, null, 2),
  );
} finally {
  console.log(errors);
  await browser.close();
  server.close();
}
