import test from "node:test";
import assert from "node:assert/strict";
import { graph, tours } from "../src/graph.js";
import { rooms, spaces, setup } from "../src/scenes.js";
import { artifacts, leaves, props } from "../src/artifacts.js";
test("十四处庭院均可循路引到达并原路返回", () => {
  const visited = new Set(["qinfang"]);
  for (const k of visited) {
    for (const { to, cue, anchor } of graph[k]) {
      assert(rooms[to] && graph[to].some((e) => e.to === k && e.cue === cue));
      assert(anchor.every((v) => v > 0 && v < 1));
      visited.add(to);
    }
  }
  assert.equal(visited.size, 14);
  assert.equal(Object.values(graph).flat().length, 44);
});
test("三卷慢游与实景幕次、回目同步", () => {
  const story = (t) =>
    t.scenes.filter((s) => s.act === 1).map((s) => s.room.key);
  assert.deepEqual(story(tours[0]), [
    "qinfang",
    "xiao",
    "daoxiang",
    "heng",
    "daguan",
    "yi",
  ]);
  assert.deepEqual(story(tours[1]), [
    "xiao",
    "qiushuang",
    "heng",
    "ouxiang",
    "longcui",
    "yi",
  ]);
  assert.deepEqual(story(tours[2]).sort(), Object.keys(rooms).sort());
  for (const { scenes } of tours) {
    for (const [i, s] of scenes.entries()) {
      assert(s.text && s.chapter > 0 && s.ms > 6000);
      if (s.act > 1) {
        assert.equal(scenes[i - 1].room, s.room);
        assert.equal(scenes[i - 1].act + 1, s.act);
      }
    }
  }
});
test("十九处器物归属十四处实景，正册十二人，钗黛合卷", () => {
  const seen = [];
  for (const room of spaces) {
    const items = room.frames.flatMap((_, i) => props(setup(room, i + 1)));
    assert(items.length > 0);
    for (const { key, title, pos } of items) {
      assert.equal(title.length, 2);
      assert(pos.every((v) => v > 0 && v < 1));
      seen.push(key);
    }
  }
  assert.deepEqual(seen.sort(), Object.keys(artifacts).sort());
  assert.equal(seen.length, 19);
  assert.deepEqual(
    leaves.flatMap((l) => l[0]),
    [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  );
});
