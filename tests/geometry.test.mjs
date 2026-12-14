import test from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import sharp from "sharp";
import { scenes } from "../tools/pack.mjs";
import {
  extent,
  sheet,
  points,
  boat,
  backBridge,
  stairs,
  exit,
  walks,
  galleries,
  warm,
  sound,
  detour,
  village,
} from "../src/garden.js";
import { visibleTiles } from "../src/atlas.js";
import { anchors, labels, pathFor, roads, streams } from "../src/stops.js";
import { spaces, setup, roomFor, panoramas } from "../src/scenes.js";
import { createHash } from "node:crypto";
import { people, landmarks, routes } from "../src/book.js";
import {
  fieldFor,
  projector,
  motion,
  frame,
  maxUV,
  limit,
  factor,
  overscan,
  arc,
  coreUV,
} from "../src/camera.js";

const read = (path) => readFile(path, "utf8").then(JSON.parse);
const shots = [
  setup(null),
  ...spaces.flatMap((room) => room.frames.map((_, i) => setup(room, i + 1))),
];
const depth = (scene, night = false) =>
  readFile("dist/scenes/" + scene.name + (night ? "_night" : "_day") + ".r8");
const hash = async (path) =>
  createHash("sha256")
    .update(await readFile(path))
    .digest("hex");
