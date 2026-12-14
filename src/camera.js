import { stops } from "./stops.js";
export const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const overscan = 1.06;
export const maxUV = 0.0185; // + <.003 reserved for registration and <.0005 for water highlights
export const limit = (act) => (act === 4 ? 0 : 2.5);
export function motion(act, x, y) {
  const k = limit(act) / Math.max(1, Math.hypot(x, y));
  return [x * k, y * k].map((a) => (a * maxUV) / 3.5);
}
// Image-space rigid regions. A single displacement for the entire frame, table
// and reader; only the surrounding foliage and the opening have depth relief.
const rigid = [
  [],
  [[0.319, 0.08, 0.727, 0.767]],
  [
    [0.25, 0.11, 0.64, 0.59],
    [0.661, 0, 1, 0.77],
  ],
  [[0, 0, 1, 0.817]],
  [
    [0, 0.56, 1, 1],
    [0.435, 0, 0.91, 0.94],
    [0.08, 0, 0.245, 0.65],
    [0.406, 0, 0.502, 0.67],
    [0.178, 0.37, 0.313, 0.67],
  ],
];
export function fieldFor(act, a, b = a, key = "xiao") {
  const regions =
    key === "xiao" || !act
      ? rigid[act]
      : act === 4
        ? [
            [0.38, 0, 0.99, 1],
            [0, 0.56, 1, 1],
          ]
        : act === 3
          ? [[0.25, 0.12, 0.78, 0.95]]
          : [];
  const data = new Uint8Array(a.length);
  for (let i = 0; i < data.length; i++) {
    const x = i % 512,
      y = i >> 9;
    let bound = 128;
    for (const [l, t, r, bottom] of regions) {
      const dx = Math.max(l * 512 - x, 0, x - r * 512),
        dy = Math.max(t * 288 - y, 0, y - bottom * 288);
      bound = Math.min(bound, Math.max(0, Math.floor(3 * dx + 5 * dy) - 12));
    }
    data[i] = clamp(Math.round((a[i] + b[i]) / 2), 128 - bound, 128 + bound);
  }
  // Separable min-plus projection. Maximum derivative of the UV perturbation
  // is .0185 * .44 * hypot(512*3,288*5)/255 < .068, strictly below one.
  for (const [step, count, gap] of [
    [1, 512, 3],
    [512, 288, 5],
  ]) {
    for (let i = 0; i < data.length; i++)
      if (Math.floor(i / step) % count)
        data[i] = Math.min(data[i], data[i - step] + gap);
    for (let i = data.length - 1; i >= 0; i--)
      if (Math.floor(i / step) % count !== count - 1)
        data[i] = Math.min(data[i], data[i + step] + gap);
  }
  return data;
}
export function factor(z, x, y) {
  const u = clamp(x * 512 - 0.5, 0, 511),
    v = clamp(y * 288 - 0.5, 0, 287);
  const l = Math.floor(u),
    t = Math.floor(v),
    dx = u - l,
    dy = v - t;
  const row = (j) =>
    z[j * 512 + l] * (1 - dx) + z[j * 512 + Math.min(511, l + 1)] * dx;
  return (
    0.56 + (0.44 * (row(t) * (1 - dy) + row(Math.min(287, t + 1)) * dy)) / 255
  );
}
export function frame(
  act,
  w,
  h,
  zoom,
  center,
  layer = -1,
  clean = false,
  scene = null,
) {
  const aspect = w / h;
  let height = h,
    mid = h / 2;
  if (!act) {
    // Hiding the controls at a close scale should keep the same detail visible.
    if (zoom > 1) clean = false;
    const narrow = aspect < 1.15;
    const top = narrow ? 108 : h * 0.076;
    height = clean
      ? h
      : narrow
        ? Math.max(0.4 * h, h - top - (layer < 0 ? 118 : 305))
        : h;
    mid = narrow && !clean ? top + height / 2 : h * 0.5;
    const sizeX =
      (narrow && !clean
        ? (height * 16) / 9
        : Math.min(w, (h * 16) / 9) * (clean ? 1 : 0.95)) * zoom;
    const size = [sizeX, (sizeX * 9) / 16],
      half = [w / sizeX / 2, height / size[1] / 2];
    const focus = half.map((a, i) =>
      a >= 0.49 ? 0.5 : clamp(center[i], a + 0.01, 0.99 - a),
    );
    return { size, focus, half, height, mid: [w / 2, mid] };
  }
  const portrait = aspect < 1.15;
  const sky = scene?.key === "qinfang";
  const ratio = scene?.wide ? 2.4 / (sky ? 1.1 : 1) : 16 / 9;
  if (clean || scene?.overview) {
    // A flat, uncropped print of the full take, including panorama wings.
    const width = Math.min(w, h * ratio);
    height = width / ratio;
    return {
      size: [width, height],
      focus: [0.5, 0.5],
      half: [w / width / 2, 0.5],
      height,
      mid: [
        w / 2,
        portrait && !clean
          ? Math.max(
              h * 0.455,
              act === 1 ? (h < 660 ? 126 : 138) + height / 2 : 0,
            )
          : h / 2,
      ],
      flat: true,
    };
  }
  if (portrait) {
    height = Math.min(
      h * 0.615,
      Math.max(h * 0.535, w * 1.28),
      Math.max(h - 235, h * 0.46),
    );
    // Frame both ends of the gesture at the mirror. A tight headshot would
    // hide the raised hand, leaving the direction of his gaze unexplained.
    if (act === 4 && scene?.key === "yi") height = Math.min(height, w * 0.92);
    mid = h * 0.455;
    if (act === 1) {
      // Reserve the band below the heading for the two banks of exits.
      const top = h < 660 ? 126 : 138;
      height = Math.min(
        height,
        Math.max(h * 0.36, h - top - (h < 660 ? 121 : 157)),
      );
      mid = Math.max(mid, top + height * 0.5);
    }
  }
  if (scene?.wide) {
    // Reserve image area on both sides, even on ultrawide displays.
    const sizeX = Math.max(height * ratio, w * 1.35) * overscan;
    const size = [sizeX, sizeX / ratio];
    const half = [w / sizeX / 2, height / size[1] / 2];
    const travel = 0.469 - half[0];
    const rest = portrait && scene.key === "qinfang" ? 0.32 : 0;
    const focus = [0.5 + (scene.turn ?? rest) * travel, 0.5];
    return { size, focus, half, travel, rest, sky, height, mid: [w / 2, mid] };
  }
  const width = Math.max(w, (height * 16) / 9) * (act === 4 ? 1 : overscan);
  const size = [width, (width * 9) / 16];
  const aim = clean ? [0.5, 0.5] : [scene?.aim ?? stops[act - 1][2], 0.5];
  const half = [w / size[0] / 2, height / size[1] / 2];
  const pad = act === 4 ? 0 : 0.028;
  const travel = Math.max(0, 0.5 - half[0] - pad);
  const rest = travel > 0 ? clamp((aim[0] - 0.5) / travel, -1, 1) : 0;
  const focus = [0.5 + (scene?.turn ?? rest) * travel, 0.5];
  return { size, focus, half, height, mid: [w / 2, mid], scan: travel, rest };
}
export const coreUV = (x) => 0.5 + ((x - 0.5) * 3456) / 2560;
export function arc(x, y) {
  // Local image plane to cylindrical coordinates, shared with the fragment shader.
  const t = 1.04 * x;
  return [Math.atan(t) / 1.04, y / Math.sqrt(1 + t * t)];
}
export function projector(box, z, delta, view = null, curve = !!box.travel) {
  return ([x, y]) => {
    let u = x,
      v = y;
    for (let i = 0; i < 4; i++) {
      const k = factor(
        z,
        box.travel ? coreUV(u) : u,
        box.sky ? v * 1.1 - 0.1 : v,
      );
      u = x - k * delta[0];
      v = y - k * delta[1];
    }
    const offset = [u, v].map((n, i) => (n - box.focus[i]) * box.size[i]);
    if (curve) {
      const half = box.half[0] * box.size[0];
      // A very narrow phone can put the far bank behind the camera.
      // Beyond the tangent's pole it must stay offscreen on the same side.
      const t = clamp((0.52 * offset[0]) / half, -1.43, 1.43);
      const scale = 1 / Math.max(0.001, Math.cos(t));
      offset[0] = (Math.tan(t) * half) / 0.52;
      offset[1] *= scale;
    }
    const proj = view
      ? 0.022 *
        ((offset[0] * view[0]) / innerWidth +
          (offset[1] * view[1]) / box.height)
      : 0;
    return offset.map((n, i) => box.mid[i] + n / (1 + proj));
  };
}
