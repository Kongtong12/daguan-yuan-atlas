import { artifacts, leaves, props } from "./artifacts.js";
import { graph, tours } from "./graph.js";
import { roomFor, setup, rooms } from "./scenes.js";
import { people, routes, landmarks, source } from "./book.js";
import { anchors, sites, labels } from "./stops.js";
import { asset } from "./files.js";
export const $ = (id) => document.getElementById(id);
const icons = {
  lamp: "M8 5h8m-8 14h8M12 2v3m0 14v3M9 5c-7 3-7 11 0 14m6-14c7 3 7 11 0 14M11 5c-3 3-3 11 0 14m2-14c3 3 3 11 0 14",
  book: "M12 6C9 4 5 4 2 5v14q5-2 10 .5Q17 17 22 19V5c-3-1-7-1-10 1v13 M6 8l3 .7m6 0 3-.7",
  sound: "M3 10v4m4-8v12m5-15v18m5-15v12m4-8v4",
  mute: "M3 10v4m4-8v12m5-15v18m5-12 5 6m0-6-5 6",
  help: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2l-2 2v1m0 3h.01",
  water:
    "M2 7c4 4 6-4 10 0s6-4 10 0M2 12c4 4 6-4 10 0s6-4 10 0M2 17c4 4 6-4 10 0s6-4 10 0",
  route:
    "M7 6h10a3 3 0 0 1 0 6H7a3 3 0 0 0 0 6h10M7 6a2.3 2.3 0 1 1-4.6 0A2.3 2.3 0 0 1 7 6Zm14.6 12a2.3 2.3 0 1 1-4.6 0 2.3 2.3 0 1 1 4.6 0",
  house:
    "M3 20h18M5 17h14M7 17v-7m10 7v-7M3 9q9-3 9-6 0 3 9 6Q12 11 3 9ZM2 7l1 2m19-2-1 2M10 17v-5h4v5",
  up: "M12 4v16M4 12h16",
  down: "M4 12h16",
  reset: "M6 5a9 9 0 1 1-3 8m0-5h6M3 2v6",
  next: "m9 5 7 7-7 7",
  prev: "m15 5-7 7 7 7",
  close: "M5 5l14 14M19 5 5 19",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0",
  moon: "M20 15A9 9 0 0 1 9 3a9.4 9.4 0 1 0 11 12Z",
  eye: "M2 12Q12 -3 22 12Q12 27 2 12M15 12a3 3 0 1 1-6 0a3 3 0 1 1 6 0",
  tilt: "M12 3l8 5-8 14-8-5zM3 9q0-5 5-6M21 15q-1 5-6 6",
  stroll: "M3 17Q12 6 21 17M2 12q10-10 20 0M12 2v3M9 20h6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  drag: "M6 8a6 6 0 1 1 12 0v8a6 6 0 1 1-12 0V8Zm6-2v4",
  flower:
    "M12 10C4 2 20 2 12 10Zm2 2c8-8 8 8 0 0Zm-2 2c8 8-8 8 0 0Zm-2-2c-8 8-8-8 0 0Z",
};
export const icon = (name) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  icons[name] +
  '"/></svg>';