test("十四处空间、二十四组时令，发行包内没有旧模型或单文件页面", async () => {
  assert.equal(spaces.length, 14);
  assert.equal(shots.filter((s) => s.wide).length, 8);
  assert.equal(shots.length, 24);
  assert.deepEqual(
    scenes,
    shots.flatMap((s) => [s.name + "_day", s.name + "_night"]).sort(),
  );
  assert.equal(labels.length, 16);
  assert.equal(
    new Set(
      labels
        .map(roomFor)
        .filter(Boolean)
        .map((r) => r.key),
    ).size,
    14,
  );
  assert.equal(roomFor(7).key, "ziling");
  assert.equal(roomFor(8).key, "nuanxiang");
  assert(people.every((p) => roomFor(p.i).visitors.includes(p.i)));
  for (const name of scenes) {
    if (/^xiao_[123]/.test(name)) continue;
    const data = await read("originals/prompts/" + name + ".json");
    for (const input of data.refs) assert((await readFile(input)).length > 0);
    if (name.endsWith("_night"))
      assert.equal(
        data.refs[0],
        "originals/scenes/" + name.replace(/night$/, "day.png"),
      );
  }
  const normal = await sharp("dist/scenes/jade-normal.webp").metadata();
  assert.deepEqual([normal.width, normal.height], [2560, 1440]);
  const dist = await readdir("dist", { recursive: true });
  assert(
    !dist.some((n) =>
      /\.glb$|\.ktx2$|draco_|basis_|大观园\.html|figure\.js/.test(n),
    ),
  );
  assert.equal(dist.filter((n) => n.endsWith(".webm")).length, 39);
  const records = await read("build/scenes.json");
  for (const n of scenes) {
    const meta = await sharp("dist/scenes/" + n + ".webp").metadata();
    assert.deepEqual(
      [meta.width, meta.height],
      [panoramas.includes(n.replace(/_(day|night)$/, "")) ? 3456 : 2560, 1440],
    );
    assert(records[n].quality >= 92);
    const z = await readFile("dist/scenes/" + n + ".r8");
    assert.equal(z.length, 512 * 288);
    assert(z.some((x) => x > 180));
    assert(
      !z.some(
        (x, i) =>
          x && (i < 512 || i >= 512 * 287 || i % 512 === 0 || i % 512 === 511),
      ),
    );
  }
});
test("十六处题签和六条讲解索引逐项对应", () => {
  assert.equal(people.length, 13);
  assert.equal(landmarks.length, anchors.length);
  for (const route of routes) {
    assert.equal(route.descriptions.length, route.ids.length);
    for (const id of route.ids)
      assert(anchors[id].every((x) => x > 0 && x < 1));
  }
});
test("归一坐标在四角、四边和极端视角仍保留安全边距", async () => {
  const registrations = await read("src/registration.json");
  assert.equal(overscan, 1.06);
  for (const scene of shots) {
    const a = scene.act;
    assert.equal(limit(a), a === 4 ? 0 : 2.5);
    for (const x of [-1e3, -1, 0, 1, 1e3])
      for (const y of [-1, 0, 1]) {
        assert(
          Math.hypot(...motion(a, x, y)) <= (maxUV * limit(a)) / 3.5 + 1e-8,
        );
      }
    const { offset, median, tracks } = registrations[scene.name];
    assert(median < 1 && tracks > 650);
    for (const x of [0, 1])
      for (const y of [0, 1]) {
        const shift = Math.hypot(
          ...offset.map(([u, v, t]) => u * x + v * y + t),
        );
        assert(shift < 0.012);
        assert(shift + (maxUV * limit(a)) / 3.5 < 0.028);
      }
    for (const [w, h] of [
      [1920, 1080],
      [390, 844],
      [844, 390],
      [320, 568],
      [3600, 1440],
    ]) {
      for (const zoom of [1, 2.6])
        for (const center of [
          [-20, -20],
          [0.5, 0.5],
          [20, 20],
        ]) {
          const box = frame(a, w, h, zoom, center, -1, false, scene);
          for (const axis of [0, 1]) {
            assert(box.focus[axis] >= 0 && box.focus[axis] <= 1);
            if (a) {
              const margin = box.focus[axis] - box.half[axis];
              const pad = a === 4 ? -1e-8 : 0.0279;
              assert(margin >= pad);
              assert(box.focus[axis] + box.half[axis] <= 1 - pad);
            }
            if (scene.gate)
              assert(
                Math.abs(scene.gate[axis] - box.focus[axis]) <
                  box.half[axis] - 0.02,
              );
          }
        }
    }
  }
});
test("全园昼夜深度场连续，人物和书案作刚性平移", async () => {
  for (const scene of shots) {
    const a = scene.act;
    const z = fieldFor(
      a,
      await depth(scene),
      await depth(scene, true),
      scene.key,
    );
    for (let i = 0; i < z.length; i++) {
      if (i % 512) assert(Math.abs(z[i] - z[i - 1]) <= 3);
      if (i >= 512) assert(Math.abs(z[i] - z[i - 512]) <= 5);
      const x = (i % 512) / 512,
        y = (i >> 9) / 288;
      if (
        (scene.key === "xiao" && a === 3 && y < 0.817) ||
        (a === 4 && (y >= 0.56 || (x > 0.44 && x < 0.9)))
      )
        assert.equal(z[i], 128);
    }
    const box = frame(a, 1920, 1080, 1, [0.5, 0.5], -1, false, scene),
      v = motion(a, 1, -1);
    const project = projector(box, z, v);
    for (const point of anchors) {
      const p = project(point).map(
        (x, i) => (x - box.mid[i]) / box.size[i] + box.focus[i],
      );
      if (scene.wide) {
        const xy = arc(
          ...p.map((u, i) => (u - box.focus[i]) / (2 * box.half[i])),
        );
        xy.forEach((a, i) => (p[i] = box.focus[i] + 2 * box.half[i] * a));
      }
      for (let i = 0; i < 2; i++)
        assert(
          Math.abs(
            p[i] +
              v[i] *
                factor(
                  z,
                  scene.wide ? coreUV(p[0]) : p[0],
                  scene.key === "qinfang" ? (p[1] * 1584 - 144) / 1440 : p[1],
                ) -
              point[i],
          ) < 1e-6,
        );
    }
  }
});
test("全园驻足影片、自然域遮罩与首尾交叉记录一致", async () => {
  const credits = await read("dist/movies/credits.json");
  const films = shots.flatMap((s) => s.loops.filter(Boolean));
  assert.equal(films.length, 26);
  assert.deepEqual(Object.keys(credits).sort(), films.sort());
  const zones = await read("build/v5/M2/permissions.json");
  for (const key of films) {
    const record = credits[key];
    assert.equal(record.pipeline, "LTXConditionPipeline");
    assert.deepEqual(record.keyframes, [0]);
    assert.equal(record.method, "xfade");
    assert.equal(record.overlap_seconds, 1.2);
    assert.match(record.filtergraph, /xfade=transition=fade:duration=1\.2:/);
    assert(record.duration > 3 && record.duration <= 5);
    const m = zones[key];
    assert.equal(m.movie, record.sha256);
    assert.equal(m.mask, await hash("dist/movies/" + key + ".webp"));
    assert(m.coverage > 0 && m.coverage < 0.55);
    assert.deepEqual(record.pixels, [1280, 720]);
    assert.equal(record.fps, 24);
    assert.equal(record.sha256, await hash("dist/movies/" + key + ".webm"));
    for (const [name, digest] of Object.entries(record.inputs))
      assert.equal(digest, await hash("originals/scenes/" + name + ".png"));
  }
});
test("分区原画铺满全园，近景原稿覆盖院落且保留足够的采样密度", async () => {
  const plates = JSON.parse(await readFile("tools/plates.json", "utf8"));
  const base = Object.values(plates).filter((p) => !p[4]);
  const details = Object.values(plates).filter((p) => p[4]);
  assert(base.length >= 20 && details.length >= 18);
  for (const [name, [, , w, h, fine]] of Object.entries(plates)) {
    const src = await sharp("originals/atlas/" + name + ".png").metadata();
    const density = Math.min(src.width / w, src.height / h);
    assert(density >= (fine ? 5.9 : 2.2), name + " 原稿细度不足");
  }
  // Every column of the survey must be fully painted before adding details.
  for (let x = 0; x < sheet[0]; x++) {
    const column = base
      .filter(([u, , w]) => u <= x && x < u + w)
      .sort((a, b) => a[1] - b[1]);
    let covered = 0;
    for (const [, y, , h] of column) {
      assert(y <= covered, "未覆盖 " + x + "," + covered);
      covered = Math.max(covered, y + h);
    }
    assert(covered >= sheet[1]);
  }
  for (const id of [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 13, 15, 16, 26, 28, 40]) {
    const [x, y] = points[id];
    assert(
      details.some(([u, v, w, h]) => u < x && x < u + w && v < y && y < v + h),
      landmarks[id].site,
    );
  }
});
test("十倍园域的前后、山脚支路与临水建筑", () => {
  assert(Math.abs((extent[0] * extent[1]) / (1672 * 941) - 10) < 1e-9);
  const x = (i) => points[i][0],
    y = (i) => points[i][1];
  assert(y(9) > y(13) && y(10) > y(13) && y(12) < y(3));
  assert(y(13) > y(14) && y(14) > y(15) && x(15) < x(1) && x(0) < x(15));
  assert(x(7) < x(0) && x(8) > x(16) && y(11) < y(4) && y(4) < y(0));
  assert(y(3) < y(30) && y(30) < y(23) && x(29) < x(3) && x(3) < x(17));
  assert(y(26) < y(27) && y(27) < y(16));
  assert(y(16) < y(28) && y(28) < y(5) && y(5) < y(1));
  assert.deepEqual(stairs.filter(Number.isInteger), [24, 33, 6]);
  assert(y(6) < y(33) && y(33) < y(24));
  assert(
    !walks[1].includes(6) && !walks[4].includes(6) && !walks[4].includes(25),
  );
  assert.deepEqual([backBridge[0], backBridge.at(-1)], [16, 5]);
  assert.equal(galleries[1].at(-1), 40);
  assert.deepEqual(warm.filter(Number.isInteger), [5, 28, 16, 40, 31, 8]);
  assert(x(40) < x(31) && x(31) < x(41) && y(31) > y(8));
  assert(Math.hypot(x(0) - x(1), y(0) - y(1)) < 520);
  assert.deepEqual(
    streams[0].filter((p) =>
      [19, 20, 15, 18].some((i) => String(anchors[i]) === String(p)),
    ),
    [19, 20, 15, 18].map((i) => anchors[i]),
  );
});
test("题额、宴游、雪路、赏月按人物与交通方式分开", () => {
  const ordered = (chain, ids) => {
    let j = 0;
    for (const id of chain) if (id === ids[j]) j++;
    assert.equal(j, ids.length);
  };
  ordered(roads[1], routes[1].ids);
  ordered(exit, [1, 49, 13]);
  ordered(walks[2], [4, 21, 22, 35, 2, 17, 24, 6]);
  assert(!walks[2].includes(16) && !boat.includes(19));
  assert.deepEqual(sound, [16, 17]);
  ordered(detour, [6, 23, 43, 1]);
  assert.equal(village.at(-1), 11);
  ordered(walks[5], [26, 27, 6]);
  for (const n of [1, 2, 4, 5])
    assert(pathFor(n).every((p) => p.every((t) => t >= 0 && t <= 1)));
});
test("八倍视窗在三级分幅内定位，昼夜切换不取全幅", async () => {
  for (const [w, h] of [
    [1920, 1080],
    [390, 844],
    [1366, 768],
    [2560, 1440],
  ]) {
    for (const zoom of [1, 2, 4, 8]) {
      const box = frame(0, w, h, zoom, [0.74, 0.44]);
      const { width, list } = visibleTiles(
        box,
        Math.min(2560 / w, w === 390 ? 3 : 1),
        0.45,
      );
      assert(list.length <= 88);
      if (zoom === 8) assert.equal(width, 16384);
      for (const t of list)
        assert(
          t.x >= 0 &&
            t.y >= 0 &&
            t.x < width / 512 &&
            t.y < (width * 9) / 16 / 512,
        );
    }
  }
  for (const time of ["day", "night"]) {
    for (const width of [4096, 8192, 16384]) {
      const files = await readdir("dist/atlas/" + time + "/" + width);
      assert.equal(
        files.length,
        (width / 512) * Math.ceil((width * 9) / 16 / 512),
      );
      const tile = await sharp(
        "dist/atlas/" + time + "/" + width + "/0-0.webp",
      ).metadata();
      assert.deepEqual([tile.width, tile.height], [516, 516]);
    }
  }
});
test("两翼有余量，中心保留，两种朝向的门点投影符合弧面透视", async () => {
  const records = await read("public/panoramas/sources.json");
  for (const scene of shots.filter((s) => s.wide)) {
    const z = fieldFor(
      2,
      await depth(scene),
      await depth(scene, true),
      scene.key,
    );
    assert(scene.wide);
    for (const t of ["day", "night"]) {
      const item = records[scene.name + "_" + t];
      assert(
        item.inliers > 3000 &&
          item.median < 3 &&
          item.unmodified_core_width > 2200,
      );
      if (t === "night") assert(item.registration.median < 1);
    }
    for (const [w, h] of [
      [1920, 1080],
      [390, 844],
      [3440, 1440],
    ]) {
      for (const turn of [-1, -0.5, 0, 0.5, 1]) {
        const box = frame(2, w, h, 1, [0.5, 0.5], -1, false, {
          ...scene,
          turn,
        });
        assert(box.travel > 0.11);
        const delta = motion(2, turn, 0.3);
        const aim = scene.gate ?? [0.51, 0.48];
        const gate = projector(box, z, delta)(aim);
        const angle = arc(
          (gate[0] - box.mid[0]) / w,
          (gate[1] - box.mid[1]) / box.height,
        );
        const uv = angle.map((x, i) => box.focus[i] + 2 * x * box.half[i]);
        const originalY =
          scene.key === "qinfang" ? (uv[1] * 1584 - 144) / 1440 : uv[1];
        const d = factor(z, coreUV(uv[0]), originalY);
        for (let i = 0; i < 2; i++)
          assert(Math.abs(uv[i] + delta[i] * d - aim[i]) < 1e-6);
      }
    }
  }
});
test("上一版原画、肖像、声景与渡口均可按原始指纹找回", async () => {
  const files = await readdir("originals/archive", { recursive: true });
  const rows = (await readFile("build/Ink/baseline.sha256", "utf8"))
    .trim()
    .split("\n");
  assert(rows.length >= 70);
  for (const row of rows) {
    const [digest, name] = row.split("  ");
    if ((await hash(name).catch(() => null)) === digest) continue;
    const copies = files.filter(
      (f) => f.split("/").pop() === name.split("/").pop(),
    );
    assert(
      (
        await Promise.all(copies.map((f) => hash("originals/archive/" + f)))
      ).includes(digest),
      name,
    );
  }
});

test("竖屏转过视觉边界时，远岸锚点始终留在原侧", () => {
  const z = new Uint8Array(512 * 288).fill(128);
  for (const [w, h] of [
    [320, 700],
    [390, 844],
    [414, 900],
  ]) {
    const scene = shots.find((s) => s.name === "daguan");
    let last = Infinity;
    for (let i = -20; i <= 20; i++) {
      const box = frame(1, w, h, 1, [0.5, 0.5], -1, false, {
        ...scene,
        turn: i / 20,
      });
      const x = projector(box, z, [0, 0])([0.338, 0.354])[0];
      assert(Number.isFinite(x) && x <= last);
      if (i === 20) assert(x < 0);
      last = x;
    }
    for (const s of shots.filter((s) => s.act > 0)) {
      const f = frame(s.act, w, h, 1, [0.5, 0.5], -1, false, {
        ...s,
        overview: true,
        turn: 1,
      });
      assert(f.flat && f.size[0] <= w && f.size[1] <= h);
      assert.deepEqual(f.focus, [0.5, 0.5]);
    }
  }
});
