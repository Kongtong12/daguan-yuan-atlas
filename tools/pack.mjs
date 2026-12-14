import { panoramas } from "../src/scenes.js";
import { plates } from "../src/acts.js";
import sharp from "sharp";
import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  writeFile,
  readdir,
  copyFile,
  cp,
  stat,
} from "node:fs/promises";
export const scenes = (await readdir("originals/scenes"))
  .filter((p) => /_(day|night)\.png$/.test(p))
  .map((p) => p.slice(0, -4))
  .sort();
const sha = (data) => createHash("sha256").update(data).digest("hex");
export async function packScenes(atlas) {
  const info = JSON.parse(await readFile("public/depth/sources.json", "utf8"));
  const panes = JSON.parse(
    await readFile("public/panoramas/sources.json", "utf8"),
  );
  // The sky plates are top extensions of the finished panorama. Keep an
  // overlap of 20 px over the original for a feathered join at the eaves.
  for (const [period, top] of [
    ["day", 77],
    ["night", 78],
  ]) {
    const name = "roof-" + period;
    const image = await sharp("originals/expansions/" + name + ".png")
      .resize(1728, 798, { fit: "fill" })
      .png()
      .toBuffer();
    await sharp(image)
      .extract({ left: 0, top: top - 72, width: 1728, height: 92 })
      .webp({ quality: 96 })
      .toFile("dist/" + name + ".webp");
  }
  await mkdir("dist/rain", { recursive: true });
  for (const [name] of Object.values(plates)) {
    if (name.startsWith("xiao_")) continue;
    const raw = await readFile("originals/rain/" + name + ".png");
    const cache = "build/cache/rain-" + sha(raw) + ".webp";
    await mkdir("build/cache", { recursive: true });
    if (!(await stat(cache).catch(() => null)))
      await sharp(raw)
        .webp({ quality: 95, effort: 5, smartSubsample: true })
        .toFile(cache);
    await copyFile(cache, "dist/rain/" + name + ".webp");
  }
  const quality = 96;
  const log = {};
  await mkdir("dist/scenes", { recursive: true });
  await mkdir("build/cache", { recursive: true });
  await cp(atlas + "/tiles", "dist/atlas", { recursive: true });
  for (const name of scenes) {
    if (name.startsWith("ink_")) {
      const file = "dist/scenes/" + name + ".webp";
      await copyFile(atlas + "/" + name + ".webp", file);
      await copyFile(atlas + "/ink.r8", "dist/scenes/" + name + ".r8");
      log[name] = {
        source: [16384, 9216],
        output: [2560, 1440],
        quality,
        bytes: (await stat(file)).size,
      };
      continue;
    }
    const raw = await readFile("originals/scenes/" + name + ".png");
    const z = await readFile("public/depth/" + name + ".r8");
    if (
      z.length !== 512 * 288 ||
      sha(raw) !== info[name]?.source ||
      sha(z) !== info[name]?.depth
    )
      throw new Error("需重新推理深度 " + name);
    const src = sharp(raw);
    const { width, height } = await src.metadata();
    if (width < 1500 || Math.abs(width / height - 16 / 9) > 0.08)
      throw new Error("请核对宽幅构图 " + name);
    const wide = panoramas.includes(name.replace(/_(day|night)$/, ""));
    const size = [wide ? 3456 : 2560, 1440];
    if (wide) {
      const pano = await readFile("public/panoramas/" + name + ".webp");
      const info = panes[name];
      const ref = await readFile("originals/expansions/" + name + "-wide.png");
      if (
        info?.source !== sha(raw) ||
        info.output !== sha(pano) ||
        info.expansion !== sha(ref)
      )
        throw Error("需重新融合 " + name);
      await writeFile("dist/scenes/" + name + ".webp", pano);
    }
    const cache = "build/cache/" + sha(raw) + "-" + quality + ".webp";
    if (!wide && !(await stat(cache).catch(() => null)))
      await src
        .resize(2560, 1440, { kernel: "lanczos3", fit: "fill" })
        .webp({ quality, effort: 5, smartSubsample: true })
        .toFile(cache);
    if (!wide) await copyFile(cache, "dist/scenes/" + name + ".webp");
    await writeFile("dist/scenes/" + name + ".r8", z);
    log[name] = {
      source: [width, height],
      output: size,
      quality,
      bytes: (await stat("dist/scenes/" + name + ".webp")).size,
    };
  }
  await copyFile(atlas + "/jade-normal.webp", "dist/scenes/jade-normal.webp");
  await writeFile("build/scenes.json", JSON.stringify(log, null, 2));
}
