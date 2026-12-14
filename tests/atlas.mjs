import assert from "node:assert/strict";
import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { writeFile } from "node:fs/promises";
import { uv } from "../src/garden.js";
import { frame } from "../src/camera.js";
const web = serve(0);
await once(web, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const errors = [],
  report = [];
try {
  for (const [width, height, flat] of [
    [1920, 1080, false],
    [390, 844, false],
    [1366, 768, true],
  ]) {
    const page = await browser.newPage({
      viewport: { width, height },
      reducedMotion: "reduce",
      deviceScaleFactor: width === 390 ? 2 : 1,
    });
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (/INVALID|ERROR:|compile failed|failed to load/i.test(m.text()))
        errors.push(m.text().slice(0, 300));
    });
    if (flat)
      await page.addInitScript(() => {
        const original = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function (name, ...args) {
          return name === "webgl2" ? null : original.call(this, name, ...args);
        };
      });
    await page.goto("http://127.0.0.1:" + web.address().port + "/");
    const stage = page.locator("#stage");
    const info = () => stage.evaluate((el) => ({ ...el.dataset }));
    const click = async (id) =>
      page
        .locator('[data-act="' + id + '"]')
        .first()
        .evaluate((el) => el.click());
    const wait = async (zoom) =>
      page.waitForFunction(
        (z) => {
          const d = document.getElementById("stage").dataset;
          if (!d.tiles || Number(d.zoom) !== z) return false;
          const [a, b] = d.tiles.split("/").map(Number);
          return a === b && (z === 1 || a > 0);
        },
        zoom,
        { timeout: 18000 },
      );
    const photo = async (n) =>
      page.screenshot({
        path: "build/atlas/" + n + "-" + width + ".jpg",
        quality: 97,
      });
    await wait(1);
    const locator = page.locator("#locator");
    assert.equal(await locator.isVisible(), false);
    assert.equal((await info()).backend, flat ? "static" : "webgl2");
    await photo("map");
    let focus = [0.5, 0.5],
      zoom = 1;
    async function look(id) {
      const old = frame(0, width, height, zoom, focus);
      const anchor = uv(id);
      const cursor = anchor.map(
        (p, k) => old.mid[k] + (p - old.focus[k]) * old.size[k],
      );
      const point = cursor.map((v, k) =>
        Math.min([width, height][k] - 15, Math.max(15, v)),
      );
      await stage.evaluate(
        (el, [x, y]) =>
          el.dispatchEvent(
            new WheelEvent("wheel", {
              clientX: x,
              clientY: y,
              deltaY: -2800,
              bubbles: true,
              cancelable: true,
            }),
          ),
        point,
      );
      await wait(8);
      const box = frame(0, width, height, 8, focus);
      focus = old.focus.map(
        (v, i) =>
          v + (point[i] - old.mid[i]) * (1 / old.size[i] - 1 / box.size[i]),
      );
      focus = frame(0, width, height, 8, focus).focus;
      zoom = 8;
      const dx = (focus[0] - anchor[0]) * box.size[0],
        dy = (focus[1] - anchor[1]) * box.size[1];

      await page.mouse.move(width / 2, height / 2);
      await page.mouse.down();
      await page.mouse.move(width / 2 + dx, height / 2 + dy, { steps: 5 });
      await page.mouse.up();
      await page.waitForTimeout(240);
      await wait(8);
      focus = frame(0, width, height, 8, anchor).focus;
      let item = await info();
      assert.equal(Number(item.resolution), 16384);
      report.push({
        width,
        id,
        tiles: item.tiles,
        level: item.resolution,
        backend: item.backend,
      });
      await photo("detail-" + id);
    }
    for (const id of [16, 6]) {
      await look(id);
      if (id === 16) {
        await click("weather");
        await page.waitForFunction(
          () => document.querySelector("#stage").dataset.scene === "ink_night",
          null,
          { timeout: 5000 },
        );
        await page.waitForTimeout(450);
        await wait(8);
        await photo("moon");
        await click("weather");
        await page.waitForTimeout(300);
      }
      assert(await locator.isVisible());
      await locator.click({ position: { x: 22, y: 22 } });
      await page.waitForTimeout(250);
      await wait(8);
      const left = await locator
        .locator("span")
        .evaluate((e) => parseFloat(e.style.left));
      assert(left < 30);
      await click("reset");
      await wait(1);
      focus = [0.5, 0.5];
      zoom = 1;
    }
    for (const n of [1, 2, 4, 5]) {
      await click((n === 1 ? "layer:" : "switch:") + n);
      await page.waitForSelector('aside[data-layer="' + n + '"]');
      await click("shift:1");
      assert.equal(
        await locator.evaluate((el) => getComputedStyle(el).display),
        "none",
      );
      await photo("walk-" + n);
    }
    await page.close();
    console.log(width, report.slice(-2), errors);
  }
  assert.deepEqual(errors, []);
  await writeFile("build/atlas/browser.json", JSON.stringify(report, null, 2));
} finally {
  await browser.close();
  web.close();
}
