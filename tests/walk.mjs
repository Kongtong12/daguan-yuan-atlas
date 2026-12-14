import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { graph } from "../src/graph.js";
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
  for (const [width, height] of [
    [1920, 1080],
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
    p.setDefaultTimeout(12000);
    const act = async (name) =>
      p
        .locator('[data-act="' + name + '"]')
        .first()
        [mobile ? "tap" : "click"]();
    const ready = async (key) =>
      p.waitForSelector(
        'body[data-room="' + key + '"] #stage[data-status=ready]',
      );
    const snap = async (key) =>
      p.screenshot({ path: out + key + "-" + width + ".jpg", quality: 93 });
    await p.goto("http://127.0.0.1:" + server.address().port + "/#qinfang-day");
    await ready("qinfang");
    await p.waitForTimeout(350);
    await p.evaluate(() => {
      window.trace = [];
      new MutationObserver(() =>
        window.trace.push(document.body.dataset.room),
      ).observe(document.body, { attributeFilter: ["data-room"] });
    });
    for (const key of [
      "qinfang",
      "xiao",
      "ziling",
      "qiushuang",
      "daoxiang",
      "daguan",
      "heng",
      "longcui",
      "luxue",
      "yi",
      "fengjie",
      "qinfang",
      "ouxiang",
      "nuanxiang",
      "heng",
      "daguan",
      "taixu",
    ]) {
      if ((await p.locator("body").getAttribute("data-room")) !== key)
        await act("walk:" + key);
      await ready(key);
      const visible = await p
        .locator(".road,button[data-act=back]")
        .evaluateAll((items) =>
          items.map((el) => {
            const { x, y, width, height } = el.getBoundingClientRect();
            return [
              el.dataset.act,
              el.contains(
                document.elementFromPoint(x + width / 2, y + height / 2),
              ),
            ];
          }),
        );
      assert.equal(visible.length, graph[key].length + 1);
      assert(
        visible.every((v) => v[1]),
        key + JSON.stringify(visible),
      );
      if (["qinfang", "xiao", "daguan", "ouxiang"].includes(key))
        await snap(key);
      console.log("walk", width, key);
    }
    const trace = await p.evaluate(() => window.trace);
    assert(!trace.includes(""));
    await act("back");
    await ready("");
    await act("wander");
    await snap("menu");
    await act("tour:0");
    await ready("qinfang");
    await p.waitForSelector("#subtitles span");
    await snap("opening");
    await p.waitForSelector("body[data-room=xiao] #stage[data-status=ready]", {
      timeout: 22000,
    });
    await p.mouse.click(width / 2, height / 2);
    await p.waitForSelector("body:not(.wandering) [data-act=back]");
    await act("wander");
    await act("tour:1");
    await p.waitForSelector("#subtitles span");
    await p.mouse.wheel(0, 180);
    await p.waitForSelector("body:not(.wandering) [data-act=back]");
    await act("wander");
    await act("tour:2");
    await p.keyboard.press("Escape");
    await p.waitForSelector("body:not(.wandering) [data-act=back]");
    results.push({ width, trace, interrupted: ["click", "wheel", "Escape"] });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(out + "walk.json", JSON.stringify(results, null, 2));
} finally {
  console.log(errors);
  await browser.close();
  server.close();
}
