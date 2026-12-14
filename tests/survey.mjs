import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { labels, anchors, obstacles, uv } from "../src/stops.js";
import { clearance } from "../src/labels.js";
import { frame, projector } from "../src/camera.js";
const out = "build/v5/M1/";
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
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [390, 844],
  ]) {
    const mobile = width === 390;
    const context = await browser.newContext({
      viewport: { width, height },
      hasTouch: mobile,
      isMobile: mobile,
      reducedMotion: "reduce",
    });
    const p = await context.newPage();
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (e) => {
      if (e.type() === "error") errors.push(e.text());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    await p.goto("http://127.0.0.1:" + server.address().port + "/");
    await p.waitForSelector("#stage[data-status=ready]");
    await p.evaluate(() => document.fonts.ready);
    await p.waitForTimeout(420);
    const ids = new Set();
    for (const i of mobile
      ? [0, -1, -1, -1, -1, 1, 1, 1, 1, 1, 1, 1, 1]
      : [0]) {
      if (i) {
        await p.keyboard.press(i > 0 ? "ArrowRight" : "ArrowLeft");
        await p.waitForTimeout(165);
      }
      const tags = await p.locator(".pin[data-site]").evaluateAll((list) =>
        list
          .filter((x) => getComputedStyle(x).visibility !== "hidden")
          .map((x) => {
            const {
              left: l,
              top: t,
              right: r,
              bottom: b,
            } = x.querySelector("span").getBoundingClientRect();
            const dot = x.querySelector(".leader");
            const { x: a, y: c } = new DOMMatrix(
              getComputedStyle(dot).transform,
            ).transformPoint(new DOMPoint(parseFloat(dot.style.width), 0));
            const pos = x.getBoundingClientRect();
            return {
              id: Number(x.dataset.site),
              l,
              t,
              r,
              b,
              dot: [pos.x + pos.width / 2 + a, pos.y + pos.height / 2 + c],
            };
          }),
      );
      let distance = 1e5;
      for (const a of tags) {
        ids.add(a.id);
        for (const b of tags)
          if (a.id !== b.id) distance = Math.min(distance, clearance(a, b));
      }
      results.push({ width, height, tags, distance });
      assert(distance >= 24);
      if (!i)
        await p.screenshot({
          path: out + "ink-" + width + ".jpg",
          quality: 95,
        });
      if (!mobile) {
        const box = frame(0, width, height, 1, [0.5, 0.5]);
        const project = projector(box, new Uint8Array(512 * 288), [0, 0]);
        for (const a of tags) {
          const [x, y] = project(anchors[a.id]);
          assert(Math.hypot(a.dot[0] - x, a.dot[1] - y) < 1.5, "seal " + a.id);
          for (const [u, v, w, h] of obstacles) {
            const [l, t] = project(uv([u, v])),
              [r, b] = project(uv([u + w, v + h]));
            assert(clearance(a, { l, t, r, b }) > 0, "protected roof " + a.id);
          }
        }
      }
    }
    console.log(
      width,
      ids.size,
      "minimum gap",
      Math.min(
        ...results.filter((r) => r.width === width).map((r) => r.distance),
      ),
      labels.filter((id) => !ids.has(id)),
    );
    assert.deepEqual([...ids].sort(), [...labels].sort());
    await context.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await writeFile(
    out + "survey.json",
    JSON.stringify({ errors, results }, null, 2),
  );
  await browser.close();
  server.close();
  server.closeAllConnections();
}
