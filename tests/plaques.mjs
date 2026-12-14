// Inspect each lettering pass before texture upload. No site data is modified.
import { chromium } from "playwright";
import { readFile, mkdir } from "node:fs/promises";
import { inscriptions } from "../src/plaques.js";
import assert from "node:assert/strict";
import sharp from "sharp";
const browser = await chromium.launch({ channel: "chromium" });
const out = "build/v5/inscriptions/";
await mkdir(out, { recursive: true });
const page = await browser.newPage();
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const root = "http://127.0.0.1/";
await page.route(root + "**", async (route) => {
  const path = new URL(route.request().url()).pathname;
  if (path === "/")
    return route.fulfill({
      contentType: "text/html",
      body: "<title>题匾</title>",
    });
  if (path === "/plaques.js")
    return route.fulfill({
      contentType: "text/javascript",
      body: await readFile("src/plaques.js"),
    });
  if (path === "/plaques.woff2")
    return route.fulfill({
      contentType: "font/woff2",
      body: await readFile("public/plaques.woff2"),
    });
  if (/^\/(xiao_1|daguan)_(day|night)\.png$/.test(path))
    return route.fulfill({
      contentType: "image/png",
      body: await sharp("dist/scenes" + path.replace(".png", ".webp"))
        .png()
        .toBuffer(),
    });
  return route.abort();
});
try {
  await page.goto(root);
  for (const [id, list] of Object.entries(inscriptions)) {
    for (const t of ["day", "night"]) {
      const name = id + "_" + t;
      const data = await page.evaluate(async (n) => {
        const { inscribe, inscriptions } = await import("/plaques.js");
        const image = new Image();
        image.src = n + ".png";
        await image.decode();
        const canvas = await inscribe(n, image);
        if (!document.fonts.check("100px Inscriptions"))
          throw Error("匾额字体未加载");
        return inscriptions[n.replace(/_(day|night)$/, "")].map(
          ([word, [[x, y], [right], [, bottom]]]) => {
            const clip = document.createElement("canvas");
            const w = (clip.width = Math.ceil(
                ((right - x + 40) * 2560) / 1672,
              )),
              h = (clip.height = Math.ceil(((bottom - y + 30) * 1440) / 941));
            clip
              .getContext("2d")
              .drawImage(
                canvas,
                Math.round(
                  ((x - 20) * 2560) / 1672 + (canvas.width - 2560) / 2,
                ),
                Math.round(((y - 15) * 1440) / 941),
                w,
                h,
                0,
                0,
                w,
                h,
              );
            return clip.toDataURL().split(",")[1];
          },
        );
      }, name);
      for (const [i, [phrase]] of list.entries()) {
        const raw = Buffer.from(data[i], "base64");
        const b = sharp(raw);
        assert((await b.stats()).channels[0].stdev > 15);
        await b.png().toFile(out + phrase + "-" + t + ".png");
      }
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
