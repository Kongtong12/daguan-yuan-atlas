import { chromium } from "playwright";
import { once } from "node:events";
import { mkdir } from "node:fs/promises";
import { serve } from "../tools/serve.mjs";
import assert from "node:assert/strict";
const server = serve(0);
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port;
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 1070, height: 720 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => {
  errors.push(e.message);
  console.error(e.message);
});
page.on("console", (m) => {
  if (m.type() === "error") {
    console.error(m.text());
    errors.push(m.text());
  }
});
const hit = async (a) =>
  page
    .locator('[data-act="' + a + '"]:visible')
    .last()
    .click({ timeout: 9500 });
const shot = async (n) => {
  await page.waitForTimeout(530);
  await page.screenshot({ path: "build/v5/media/" + n + ".jpg", quality: 93 });
};
await mkdir("build/v5/media", { recursive: true });
try {
  await page.goto(base + "/ferry.html");
  await shot("ferry");
  await page.getByRole("link", { name: /太虚津渡/ }).click();
  await page.waitForSelector(".layers");
  await page.waitForTimeout(1300);

  await hit("album");
  await shot("album");
  await hit("person:2");
  await shot("baochai");
  assert.equal(
    await page.locator("#modal video").evaluate((v) => v.paused && !v.src),
    true,
  );
  await hit("film");
  await page.waitForFunction(
    () => document.querySelector("#modal video").currentTime > 0,
  );
  await hit("film");
  assert.ok(await page.locator("#modal video").evaluate((v) => v.paused));
  await hit("study");
  await shot("turnaround");
  await hit("person:2");
  await hit("close");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await hit("album");
  await hit("person:0");
  for (let i = 0; i < 13; i++) {
    if (i) await hit("person:" + i);
    await page.waitForFunction(
      () => document.querySelector("#modal video")?.currentTime > 0.055,
      undefined,
      { timeout: 8000 },
    );
    const data = await page
      .locator("#modal video")
      .evaluate((v) => [
        v.duration,
        v.loop,
        v.muted,
        v.videoWidth,
        v.videoHeight,
      ]);
    assert.deepEqual(data, [4, true, true, 768, 1024]);
    console.log(i, ...data);
  }
  await hit("close");
  await page.goto(base + "/#trio");
  await page.waitForSelector(".trio");
  await shot("trio");
  for (const [name, expected] of [
    ["daiyu", "林黛玉"],
    ["baoyu", "贾宝玉"],
    ["baochai", "薛宝钗"],
  ]) {
    await page.goto(base + "/#" + name);
    await page.waitForFunction(
      (name) => document.querySelector("dialog h2")?.textContent === name,
      expected,
    );
    await shot(name);
    await hit("enlarge");
    await hit("person:" + ["daiyu", "baoyu", "baochai"].indexOf(name));
  }
  for (const time of ["day", "night"]) {
    await page.goto(base + "/#xiao-4-" + time);
    await page.waitForSelector("#stage[data-scene='xiao_4_" + time + "']");
    await hit("hide");
    await page.locator("body.clear").waitFor();
    await shot("pure-" + time);
    await page.keyboard.press("Escape");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
}
