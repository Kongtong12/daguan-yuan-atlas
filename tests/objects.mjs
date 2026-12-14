import { artifacts, leaves } from "../src/artifacts.js";
import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { people } from "../src/book.js";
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
    const checks = [];
    await p.goto("http://127.0.0.1:" + server.address().port + "/");
    await ready("");
    for (const [id, [name, , , title, heading, cue]] of Object.entries(
      artifacts,
    )) {
      const [room] = name.split("_");
      await p.evaluate(
        (name) => (location.hash = name.replace("_", "-") + "-day"),
        name,
      );
      await p.waitForSelector(
        '#stage[data-scene="' + name + '_day"][data-status=ready]',
      );
      const pin = p.locator('[data-act="artifact:' + id + '"]');
      if (!(await pin.isVisible())) {
        assert(mobile || (await p.locator("#stage[data-wide]").count()), id);
        await act("overview");
        assert.equal(
          await p
            .getByRole("button", { name: "近看" })
            .getAttribute("aria-pressed"),
          "true",
        );
      }
      await pin.waitFor();
      await p.waitForFunction(
        (key) =>
          !!document.querySelector('[data-act="artifact:' + key + '"]')?.style
            .transform,
        id,
      );
      if (!mobile) {
        await pin.hover();
        assert.equal(await pin.innerText(), title);
      }
      console.log(width, id, await pin.boundingBox());
      if (
        ["qin", "vase", "shelf", "board", "crane", "tea", "petals"].includes(id)
      )
        await snap("pin-" + id);
      await act("artifact:" + id);
      await p.waitForSelector("#modal[open] h2");
      assert.equal(await p.locator("#modal h2").first().textContent(), heading);
      if (id === "book") {
        await snap("book");
        for (let i = 0; i < leaves.length; i++) {
          assert.deepEqual(
            await p.locator(".leaf span").allTextContents(),
            leaves[i][0].map((j) => people[j].name),
          );
          await act("leaf:" + (i + 1));
        }
      } else {
        assert(await p.locator("#modal blockquote").count());
        if (id === "silk") {
          await p.locator(".painting img").evaluate((x) => x.decode());
          await snap("painting");
          await act("detail");
          await snap("painting-detail");
        }
        if (["poem", "mirror"].includes(id)) await snap(id);
      }
      checks.push({ id, name, room, cue });
      if (id === "poem") {
        await p.locator('[data-play="time1"]').click();
        await p.waitForSelector('#modal[data-still="desk"]');
        assert.equal(await p.locator("#modal h2").textContent(), "秋窗风雨夕");
        await p.locator("[data-play=exit]").click();
      } else await act("close");
    }
    assert.equal(new Set(checks.map((c) => c.room)).size, 14);
    results.push({ width, checks });
    await context.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(out + "objects.json", JSON.stringify(results, null, 2));
} finally {
  console.log(errors);
  await browser.close();
  server.close();
}
