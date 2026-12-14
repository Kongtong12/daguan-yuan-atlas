import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
import sharp from "sharp";
// Each tile is encoded independently. Compare both owners of every shared
// pixel, measuring mean absolute RGB error along each 4-pixel overlap.
const report = [];
for (const time of ["day", "night"])
  for (const width of [4096, 8192, 16384]) {
    const height = (width * 9) / 16,
      cols = width / 512,
      rows = Math.ceil(height / 512);
    let above = [],
      sum = 0,
      maximum = 0,
      count = 0,
      worst = null;
    const compare = (a, b, across, size, x, y) => {
      let error = 0;
      for (let i = 0; i < size; i++)
        for (let j = 0; j < 4; j++) {
          const k = across ? ((i + 2) * 516 + j) * 3 : (j * 516 + i + 2) * 3;
          for (let c = 0; c < 3; c++)
            error += Math.abs(a[k + c + 512 * (across ? 3 : 1548)] - b[k + c]);
        }
      error /= size * 12;
      sum += error;
      count++;
      if (error > maximum) {
        maximum = error;
        worst = { x, y, across };
      }
    };
    for (let y = 0; y < rows; y++) {
      const current = await Promise.all(
        Array.from({ length: cols }, (_, x) =>
          sharp(
            "dist/atlas/" + time + "/" + width + "/" + x + "-" + y + ".webp",
          )
            .raw()
            .toBuffer(),
        ),
      );
      for (let x = 0; x < cols; x++) {
        assert.equal(current[x].length, 516 * 516 * 3);
        if (x)
          compare(
            current[x - 1],
            current[x],
            true,
            Math.min(512, height - y * 512),
            x,
            y,
          );
        if (y) compare(above[x], current[x], false, 512, x, y);
      }
      above = current;
    }
    report.push({ time, width, count, mean: sum / count, maximum, worst });
    assert(maximum < 12 && sum / count < 5, JSON.stringify(report.at(-1)));
  }
console.log(report);
await writeFile("build/atlas/seams.json", JSON.stringify(report, null, 2));
