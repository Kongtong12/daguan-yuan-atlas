// Coordinates on the original 1672 × 941 plate, clockwise from top left.
// Chinese horizontal tablets read from the right. One shared texture for GL and static views.
export const inscriptions = {
  xiao_1: [
    [
      "有凤来仪",
      [
        [789, 215],
        [979, 214],
        [976, 266],
        [792, 268],
      ],
    ],
  ],
  daguan: [
    [
      "省亲别墅",
      [
        [748, 163],
        [931, 163],
        [928, 208],
        [750, 208],
      ],
    ],
    [
      "顾恩思义",
      [
        [773, 435],
        [905, 435],
        [904, 469],
        [774, 469],
      ],
    ],
  ],
};
const canvas = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c.getContext("2d", { willReadFrequently: true });
};
let ready;
function lettering() {
  return (ready ??= (async () => {
    const font = await new FontFace(
      "Inscriptions",
      "url(./plaques.woff2)",
    ).load();
    document.fonts.add(font);
  })());
}
function tablet(phrase, night, stone) {
  const ctx = canvas(1536, 384);
  const g = ctx.createLinearGradient(0, 0, 0, 384);
  const lacquer = stone
    ? ["#272f33", "#2d393d", "#152521"]
    : ["#1d130c", "#4a311c", "#26170b"];
  lacquer.forEach((c, i) => g.addColorStop(i / 2, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 1536, 384);
  const gold = night
    ? stone
      ? "#ffd383"
      : "#bbab85"
    : stone
      ? "#f3d388"
      : "#e1bc72";
  ctx.strokeStyle = gold;
  ctx.lineWidth = 8;
  ctx.strokeRect(13, 13, 1510, 358);
  ctx.lineWidth = 3;
  ctx.strokeRect(29, 29, 1478, 326);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = "303px Inscriptions";
  ctx.fillStyle = gold;
  ctx.shadowColor = "#160d04";
  ctx.shadowOffsetY = 9;
  ctx.shadowBlur = 5;
  [...phrase].forEach((c, i) => ctx.fillText(c, 1299 - i * 354, 189));
  return ctx.getImageData(0, 0, 1536, 384).data;
}
// Map the trapezoid into texture space by inverting its projective basis.
function transfer(ctx, corners, ink, night, stone) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = corners;
  const dx = x0 - x1 + x2 - x3,
    dy = y0 - y1 + y2 - y3;
  const det = (x1 - x2) * (y3 - y2) - (x3 - x2) * (y1 - y2);
  const g = (dx * (y3 - y2) - dy * (x3 - x2)) / det,
    h = ((x1 - x2) * dy - (y1 - y2) * dx) / det;
  const a = x1 - x0 + g * x1,
    b = x3 - x0 + h * x3,
    c = y1 - y0 + g * y1,
    d = y3 - y0 + h * y3;
  const left = Math.floor(Math.min(x0, x3)),
    top = Math.floor(Math.min(y0, y1));
  const w = Math.ceil(Math.max(x1, x2)) - left,
    H = Math.ceil(Math.max(y2, y3)) - top;
  const image = ctx.getImageData(left, top, w, H),
    data = image.data;
  for (let j = 0; j < H; j++)
    for (let i = 0; i < w; i++) {
      const x = left + i + 0.5,
        y = top + j + 0.5,
        p = a - g * x,
        q = b - h * x,
        r = c - g * y,
        s = d - h * y;
      const u = ((x - x0) * s - (y - y0) * q) / (p * s - q * r),
        v = ((y - y0) * p - (x - x0) * r) / (p * s - q * r);
      if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
      const l = 4 * (j * w + i);
      const factor = night ? (stone ? 0.81 : 0.42) : stone ? 0.95 : 0.86;
      const light = factor * (0.92 + 0.14 * v) + data[l + 1] / 1480;
      for (let t = 0; t < 3; t++) {
        let tone = 0;
        for (const dv of [-0.23, 0.23])
          for (const du of [-0.23, 0.23]) {
            const sx = Math.min(
              1535,
              Math.max(0, Math.floor((u + du / w) * 1536)),
            );
            const sy = Math.min(
              383,
              Math.max(0, Math.floor((v + dv / H) * 384)),
            );
            tone += ink[4 * (sy * 1536 + sx) + t];
          }
        data[l + t] = 0.09 * data[l + t] + (0.91 * light * tone) / 4;
      }
    }
  ctx.putImageData(image, left, top);
}
export async function inscribe(name, image) {
  const key = name.replace(/_(day|night)$/, "");
  if (!inscriptions[key]) return image;
  await lettering();
  const { width, height } = image,
    ctx = canvas(width, height),
    night = name.endsWith("_night"),
    stone = key === "daguan";
  ctx.drawImage(image, 0, 0);
  const core = (height * 16) / 9;
  for (const [phrase, quad] of inscriptions[key]) {
    const points = quad.map(([x, y]) => [
      (width - core) / 2 + (x * core) / 1672,
      (y * height) / 941,
    ]);
    transfer(ctx, points, tablet(phrase, night, stone), night, stone);
  }
  return ctx.canvas;
}
