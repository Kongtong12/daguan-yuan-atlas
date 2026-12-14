import assert from "node:assert/strict";
import { once } from "node:events";
import { mkdir, writeFile } from "node:fs/promises";
import { chromium } from "playwright";
import { serve } from "../tools/serve.mjs";
import { labels } from "../src/stops.js";
import { setup, roomFor, spaces } from "../src/scenes.js";

const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const base = "http://127.0.0.1:" + server.address().port;
const out = "build/v5/M5";
await mkdir(out, { recursive: true });

// Sample the decoded VP9 plane, BEFORE any camera movement, grain or weather.
// Screen readback separately checks compositing and the transitions.
function probes() {
  const stats = (window.proof = {
    clips: {},
    frames: 0,
    black: 0,
    minimum: 255,
    stages: {},
    cuts: [],
    uploaded: {},
  });
  const raw = document.createElement("canvas");
  raw.width = 144;
  raw.height = 81;
  const context = raw.getContext("2d", { willReadFrequently: true });
  const starts = new WeakMap();
  function sample(e) {
    const v = e.target;
    if (!v.dataset?.movie || v.readyState < 2 || v.paused) return;
    const id = v.dataset.movie;
    if (stats.clips[id]?.delta > 0.04) return;
    const ref = starts.get(v);
    if (ref && v.currentTime - ref.at < 0.19) return;
    context.drawImage(v, 0, 0, 144, 81);
    const pixels = context.getImageData(0, 0, 144, 81).data;
    if (!ref) {
      starts.set(v, { pixels, at: v.currentTime });
      return;
    }
    let diff = 0;
    for (let i = 0; i < pixels.length; i += 4)
      diff += Math.abs(pixels[i + 1] - ref.pixels[i + 1]);
    stats.clips[id] = {
      start: ref.at,
      end: v.currentTime,
      delta: diff / (144 * 81),
      size: [v.videoWidth, v.videoHeight],
      muted: v.muted,
      loop: v.loop,
    };
  }
  for (const name of ["playing", "timeupdate"])
    document.addEventListener(name, sample, true);
  const proto = WebGL2RenderingContext.prototype;
  const upload = proto.texImage2D;
  proto.texImage2D = function (...args) {
    const v = args.at(-1);
    if (v instanceof HTMLVideoElement)
      stats.uploaded[v.dataset.movie] =
        (stats.uploaded[v.dataset.movie] || 0) + 1;
    return upload.apply(this, args);
  };
  const draw = proto.drawArrays;
  let cut;
  const small = document.createElement("canvas");
  small.width = 28;
  small.height = 16;
  const sc = small.getContext("2d", { willReadFrequently: true });
  let pending = false;
  proto.drawArrays = function (...args) {
    const ds = this.canvas.dataset;
    if (ds.status === "focus") {
      if (!cut) {
        cut = {
          scene: ds.scene,
          start: performance.now(),
          push: [],
          movies: [],
        };
        stats.cuts.push(cut);
      }
      cut.push.push(+ds.push);
      if (ds.movie && !cut.movies.includes(ds.movie)) cut.movies.push(ds.movie);
    }
    const result = draw.apply(this, args);
    if (!pending) {
      pending = true;
      queueMicrotask(() => {
        pending = false;
        const canvas = this.canvas;
        const type = canvas.dataset.status || "start";
        if (type === "ready" && cut) {
          cut.end = performance.now();
          cut.to = canvas.dataset.scene;
          cut = null;
        }
        stats.stages[type] = (stats.stages[type] || 0) + 1;
        stats.frames++;
        if (type === "ready" && stats.frames % 10 !== 0) return;
        sc.drawImage(canvas, 0, 0, 28, 16);
        const rgb = sc.getImageData(0, 0, 28, 16).data;
        let total = 0;
        for (let i = 0; i < rgb.length; i += 4)
          total += rgb[i] + rgb[i + 1] + rgb[i + 2];
        const mean = total / (28 * 16 * 3);
        stats.minimum = Math.min(stats.minimum, mean);
        if (mean < 4) stats.black++;
      });
    }
    return result;
  };
}
async function pass(mobile) {
  const mode = mobile ? "mobile" : "desktop";
  const viewport = mobile
    ? { width: 390, height: 844 }
    : { width: 1920, height: 1080 };
  const p = await browser.newPage({
    viewport,
    isMobile: mobile,
    hasTouch: mobile,
    deviceScaleFactor: 1,
  });
  await p.addInitScript(probes);
  p.setDefaultTimeout(28000);
  const files = new Set(),
    errors = [],
    seen = [],
    images = [];
  const error = (m) => {
    errors.push(m);
    console.error(mode, m);
  };
  p.on("pageerror", (e) => error(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") error(m.text());
  });
  p.on("request", (r) => files.add(r.url().slice(base.length)));
  p.on("response", (r) => {
    if (r.status() >= 400) error(r.status() + " " + r.url());
  });
  const stage = p.locator("#stage");
  const ready = async (scene) => {
    await p.waitForSelector(
      '#stage[data-status="ready"][data-scene="' + scene + '"]',
    );
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth === innerWidth,
      ),
    );
    assert.deepEqual(
      await p.evaluate(() =>
        [...document.querySelectorAll("header button,#dock button")]
          .filter((n) => {
            const r = n.getBoundingClientRect();
            return (
              r.left < -0.5 ||
              r.right > innerWidth + 0.5 ||
              r.bottom > innerHeight + 1
            );
          })
          .map((n) => n.title),
      ),
      [],
    );
  };
  const hit = (a) =>
    p
      .locator('[data-act="' + a + '"]:visible')
      .last()
      .click();
  const waitFilm = async (name) => {
    if (!name) return;
    await p.waitForFunction(
      (k) => window.proof.clips[k]?.delta > 0 && window.proof.uploaded[k] >= 2,
      name,
      { timeout: 13000 },
    );
  };
  const capture = async (name) => {
    await p.waitForTimeout(340);
    await p.screenshot({
      path: out + "/" + mode + "-" + name + ".jpg",
      quality: 94,
    });
    images.push(name);
    console.log(mode, name, await stage.getAttribute("data-movie"));
  };
  async function map() {
    await ready("ink_day");
    assert.equal(await stage.getAttribute("data-backend"), "webgl2");
    await p.waitForFunction(
      () => getComputedStyle(document.querySelector("#clouds")).opacity === "0",
    );
    assert.equal(await p.locator("#pins .pin").count(), labels.length);
    assert(![...files].some((f) => f.endsWith(".webm")));
    const pins = p.locator("#pins .pin:visible");
    if (!mobile) assert.equal(await pins.count(), labels.length);
    assert(
      await pins.evaluateAll((els) =>
        els.every((el) => {
          const rect = el.getBoundingClientRect(),
            css = getComputedStyle(el.querySelector("span"));
          return (
            rect.top >= 0 &&
            rect.bottom <= innerHeight &&
            css.writingMode === "vertical-rl" &&
            css.borderRadius === "0px" &&
            css.borderWidth === "0px"
          );
        }),
      ),
    );
    await capture("ink_day");
    if (!mobile) {
      await p.locator('[data-site="0"]').hover();
      await capture("hover");
      await p.mouse.move(950, 650);
    }
    await hit("weather");
    await ready("ink_night");
    await capture("ink_night");
    await hit("weather");
    await ready("ink_day");
    for (const l of [0, 1, 2, 3]) {
      await hit((l === 2 ? "switch:" : "layer:") + l);
      assert.equal(
        await p.locator("aside").getAttribute("data-layer"),
        String(l),
      );
      await p.waitForSelector("#lines path.thread[d]", { state: "attached" });
      await capture("layer" + l);
      await hit("shift:1");
      if (l !== 1) await hit("layer:-1");
    }
    await hit("reset");
    await hit("zoom:1");
    await p.waitForTimeout(500);
    await capture("zoom");
    await hit("reset");
    await hit("sound");
    await p.waitForSelector('[data-act="sound"][aria-pressed="true"]');
  }
  async function enter(id) {
    const pin = p.locator('[data-site="' + id + '"]');
    if (mobile) {
      // A seal may be outside the aperture. Sweep from the west to the east.
      for (let j = 0; j < 5; j++) await p.keyboard.press("ArrowLeft");
      await p.waitForSelector('.pin[data-site="7"]:visible');
      for (let j = 0; j < 8 && !(await pin.isVisible()); j++) {
        await p.keyboard.press("ArrowRight");
        await p.waitForTimeout(280);
      }
    }
    await pin.waitFor();
    await p.waitForFunction(
      (id) =>
        document.querySelector('.pin[data-site="' + id + '"]')?.style.transform,
      id,
    );
    // The westward sweep can coincide with the end of zoom easing. Hit-test
    // the same position the user sees, after successive frames agree.
    if (mobile)
      await p.waitForFunction(async (id) => {
        const el = document.querySelector('.pin[data-site="' + id + '"]');
        const x = el.getBoundingClientRect().x;
        await new Promise((ok) =>
          requestAnimationFrame(() => requestAnimationFrame(ok)),
        );
        return (
          Math.abs(x - el.getBoundingClientRect().x) < 0.15 &&
          getComputedStyle(el).visibility !== "hidden"
        );
      }, id);
    const xy = await pin.evaluate((el) => {
      const r = el.querySelector("span").getBoundingClientRect();
      for (const f of [0.48, 0.8, 0.2]) {
        const x = r.left + r.width / 2,
          y = r.top + r.height * f;
        if (document.elementFromPoint(x, y)?.closest(".pin") === el)
          return [x, y];
      }
    });
    assert(xy, "pin not reachable " + id);
    if (mobile) await p.touchscreen.tap(...xy);
    else await p.mouse.click(...xy);
    seen.push(id);
  }
  async function turn(scene, night) {
    const name = scene.name + (night ? "_night" : "_day");
    const y = viewport.height * (mobile ? 0.295 : 0.308);
    const positions = [];
    for (const direction of [-1, 1]) {
      if (direction < 0) {
        if (mobile) {
          const cd = await p.context().newCDPSession(p);
          const touch = (type, x) =>
            cd.send("Input.dispatchTouchEvent", {
              type,
              touchPoints: x ? [{ x, y }] : [],
            });
          await touch("touchStart", 35);
          for (let i = 1; i <= 8; i++) await touch("touchMove", 35 + i * 43);
          await touch("touchEnd");
          await cd.detach();
        } else {
          await p.mouse.move(170, y);
          await p.mouse.down();
          await p.mouse.move(1350, y, { steps: 7 });
          await p.mouse.up();
        }
      } else for (let n = 0; n < 4; n++) await p.keyboard.press("ArrowRight");
      await p.waitForFunction(
        (d) =>
          Number(document.querySelector("#stage").dataset.turn) * d > 0.935,
        direction,
      );
      await ready(name);
      assert(Number(await stage.getAttribute("data-yaw")) * direction > 0.14);
      positions.push(
        await p
          .locator(scene.gate ? ".passage" : ".firefly")
          .first()
          .evaluate((el) =>
            Number.parseFloat(el.style.transform.split("(")[1]),
          ),
      );
      await capture(name + (direction < 0 ? "-left" : "-right"));
    }
    assert(
      positions[0] - positions[1] > viewport.width * 0.29,
      name + positions,
    );
    await p.keyboard.press("Home");
    await p.waitForFunction(
      () =>
        Math.abs(Number(document.querySelector("#stage").dataset.turn)) < 0.018,
    );
  }
  async function advance(scene, night) {
    const before = await p.evaluate(() => proof.cuts.length);
    if (scene.act === 1) await p.locator(".passage").click();
    else if (scene.act === 2 && !mobile) await p.mouse.wheel(0, -120);
    else await p.keyboard.press("ArrowUp");
    await p.waitForFunction((n) => proof.cuts.length > n, before);
    const next = setup(scene.room, scene.act + 1);
    await ready(next.name + (night ? "_night" : "_day"));
    const entry = await p.evaluate(() => proof.cuts.at(-1));
    assert(entry.scene.endsWith(night ? "_night" : "_day"));
    assert(entry.to.endsWith(night ? "_night" : "_day"));
    assert(
      entry.push.every(
        (v, i, a) => v >= 1 && v <= 1.065 && (i === 0 || v >= a[i - 1]),
      ) && entry.push.at(-1) === 1.065,
    );
    assert(
      entry.movies.every((id) =>
        [scene.loops[+night], next.loops[+night]].includes(id),
      ),
    );
  }
  try {
    await p.goto(base);
    await map();
    const gates = labels.filter((id) => !!roomFor(id));
    for (const id of gates) {
      const room = roomFor(id);
      const multi = room.frames.length > 1;
      await enter(id);
      let night = !!room.moon;
      for (let pass = 0; pass < 2; pass++) {
        if (pass) {
          if (multi) {
            await hit("to:0");
            await ready(room.key + "_1_day");
          }
          await hit("weather");
          night = !night;
        }
        for (let act = 1; act <= room.frames.length; act++) {
          const scene = setup(room, act);
          const name = scene.name + (night ? "_night" : "_day");
          await ready(name);
          await waitFilm(scene.loops[+night]);
          assert.equal(
            await stage.getAttribute("data-movie"),
            scene.loops[+night] || "",
          );
          await capture(name);
          if (scene.wide) await turn(scene, night);
          if (scene.gate) await advance(scene, night);
        }
      }
      if (id === 0) {
        await hit("artifact:poem");
        await p.waitForSelector(
          '#modal[data-part="memory"][data-playback="ready"]',
        );
        assert(
          ["秋窗风雨夕", "葬花吟"].includes(
            await p.locator("#modal h2").textContent(),
          ),
        );
        await p.locator('[data-play="exit"]').click();
      }
      await hit(multi ? "profile" : "person:" + room.visitors[0]);
      await p.waitForFunction(
        () => document.querySelector("#modal video")?.currentTime > 0.035,
      );
      await hit("close");
      if (id === 12) {
        await hit("album");
        assert.equal(await p.locator(".gallery button").count(), 13);
        await hit("close");
      }
      if (multi) {
        await p.keyboard.press("ArrowLeft");
        await ready(room.key + "_3_night");
      }
      await hit("back");
      await ready("ink_day");
      assert.equal(await p.locator("video[data-movie]").count(), 0);
    }
    await hit("sound");
    assert.deepEqual(seen, gates);
    assert.equal(seen.length, 14);
    assert.equal(await stage.getAttribute("data-audio-error"), null);
    const data = await p.evaluate(() => window.proof);
    const expected = spaces.flatMap((room) =>
      room.frames.flatMap((_, i) => {
        const s = setup(room, i + 1);
        return s.loops.filter(Boolean);
      }),
    );
    assert.equal(expected.length, 26);
    for (const n of expected) {
      const row = data.clips[n];
      assert(row?.end > row?.start && row.delta > 0, n);
      assert(row.muted && row.loop);
      assert.deepEqual(row.size, [1280, 720]);
      assert(data.uploaded[n] >= 2);
    }
    for (const k of ["xiao", "yi", "heng"])
      for (const t of ["day", "night"])
        for (const i of [1, 2, 3]) {
          assert(
            data.cuts.some(
              (e) =>
                e.scene === k + "_" + i + "_" + t &&
                e.to === k + "_" + (i + 1) + "_" + t,
            ),
          );
        }
    assert.equal(data.black, 0);
    assert.deepEqual(errors, []);
    console.log(mode, "PASS", expected.length, data.frames, data.minimum);
  } catch (e) {
    await p
      .screenshot({ path: out + "/" + mode + "-failure.jpg" })
      .catch(() => {});
    console.error(
      mode,
      await stage.evaluate((el) => ({ ...el.dataset })).catch(() => null),
    );
    throw e;
  } finally {
    const report = {
      viewport,
      seen,
      images,
      errors,
      files: [...files],
      ...(await p.evaluate(() => window.proof)),
    };
    await writeFile(
      out + "/" + mode + ".json",
      JSON.stringify(report, null, 2),
    );
    await p.close();
  }
}
try {
  for (const mode of process.argv.length > 2
    ? process.argv.slice(2)
    : ["desktop", "mobile"])
    await pass(mode === "mobile");
} finally {
  await browser.close();
  server.close();
  server.closeAllConnections();
}
