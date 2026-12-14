import { build } from "esbuild";
import {
  mkdir,
  rm,
  copyFile,
  readFile,
  readdir,
  writeFile,
} from "node:fs/promises";
import { prepareAtlas } from "./atlas.mjs";
import { packScenes } from "./pack.mjs";

await mkdir("build", { recursive: true });
const atlas = await prepareAtlas();
await rm("dist", { recursive: true, force: true });
await mkdir("dist");
await packScenes(atlas);
await mkdir("dist/movies");
await mkdir("dist/audio");
const stems = (await readdir("public/audio")).filter((n) => n.endsWith(".ogg"));
if (stems.length !== 17) throw Error("缺少声景母带");
for (const n of stems) await copyFile("public/audio/" + n, "dist/audio/" + n);

// The top-level font pass includes both Song and inscription subsets.
const films = JSON.parse(await readFile("public/movies/credits.json", "utf8"));
if (
  Object.keys(films).length !== 26 ||
  Object.keys(films).some((name) => !name.endsWith("_loop"))
)
  throw Error("请核对驻足影片");
for (const title of [
  ...Object.keys(films).flatMap((k) => [k + ".webm", k + ".webp"]),
  "credits.json",
])
  await copyFile("public/movies/" + title, "dist/movies/" + title);

for (const entry of await readdir("public", { withFileTypes: true })) {
  if (entry.isFile() && /\.(webp|webm|woff2|js|html)$/.test(entry.name))
    await copyFile("public/" + entry.name, "dist/" + entry.name);
}
await build({
  entryPoints: ["src/main.js"],
  format: "esm",
  bundle: true,
  minify: true,
  target: "es2022",
  outdir: "dist",
});
await copyFile("index.html", "dist/index.html");
await copyFile("src/style.css", "dist/style.css");
const licenses = await Promise.all(
  ["@fontsource/ma-shan-zheng", "@fontsource-variable/noto-serif-sc"].map((n) =>
    readFile("node_modules/" + n + "/LICENSE", "utf8"),
  ),
);
await writeFile("dist/licenses.txt", licenses.join("\n"));
const files = await readdir("dist", { recursive: true, withFileTypes: true });
await writeFile(
  "build/site-files.json",
  JSON.stringify(
    files
      .filter((f) => f.isFile())
      .map((f) => [f.parentPath.slice(5), f.name].filter(Boolean).join("/"))
      .sort(),
  ),
);
