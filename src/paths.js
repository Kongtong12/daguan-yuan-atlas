import {
  uv,
  sound,
  detour,
  plum,
  warm,
  railing,
  earlier,
  village,
  shortcut,
  exit,
} from "./garden.js";
import { typeset } from "./labels.js";
import { anchors, streams, pathFor } from "./stops.js";

const svgNs = "http://www.w3.org/2000/svg";
function curve(points) {
  return points.slice(1).reduce((s, b, i) => {
    const a = points[i],
      p = points[i - 1] || a,
      q = points[i + 2] || b;
    const c = a.map((v, j) => v + (b[j] - p[j]) * 0.13);
    const d = b.map((v, j) => v - (q[j] - a[j]) * 0.13);
    return s + "C" + c + " " + d + " " + b;
  }, "M" + points[0]);
}
export function overlays(layer, stop = 0) {
  const pins = Array.from(
    document.querySelectorAll("#pins [data-pos]"),
    (el) => [el, el.dataset.pos.split(",").map(Number)],
  );
  const svg = document.getElementById("lines"),
    paths = [];
  function line(color, ids, flow, pattern = "", straight = false) {
    const group = document.createElementNS(svgNs, "g");
    for (const type of ["bank", "thread", "spark"]) {
      const path = document.createElementNS(svgNs, "path");
      path.setAttribute("class", type);
      path.setAttribute(
        "stroke",
        type === "thread" ? color : type === "bank" ? "#23160069" : "#fffde9",
      );
      if (pattern) {
        const signal = pattern === "1 7";
        path.style.strokeDasharray = signal ? "2 5" : pattern;
        path.style.strokeLinecap = "round";
        if (signal || pattern === "7 7" || pattern === "6 5") {
          path.style.strokeWidth = type === "bank" ? "4.7px" : "2.2px";
          if (type === "bank") path.style.stroke = "#27190bac";
        }
        if (type === "spark") path.style.display = "none";
      }
      group.append(path);
    }
    svg.append(group);
    paths.push([
      group,
      (project) =>
        flow
          ? straight
            ? "M" + flow.map(project).join("L")
            : curve(flow.map(project))
          : curve(ids.map((i) => project(anchors[i]))),
    ]);
  }
  if (layer === 0) streams.forEach((flow) => line("#e6d591", null, flow));
  const branch = (arr, color, dash, sharp = false) =>
    line(color, null, arr.map(uv), dash, sharp);
  if (layer === 1) branch(exit, "#fae6c0", "6 5");
  if (layer === 2) {
    branch(earlier, "#c4e8e2", "3 6");
    branch(shortcut, "#ffdb86");
  }
  if (layer === 4) {
    branch(warm, "#fff5cd", "", true);
    branch([8, 31, [1730, 538], 41], "#ffe5ba", "4 4", true);
  }
  if (layer === 5) branch(railing, "#ffd48a", "4 5");
  if ([1, 2, 4, 5].includes(layer))
    line(layer === 2 ? "#a8e2dd" : "#ebc882", null, pathFor(layer));
  if (layer === 2) {
    if (stop !== 9) branch(village, "#c2e7a5", "6 5");
    if (stop !== 8)
      branch(
        stop === 9 ? detour : detour.slice(detour.indexOf(23)),
        "#ff9370",
        "7 7",
      );
    branch(sound, "#ffda76", "1 7");
  }
  if (layer === 4) {
    branch(plum, "#f68d72", "7 5");
    branch([24, [1631, 727]], "#ffe09b", "1 7");
    branch([46, 25], "#ffe09b", "1 7");
  }
  if (layer === 3) {
    line("#ffdd8c", [3, 30, 23]);
    line("#ffb47b", [0, 1, 5, 0]);
    line("#bde0d3", [2, 6]);
  }
  const labels = pins.filter(([el]) => el.hasAttribute("data-site"));
  const titles = labels.length ? typeset(labels, layer) : null;
  // The side links live on the viewport. Objects and gates live in the shot.
  const roads = pins.filter(([el]) => el.classList.contains("road"));
  const objects = pins.filter(([el]) => el.classList.contains("firefly"));
  let layoutKey = "";
  function placeRoads(box) {
    // Reserve an entire horizontal band for each reachable object. The
    // object's height on the unturned photograph is independent of yaw.
    const key = [innerWidth, innerHeight, box.height, box.flat].join("/");
    if (layoutKey === key) return;
    layoutKey = key;
    const gap = Math.max(46, Math.min(innerHeight * 0.073, 68));
    const avoid = objects.map(
      ([, pos]) => box.mid[1] + (pos[1] - 0.5) * box.size[1],
    );
    const middle = box.mid[1] - 0.028 * box.height;
    for (const right of [false, true]) {
      const bank = roads.filter(
        ([el]) => el.classList.contains("next") === right,
      );
      if (!bank.length) continue;
      if (innerWidth / innerHeight < 1.15) {
        bank.forEach(([el], i) => {
          el.style.setProperty("--slot", i);
          el.style.top = innerHeight < 660 ? "105px" : "115px";
        });
        continue;
      }
      const reserved = [];
      for (const [el] of bank) {
        const ideal = middle + Number(el.dataset.order) * gap;
        let best = ideal,
          distance = Infinity;
        for (
          let y = Math.max(100, innerHeight * 0.19);
          y < innerHeight * 0.74;
          y += 2
        ) {
          if (reserved.some((v) => Math.abs(v - y) < 46)) continue;
          const separation = Math.min(...avoid.map((v) => Math.abs(y - v)));
          const cost = Math.abs(y - ideal) + Math.max(0, 56 - separation) * 8;
          if (cost < distance) {
            distance = cost;
            best = y;
          }
        }
        reserved.push(best);
        el.style.top = best + "px";
      }
    }
  }
  return (project, box) => {
    titles?.(project, box);
    if (roads.length) placeRoads(box);
    for (const [el, pos] of pins) {
      if (el.classList.contains("road") || el.hasAttribute("data-site"))
        continue;
      const [x, y] = project(pos);

      if (el.classList.contains("minor-site")) {
        el.hidden =
          box.size[0] < 3680 ||
          x < 64 ||
          x > innerWidth - 64 ||
          y < 96 ||
          y > innerHeight - 108;
        if (!el.hidden)
          el.style.transform =
            "translate(" + x + "px," + y + "px) translate(-50%,18px)";
        continue;
      }
      if (el.classList.contains("firefly")) {
        el.hidden =
          x < 10 ||
          x > innerWidth - 10 ||
          Math.abs(y - box.mid[1]) > box.height / 2 - 9;
        el.style.transform =
          "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
        el.classList.toggle("lower", pos[1] > 0.5);
        continue;
      }
      if (el.classList.contains("passage")) {
        el.style.transform =
          "translate(" + x + "px," + y + "px) translate(-50%,-50%)";
        continue;
      }
    }
    for (const [group, make] of paths) {
      const d = make(project);
      for (const path of group.children) path.setAttribute("d", d);
    }
  };
}
