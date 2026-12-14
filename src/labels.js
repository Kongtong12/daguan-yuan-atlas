import { frame } from "./camera.js";
import { uv, margins, obstacles } from "./stops.js";

// Distances are between the actual edges of the vertical titles, in CSS px.
// The layout only moves the type. Red seals always follow the projected roof.
export const clearance = (a, b) =>
  Math.hypot(
    Math.max(a.l - b.r, b.l - a.r, 0),
    Math.max(a.t - b.b, b.t - a.b, 0),
  );
const rect = (x, y, w, h) => ({
  l: x - w / 2,
  t: y - h / 2,
  r: x + w / 2,
  b: y + h / 2,
});
// Compose once on the full unpanned sheet. The edge of the viewport is a
// clipping boundary, never a reason to send type to the opposite side.
function compose(items, layer) {
  const W = innerWidth,
    H = innerHeight,
    small = W / H < 1.15;
  const box = frame(0, W, H, 1, [0.5, 0.5], layer);
  const fullW = Math.max(W, box.size[0]);
  const project = (pos) => [
    fullW / 2 + (pos[0] - 0.5) * box.size[0],
    box.mid[1] + (pos[1] - 0.5) * box.size[1],
  ];
  const protectedUI = [];
  const projected = obstacles.map(([x, y, w, h]) => {
    const [l, t] = project(uv([x, y])),
      [r, b] = project(uv([x + w, y + h]));
    return { l, r, t, b };
  });
  for (const sel of [
    "#brand",
    "#actions",
    "#dock nav",
    "#tools",
    "aside",
    "#hint",
  ]) {
    const a = document.querySelector(sel)?.getBoundingClientRect();
    if (a?.width && a.height)
      protectedUI.push({
        l: a.left - 4,
        r: a.right + 4,
        t: a.top - 3,
        b: a.bottom + 3,
      });
  }
  if (!small) projected.push(...protectedUI);
  const placed = [],
    layout = [];
  const floor = small ? box.mid[1] + box.height * 0.5 + 10 : H - 9;
  const scale = box.size[0] / 2048;
  const directions = [
    [1, 0],
    [-1, 0],
    [0, -1],
    [0, 1],
    [0.8, -0.7],
    [-0.8, -0.7],
    [0.8, 0.7],
    [-0.8, 0.7],
  ];
  const data = items.map(([el, pos]) => {
    const [x, y] = project(pos);
    return {
      el,
      x,
      y,
      id: Number(el.dataset.site),
      w: el.offsetWidth,
      h: el.offsetHeight,
    };
  });
  for (const { x, y } of data) projected.push(rect(x, y, 14, 14));
  const priority = ({ id, el }) =>
    el.classList.contains("selected") ? -1 : id === 12 ? 0 : id === 9 ? 1 : 2;
  data.sort((a, b) => priority(a) - priority(b));
  for (const { el, x, y, id, w, h } of data) {
    let [dx, dy] = margins[id] || [62, -52];
    if (id === 24) {
      dx = 114;
      dy = 68;
    }
    if (id === 19) {
      dx = 98;
      dy = 65;
    }
    if (small && id === 3) dy = -58;
    if (small && id === 16) dy = 68;
    const candidates = [[dx * scale, dy * scale]];
    if (id === 9)
      for (let u = -86; u >= -300; u -= 8)
        for (let v = 6; v <= 44; v += 4)
          candidates.push([u * scale, v * scale]);
    for (const dist of [42, 63, 86, 112, 146, 180, 225, 270]) {
      for (const [u, v] of directions) candidates.push([dist * u, dist * v]);
    }
    let best = null,
      min = Infinity;
    for (const [u, v] of candidates) {
      const a = Math.round(x + u),
        b = Math.round(y + v);
      const score =
        Math.hypot(a - x - dx * scale, b - y - dy * scale) +
        Math.hypot(u, v) * 0.27;
      if (score >= min) continue;
      if (id === 9 && !small && b < y - 6) continue;
      const r = rect(a, b, w, h);
      if (r.l < 7 || r.r > fullW - 7 || r.t < (small ? 94 : 9) || r.b > floor)
        continue;
      if (placed.some((s) => clearance(r, s) < 25)) continue;
      if (projected.some((s) => clearance(r, s) < 5)) continue;
      if (clearance(r, rect(x, y, 5, 5)) < 9) continue;
      min = score;
      best = { a, b, r };
      if (u === dx * scale && v === dy * scale) break;
    }
    el.classList.toggle("outside", !best);
    if (!best) continue;
    const { a, b, r } = best;
    placed.push(r);
    layout.push({
      el,
      w,
      h,
      pos: el.dataset.pos.split(",").map(Number),
      dx: a - x,
      dy: b - y,
      line: el.querySelector(".leader"),
    });
    el.classList.toggle("flip", a > fullW / 2);
  }
  return { layout, protectedUI, base: box.size[0], W, H };
}
export function typeset(items, layer) {
  let sheet;
  return (project, box) => {
    if (!sheet || sheet.W !== innerWidth || sheet.H !== innerHeight)
      sheet = compose(items, layer);
    const { W, H, base, layout, protectedUI } = sheet;
    // Offsets expand continuously with zoom. Keep the leaders short enough
    // to see both ends on a phone, even at the closest scale.
    const scale = Math.min(1.26, box.size[0] / base);
    for (const { el, pos, w, h, dx, dy, line } of layout) {
      const [x, y] = project(pos),
        vx = -dx * scale,
        vy = -dy * scale;
      const a = x - vx,
        b = y - vy;
      const r = rect(a, b, w, h);
      const edge = Math.min(
        x,
        W - x,
        y,
        H - y,
        r.l,
        W - r.r,
        r.t,
        H - r.b,
        ...protectedUI.map((s) => clearance(r, s)),
      );
      const hidden = edge < 1;
      el.classList.toggle("outside", hidden);
      if (hidden) continue;
      el.style.opacity = String(Math.min(1, edge / 16));
      el.style.transform =
        "translate3d(" + a + "px," + b + "px,0) translate(-50%,-50%)";
      const fraction = Math.min(
        (w / 2 + 2) / Math.abs(vx),
        (h / 2 + 6) / Math.abs(vy),
      );

      line.style.transform =
        "translate(" +
        vx * fraction +
        "px," +
        vy * fraction +
        "px) rotate(" +
        Math.atan2(vy, vx) +
        "rad)";
      line.style.width = Math.hypot(vx, vy) * (1 - fraction) + "px";
    }
  };
}