export function btn(action, label, symbol, show = false, attr = "") {
  return `<button data-act="${action}" title="${label}" aria-label="${label}" ${attr}>${symbol ? icon(symbol) : ""}${show ? "<span>" + label + "</span>" : ""}</button>`;
}
const num = (n) => String(n).padStart(2, "0");
export function render(s) {
  const { person: p, room, layer, index } = s,
    route = routes[layer],
    inside = !!room,
    multi = room?.frames.length > 1;
  document.body.classList.toggle("inside", inside);
  document.body.dataset.room = room?.key || "";
  document.body.dataset.actNumber = inside ? index + 1 : 0;
  $("stage").ariaLabel = inside
    ? room.title + " · " + room.frames[index][0]
    : "大观园墨玉营造舆图";
  $("brand").innerHTML = inside
    ? `<div><h1>${room.title}</h1><small>${room.subtitle}</small></div>`
    : "<div><h1>大观园<b>红楼梦</b></h1><small>金陵十二钗 · 营造舆图</small></div>";
  $("actions").innerHTML =
    (inside
      ? btn(
          "weather",
          s.night
            ? room.day
            : room.key === "yi" && innerWidth < 590
              ? "群芳夜宴"
              : room.night,
          s.night ? "sun" : "moon",
          true,
          'aria-pressed="' + s.night + '"',
        ) +
        (multi
          ? btn("profile", "赏像", "flower", true)
          : btn("album", "金陵图册", "book", true))
      : btn(
          "weather",
          s.night ? "松烟清昼" : "省亲万灯夜",
          s.night ? "sun" : "moon",
          true,
          'aria-pressed="' + s.night + '"',
        ) + btn("album", "金陵图册", "book", true)) +
    (!inside
      ? btn("story:rain", "入戏", "lamp", true, 'class="rain-invite"')
      : "") +
    btn("wander", "随卷慢游", "stroll", true) +
    btn(
      "sound",
      "声景",
      s.sound ? "sound" : "mute",
      true,
      'aria-pressed="' + s.sound + '"',
    ) +
    btn("guide", "游园小引", "help") +
    btn("full", "切换全屏", "full") +
    (window.DeviceOrientationEvent && navigator.maxTouchPoints
      ? btn("tilt", "倾斜感应", "tilt", false, 'aria-pressed="' + s.tilt + '"')
      : "") +
    btn("hide", "净览画面", "eye") +
    (inside ? btn("back", "归舆图", "house", true) : "");
  $("tools").innerHTML = inside
    ? ""
    : `<button data-act="reset" aria-label="全园归位" title="全园归位" class="compass"><span><i>北</i></span></button><section>${btn("zoom:1", "放大", "up") + btn("zoom:-1", "缩小", "down")}</section><output id="magnification" aria-label="地图倍率">1×</output>`;
  if (!inside) {
    const current = route && landmarks[route.ids[s.index]];
    const detail =
      layer === 3
        ? btn(
            "person:" + current.i,
            current.name + (current.i === 1 ? " · 读曲" : " · 读判词"),
            "book",
            true,
            'class="readPerson"',
          )
        : "";
    $("reading").innerHTML = route
      ? `<aside data-layer="${layer}"><div class="top">${[1, 2, 4, 5].includes(layer) ? [1, 2, 4, 5].map((j) => btn("switch:" + j, ["", "题额", "两宴", "", "访梅", "中秋"][j], "", true, 'aria-pressed="' + (j === layer) + '"')).join("") : "<small>" + route.title + "</small>"}${btn("layer:-1", "关闭图层", "close")}</div><h3>${landmarks[route.ids[s.index]].site}<small>${num(s.index + 1)} / ${num(route.ids.length)}</small></h3><p>${route.descriptions[s.index]}</p>${detail}<div class="row">${btn("shift:-1", "前一处", "prev")}${route.ids.map((id, i) => btn("to:" + i, landmarks[id].site, "", false, 'class="dot" aria-pressed="' + (s.index === i) + '"')).join("")}${btn("shift:1", "后一处", "next")}</div></aside>`
      : "";
    $("dock").innerHTML =
      '<nav class="layers">' +
      [
        ["观水脉", "water", 0],
        ["循游线", "route", 1],
        ["辨亲疏", "house", 3],
      ]
        .map(([name, ic, id]) =>
          btn(
            "layer:" + id,
            name,
            ic,
            true,
            'aria-pressed="' +
              (layer === id || (id === 1 && [2, 4, 5].includes(layer))) +
              '"',
          ),
        )
        .join("") +
      "</nav>";
    $("hint").innerHTML = route
      ? ""
      : icon("drag") + "滚轮或双指放大　·　点签入园";
  } else {
    const [title, verse] = room.frames[index];
    $("reading").innerHTML = "";
    $("hint").innerHTML = multi
      ? index === 3
        ? "回望来路　·　点亮处赏物"
        : index === 1
          ? "左右拖动环顾　·　点门移步"
          : "向上滚动　·　点门移步"
      : setup(room, 1).wide
        ? "左右拖动　·　环顾长卷"
        : "";
    const caption =
      s.night && index === 3
        ? {
            xiao: "已觉秋窗秋不尽，那堪风雨助凄凉。",
            yi: "花影满窗，镜中又是一座怡红院。",
            heng: "窗外雪落无声，灯下犹有一枝黄菊。",
          }[room.key]
        : room.key === "ziling" && s.night
          ? "池塘一夜秋风冷，吹散芰荷红玉影。"
          : room.key === "ouxiang" && !s.night
            ? "竹桥过雨，临水一枝新荷。"
            : verse;
    const next =
      index === 3
        ? btn("person:" + p.i, p.name, "flower", true)
        : btn("shift:1", "下一幕", "next");
    const order = [p.i, ...room.visitors.filter((i) => i !== p.i)];
    const trail = multi
      ? `${btn("shift:-1", "上一幕", "prev", false, index === 0 ? "disabled" : "")}
      <div class="stop"><div><small>${num(index + 1)} / 04</small> ${title}</div><div class="row">${room.frames.map(([name], j) => btn("to:" + j, name, "", false, 'class="dot" aria-pressed="' + (index === j) + '"')).join("")}</div></div>${next}`
      : order
          .map((i) =>
            btn("person:" + i, people[i].name + " · 赏像", "flower", true),
          )
          .join("") +
        (room.key === "taixu" ? btn("leaf:0", "薄命司正册", "book", true) : "");
    const prev = s.previous;
    const label = prev
      ? prev.room === room
        ? prev.room.frames[prev.act - 1][0]
        : prev.room.title
      : "舆图";
    const recall = btn(
      "previous",
      "回" + label,
      "prev",
      true,
      'aria-keyshortcuts="Backspace"',
    );
    const overview = btn(
      "overview",
      s.overview ? "近看" : "全景",
      s.overview ? "up" : "full",
      true,
      'aria-pressed="' + !!s.overview + '"',
    );
    const aside =
      room.key === "xiao"
        ? btn(
            s.night ? "story:rain" : "story:spring",
            s.night ? "秋雨送灯" : "竹窗听鹦",
            "lamp",
            true,
            'class="rain-invite"',
          )
        : "";
    $("dock").innerHTML =
      `<div class="wayfinding">${recall}${aside}<div id="range" hidden aria-hidden="true"></div>${overview}</div><p aria-live="polite">${caption}</p><div class="trail"><section>${trail}</section></div>`;
  }
  const pins = $("pins");
  pins.innerHTML = "";
  $("lines").replaceChildren();
  if (inside) {
    const { gate } = setup(room, index + 1);
    if (!index) {
      pins.innerHTML = graph[room.key]
        .map(({ to, side, way, anchor, order }) => {
          const dir = side < 0 ? "prev" : "next";
          const title = rooms[to].title;
          return `<button class="road ${dir}" data-act="walk:${to}" data-order="${order}" data-pos="${anchor}" aria-label="${way + title}">${icon(dir)}<span><i>${way}</i>${title}</span></button>`;
        })
        .join("");
    }
    if (gate)
      pins.innerHTML += btn(
        "shift:1",
        "步入" + room.frames[index + 1][0],
        "",
        false,
        'class="passage" data-pos="' + gate + '"',
      );
    pins.innerHTML += props(setup(room, index + 1))
      .map(({ key, title, pos }) =>
        btn(
          "artifact:" + key,
          title,
          "",
          true,
          'class="firefly" data-pos="' + pos + '"',
        ),
      )
      .join("");
    return;
  }
  pins.innerHTML = (route ? route.ids : labels)
    .map((i, j) => {
      const title = route
        ? layer === 3
          ? landmarks[i].name
          : landmarks[i].site
        : sites[i][0];
      const note = route ? route.descriptions[j] : sites[i][1];
      const action = route ? "to:" + j : "enter:" + i;
      return `<button data-act="${action}" data-site="${i}" data-pos="${anchors[i]}" class="pin ${i < 3 ? "core" : ""} ${route && j === index ? "selected" : ""}" aria-label="${title}"><span>${title}</span><b class="leader"></b><i>${note}</i></button>`;
    })
    .join("");
  if (!route) {
    for (const id of [
      13, 17, 18, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 35, 40,
      41, 42, 43, 47, 48, 49,
    ]) {
      const detail = document.createElement("span");
      detail.className = "minor-site";
      detail.dataset.pos = anchors[id].join(",");
      detail.textContent = landmarks[id].site;
      detail.hidden = true;
      pins.append(detail);
    }
  }
}
const dialog = $("modal");
export function releaseFilm() {
  const v = dialog.querySelector("video");
  if (v) {
    v.pause();
    v.removeAttribute("src");
    v.load();
  }
}
dialog.addEventListener("close", releaseFilm);
export async function toggleFilm() {
  const video = dialog.querySelector("video"),
    button = dialog.querySelector('[data-act="film"]');
  if (!video || !button) return;
  if (!video.paused) {
    video.pause();
    button.textContent = "播放微动";
    return;
  }
  if (!video.src) video.src = video.dataset.url;
  try {
    await video.play();
    button.textContent = "定格";
  } catch {
    button.textContent = "播放微动";
  }
}
export function show(content, type) {
  releaseFilm();
  dialog.className = type;
  dialog.innerHTML =
    btn("close", "合上", "close", false, 'class="close"') + content;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector(".close").focus({ preventScroll: true });
  dialog.scrollTop = 0;
}
export const photo = (p) =>
  asset((p.portrait ? p.portrait + "_book" : p.i) + ".webp");
