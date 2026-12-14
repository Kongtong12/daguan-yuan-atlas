// Export just the three Xiaoxiang readings. The viewer, cues, captions and
// source links are shared with the site. The file does not need a server.
import { readFile, writeFile } from "node:fs/promises";
import { build } from "esbuild";
import { plates, imagePath, books } from "../src/acts.js";
const data = async (path, type) =>
  "data:" +
  type +
  ";base64," +
  (await readFile("dist/" + path)).toString("base64");
const assets = {};
for (const key of Object.keys(plates)) {
  const path = imagePath(key);
  assets[path] = await data(path, "image/webp");
}
const sounds = new Set([
  "wind",
  "rain",
  "brook",
  ...Object.values(books).flatMap((b) =>
    b.steps.map((step) => step.cue).filter(Boolean),
  ),
]);
for (const name of sounds) {
  const path = "./audio/" + name + ".ogg";
  assets[path] = await data(path, "audio/ogg");
}
let style = await readFile("dist/style.css", "utf8");
for (const font of ["brush", "song", "song-extra"])
  style = style.replace(
    "./" + font + ".woff2",
    await data(font + ".woff2", "font/woff2"),
  );
const result = await build({
  bundle: true,
  write: false,
  format: "iife",
  target: "es2022",
  minify: true,
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import {openRain} from "./src/rain.js";
import {startAt} from "./src/acts.js";
const assets=JSON.parse(document.getElementById("media").textContent);
const modal=document.getElementById('modal');
let leave
function read({mode,index},auto){
 leave=openRain(modal,{mode,index,auto,listen:true,resolveURL:p=>assets[p],returnLabel:"卷首",onExit(external){
   leave=undefined;
   if(!external)history.replaceState(null,"",location.href.split("#")[0]);
   document.querySelector('[data-path=rain]').focus({preventScroll:true});
 }})
}
for(const b of document.querySelectorAll('[data-path]'))b.onclick=()=>read(startAt('#'+b.dataset.path),true)
function jump(){leave?.();const part=startAt(location.hash);if(part)read(part,false)}
window.addEventListener("hashchange",jump)
jump()
`,
  },
});
const credits = (await readFile("dist/licenses.txt", "utf8")).replaceAll(
  "--",
  "—",
);
const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>潇湘馆 · 秋雨送灯</title>
<style>${style}
body{background:#0b1c1b;color:#f6eedb}
#cover{display:grid;grid-template-columns:1fr 1fr;height:100%;background:radial-gradient(ellipse at 77% 37%,#1a322f,transparent 65%)}
#cover img{width:100%;height:100%;min-height:0;object-fit:cover;object-position:50% 34%}
#cover section{align-self:center;text-align:center;line-height:1.8}
#cover small{color:#d2b993;letter-spacing:.4em;font-weight:400}
#cover h1{display:block;margin:2.5vh auto 5vh;letter-spacing:.17em;font-size:clamp(38px,5vw,94px)}
#cover button{display:flex;width:min(70%,400px);margin:auto;justify-content:space-between;min-height:50px;padding:1.6vh 0;font:normal 18px Song,Extra,serif;border-top:1px solid #c9b28940;letter-spacing:.16em}
#cover span{font-size:13px;color:#cabfa6}#cover button:hover{color:#ffdd92}
@media(max-aspect-ratio:1/1){#cover{display:flex;flex-direction:column}#cover img{height:53%;object-position:50% 30%}#cover section{flex:1;width:100%;display:flex;flex-direction:column;justify-content:center}#cover button{margin:0 auto;padding:0;min-height:clamp(37px,6vh,64px);font-size:16px;width:min(75%,390px)}#cover h1{margin:1vh auto 2vh;font-size:37px}}
@media(max-height:440px){#cover h1{margin:1vh auto 2vh}#cover button{min-height:38px;font-size:15px}}
</style>
<div id="cover"><img alt="林黛玉" src="${await data("daiyu_book.webp", "image/webp")}"><section>
<small>红楼梦　·　大观园</small><h1>潇湘馆</h1>
<button data-path="rain">秋雨送灯<span>入戏　›</span></button>
<button data-path="spring">竹窗听鹦<span>日常　›</span></button>
<button data-path="memory">一窗三景<span>寻梦　›</span></button></section></div>
<dialog id="modal"></dialog>
<script type="application/json" id="media">${JSON.stringify(assets)}</script>
<script>${result.outputFiles[0].text}</script>
<!-- ${credits} --></html>`;
await writeFile("build/潇湘馆·秋雨送灯.html", html);
console.log(
  "潇湘馆独立读本",
  Object.keys(assets).length,
  Buffer.byteLength(html),
);
