import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
import { books, plates, imagePath } from "../src/acts.js";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
const out = "build/v5/rain/";
await mkdir(out, { recursive: true });
const server = serve(0);
await once(server, "listening");
const base = "http://127.0.0.1:" + server.address().port + "/";
const b = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const errors = [],
  report = [];
try {
  for (const [width, height] of [
    [390, 844],
    [1440, 900],
    [320, 568],
    [844, 390],
  ]) {
    const mobile = width < 500;
    const p = await b.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
      reducedMotion: "reduce",
    });
    p.setDefaultTimeout(8000);
    p.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const hit = (target) =>
      p.locator(target).first()[mobile ? "tap" : "click"]();
    const play = (name) => hit('[data-play="' + name + '"]');
    const act = (name) => hit('[data-act="' + name + '"]');
    const shot = (name) =>
      p.screenshot({ path: out + width + "-" + name + ".jpg", quality: 94 });
    const ready = (k, i) =>
      p.waitForSelector(
        '#modal[open][data-playback=ready][data-part="' +
          k +
          '"][data-frame="' +
          i +
          '"]',
      );
    const main = (scene) =>
      p.waitForSelector(
        '#stage[data-status=ready][data-scene="' + scene + '"]',
      );
    await p.goto(base);
    await main("ink_day");
    await p.waitForTimeout(350);
    await shot("map");
    await act("story:rain");
    await ready("rain", 1);
    const visited = [];
    for (const [k, book] of Object.entries(books)) {
      if (k !== "rain") await play(k);
      for (const [j, item] of book.steps.entries()) {
        if (j) await play(k === "memory" ? "time" + j : "next");
        await ready(k, j + 1);
        const data = await p.evaluate(() => {
          const box = (el) => el.getBoundingClientRect();
          const modal = document.querySelector("#modal");
          const picture = modal.querySelector("img:last-child");
          const covered = [...modal.querySelectorAll("button,input,a")]
            .filter((el) => {
              const r = box(el);
              return (
                r.width > 0 &&
                !el.disabled &&
                !el.contains(
                  document.elementFromPoint(
                    r.left + r.width / 2,
                    r.top + r.height / 2,
                  ),
                )
              );
            })
            .map((el) => el.outerHTML.slice(0, 60));
          return {
            plate: picture.dataset.plate,
            covered,
            alt: picture.alt,
            url: picture.getAttribute("src"),
            over: modal.scrollWidth - innerWidth,
            t: box(modal.querySelector(".rain-text")).top / innerHeight,
          };
        });
        assert.equal(data.plate, item.key);
        assert.equal(data.alt, plates[item.key][3]);
        assert.equal(data.url, imagePath(item.key));
        assert.deepEqual(
          data.covered,
          [],
          width + " " + k + j + " " + JSON.stringify(data),
        );
        assert(data.over <= 1);
        assert(data.t > 0.45, JSON.stringify({ width, item, data }));
        visited.push(item.key);
        if (
          width === 390 ||
          width === 1440 ||
          ["parrot", "shelter", "glass", "look", "arrival", "desk"].includes(
            item.key,
          )
        )
          await shot(k + "-" + (j + 1));
      }
    }
    await play("visibility");
    await p.waitForSelector(".rain-clear");
    await p.mouse.click(width / 2, height * 0.39);
    await p.waitForSelector(".rain:not(.rain-clear)");
    await play("exit");
    await p.waitForSelector("#modal", { state: "hidden" });
    assert.equal(new URL(p.url()).hash, "");
    await p.evaluate(() => (location.hash = "xiao-4-night"));
    await main("xiao_4_night");
    await p.waitForTimeout(120);
    await shot("desk");
    await act("story:rain");
    await ready("rain", 1);
    await p.keyboard.press("ArrowRight");
    await ready("rain", 2);
    await p.keyboard.press("Escape");
    await p.waitForSelector("#modal", { state: "hidden" });
    assert.equal(new URL(p.url()).hash, "#xiao-4-night");
    await main("xiao_4_night");
    await p.evaluate(() => (location.hash = "spring-4"));
    await ready("spring", 4);
    await play("voice");
    await p.waitForSelector("[data-play=voice][aria-pressed=true]");
    await play("voice");
    await play("exit");
    assert.equal(
      await p.locator("#stage").getAttribute("data-audio-error"),
      null,
    );
    console.log(width, visited.length, "frames");
    report.push({ width, height, visited });
    await p.close();
  }
  // Drive the actual autoplay clock across each cut. Native animations and
  // requests still run, including the decode of the next still.
  const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
  p.on("pageerror", (e) => errors.push(e.message));
  await p.clock.install();
  await p.goto(base + "#rain");
  const modal = p.locator("#modal");
  const wait = (n) =>
    p.waitForSelector('#modal[data-playback=ready][data-frame="' + n + '"]', {
      timeout: 8000,
    });
  await wait(1);
  const use = (k) => p.locator('[data-play="' + k + '"]').click();
  await use("voice");
  await use("run");
  const count = books.rain.steps.length;
  for (let i = 0; i < count; i++) {
    await wait(i + 1);
    assert.equal(
      await modal.getAttribute("data-still"),
      books.rain.steps[i].key,
    );
    if (i === 4) {
      await use("run");
      await p.clock.fastForward(20000);
      await wait(5);
      await use("run");
    }
    await p.clock.fastForward(books.rain.steps[i].seconds * 1000 + 180);
  }
  await p.waitForFunction(
    () => document.querySelector("[data-play=run]").textContent === "重播",
    null,
    { timeout: 8000 },
  );
  await use("run");
  await wait(1);
  await use("run");
  await p.locator(".rain-track input").fill("9");
  await wait(9);
  await p.waitForTimeout(1000);
  await p.waitForFunction(
    () => document.querySelectorAll(".rain-photo img").length === 1,
  );
  assert.equal(
    await p.locator(".rain-photo img").getAttribute("data-plate"),
    "glass",
  );
  await p.mouse.move(950, 350);
  await p.mouse.down();
  await p.mouse.move(400, 350, { steps: 5 });
  await p.mouse.up();
  await wait(10);
  await use("exit");
  await p.waitForSelector("#modal", { state: "hidden" });
  await p.goto(base + "#rain-7");
  await wait(7);
  await use("spring");
  await p.waitForSelector('#modal[data-part=spring][data-frame="1"]');
  await use("memory");
  await p.waitForSelector("#modal[data-part=memory]");
  await p.waitForSelector(
    '#modal[data-playback=ready][data-part=memory][data-frame="1"]',
  );
  const poem = p.locator(".rain-text blockquote");
  assert.match(await poem.textContent(), /花谢花飞/);
  await use("line");
  assert.match(await poem.textContent(), /尔今/);
  await use("time1");
  await p.waitForSelector(
    '#modal[data-playback=ready][data-part=memory][data-frame="2"]',
  );
  await use("line");
  assert.match(await poem.textContent(), /秋花惨淡/);
  await use("exit");
  assert.equal(
    await p.locator("#stage").getAttribute("data-audio-error"),
    null,
  );
  await p.close();
  console.log("Autoplay, pause, replay, seek, swipe and deep link passed");
  for (const [width, height] of [
    [1366, 800],
    [390, 844],
  ]) {
    const paper = await b.newPage({
      viewport: { width, height },
      offline: true,
      reducedMotion: "reduce",
    });
    paper.on("pageerror", (e) => {
      errors.push(e.message);
      console.log(e.message);
    });
    paper.setDefaultTimeout(7000);
    paper.on("request", (r) => {
      if (r.url().startsWith("http")) errors.push(r.url());
    });
    await paper.addInitScript(() => {
      window.decoded = 0;
      const play = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...params) {
        window.decoded++;
        return play.apply(this, params);
      };
    });
    await paper.goto(pathToFileURL("build/潇湘馆·秋雨送灯.html").href);
    await paper.waitForFunction(
      () => document.querySelector("#cover img").naturalWidth === 1536,
    );
    await paper.screenshot({ path: out + width + "-cover.jpg", quality: 94 });
    for (const [mode, book] of Object.entries(books)) {
      await paper.locator('[data-path="' + mode + '"]').click();
      for (let j = 0; j < book.steps.length; j++) {
        if (j)
          await paper
            .locator(
              '[data-play="' + (mode === "memory" ? "time" + j : "next") + '"]',
            )
            .click();
        await paper.waitForSelector(
          "#modal[data-playback=ready][data-part=" +
            mode +
            '][data-frame="' +
            (j + 1) +
            '"]',
        );
        assert.equal(
          await paper.locator("#modal").getAttribute("data-still"),
          book.steps[j].key,
        );
      }
      await paper.locator("[data-play=exit]").click();
      await paper.waitForSelector("#modal", { state: "hidden" });
    }
    assert(await paper.evaluate(() => window.decoded > 0));
    assert.equal(new URL(paper.url()).hash, "");
    console.log("Offline", width, "all 21 frames, embedded audio and cover OK");
    await paper.close();
  }
  assert.deepEqual(errors, []);
  await writeFile(out + "proof.json", JSON.stringify(report, null, 2));
} finally {
  console.log(errors);
  await b.close();
  server.close();
  server.closeAllConnections();
}
