import { artifacts } from "../src/artifacts.js";
import { panoramas } from "../src/scenes.js";
import sharp from "sharp";
import { mkdir, writeFile } from "node:fs/promises";
const root = "build/v5";
await mkdir(root + "/M3", { recursive: true });
// Only arrange independent proof frames, never paint or grade the masters.
async function proof(path, files, n, width, height, gap = 6) {
  const layout = await Promise.all(
    files.map(async (f, i) => ({
      input: await sharp(f)
        .resize(width, height, { fit: "contain", background: "#1c2926" })
        .png()
        .toBuffer(),
      left: (i % n) * (width + gap),
      top: Math.floor(i / n) * (height + gap),
    })),
  );
  await sharp({
    create: {
      width: n * (width + gap) - gap,
      height: Math.ceil(files.length / n) * (height + gap) - gap,
      channels: 3,
      background: "#1c2926",
    },
  })
    .composite(layout)
    .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
    .toFile(root + "/" + path + ".jpg");
}
const trio = ["daiyu", "baoyu", "baochai"];
const previous = "originals/archive/before_rain/";
const pair = (file) => [previous + file, "originals/" + file];
await proof(
  "M3/comparison",
  ["yi_4", "xiao_4", "heng_4", "qinfang"].flatMap((k) =>
    pair("scenes/" + k + "_day.png"),
  ),
  2,
  1000,
  563,
  10,
);
await proof(
  "M3/portraits-comparison",
  ["baoyu_book", "4", "6", "7"].flatMap((k) => pair(k + ".png")),
  4,
  518,
  691,
  8,
);
await proof(
  "studies",
  ["xiao", "yi", "heng"].map((k) => "originals/studies/" + k + ".png"),
  1,
  800,
  533,
  8,
);
await proof(
  "M3/near",
  ["yi_4_day", "yi_4_night", "xiao_4_day", "heng_4_day"].map(
    (k) => root + "/M5/mobile-" + k + ".jpg",
  ),
  4,
  390,
  844,
);
await proof(
  "M3/lanes",
  ["qinfang_day", "qinfang_night", "daguan_night", "qiushuang_day"].map(
    (k) => root + "/M5/mobile-" + k + ".jpg",
  ),
  4,
  390,
  844,
);
const keys = ["xiao", "yi", "heng"];
await proof(
  "M3/portraits",
  trio.map((n) => "originals/" + n + "_book.png"),
  3,
  800,
  1000,
  9,
);
await proof(
  "M3/studies",
  keys.map((n) => "originals/studies/" + n + ".png"),
  1,
  1200,
  800,
);
await proof(
  "M3/rooms",
  [
    "xiao_4",
    "yi_4",
    "heng_4",
    "luxue",
    "daoxiang",
    "heng_2",
    "taixu",
    "ouxiang",
    "qinfang",
    "ziling",
    "nuanxiang",
  ].flatMap((n) =>
    ["day", "night"].map((t) => "dist/scenes/" + n + "_" + t + ".webp"),
  ),
  2,
  960,
  540,
);
await proof(
  "M4/pans",
  panoramas.flatMap((n) =>
    ["day", "night"].flatMap((t) =>
      ["-left", "", "-right"].map(
        (d) => root + "/M5/desktop-" + n + "_" + t + d + ".jpg",
      ),
    ),
  ),
  3,
  768,
  432,
);
await proof(
  "M1/routes",
  ["ink_day", "ink_night", "layer0", "layer1", "layer2", "layer3"].map(
    (n) => root + "/M5/desktop-" + n + ".jpg",
  ),
  2,
  1088,
  612,
);

await proof(
  "overviewp",
  panoramas.flatMap((k) =>
    ["day", "night"].map((t) => "dist/scenes/" + k + "_" + t + ".webp"),
  ),
  4,
  576,
  240,
);
const details = [];
for (const [name, x, y] of Object.values(artifacts)) {
  const still = sharp("originals/scenes/" + name + "_day.png");
  const { width, height } = await still.metadata();
  details.push(
    await still
      .extract({
        left: Math.round(x * width) - 100,
        top: Math.round(y * height) - 88,
        width: 200,
        height: 176,
      })
      .png()
      .toBuffer(),
  );
}
await proof("macro", details, 5, 200, 176, 4);
await proof(
  "tablets",
  ["有凤来仪", "省亲别墅", "顾恩思义"].flatMap((label) =>
    ["day", "night"].map(
      (t) => root + "/inscriptions/" + label + "-" + t + ".png",
    ),
  ),
  2,
  392,
  139,
  6,
);

