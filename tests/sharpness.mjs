import { chromium } from "playwright";
import assert from "node:assert/strict";
import { once } from "node:events";
import { writeFile, mkdir } from "node:fs/promises";
import sharp from "sharp";
import { serve } from "../tools/serve.mjs";
const out = "build/v5/M5";
await mkdir(out, { recursive: true });
const server = serve(0);
await once(server, "listening");
const browser = await chromium.launch({
  channel: "chromium",
  args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"],
});
const page = await browser.newPage({
  viewport: { width: 2560, height: 1440 },
  deviceScaleFactor: 1,
});
const errors = [],
  report = {};
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("response", (r) => {
  if (r.status() >= 400) errors.push(r.url());
});
// Read at presentation time, after the film textures have been bound, before
// the swap. The HTML title and controls are deliberately outside this check.
await page.addInitScript(() => {
  const gl = WebGL2RenderingContext.prototype;
  const draw = gl.drawArrays;
  gl.drawArrays = function (...args) {
    const result = draw.apply(this, args);
    const c = this.canvas;
    if (
      window.grab === c.dataset.scene &&
      c.dataset.status === "ready" &&
      c.dataset.movie
    ) {
      window.grab = null;
      window.frame = c.toDataURL();
    }
    return result;
  };
});
const zones = {
  xiao: {
    face: [0.636, 0.225, 0.152, 0.304],
    hands: [0.595, 0.62, 0.233, 0.145],
    wood: [0.825, 0.02, 0.17, 0.55],
    qin: [0.18, 0.79, 0.69, 0.1],
  },
  yi: {
    face: [0.676, 0.081, 0.18, 0.396],
    mirror: [0.012, 0.035, 0.198, 0.878],
    wood: [0.214, 0.126, 0.18, 0.831],
    robe: [0.631, 0.58, 0.25, 0.36],
    hand: [0.306, 0.385, 0.079, 0.22],
    crown: [0.721, 0.018, 0.121, 0.136],
  },
  heng: {
    face: [0.655, 0.056, 0.196, 0.401],
    hands: [0.542, 0.668, 0.288, 0.168],
    wood: [0.881, 0.457, 0.088, 0.135],
    table: [0.02, 0.853, 0.82, 0.138],
    lock: [0.728, 0.556, 0.101, 0.103],
    book: [0.542, 0.581, 0.179, 0.192],
  },
};
try {
  for (const court in zones)
    for (const period of ["day", "night"]) {
      const name = court + "_4_" + period;
      await page.goto(
        "http://127.0.0.1:" +
          server.address().port +
          "/#" +
          court +
          "-4-" +
          period,
      );
      await page.waitForFunction(
        (n) =>
          document.querySelector("video[data-movie='" + n + "_loop']")
            ?.currentTime > 0.16,
        name,
      );
      const data = await page.evaluate(async (n) => {
        window.grab = n;
        window.frame = null;
        while (!window.frame) await new Promise(requestAnimationFrame);
        return window.frame.split(",")[1];
      }, name);
      const shot = Buffer.from(data, "base64");
      await writeFile(out + "/native-" + name + ".png", shot);
      const ref = "dist/scenes/" + name + ".webp";
      const meta = await sharp(shot).metadata();
      assert.deepEqual([meta.width, meta.height], [2560, 1440]);
      const record = (report[name] = {});
      for (const [key, [x, y, w, h]] of Object.entries(zones[court])) {
        const rect = {
          left: Math.round(x * 2560),
          top: Math.round(y * 1440),
          width: Math.round(w * 2560),
          height: Math.round(h * 1440),
        };
        const [a, b] = await Promise.all(
          [ref, shot].map((src) =>
            sharp(src).extract(rect).removeAlpha().raw().toBuffer(),
          ),
        );
        let sum = 0,
          changed = 0,
          max = 0,
          edges = 0,
          refEdges = 0;
        for (let i = 0; i < a.length; i++) {
          const d = Math.abs(a[i] - b[i]);
          sum += d;
          if (d) changed++;
          max = Math.max(max, d);
          if (i >= 3 && i % (rect.width * 3) > 2) {
            edges += Math.abs(b[i] - b[i - 3]);
            refEdges += Math.abs(a[i] - a[i - 3]);
          }
        }
        record[key] = {
          rect,
          changed,
          max,
          mae: sum / a.length,
          edgeRatio: edges / refEdges,
        };
        console.log(
          name,
          key,
          changed,
          max,
          (sum / a.length).toFixed(5),
          (edges / refEdges).toFixed(6),
        );
        if (key === "face" || key === "wood")
          await sharp({
            create: {
              width: rect.width * 2,
              height: rect.height,
              channels: 3,
              background: "#fff",
            },
          })
            .composite(
              [a, b].map((input, i) => ({
                input,
                raw: { width: rect.width, height: rect.height, channels: 3 },
                left: rect.width * i,
                top: 0,
              })),
            )
            .png()
            .toFile(out + "/compare-" + name + "-" + key + ".png");
      }
    }
  assert.deepEqual(errors, []);
  for (const [id, vals] of Object.entries(report))
    for (const [k, v] of Object.entries(vals)) {
      assert(v.mae === 0 && v.max === 0 && v.edgeRatio === 1, id + " " + k);
    }
} finally {
  await writeFile(
    out + "/sharpness.json",
    JSON.stringify({ errors, report }, null, 2),
  );
  await browser.close();
  server.close();
  server.closeAllConnections();
}