export function album() {
  show(
    `<div class="folio"><small>太虚幻境 · 薄命司总册</small><h2>金陵十二钗</h2><button class="together" data-act="trio">宝黛钗合观 ${icon("next")}</button><div class="gallery">${people.map((p) => `<button data-act="person:${p.i}"><img alt="${p.name}" src="${photo(p)}"><span>${p.name}</span><small>${p.i === 1 ? "册外 · " : ""}${p.site}</small></button>`).join("")}</div></div>`,
    "catalog",
  );
}
export function trio() {
  show(
    `<div class="trio"><small>红楼梦 · 宝黛钗</small><div>${[0, 1, 2]
      .map((i) => {
        const p = people[i];
        return `<button data-act="person:${i}"><img src="${photo(p)}" alt="${p.name}"><h2>${p.name}</h2><small>${p.quote}</small></button>`;
      })
      .join("")}</div>${btn("album", "全部人物", "book", true)}</div>`,
    "compare",
  );
}
export function profile(p, current) {
  const here =
    current &&
    roomFor(current.i) === roomFor(p.i) &&
    document.body.dataset.room === roomFor(p.i).key;

  const link = (num, title) =>
    `<a href="${source(num)}" target="_blank" rel="noreferrer">${title}</a>`;
  const clip = asset((p.portrait ? p.portrait + "_book" : p.i) + ".webm");
  const caption =
    p.i === 1
      ? "《终身误》曲文"
      : p.i === 0 || p.i === 2
        ? "钗黛合判 · 节选"
        : "正册判词 · 节选";
  show(
    `<article><figure><button data-act="enlarge" aria-label="放大绣像"><video muted loop playsinline preload="none" aria-label="${p.name}绣像" poster="${photo(p)}" data-url="${clip}"></video>${icon("full")}</button><button class="film" data-act="film">播放微动</button></figure>
 <section><div class="booknav">${btn("album", "金陵图册", "book", true)}${p.key ? btn("trio", "三人合观", "", true) + btn("study", "看定妆", "", true) : ""}</div><div><small>${p.site}　·　${p.token}</small><h2>${p.name}</h2>
 ${p.quote ? "<blockquote>「" + p.quote + "」" + link(p.i === 2 ? 8 : 3, p.chapter) + "</blockquote>" : ""}
 <p><em>画意</em>${p.reading}</p>
 <div class="verse">${link(5, caption)}<br>${[0, 2].includes(p.i) ? people[0].verse + "，" + people[2].verse + "。" : p.verse}</div></div>
 <footer>${btn(here ? "close" : "enter:" + p.i, (here ? "回到" : "步入") + roomFor(p.i).title, "house", true)}
 <span>${btn("person:" + ((p.i + 12) % 13), "上一幅", "prev") + btn("person:" + ((p.i + 1) % 13), "下一幅", "next")}</span></footer></section></article>`,
    "portrait",
  );
  const film = dialog.querySelector("video");
  film.muted = true;
  if (!film.canPlayType("video/webm; codecs=vp9"))
    dialog.querySelector(".film").hidden = true;
  else if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
    toggleFilm();
}
export function guide() {
  show(
    `<div class="guide"><small>红楼梦 · 游园图</small><h2>游园小引</h2>
 <h3>潇湘馆</h3><p>点「入戏」看宝玉雨中来访，点「日常」听鹦哥学舌。「寻梦」可以在同一扇窗前看春昼、秋夜和更深。左右轻扫或按方向键换幕，点画面净览，再点恢复。点「游园」回到来处。篇中对白节自原著，动作与画面依文意演绎。</p>
 <h3>观园</h3><p>拖动画卷，滚轮或双指缩放，点罗盘归位。最高放大八倍，近看时补出小地名，点按或拖动小图可移到别处。点院签入园。东岸暖香坞看画，西岸紫菱洲观水。小屏横拖可看两岸。</p>
 <h3>入院</h3><p>潇湘馆、怡红院和蘅芜苑各有四幕。向上滚动、轻点门窗的微光、按上键前行，按下键回望。手机横拖看两边，上下轻扫进退。点「全景」看完整画幅，再点「近看」回到刚才的角度。长卷可用左右键转头，按 Home 回正。点小圆点直达。轻移指尖或开启倾斜感应探看，点右上角时令切换昼夜。书斋案头可读诗，点赏像读判词。点眼形印记净览，再点画面复原。按 Esc 合上图册或回园。</p>
 <h3>移步</h3><p>在院门和各处单景，点两侧的路引穿园。下方的回程键会写明来处，也可按退格键原路返回。点右上角「归舆图」回到全园。停下后，点微光听器物、读笺注。</p><h3>慢游</h3><p>选一卷随镜头游园，轻点画面、滚动或按 Esc 即可留在眼前。游线节取书中所到之处，字幕另选各回相关原句。</p><h3>读图</h3><p>本图依小说与设定集推演园林。依甲案安排宝黛两院，西竹东棠。栊翠庵坐山台，脚下路与进庵石阶分开。藕香榭在池中，竹桥通向芦雪广。荣府在南墙外，太虚牌坊在北山云外。方位、水流和游线均为示意。题额、两宴、访梅、中秋各循一线。两宴时的金色点线表示隔水听乐，朱色虚线另记刘姥姥误入怡红院。访梅时的点线表示回望。人物与地点也可能只因一场诗会、一段判词相联。贾宝玉附于正册之外。</p>
 <p>「辨亲疏」中，金线标正北礼制，红线连宝黛与湘云，青线连宝钗与妙玉。可在解说卡上逐人翻页。</p>
 <p>人物依小说文字新绘。点绣像看大图，点「定格」暂停四秒循环。原文采用简体转写，诸本有异。下列回目可另页查阅。</p><div class="sources">${[3, 5, 8, 16, 17, 18, 23, 27, 35, 38, 40, 41, 42, 45, 49, 50, 59, 73, 75, 76, 79].map((n) => `<a href="${source(n)}" target="_blank" rel="noreferrer">第 ${n} 回</a>`).join("")}</div></div>`,
    "help",
  );
}
export function journey() {
  show(
    `<div class="guide"><small>大观园　·　游园三卷</small><h2>随卷慢游</h2><button data-act="story:rain"><span>入戏 · 秋雨送灯<small>潇湘馆听雨。入夜后，还有人来。</small></span><small>约 3 分</small>${icon("lamp")}</button>${tours.map(({ name, detail, scenes }, i) => `<button data-act="tour:${i}"><span>${name}<small>${detail}</small></span><small>${Math.ceil(scenes.reduce((n, c) => n + c.ms + 850, 0) / 60000)} 分</small>${icon("next")}</button>`).join("")}<p>开卷时响起声景。轻点或滚动，可随处停留。</p></div>`,
    "journey",
  );
}

