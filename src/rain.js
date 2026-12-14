import { artifacts } from "./artifacts.js";
import { books, plates, imagePath } from "./acts.js";
import { source } from "./book.js";
import { icon } from "./ui.js";
import { soundscape } from "./audio.js";

const outside = new Set(["gate", "court", "window", "farewell"]);
const day = new Set(["sunGate", "sunCourt", "sunWindow", "day", "parrot"]);
const titles = { spring: "日常", rain: "入戏", memory: "寻梦" };
function beds(key) {
  if (day.has(key))
    return [
      ["brook", -0.5, key === "sunCourt" ? 0.6 : 0.24],
      ["wind", 0.3, 0.21],
    ];
  const outdoors = outside.has(key);
  return [
    [
      "rain",
      key === "window" ? 0.45 : -0.42,
      outdoors ? 0.86 : key === "parcel" ? 0.65 : 0.32,
    ],
    ["brook", -0.58, key === "court" ? 0.62 : 0.06],
    ["wind", 0.42, outdoors ? 0.29 : 0.1],
  ];
}

// Rain only crosses the open yard. Plates keep their native proportions,
// including through a crossfade. Both characters and architecture stay still.
function showers(el) {
  const c = el.getContext("2d");
  const drops = Array.from({ length: 195 }, () => [
    Math.random(),
    Math.random(),
    Math.random(),
  ]);
  return (t) => {
    const w = el.clientWidth,
      h = el.clientHeight;
    if (!w || !h || !c) return;
    if (el.width !== w || el.height !== h) {
      el.width = w;
      el.height = h;
    }
    c.clearRect(0, 0, w, h);
    for (const [a, b, z] of drops) {
      const y = ((b + t * (0.0009 + z * 0.00074)) % 1) * (h + 30) - 30;
      const x = (a * w + y * 0.051 + Math.sin(0.00063 * t) * 6) % w;
      const d = (0.007 + 0.017 * z) * h;
      c.strokeStyle = "rgba(196,216,222," + (0.05 + 0.12 * z) + ")";
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + 0.051 * d, y + d);
      c.stroke();
    }
  };
}

