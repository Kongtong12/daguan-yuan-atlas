// Export the exact mounted tiles without browser labels or screen shading.
// Assemble one time of day at a time to limit peak resident memory.
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
const width = 16384,
  height = 9216,
  side = 512,
  margin = 2;
const out = "build/atlas/";
await mkdir(out, { recursive: true });
for (const time of ["day", "night"]) {
  const image = Buffer.allocUnsafe(width * height * 3);
  for (let y = 0; y < height / side; y++) {
    const row = await Promise.all(
      Array.from({ length: width / side }, (_, x) =>
        sharp("dist/atlas/" + time + "/" + width + "/" + x + "-" + y + ".webp")
          .extract({ left: margin, top: margin, width: side, height: side })
          .raw()
          .toBuffer(),
      ),
    );
    row.forEach((tile, x) => {
      for (let k = 0; k < side; k++)
        tile.copy(
          image,
          ((y * side + k) * width + x * side) * 3,
          k * side * 3,
          (k + 1) * side * 3,
        );
    });
  }
  const source = sharp(image, { raw: { width, height, channels: 3 } });
  const name = time === "day" ? "大观园·春昼" : "大观园·灯夜";
  await source
    .clone()
    .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
    .toFile(out + name + "-16K.jpg");
  // At this extent the mountain path and entrance steps are visible at
  // the same time as both landings, the hall, reed bank and bamboo bridge.
  await source
    .clone()
    .extract({ left: 1088 * 8, top: 328 * 8, width: 864 * 8, height: 600 * 8 })
    .jpeg({ quality: 96, chromaSubsampling: "4:4:4" })
    .toFile(out + "东池至山庵·" + (time === "day" ? "春昼" : "灯夜") + ".jpg");
  await source
    .clone()
    .resize(3200)
    .jpeg({ quality: 94, chromaSubsampling: "4:4:4" })
    .toFile(out + time + "-overview.jpg");
  console.log(name, width, height);
}
