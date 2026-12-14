// Exercise the real loading, compositor and speaker graph. Advance the RAF
// clock more rapidly during the steady holds, keeping all 53 cuts and captions.
import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { tours } from "../src/graph.js";
import { setup } from "../src/scenes.js";
import assert from "node:assert/strict";
import { writeFile, mkdir } from "node:fs/promises";
const out = "build/v5/M3/";
await mkdir(out, { recursive: true });
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const errors = [],
  results = [];
try {
  const p = await browser.newPage({ viewport: { width: 1100, height: 690 } });
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
  await p.addInitScript(() => {
    const frame = window.requestAnimationFrame.bind(window);
    let offset = 0;
    window.trace = [];
    window.requestAnimationFrame = (fn) =>
      frame((t) => {
        const scene = document.querySelector("#stage");
        if (
          scene?.dataset.status === "ready" &&
          scene.hasAttribute("data-reel") &&
          !window.realtime
        )
          offset += 1170;
        fn(t + offset);
        const line = document.querySelector("#subtitles span");
        if (!line || !scene) return;
        const { scene: name, reel, turn } = scene.dataset;
        const entry = (window.trace[+reel] ??= {
          name,
          text: line.textContent,
          chapter: +line.dataset.chapter,
          angles: [],
        });
        entry.angles.push(+turn);
      });
  });
  await p.goto("http://127.0.0.1:" + server.address().port + "/");
  await p.waitForSelector("#stage[data-status=ready]");
  for (const [index, tour] of tours.entries()) {
    await p.evaluate(() => {
      window.trace = [];
      window.realtime = false;
    });
    await p.click("[data-act=wander]");
    await p.click('[data-act="tour:' + index + '"]');
    await p.waitForSelector(".wandering #subtitles span");
    await p.waitForSelector("body:not(.wandering) #stage[data-status=ready]", {
      timeout: 160000,
    });
    const steps = await p.evaluate(() => trace);
    assert.equal(steps.length, tour.scenes.length);
    for (const [
      i,
      { room, act, night, text, chapter },
    ] of tour.scenes.entries()) {
      const target = setup(room, act),
        real = steps[i];
      assert.equal(real.name, target.name + (night ? "_night" : "_day"));
      assert.equal(real.text, text);
      assert.equal(real.chapter, chapter);
      if (target.wide)
        assert(
          Math.max(...real.angles) - Math.min(...real.angles) > 1.55,
          real.name,
        );
    }
    console.log(tour.name, steps.length, "captions");
    results.push(steps);
  }
  await p.evaluate(() => {
    window.realtime = true;
    window.trace = [];
  });
  await p.click("[data-act=wander]");
  await p.click('[data-act="tour:0"]');
  await p.waitForFunction(
    () => +document.querySelector("#subtitles").style.opacity > 0.95,
  );
  await p.screenshot({ path: out + "cinema.jpg", quality: 96 });
  const before = await p.evaluate(
    () => +document.querySelector("#stage").dataset.turn,
  );
  assert.equal(await p.locator("button:visible").count(), 0);
  await p.mouse.click(550, 230);
  await p.waitForSelector("body:not(.wandering) [data-act=back]");
  const after = await p.evaluate(
    () => +document.querySelector("#stage").dataset.turn,
  );
  assert(Math.abs(after - before) < 0.2);
  assert.equal(
    await p.locator("#stage").getAttribute("data-scene"),
    "qinfang_day",
  );
  assert.equal(
    await p.locator("#stage").getAttribute("data-audio-error"),
    null,
  );
  assert.deepEqual(errors, []);
  await writeFile(
    out + "cinema.json",
    JSON.stringify({ results, before, after, errors }, null, 2),
  );
} finally {
  console.log(errors);
  await browser.close();
  server.close();
}