export function note(key, night) {
  if (key === "book") return leaf(0);
  const [scene, , , title, heading, , lines, comment] = artifacts[key];
  const citations = lines
    .map(
      ([n, text], i) =>
        `${key === "poem" && i === 3 ? "<h2>秋窗风雨夕</h2>" : ""}<blockquote>${text}</blockquote>`,
    )
    .join("");
  const links = [...new Set(lines.map((l) => l[0]))]
    .map(
      (n) =>
        `<a href="${source(n)}" target="_blank" rel="noreferrer">第${n}回 · 节选</a>`,
    )
    .join("");
  const detail =
    key === "silk"
      ? `<button data-act="detail" class="painting" aria-label="放大或缩小画绢"><img alt="绢上楼台与石拱桥" src="./scenes/nuanxiang_${night ? "night" : "day"}.webp">${icon("full")}</button>`
      : "";
  show(
    `<div class="guide"><small>${rooms[scene.split("_")[0]].title}　·　${title}</small><h2>${heading}</h2>${detail}${citations}<div class="sources">${links}</div><p>${comment}</p></div>`,
    "note",
  );
  dialog.dataset.artifact = key;
}
export function leaf(page) {
  const i = (page + leaves.length) % leaves.length;
  const [ids, a, b] = leaves[i];
  show(
    `<div class="guide"><small>薄命司　·　第五回</small><h2>金陵十二钗正册</h2>
 <div class="leaf">${ids.map((j) => `<button data-act="person:${j}"><img alt="${people[j].name}" src="${photo(people[j])}"><span>${people[j].name}</span></button>`).join("")}</div>
 <blockquote>${a}<br>${b}</blockquote>
 <footer>${btn("leaf:" + (i - 1), "前页", "prev", true)}<a href="${source(5)}" target="_blank" rel="noreferrer">${i === 0 ? "钗黛合判" : "正册判词"}　${num(i + 1)} / 11</a>${btn("leaf:" + (i + 1), "后页", "next", true)}</footer></div>`,
    "volume",
  );
  dialog.dataset.leaf = i;
}