// An offline comparison sheet with no network, build dependencies or server.
const choices = [
  [
    "宝玉回首",
    "baoyu_book",
    "景中人向何处看，先看眉眼和脸是不是朝着同一个方向。",
  ],
  ["宝玉镜前", "yi_4_day", "目光落在花罩上。指尖、雕花与侧脸，合成一件小事。"],
  ["黛玉临窗", "xiao_4_day", "看竹叶透过来的天光，再看青白衣衫与纸页。"],
  ["宝钗观书", "heng_4_day", "墙上留住树影，干燥的木案上有一只土定瓶。"],
  ["沁芳亭", "qinfang_day", "岸边留一小聚落花。桥洞里，可以望见水闸。"],
  ["探春", "4", "转身接话，肩颈也随目光舒展开。"],
  ["妙玉", "6", "低眉看茶，雪光映出颧骨与侧脸的线条。"],
  ["迎春", "7", "在水边安静听人说话，面颊圆润。"],
  ["镜前烛影", "yi_4_night", "光从烛台照向指尖，镜里留着背影。"],
  ["秋窗听雨", "xiao_4_night", "窗外竹雨清冷，纸灯先照书页。"],
  ["寒夜微雪", "heng_4_night", "白墙映雪，灯下的书页和黄菊还留着一点暖色。"],
  ["桃花夜渡", "qinfang_night", "看亭间灯火如何落进水里。"],
];
const images = [];
for (const [name, key, note] of choices) {
  const tall = !key.includes("_day") && !key.includes("_night");
  const file = (tall ? "" : "scenes/") + key + ".png";
  const data = await Promise.all(
    pair(file).map(
      async (path) =>
        "data:image/jpeg;base64," +
        (
          await sharp(path)
            .resize(tall ? 920 : 1504)
            .jpeg({ quality: 92, chromaSubsampling: "4:4:4" })
            .toBuffer()
        ).toString("base64"),
    ),
  );
  images.push({ name, tall, note, data });
}
await writeFile(
  "build/大观园-画稿对照.html",
  `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>大观园 · 灯下对稿</title><style>
*{box-sizing:border-box}body{margin:0;background:#f6f3eb;color:#202f2d;font-family:Songti SC,STSong,SimSun,serif}
main{max-width:1260px;margin:auto;padding:clamp(15px,3vw,44px)}
header,footer,nav,.tools{display:flex;gap:12px;align-items:center;flex-wrap:wrap}header,footer{justify-content:space-between}h1{font-size:clamp(23px,2.4vw,36px);font-weight:500;letter-spacing:.13em;margin:0}small{color:#91543e;letter-spacing:.18em}nav{border-block:1px solid #b9b5a2;margin:1.2em 0;gap:3px 12px;padding:6px 0}
button{font:inherit;cursor:pointer;min-height:34px;border:none;background:none;color:inherit;padding:4px 6px;letter-spacing:.05em}
button:hover,button[aria-pressed=true]{color:#96391f;text-decoration:underline;text-underline-offset:6px}
#pictures{display:flex;gap:12px;justify-content:center;align-items:center;margin:auto;min-height:40vh}
figure{position:relative;margin:0;max-width:100%;flex:1;display:grid;place-items:center}
img{display:block;max-height:64vh;max-width:100%;grid-area:1/1}
figcaption{font-size:13px;letter-spacing:.15em;color:white;background:#16322ce0;position:absolute;bottom:8px;padding:4px 12px}
figure[hidden]{display:none}footer{padding-top:18px;color:#395450}p{margin:0;line-height:1.8}div.tools{gap:10px}
@media(max-width:690px){#pictures{min-height:0}#pictures.landscape{flex-direction:column}#pictures.landscape img{max-height:47vh}header{gap:6px}nav{font-size:14px;gap:2px 4px}main{padding:14px}p{font-size:14px}footer{gap:4px}}
</style><main><header><div><small>红楼梦　·　灯下对稿</small><h1>大观园</h1></div><div class="tools"><button>并观</button><button>旧稿</button><button>定稿</button></div></header><nav aria-label="选择画稿"></nav>
<section id="pictures"><figure><img><figcaption>旧稿</figcaption></figure><figure><img><figcaption>定稿</figcaption></figure></section>
<footer><p aria-live="polite"></p><div><button id="prev">‹ 前一幅</button>　<small></small>　<button id="next">后一幅 ›</button></div></footer></main>
<script>
const works=${JSON.stringify(images)},nav=document.querySelector("nav"), views=document.querySelectorAll(".tools button");
let current=0;
function choose(i){
 current=(i+works.length)%works.length;const item=works[current];
 document.querySelector("#pictures").classList.toggle("landscape",!item.tall);
 document.querySelectorAll("img").forEach((img,j)=>{img.src=item.data[j];img.alt=item.name+(j?"定稿":"旧稿")});
 document.querySelector("p").textContent=item.note;
 document.querySelector("footer small").textContent=(current+1)+" / "+works.length;
 [...nav.children].forEach((b,j)=>b.setAttribute("aria-pressed",j===current));
}
function layout(i){
 document.querySelectorAll("figure").forEach((el,j)=>el.hidden=i!==0&&i!==j+1);
 views.forEach((b,j)=>b.setAttribute("aria-pressed",j===i));
}
works.forEach((w,i)=>{const b=document.createElement("button");b.textContent=w.name;b.onclick=()=>choose(i);nav.appendChild(b)});
views.forEach((b,i)=>b.onclick=()=>layout(i));
document.querySelector("#prev").onclick=()=>choose(current-1);
document.querySelector("#next").onclick=()=>choose(current+1);
document.onkeydown=e=>{if(e.key==="ArrowLeft")choose(current-1);if(e.key==="ArrowRight")choose(current+1)};
layout(0);choose(0);
</script></html>`,
);
// Compare at like scale. No colour adjustments or changes to the source.
await mkdir(root + "/rain", { recursive: true });
const likeness = await Promise.all(
  [
    ["archive/portraits/daiyu_book", 559, 554, 936],
    ["rain/arrival", 1115, 340, 424],
    ["rain/look", 915, 374, 664],
    ["rain/parrot", 1074, 367, 588],
  ].map(async ([name, x, y, w]) => {
    const img = sharp("originals/" + name + ".png");
    const h = Math.round(w * 1.2);
    const crop = {
      left: Math.round(x - w / 2),
      top: Math.max(0, Math.round(y - h * 0.475)),
      width: w,
      height: h,
    };
    return img.extract(crop).png().toBuffer();
  }),
);
await proof("rain/daiyu", likeness, 4, 360, 432, 4);
await proof(
  "rain/eight",
  [
    "arrival",
    "shelter",
    "look",
    "glass",
    "farewell",
    "parcel",
    "after",
    "parrot",
  ].map((n) => "originals/rain/" + n + ".png"),
  2,
  840,
  473,
  5,
);