export function openRain(
  dialog,
  {
    mode,
    index,
    auto,
    listen,
    onExit,
    resolveURL = (path) => path,
    returnLabel = "游园",
  },
) {
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const controller = new AbortController();
  const bind = (el, k, fn) =>
    el.addEventListener(k, fn, { signal: controller.signal });
  const find = (s) => dialog.querySelector(s);
  const button = (id, label, symbol = "") =>
    '<button type="button" data-play="' +
    id +
    '" aria-label="' +
    label +
    '">' +
    (symbol ? icon(symbol) : label) +
    "</button>";
  dialog.className = "rain";
  dialog.setAttribute("aria-label", "潇湘馆");
  dialog.innerHTML = `
 <div class="rain-field"><div class="rain-photo"></div><canvas aria-hidden="true"></canvas></div>
 <div class="rain-veil"></div>
 <div class="rain-top">
 <button data-play="exit" title="回到${returnLabel}">${icon("prev")}${returnLabel}</button>
 <nav aria-label="潇湘馆游法">${Object.entries(titles)
   .map(([id, title]) => button(id, title))
   .join("")}</nav>
 <div>${button("visibility", "净览", "eye")}${button("voice", "开启声景", "mute")}</div>
 </div>
 <div class="rain-text" aria-live="polite" aria-atomic="true">
 <div class="rain-place"></div><h2></h2><blockquote></blockquote><p></p>
 </div>
 <div class="rain-foot">
 <div class="rain-links"><a target="_blank" rel="noreferrer"></a><span class="rain-name"></span></div>
 <div class="rain-bar">
 ${button("back", "上一幕", "prev")}
 ${button("run", "连播")}
 <div class="rain-times">${["春昼", "秋夜", "更深"].map((title, n) => button("time" + n, title)).join("")}${button("line", "续读")}</div>
 <button data-play="next"><span></span>${icon("next")}</button>
 </div>
 <div class="rain-track"><span></span><input type="range" min="1" step="1" aria-label="选幕"><span></span></div>
 </div>
 <div class="rain-loading" role="status" hidden></div>`;
  const btn = (s) => find('[data-play="' + s + '"]');
  const slider = find("input");
  const loading = find(".rain-loading");
  const field = find(".rain-field");
  const canvas = find("canvas");
  const weather = showers(canvas);
  let token = 0,
    clock = 0,
    elapsed = 0,
    prevTime = 0,
    at = 0,
    ready = false,
    live = true;
  let sound,
    playing = auto && !motion.matches,
    clean = false,
    down;
  let stroke = 0,
    verse = 0;
  function poem() {
    return memory() && index < 2
      ? artifacts.poem[6].filter(([chapter]) => chapter === (index ? 45 : 27))
      : [];
  }
  const pool = new Map();
  const step = () => books[mode].steps[index];
  const memory = () => mode === "memory";
  const position = () => "#" + mode + (index ? "-" + (index + 1) : "");
  const fmt = (n) => String(n).padStart(2, "0");
  const paintAudio = () => {
    btn("voice").setAttribute("aria-pressed", String(!!sound));
    btn("voice").setAttribute("aria-label", sound ? "静音" : "开启声景");
    btn("voice").innerHTML = icon(sound ? "sound" : "mute");
  };
  function hear(cue = true) {
    if (!sound || !ready) return;
    const { key, cue: noise } = step();
    sound.enter("xiao", 1, !day.has(key), beds(key));
    if (cue && noise)
      sound.play(
        noise,
        noise === "bird" ? 0.56 : -0.16,
        noise === "silver" ? 0.27 : 0.53,
      );
  }
  function toggleAudio() {
    if (sound) {
      sound.close();
      sound = null;
      paintAudio();
      return;
    }
    try {
      const local = (sound = soundscape(resolveURL));
      local.start().catch(() => {
        if (local === sound) toggleAudio();
      });
      hear();
    } catch {
      sound = null;
    }
    paintAudio();
  }
  const track = find(".rain-track");
  function tools() {
    dialog.classList.toggle("is-playing", playing);
    if (!elapsed) track.style.setProperty("--elapsed", 0);
    const n = books[mode].steps.length;
    const end = index === n - 1;
    btn("run").textContent = playing
      ? "暂停"
      : end && elapsed >= step().seconds * 1000
        ? "重播"
        : "连播";
    btn("run").ariaLabel = btn("run").textContent;
    btn("back").disabled = !index;
    btn("next").querySelector("span").textContent = step().advance;
    dialog.classList.toggle("remembering", memory());
    for (const m of Object.keys(titles))
      btn(m).setAttribute("aria-pressed", String(mode === m));
    for (let i = 0; i < 3; i++)
      btn("time" + i).setAttribute("aria-pressed", String(index === i));
    slider.max = n;
    slider.value = index + 1;
    slider.setAttribute(
      "aria-valuetext",
      step().where + "，第" + (index + 1) + "幕",
    );
    slider.previousElementSibling.textContent = fmt(index + 1);
    slider.nextElementSibling.textContent = fmt(n);
    slider.style.setProperty("--read", (index / (n - 1)) * 100 + "%");
  }
  const fetchPlate = (k) => {
    if (!pool.has(k)) {
      const img = new Image();
      img.alt = plates[k][3];
      img.src = resolveURL(imagePath(k));
      img.draggable = false;
      pool.set(k, img);
    }
    return pool.get(k);
  };
  function label() {
    const { line, aside, where } = step();
    const chapter = memory() && !index ? 27 : books[mode].chapter;
    const text = find(".rain-text");
    find(".rain-place").textContent = memory() ? "一窗三景" : where;
    find("h2").textContent = memory() ? where : "";
    const words = poem();
    btn("line").hidden = words.length < 2;
    find("blockquote").textContent = words.length
      ? words[(verse + (index === 1 ? 1 : 0)) % words.length][1]
      : line;
    find("p").textContent = aside;
    find(".rain-name").textContent = books[mode].title;
    const link = find(".rain-links a");
    link.href = source(chapter);
    link.textContent =
      "第" + { 27: "二十七", 35: "三十五", 45: "四十五" }[chapter] + "回 ↗";
    link.ariaLabel = "读原著" + link.textContent;
    if (!motion.matches)
      text.animate([{ opacity: 0 }, { opacity: 1 }], {
        duration: 700,
        easing: "ease-out",
      });
  }
  function clearFrame() {
    token++;
    dialog.classList.remove("is-watching", "controls-awake");
    ready = false;
    clearTimeout(clock);
    canvas.hidden = true;
  }
  async function show(m, n, play = false) {
    clearFrame();
    const turn = token;
    mode = m;
    verse = 0;
    index = n;
    playing = !memory() && play;
    elapsed = 0;
    tools();
    dialog.dataset.playback = "loading";
    loading.hidden = true;
    clock = setTimeout(() => {
      loading.textContent = "正展开画卷";
      loading.hidden = false;
    }, 550);
    const { key } = step(),
      plate = fetchPlate(key);
    try {
      await plate.decode();
    } catch {
      if (turn !== token) return;
      clearTimeout(clock);
      playing = false;
      tools();
      pool.delete(key);
      loading.hidden = false;
      loading.innerHTML = button("retry", "画面未载入，点此重试");
      return;
    }
    if (turn !== token) return;
    clearTimeout(clock);
    loading.hidden = true;
    const photo = find(".rain-photo");
    const current = photo.querySelector("img:last-child");
    if (current === plate) {
      for (const effect of plate.getAnimations()) effect.cancel();
      photo.replaceChildren(plate);
    } else {
      const [, focus, minWidth] = plates[key];
      // CSS object-position is a fraction of the cropped margin, not of the source.
      const width = plate.naturalWidth / plate.naturalHeight;
      plate.style.setProperty("--maxH", 100 / (width * minWidth) + "vw");
      plate.style.setProperty(
        "--focus",
        Math.min(
          100,
          Math.max(0, (100 * (focus - minWidth / 2)) / (1 - minWidth)),
        ) + "%",
      );
      canvas.style.setProperty(
        "--rainH",
        plate.style.getPropertyValue("--maxH"),
      );
      plate.dataset.plate = key;
      for (const img of [current, plate])
        for (const work of img?.getAnimations() || []) work.cancel();
      photo.replaceChildren(...(current ? [current] : []), plate);
      if (current && !motion.matches) {
        current.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: memory() ? 1100 : 810,
          fill: "forwards",
        });
        const animation = plate.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: memory() ? 1100 : 810,
          easing: "ease-in-out",
        });
        animation.onfinish = () => {
          if (turn === token) current.remove();
        };
      } else current?.remove();
    }
    canvas.hidden = !outside.has(key) || motion.matches;
    dialog.dataset.still = key;
    dialog.dataset.playback = "ready";
    dialog.dataset.part = mode;
    dialog.dataset.frame = String(n + 1);
    history.replaceState(null, "", position());
    ready = true;
    prevTime = performance.now();
    at = 0;
    label();
    hear();
    // Retain just the visible picture and immediate neighbours.
    const adjacent = [
      books[m].steps[n + 1]?.key,
      books[m].steps[n - 1]?.key,
    ].filter(Boolean);
    for (const k of pool.keys())
      if (k !== key && !adjacent.includes(k)) pool.delete(k);
    for (const k of adjacent) fetchPlate(k);
  }
  function advance(manual) {
    if (index + 1 < books[mode].steps.length)
      return show(mode, index + 1, !manual);
    if (!manual) {
      playing = false;
      tools();
      return;
    }
    if (mode === "spring") return show("rain", 0);
    return show("memory", 0);
  }
  function run() {
    if (!ready || memory()) return;
    if (!playing && elapsed >= step().seconds * 1000)
      return show(mode, 0, true);
    playing = !playing;
    dialog.classList.remove("is-watching");
    prevTime = performance.now();
    if (playing && !sound && listen) toggleAudio();
    tools();
  }
  function frame(now) {
    if (!live) return;
    stroke = requestAnimationFrame(frame);
    if (!ready || document.hidden) return;
    if (!canvas.hidden && now - at >= 40) {
      weather(now);
      at = now;
    }
    if (playing) {
      elapsed += Math.max(0, now - prevTime);
      const fraction = Math.min(1, elapsed / (step().seconds * 1000));
      track.style.setProperty("--elapsed", fraction);
      dialog.classList.toggle(
        "is-watching",
        fraction > 0.24 && fraction < 0.98 && !motion.matches,
      );
      if (fraction >= 1) advance(false);
    }
    prevTime = now;
  }
  function visibility(hide) {
    clean = hide;
    dialog.classList.toggle("rain-clear", clean);
    btn("visibility").setAttribute("aria-pressed", String(clean));
  }
  function action(id) {
    if (clean) {
      visibility(false);
      return;
    }
    if (id === "exit") return end();
    if (id === "visibility") return visibility(true);
    if (id === "voice") {
      listen = !sound;
      return toggleAudio();
    }
    if (id === "line") {
      verse++;
      label();
      hear();
      return;
    }
    if (id === "run") return run();
    if (id === "retry") return show(mode, index);
    if (id === "back" && index) return show(mode, index - 1);
    if (id === "next") return advance(true);
    if (Object.hasOwn(titles, id)) return show(id, 0);
    if (id.startsWith("time")) return show("memory", +id.at(-1));
  }
  function end(external = false) {
    if (!live) return;
    live = false;
    clearFrame();
    cancelAnimationFrame(stroke);
    controller.abort();
    sound?.close();
    sound = null;
    dialog.close();
    dialog.replaceChildren();
    dialog.className = "";
    dialog.removeAttribute("aria-label");

    for (const k of ["part", "frame", "still", "playback"])
      delete dialog.dataset[k];
    pool.clear();
    onExit(external);
  }
  bind(dialog, "pointermove", () => {
    if (playing) dialog.classList.add("controls-awake");
  });
  bind(dialog, "cancel", (e) => {
    e.preventDefault();
    if (clean) visibility(false);
    else end();
  });
  bind(dialog, "close", () => {
    if (!dialog.open) end();
  });
  bind(dialog, "click", (e) => {
    e.stopPropagation();
    const button = e.target.closest("[data-play]");
    if (button) return action(button.dataset.play);
    if (e.target.closest("a,input")) return;
    if (performance.now() - lastSwipe > 390) visibility(!clean);
  });
  bind(slider, "input", () => show(mode, +slider.value - 1));
  bind(dialog, "keydown", (e) => {
    e.stopPropagation();
    if (e.key === "Escape") return;
    if (clean) {
      e.preventDefault();
      visibility(false);
      return;
    }
    if (e.target === slider || e.altKey || e.ctrlKey || e.metaKey) return;
    if (
      [
        "ArrowRight",
        "ArrowUp",
        "ArrowLeft",
        "ArrowDown",
        "Backspace",
        " ",
      ].includes(e.key)
    ) {
      if (e.key === " " && e.target.closest("button")) return;
      e.preventDefault();
      action(
        e.key === " "
          ? "run"
          : ["ArrowRight", "ArrowUp"].includes(e.key)
            ? "next"
            : "back",
      );
    }
  });
  let lastSwipe = -Infinity;
  bind(field, "pointerdown", (e) => {
    field.setPointerCapture(e.pointerId);
    down = [e.clientX, e.clientY];
  });
  bind(field, "pointercancel", () => {
    down = null;
  });
  bind(field, "pointerup", (e) => {
    if (!down) return;
    const dx = e.clientX - down[0],
      dy = e.clientY - down[1];
    down = null;
    if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) && !clean) {
      lastSwipe = performance.now();
      action(dx < 0 ? "next" : "back");
    }
  });
  bind(motion, "change", () => {
    canvas.hidden = motion.matches || !outside.has(step().key);
    if (motion.matches) {
      playing = false;
      tools();
    }
  });
  bind(document, "visibilitychange", () => {
    prevTime = performance.now();
    if (document.hidden) sound?.pause();
    else sound?.start().catch(() => {});
  });
  if (!dialog.open) dialog.showModal();

  dialog.focus({ preventScroll: true });
  if (listen && auto) toggleAudio();
  show(mode, index, playing);
  stroke = requestAnimationFrame(frame);
  return () => end(true);
}
