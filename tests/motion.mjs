import { mkdir, writeFile } from "node:fs/promises";
import assert from "node:assert/strict";
import sharp from "sharp";
import { chromium } from "playwright";
import { once } from "node:events";
import { serve } from "../tools/serve.mjs";
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const records = [];
const out = "build/v5/M1/";
await mkdir(out, { recursive: true });
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
    hasTouch: true,
    isMobile: true,
  });
  for (const loc of ["", "#daguan-day", "#qiushuang-day"]) {
    await p.goto(
      "http://127.0.0.1:" +
        server.address().port +
        "/?shot=" +
        encodeURIComponent(loc) +
        loc,
    );
    await p.waitForSelector("#stage[data-status=ready]");
    await p.waitForTimeout(370);
    const r = await p.evaluate(async (loc) => {
      const stage = document.querySelector("#stage");
      stage.setPointerCapture = () => {};
      let prev = {},
        jumps = [],
        maximum = 0,
        checks = 0,
        drift = 0;
      const frame = () => new Promise((ok) => requestAnimationFrame(ok));
      function survey() {
        let next = {};
        for (let el of document.querySelectorAll(".pin[data-site],.road")) {
          if (getComputedStyle(el).visibility === "hidden") continue;
          const r = el.getBoundingClientRect(),
            id = el.getAttribute("aria-label");
          let x = r.left + r.width / 2,
            y = r.top + r.height / 2;
          const leader = el.querySelector(".leader");
          if (leader) {
            const m = new DOMMatrix(getComputedStyle(leader).transform);
            const p = m.transformPoint(
              new DOMPoint(parseFloat(leader.style.width), 0),
            );
            x = -p.x;
            y = -p.y;
          }
          if (prev[id]) {
            let [a, b] = prev[id],
              d = Math.hypot(x - a, y - b);
            maximum = Math.max(d, maximum);
            checks++;
            if (d > 8) jumps.push([id, +d.toFixed(1)]);
          }
          next[id] = [x, y];
        }
        prev = next;
      }
      for (const dir of [1, -1, -1, 1]) {
        const sx = dir > 0 ? 34 : 354;
        const ev = (type, i) => {
          const e = new PointerEvent(type, {
            bubbles: true,
            pointerId: 1,
            pointerType: "mouse",
            clientX: sx + i * dir * 4,
            clientY: 240,
          });
          stage.dispatchEvent(e);
        };
        ev("pointerdown", 0);
        await frame();
        survey();
        for (let i = 1; i <= 80; i++) {
          ev("pointermove", i);
          await frame();
          survey();
        }
        ev("pointerup", 80);
      }
      await new Promise((r) => setTimeout(r, 480));
      const end = structuredClone(prev);
      survey();
      for (const id of Object.keys(end)) {
        if (prev[id])
          drift = Math.max(
            drift,
            Math.hypot(prev[id][0] - end[id][0], prev[id][1] - end[id][1]),
          );
      }
      return {
        checks,
        jumps,
        maximum,
        drift,
        restored: !document.body.classList.contains("looking"),
      };
    }, loc);
    console.log(loc || "map", r);
    assert(r.checks > 300 && r.restored);
    assert.deepEqual(r.jumps, []);
    assert(r.maximum < 0.2 && r.drift < 0.2);
    records.push({ loc, ...r });
  }
  const hit = (key) =>
    p
      .locator('[data-act="' + key + '"]')
      .first()
      .tap();
  const ready = (scene) =>
    p.waitForSelector(
      '#stage[data-scene="' + scene + '"][data-status="ready"]',
    );
  await p.keyboard.press("ArrowLeft");
  await p.waitForTimeout(150);
  const readTurn = () => p.locator("#stage").getAttribute("data-turn");
  const direction = await readTurn();
  await hit("overview");
  await p.waitForSelector("#stage[data-overview]");
  await hit("walk:ouxiang");
  await ready("ouxiang_day");
  await hit("weather");
  await ready("ouxiang_night");
  await hit("previous");
  await ready("qiushuang_day");
  assert.equal(await readTurn(), direction);
  assert.equal(await p.locator("#stage[data-overview]").count(), 1);
  await hit("overview");
  await p.waitForSelector("#stage:not([data-overview])");
  assert.equal(await readTurn(), direction);
  await hit("walk:ziling");
  await ready("ziling_day");
  await hit("walk:xiao");
  await ready("xiao_1_day");
  await hit("to:3");
  await ready("xiao_4_day");
  await p.keyboard.press("Backspace");
  await ready("xiao_1_day");
  await hit("previous");
  await ready("ziling_day");
  // Exercise native pointer capture and easing as well as the exact-step probe.
  // Use a fresh document: the reduced-motion probe dispatches synthetic events.
  const live = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "no-preference",
    hasTouch: true,
    isMobile: true,
  });
  const realPointer = [];
  for (const place of ["", "qinfang-day", "qiushuang-day"]) {
    await live.goto(
      "http://127.0.0.1:" +
        server.address().port +
        "/?live=" +
        place +
        "#" +
        place,
    );
    await live.waitForSelector("#stage[data-status=ready]");
    await live.waitForTimeout(650);
    if (place === "qinfang-day") {
      const photo = await live.screenshot({
        path: out + "qinfang.jpg",
        quality: 97,
      });
      // The old sky mask erased a crescent just above the ridge.
      const strip = await sharp(photo)
        .extract({ left: 140, top: 139, width: 90, height: 9 })
        .png()
        .toBuffer();
      assert(
        (await sharp(strip).stats()).channels[2].mean > 70,
        "沁芳亭檐上应留出天光",
      );
    }
    const scan = () =>
      live.evaluate(() => {
        const measured = {};
        for (const el of document.querySelectorAll(".pin[data-site],.road")) {
          if (getComputedStyle(el).visibility === "hidden") continue;
          const rect = el.getBoundingClientRect();
          const leader = el.querySelector(".leader");
          const p = leader
            ? new DOMMatrix(getComputedStyle(leader).transform).transformPoint(
                new DOMPoint(parseFloat(leader.style.width), 0),
              )
            : { x: rect.left, y: rect.top };
          measured[el.getAttribute("aria-label")] = [p.x, p.y];
        }
        return {
          measured,
          turn: +document.querySelector("#stage").dataset.turn,
          looking: document.body.classList.contains("looking"),
        };
      });
    const start = await scan();
    await live.mouse.move(170, 320);
    await live.mouse.down();
    let max = 0,
      checks = 0,
      dim = false;
    for (const dx of [24, 60, 118, 85, 45, 15, -45, -98]) {
      await live.mouse.move(170 + dx, 320, { steps: 3 });
      const now = await scan();
      dim ||= now.looking;
      for (const [id, [x, y]] of Object.entries(now.measured)) {
        const ref = start.measured[id];
        if (!ref) continue;
        max = Math.max(max, Math.hypot(x - ref[0], y - ref[1]));
        checks++;
      }
    }
    await live.mouse.up();
    await live.waitForTimeout(1250);
    const end = await scan();
    assert(
      dim && !end.looking && checks > 5 && max < 0.2,
      JSON.stringify({ place, dim, checks, max }),
    );
    if (place) assert(Math.abs(end.turn - start.turn) > 0.1);
    realPointer.push({ place, checks, maximum: max, restored: !end.looking });
  }
  console.log("Real pointer", realPointer);
  await writeFile(
    out + "motion.json",
    JSON.stringify(
      {
        stepPixels: 4,
        movesPerScene: 320,
        records,
        realPointer,
        returnToView: true,
      },
      null,
      2,
    ),
  );
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
}
