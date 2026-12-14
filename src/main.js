import { openRain } from "./rain.js";
import { startAt } from "./acts.js";
import { artifacts, props } from "./artifacts.js";
import { graph, tours } from "./graph.js";
import {
  $,
  album,
  guide,
  journey,
  icon,
  photo,
  profile,
  render,
  show,
  toggleFilm,
  note,
  leaf,
  trio,
} from "./ui.js";
import { asset } from "./files.js";
import { people, routes } from "./book.js";
import { cinema } from "./cinema.js";
import { anchors } from "./stops.js";
import { overlays } from "./paths.js";
import { roomFor, rooms, setup } from "./scenes.js";
import { soundscape } from "./audio.js";
import { clamp } from "./camera.js";

const stage = $("stage"),
  dialog = $("modal");
const state = {
  person: null,
  night: false,
  index: 0,
  layer: -1,
  sound: false,
  tilt: false,
};
const footsteps = [];
let quietTimer;
function looking() {
  document.body.classList.add("looking");
  clearTimeout(quietTimer);
  quietTimer = setTimeout(() => document.body.classList.remove("looking"), 240);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const home = () => [0.5, 0.5];
let engine,
  shot,
  box,
  transition,
  drawOverlay,
  activePortrait = 0,
  dirty = true;
let turn = 0,
  center = home(),
  zoom = 1,
  easedZoom = 1,
  target = [0, 0],
  view = [0, 0],
  season = 0,
  last = 0;
const zero = [0, 0];
function update() {
  state.previous = footsteps.at(-1);
  state.overview = shot?.overview;
  render(state);
  drawOverlay = overlays(state.layer, state.index);
  dirty = true;
}
function reset() {
  turn = 0;
  zoom = 1;
  center = home();
  target = [0, 0];
  dirty = true;
}
const ease = (x) => x * x * (3 - 2 * x);
let mapNight = false;
let audio,
  tour,
  muted = false;
function cancelMove() {
  const tr = transition;
  if (!tr) return;
  tr.previous?.dispose();
  season = Number(state.night);
  settle();
}
function stopTour() {
  if (!tour) return;
  const silent = tour.silent;
  tour = null;
  document.body.classList.remove("wandering");
  $("subtitles").replaceChildren();
  delete stage.dataset.reel;
  cancelMove();
  if (shot.act) turn = shot.turn;
  if (silent && audio) toggleSound();
  update();
}
function runTour(index) {
  dialog.close();
  tour = { script: tours[index].scenes, index: -1, silent: !audio };
  document.body.classList.add("wandering");
  if (!audio && !muted) toggleSound();
  stage.focus();
  advance();
}
function advance() {
  const step = tour.script[++tour.index];
  if (!step) return stopTour();

  tour.start = undefined;
  stage.dataset.reel = String(tour.index);
  $("subtitles").replaceChildren();
  move(step.room, step.act, step.night);
}
function pan(t) {
  if (!tour || transition || document.hidden) return;
  const step = tour.script[tour.index];
  if (!tour.start) {
    tour.start = t;
    tour.from = shot.turn;
    const line = document.createElement("span");
    line.textContent = step.text;
    line.dataset.chapter = step.chapter;
    $("subtitles").replaceChildren(line);
    if (!tour.index || tour.index % 3 === 0) audio?.play("qin", -0.22, 0.32);
  }
  const p = clamp((t - tour.start) / step.ms);
  if (!reduced.matches && shot.wide) {
    const end = tour.from > 0 ? -0.93 : 0.93;
    turn = shot.turn = tour.from + (end - tour.from) * ease(p);
    dirty = true;
  }
  $("subtitles").style.opacity = String(
    reduced.matches ? 1 : Math.min(1, p * 7, (1 - p) * 9),
  );
  if (p === 1) advance();
}
function activate(next, night, person, restore) {
  shot = next;
  const framing = engine.layout(shot, 1, home(), -1);
  shot.turn = turn =
    restore?.turn ??
    (shot.wide && tour && !reduced.matches
      ? tour.index % 2
        ? 0.93
        : -0.93
      : (framing.rest ?? 0));
  shot.overview = restore?.overview ?? false;
  view = [0, 0];
  if (!shot.act) footsteps.length = 0;
  document.body.classList.remove("looking");
  stage.toggleAttribute("data-wide", !!shot.wide);
  state.room = shot.room;
  state.person = shot.act ? people[person] : null;
  state.night = night;
  state.index = Math.max(0, shot.act - 1);
  season = Number(night);
  state.layer = -1;
  target = zero;
  audio?.enter(shot.key, shot.act, night);
  shot.play(night, reduced.matches);
  update();
}
function settle() {
  transition = null;
  document.body.classList.remove("moving");
  stage.dataset.status = "ready";
  if (shot.act && location.hash) {
    const step = shot.room.frames.length > 1 ? "-" + shot.act : "";
    history.replaceState(
      null,
      "",
      "#" + shot.key + step + (state.night ? "-night" : "-day"),
    );
  }
  shot.play(state.night, reduced.matches || dialog.open);
  stage.dataset.scene = shot.name + (state.night ? "_night" : "_day");
  stage.dataset.mix = String(season);
  dirty = true;
}
function draw(t) {
  pan(t);
  const dt = clamp(t - last, 0, 100);
  last = t;
  const still = reduced.matches;
  if (!dirty && !transition && (still || dialog.open)) return;
  dirty = false;
  const tim = still ? 0 : t * 0.001;
  const k = 1 - Math.exp(-dt / 110);
  // Settle to exact endpoints. A continuous sine on the camera made
  // projected gates and object captions drift even after release.
  const follow = (a, b) =>
    still || Math.abs(a - b) < 0.0001 ? b : a + k * (b - a);
  view = still ? zero : target.map((a, i) => follow(view[i], a));
  const delta = shot.act ? [...view] : [0, 0];
  if (shot.act) {
    shot.turn = follow(shot.turn, turn);
    if (shot.wide && !still) delta[0] = 0.62 * shot.turn + 0.38 * delta[0];
  }
  stage.dataset.turn = shot.turn.toFixed(4);
  stage.toggleAttribute("data-overview", !!shot.overview);
  easedZoom = follow(easedZoom, zoom);
  box = engine.layout(shot, easedZoom, center, state.layer);
  if (!shot.act) {
    stage.dataset.zoom = easedZoom.toFixed(2);
    const indicator = $("magnification");
    if (indicator) indicator.textContent = Number(easedZoom.toFixed(1)) + "×";
  }
  const locator = $("locator");
  locator.hidden = !!shot.act || easedZoom < 1.55 || state.layer >= 0;
  if (!locator.hidden) {
    const [w, h] = box.half.map((a) => Math.min(1, a * 2));
    const win = locator.firstElementChild;
    win.style.left = (box.focus[0] - w / 2) * 100 + "%";
    win.style.top = (box.focus[1] - h / 2) * 100 + "%";
    win.style.width = w * 100 + "%";
    win.style.height = h * 100 + "%";
  }
  const span = box.travel || box.scan;
  const rail = $("range");
  if (rail) {
    rail.hidden = !span;
    if (span) {
      rail.style.setProperty(
        "--window",
        Math.min(1, box.half[0] * 2) * 100 + "%",
      );
      rail.style.setProperty("--pan", String((shot.turn + 1) / 2));
    }
  }
  const yaw = span
    ? Math.atan((1.04 * (box.focus[0] - 0.5)) / (2 * box.half[0]))
    : view[0] * 0.26;
  stage.dataset.yaw = yaw.toFixed(5);
  audio?.yaw(yaw);
  const tr = transition;
  engine.begin(still);
  const phase =
    tr?.time === undefined || still ? 1 : clamp((t - tr.time) / tr.ms);
  const p = ease(phase);
  if (tr?.type === "weather") {
    season = state.night ? p : 1 - p;
    stage.dataset.mix = season.toFixed(3);
  }
  const prev = tr?.previous;
  const drift = tr?.cut ? Math.sin(Math.PI * p) : 0;
  const fog = tr?.enter ? Math.sin(Math.PI * p) : drift * 0.26;
  if (tr?.cut) stage.dataset.push = (1 + 0.065 * p).toFixed(5);
  if (prev && phase < 1) {
    let old = tr.box;
    if (tr.enter) {
      const focus = tr.anchor.map(
        (n, i) => old.focus[i] + p * (n - old.focus[i]),
      );
      old = { ...old, focus };
    }
    if (tr.cut && tr.anchor) {
      // Hold the portal on the same ray through the virtual lens.
      const amount = 1 - 1 / (1 + 0.065 * p);
      const focus = old.focus.map((n, i) => n + (tr.anchor[i] - n) * amount);
      old = { ...old, focus };
    }
    if (tr.side && !old.flat) {
      const d = tr.side * Math.min(old.half[0] * 0.105, 0.024) * p;
      old = { ...old, focus: [old.focus[0] + d, old.focus[1]] };
    }
    engine.draw(
      prev,
      old,
      delta,
      tim,
      tr.season,
      1,
      1 + (tr.enter ? 1.98 : tr.cut ? 0.065 : 0.012) * p,
      tr.cut ? 3.6 * drift : fog * 2,
      fog,
    );
  }
  const arrival =
    tr?.side && !box.flat
      ? {
          ...box,
          focus: [
            box.focus[0] -
              tr.side * Math.min(box.half[0] * 0.09, 0.016) * (1 - p),
            box.focus[1],
          ],
        }
      : box;
  const project = engine.draw(
    shot,
    arrival,
    delta,
    tim,
    season,
    prev ? ease(clamp((p - 0.14) / 0.86)) : 1,
    tr?.cut ? 1 : 1 + 0.025 * fog,
    tr?.cut ? drift * 1.8 : fog,
    fog,
  );
  drawOverlay(project, box);
  if (tr?.time !== undefined && phase >= 1) {
    prev?.dispose();
    settle();
  }
}
function loop(t) {
  if (shot && !leaveRain) draw(t);
  requestAnimationFrame(loop);
}
async function move(
  room,
  act = 1,
  night = !!room?.moon,
  person = room?.visitors[0],
  road,
  restore,
) {
  if (transition || !shot) return;
  const scene = setup(room, act);
  dialog.close();
  if (shot.name === scene.name) {
    if (state.night !== night) weather();
    return;
  }
  const forward = room && room === shot.room && act === shot.act + 1;
  const old = shot;
  const tr = { type: "load", scene, person };
  transition = tr;
  stage.dataset.status = "loading";
  document.body.classList.add("moving");
  if (!old.act) mapNight = state.night;
  try {
    const next = await engine.load(scene);
    if (transition !== tr) {
      next.dispose();
      return;
    }
    const cut = !!room && !!old.room;
    let crossing;
    if (cut) {
      crossing = road || graph[old.key].find((r) => r.to === room.key);
      if (crossing && audio)
        audio.play(crossing.cue, 0.5 * crossing.side, 0.75);
      else audio?.step(Math.min(act, old.act));
    }
    if (restore) footsteps.pop();
    else if (cut && !tour) {
      footsteps.push({
        room: old.room,
        act: old.act,
        night: state.night,
        person: state.person.i,
        turn: old.turn,
        overview: old.overview,
        side: crossing?.side,
      });
      if (footsteps.length > 80) footsteps.shift();
    }
    const enter = !old.act && room;
    transition = {
      type: "move",
      previous: old,
      box,
      season,
      time: performance.now(),
      ms: enter ? 1050 : cut ? 850 : 670,
      cut,
      side: restore?.side ? -restore.side : crossing?.side,
      enter,
      anchor: enter
        ? anchors[
            room.key === "qinfang"
              ? 15
              : room.key === "ouxiang"
                ? 16
                : person === 10
                  ? 9
                  : person
          ]
        : crossing
          ? crossing.anchor
          : forward
            ? old.gate
            : null,
    };
    stage.dataset.status = cut ? "focus" : "move";
    activate(next, night, person, restore);
  } catch (e) {
    if (transition !== tr) return;
    settle();
    stopTour();
    notice("画卷暂未展开，请重试");
    console.error(e);
  }
}
function weather() {
  state.night = !state.night;
  shot.play(state.night, reduced.matches, true);
  transition = { type: "weather", time: performance.now(), ms: 900 };
  stage.dataset.status = "weather";
  audio?.enter(shot.key, shot.act, state.night);
  update();
}
function focusLayer() {
  const id = routes[state.layer]?.ids[state.index];
  if (id === undefined) return reset();
  center = [...anchors[id]];
}
function zoomTo(value, x = box?.mid[0], y = box?.mid[1]) {
  if (state.person || !box) return;
  const old = engine.layout(shot, zoom, center, state.layer);
  zoom = clamp(value, 1, 8);
  const next = engine.layout(shot, zoom, center, state.layer);
  center = old.focus.map(
    (v, i) =>
      v + ([x, y][i] - old.mid[i]) * (1 / old.size[i] - 1 / next.size[i]),
  );
  center = engine.layout(shot, zoom, center, state.layer).focus;
  if (x !== box.mid[0] || y !== box.mid[1]) easedZoom = zoom;
  dirty = true;
}
let origin;
function orientation(e) {
  if (
    tour ||
    !state.tilt ||
    e.gamma == null ||
    e.beta == null ||
    reduced.matches
  )
    return;
  origin ??= [e.gamma, e.beta];
  const x = (e.gamma - origin[0]) / 16,
    y = (e.beta - origin[1]) / 16;
  const a = (-(screen.orientation?.angle || 0) * Math.PI) / 180;
  target = [
    x * Math.cos(a) - y * Math.sin(a),
    x * Math.sin(a) + y * Math.cos(a),
  ].map((n) => clamp(n, -1, 1));
}
async function toggleTilt() {
  if (reduced.matches) return notice("已按系统偏好静止画面");
  try {
    if (
      !state.tilt &&
      DeviceOrientationEvent.requestPermission &&
      (await DeviceOrientationEvent.requestPermission()) !== "granted"
    )
      throw Error();
    state.tilt = !state.tilt;
    origin = null;
    target = [0, 0];
    if (state.tilt) window.addEventListener("deviceorientation", orientation);
    else window.removeEventListener("deviceorientation", orientation);
    update();
  } catch {
    notice("感应未开启，可用手指轻移");
  }
}
function notice(msg) {
  $("alert").textContent = msg;
  $("alert").hidden = false;
  setTimeout(() => ($("alert").hidden = true), 3700);
}
function soundButton() {
  // Audio can start while a pin is being pressed. Do not rebuild its DOM.
  state.sound = !!audio;
  const control = $("actions").querySelector('[data-act="sound"]');
  control.setAttribute("aria-pressed", String(state.sound));
  control.querySelector("svg").outerHTML = icon(state.sound ? "sound" : "mute");
}
async function toggleSound() {
  if (audio) {
    audio.close();
    audio = null;
    soundButton();
    return;
  }
  let active;
  try {
    active = audio = soundscape();
    await active.start();
    if (active !== audio) return;
    active.enter(shot.key, shot.act, state.night);
    soundButton();
  } catch {
    if (active && active !== audio) return;
    audio?.close();
    audio = null;
    soundButton();
    notice("当前浏览器无法播放声景");
  }
}
let noteTimer;
let leaveRain;
function readChapter(mode, index = 0, direct = false) {
  const back = direct ? "" : location.hash;
  const previous = audio;
  previous?.pause();
  if (dialog.open) dialog.close();
  leaveRain = openRain(dialog, {
    mode,
    index,
    auto: !direct,
    listen: !muted,
    onExit(external) {
      leaveRain = null;
      if (!external)
        history.replaceState(
          null,
          "",
          location.pathname + location.search + back,
        );
      if (previous === audio)
        previous?.start().catch(() => notice("声景未恢复"));
      stage.focus({ preventScroll: true });
      dirty = true;
    },
  });
}
function touchObject(key) {
  const obj = props(shot).find((o) => o.key === key);
  if (!obj) return;
  const cue = artifacts[key][5];
  if (!audio && !muted) toggleSound();
  audio?.play?.(cue, 1.35 * (obj.pos[0] - 0.5), 0.95);
  if (key === "book") return leaf(0);
  const pin = $("pins").querySelector('[data-act="artifact:' + key + '"]');
  pin.classList.add("sparkle");
  const current = shot;
  shot.effect = {
    start: performance.now(),
    pos: obj.pos,
    mode: key === "mirror" ? 2 : key === "fire" ? 3 : key === "petals" ? 4 : 1,
  };
  clearTimeout(noteTimer);
  noteTimer = setTimeout(
    () => {
      pin.classList.remove("sparkle");
      current.effect = null;
      if (current === shot && !dialog.open && !transition) {
        if (key === "poem") return readChapter("memory", state.night ? 1 : 0);
        note(key, state.night);
      }
    },
    reduced.matches ? 0 : key === "mirror" ? 900 : 630,
  );
}
function act(id) {
  if (!id.startsWith("artifact:") && shot?.effect) {
    clearTimeout(noteTimer);
    shot.effect = null;
    $("pins").querySelector(".sparkle")?.classList.remove("sparkle");
  }
  if (transition && id === "back") cancelMove();
  if (transition || !shot) return;
  const [action, value] = id.split(":"),
    n = Number(value);
  switch (action) {
    case "story":
      return readChapter(value || "rain");
    case "previous": {
      const step = footsteps.at(-1);
      if (step)
        return move(step.room, step.act, step.night, step.person, null, step);
      return act("back");
    }
    case "overview":
      if (!shot.act) return;
      shot.overview = !shot.overview;
      if (shot.overview) turn = shot.turn;
      document.body.classList.remove("looking");
      update();
      return;
    case "wander":
      return journey();
    case "tour":
      return runTour(n);
    case "walk": {
      const road = graph[shot.key]?.find((e) => e.to === value);
      if (road) {
        if (!muted && !audio) toggleSound();
        return move(rooms[value], 1, state.night, undefined, road);
      }
      return;
    }
    case "album":
      return album();
    case "trio":
      return trio();
    case "film":
      return toggleFilm();
    case "study":
      return show(
        `<button class="enlarged" data-act="person:${activePortrait}"><img alt="${people[activePortrait].name}正侧背定妆图，点按返回" src="${asset(people[activePortrait].key + "-study.webp")}"></button>`,
        "plate",
      );
    case "enlarge":
      return show(
        '<button class="enlarged" data-act="person:' +
          activePortrait +
          '"><img src="' +
          photo(people[activePortrait]) +
          '" alt="返回人物页"></button>',
        "plate",
      );
    case "guide":
      return guide();
    case "person":
    case "profile":
      activePortrait = action === "profile" ? state.person.i : n;
      return profile(people[activePortrait], state.person);
    case "close":
      dialog.close();
      dirty = true;
      return;
    case "sound":
      muted = !!audio;
      return toggleSound();
    case "full":
      if (!document.fullscreenEnabled) return notice("当前浏览器不支持全屏");
      return (
        document.fullscreenElement
          ? document.exitFullscreen()
          : document.documentElement.requestFullscreen()
      ).catch(() => notice("当前浏览器不支持全屏"));
    case "artifact":
      return touchObject(value);
    case "leaf":
      return leaf(n);
    case "detail":
      return dialog.querySelector(".painting").classList.toggle("detail");
    case "tilt":
      return toggleTilt();
    case "hide":
      document.body.classList.toggle("clear");
      dirty = true;
      return;
    case "enter": {
      if (n === 19 || n === 14) {
        state.layer = n === 19 ? 0 : 1;
        state.index = n === 19 ? 0 : 1;
        break;
      }
      const room = roomFor(n);
      if (room)
        return move(room, 1, !!room.moon, n === 16 ? 5 : n === 15 ? 0 : n);
      return;
    }
    case "back":
      if (location.hash)
        history.replaceState(null, "", location.pathname + location.search);
      return move(null, 0, mapNight);
    case "weather":
      return weather();
    case "reset":
      if (state.layer >= 0) {
        state.layer = -1;
        update();
      }
      return reset();
    case "zoom":
      return zoomTo(zoom * (n === 1 ? 1.25 : 0.8));
    case "layer":
    case "switch":
      state.layer =
        action === "layer" &&
        (state.layer === n || (n === 1 && [2, 4, 5].includes(state.layer)))
          ? -1
          : n;
      state.index = 0;
      break;
    case "shift":
    case "to": {
      const i = action === "shift" ? state.index + n : n;
      if (state.person) {
        if (i >= 0 && i < shot.room.frames.length)
          move(shot.room, i + 1, state.night, state.person.i);
        return;
      }
      const length = routes[state.layer]?.ids.length;
      if (length) state.index = (i + length) % length;
      break;
    }
    default:
      return;
  }
  focusLayer();
  update();
}

document.addEventListener("click", (e) => {
  if (tour) {
    stopTour();
    dragged = false;
    return;
  }
  if (
    (e.target === stage || e.target.closest("#pins")) &&
    e.detail &&
    dragged
  ) {
    dragged = false;
    return;
  }
  if (document.body.classList.contains("clear")) {
    document.body.classList.remove("clear");
    dirty = true;
    return;
  }
  const el = e.target.closest("[data-act]");
  if (el) act(el.dataset.act);
  if (e.target === dialog) {
    const b = dialog.getBoundingClientRect();
    if (
      e.clientX < b.left ||
      e.clientX > b.right ||
      e.clientY < b.top ||
      e.clientY > b.bottom
    )
      dialog.close();
  }
});
document.addEventListener("keydown", (e) => {
  if (tour) {
    if (e.key === "Escape" || e.key === " ") stopTour();
    return;
  }
  if (e.key === "Escape" && transition && shot?.act) return act("back");
  if (transition || !shot) return;
  const dir = ["ArrowLeft", "ArrowDown"].includes(e.key)
    ? -1
    : ["ArrowRight", "ArrowUp"].includes(e.key)
      ? 1
      : 0;
  if (dialog.open) {
    if (dir && dialog.classList.contains("volume"))
      return leaf(+dialog.dataset.leaf + dir);
    if (dir && dialog.classList.contains("portrait"))
      act("person:" + ((activePortrait + 13 + dir) % 13));
    return;
  }
  if (e.key === "Backspace" && state.person) {
    e.preventDefault();
    return act("previous");
  }
  if (e.key === "Escape") {
    if (document.body.classList.contains("clear")) act("hide");
    else act(state.person ? "back" : "layer:-1");
  } else if (
    (box.travel ||
      (box.scan && (e.shiftKey || shot.room.frames.length === 1))) &&
    ["ArrowLeft", "ArrowRight"].includes(e.key)
  ) {
    looking();
    e.preventDefault();
    turn = clamp(turn + dir * 0.5, -1, 1);
    dirty = true;
  } else if (dir) {
    if (state.person || state.layer >= 0) act("shift:" + dir);
    else {
      // Consume every key press, including those between presented frames.
      const current = engine.layout(shot, zoom, center, state.layer).focus;
      center = engine.layout(
        shot,
        zoom,
        [current[0] + dir * 0.14, current[1]],
        state.layer,
      ).focus;
      dirty = true;
    }
  } else if (e.key === "Home") {
    if (shot.act) {
      turn = box.travel ? 0 : (box.rest ?? 0);
      dirty = true;
    } else act("reset");
  } else if (e.key === "+" || e.key === "-")
    act("zoom:" + (e.key === "+" ? 1 : -1));
});
const touches = new Map();
let dragged = false,
  gesture,
  startPoint,
  scrollAt = -Infinity;
const spread = () => {
  const [a, b] = [...touches.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
};
const surface = stage.parentElement;
function relocate(e) {
  const el = e.currentTarget;
  const rect = el.getBoundingClientRect();
  center = engine.layout(
    shot,
    zoom,
    [
      (e.clientX - rect.left) / rect.width,
      (e.clientY - rect.top) / rect.height,
    ],
    state.layer,
  ).focus;
  dirty = true;
}
$("locator").addEventListener("pointerdown", (e) => {
  e.currentTarget.setPointerCapture(e.pointerId);
  relocate(e);
});
$("locator").addEventListener("pointermove", (e) => {
  if (e.currentTarget.hasPointerCapture(e.pointerId)) relocate(e);
});
$("locator").addEventListener("click", (e) => {
  if (!e.detail) reset();
});
surface.addEventListener("pointerdown", (e) => {
  const control = e.target.closest("#pins button");
  if (e.target !== stage && !control) return;
  (control || stage).setPointerCapture(e.pointerId);
  dragged = false;
  startPoint = [e.clientX, e.clientY];
  gesture =
    state.person && !touches.size && e.pointerType === "touch"
      ? [e.clientX, e.clientY]
      : null;
  touches.set(e.pointerId, [e.clientX, e.clientY]);
});
surface.addEventListener("pointermove", (e) => {
  const v = touches.get(e.pointerId);
  if (!v && e.target !== stage) return;
  if (tour || !box || transition?.type === "move") return;
  if (v) {
    const pinch = touches.size === 2 ? spread() : 0;
    if (
      Math.hypot(e.clientX - startPoint[0], e.clientY - startPoint[1]) > 4 ||
      pinch
    )
      dragged = true;
    if (dragged) looking();
    touches.set(e.pointerId, [e.clientX, e.clientY]);
    if ((box.travel || box.scan) && !pinch) {
      const dx = e.clientX - v[0];
      turn = clamp(
        turn -
          dx /
            Math.min(innerWidth * 0.62, (box.travel || box.scan) * box.size[0]),
        -1,
        1,
      );
      dirty = true;
    } else if (!state.person) {
      if (pinch) {
        const [a, b] = [...touches.values()];
        zoomTo((zoom * spread()) / pinch, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
      } else {
        center = [
          center[0] - (e.clientX - v[0]) / box.size[0],
          center[1] - (e.clientY - v[1]) / box.size[1],
        ];
        center = engine.layout(shot, zoom, center, state.layer).focus;
      }
      dirty = true;
    }
  }
  if (!state.tilt || v)
    target = [
      (e.clientX / innerWidth) * 2 - 1,
      (e.clientY / innerHeight) * 2 - 1,
    ];
});
for (const event of ["pointerup", "pointercancel", "lostpointercapture"])
  surface.addEventListener(event, (e) => {
    if (!touches.delete(e.pointerId)) return;
    if (
      gesture &&
      event === "pointerup" &&
      !document.body.classList.contains("clear")
    ) {
      const dx = e.clientX - gesture[0],
        dy = e.clientY - gesture[1];
      const swipe = Math.abs(dx) > Math.abs(dy) ? dx : dy;
      if (
        (!(box.travel || box.scan) || Math.abs(dy) > Math.abs(dx)) &&
        Math.abs(swipe) > 60
      )
        act("shift:" + (swipe > 0 ? -1 : 1));
    }
    gesture = null;
    if (e.pointerType === "touch") target = [0, 0];
  });
surface.addEventListener("pointerleave", () => {
  if (!state.tilt && !touches.size) target = [0, 0];
});
document.addEventListener(
  "wheel",
  (e) => {
    if (tour) {
      e.preventDefault();
      stopTour();
      scrollAt = performance.now();
      return;
    }
    if (dialog.open || !shot || transition) return;
    e.preventDefault();
    if (state.person) {
      if ((box.travel || box.scan) && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
        looking();
        turn = clamp(
          turn + e.deltaX / ((box.travel || box.scan) * box.size[0]),
          -1,
          1,
        );
        dirty = true;
        return;
      }
      if (e.deltaY && performance.now() - scrollAt > 420) {
        scrollAt = performance.now();
        act("shift:" + (e.deltaY < 0 ? 1 : -1));
      }
      return;
    }
    looking();
    zoomTo(zoom * Math.exp(-e.deltaY * 0.001), e.clientX, e.clientY);
  },
  { passive: false },
);
window.addEventListener("resize", () => {
  origin = null;
  if (!shot) return;
  if (!state.person) {
    if (state.layer >= 0) focusLayer();
  } else if (!shot.wide)
    shot.turn = turn = engine.layout(shot, 1, home(), -1).rest ?? 0;
  dirty = true;
});
function playback() {
  const freeze = reduced.matches || dialog.open || document.hidden;
  shot?.play(state.night, freeze, transition?.type === "weather");
  dirty = true;
}
document.addEventListener("visibilitychange", playback);
new MutationObserver(playback).observe(dialog, {
  attributes: true,
  attributeFilter: ["open"],
});
reduced.addEventListener("change", () => {
  playback();
  if (reduced.matches) {
    dialog.querySelector("video")?.pause();
    const film = dialog.querySelector(".film");
    if (film) film.textContent = "播放微动";
  }
  dirty = true;
});
stage.addEventListener("webglcontextlost", (e) => {
  e.preventDefault();
  notice("画面暂停，正在恢复");
});
stage.addEventListener("webglcontextrestored", () => location.reload());

function fragment() {
  const m = location.hash.match(/^#([a-z]+)(?:-([1-4]))?-(day|night)$/);
  if (!m || !Object.hasOwn(rooms, m[1])) return;
  const room = rooms[m[1]],
    act = Number(m[2] || 1);
  if (act <= room.frames.length) return { room, act, night: m[3] === "night" };
}
function openFragment() {
  stopTour();
  leaveRain?.();
  const part = startAt(location.hash);
  if (part) return readChapter(part.mode, part.index, true);
  const req = fragment();
  if (req) return move(req.room, req.act, req.night);
  const page = location.hash.slice(1);
  if (page === "album" || page === "trio") act(page);
  else if (people.some((p) => p.portrait === page))
    act("person:" + people.findIndex((p) => p.portrait === page));
  else if (!page && dialog.open) dialog.close();
}
async function boot() {
  engine = cinema(stage, () => {
    dirty = true;
  });
  const req = fragment();
  const first = await engine.load(setup(req?.room, req?.act));
  activate(first, req?.night || false, req?.room.visitors[0]);
  draw(performance.now());
  requestAnimationFrame(loop);
  await document.fonts.ready;
  drawOverlay = overlays(state.layer, state.index);
  $("clouds").classList.add("gone");
  settle();
  window.addEventListener("hashchange", openFragment);
  if (!req) openFragment();
}
boot().catch((e) => {
  console.error(e);
  $("clouds").innerHTML = "<small>画卷加载失败，请刷新重试</small>";
});
