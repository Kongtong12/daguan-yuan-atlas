// All levels share normalized garden coordinates. A one-byte page table maps
// each visible tile to a resident slice. A zero always means use the base.
const slots = 128,
  edge = 516,
  cell = 512;
export const sampling = `
uniform highp sampler2DArray details;
uniform highp usampler2D pages;
uniform float resolution;
vec3 refine(vec3 base,vec2 p,int night){
 if(resolution<=0.)return base;
 vec2 pixel=clamp(p,0.,1.)*vec2(resolution,resolution*.5625);
 ivec2 tile=min(ivec2(pixel/512.),ivec2(31,17));
 int index=int(texelFetch(pages,tile+ivec2(0,18*night),0).r);
 if(index==0)return base;
 vec2 st=(pixel-vec2(tile)*512.+2.)/516.;
 return texture(details,vec3(st,float(index-1))).rgb;
}
`;
export function visibleTiles(box, ratio, season) {
  const px = box.size[0] * ratio;
  // Pick the closest print level. A page never covers the entire 16K plate.
  const width =
    px < 2760
      ? 0
      : px < 5800
        ? 4096
        : px < 11300 && Math.min(...box.half) > 0.074
          ? 8192
          : 16384;
  const list = [];
  if (!width) return { width, list };
  const dim = [width / cell, (width * 9) / 16 / cell];
  const [a, b] = dim.map((n, i) =>
    Math.max(0, Math.floor(n * (box.focus[i] - box.half[i]) - 0.02)),
  );
  const [r, t] = dim.map((n, i) =>
    Math.min(Math.ceil(n), Math.ceil(n * (box.focus[i] + box.half[i]) + 0.02)),
  );
  for (const time of season === 0 ? [0] : season === 1 ? [1] : [0, 1]) {
    for (let y = b; y < t; y++)
      for (let x = a; x < r; x++) {
        const file =
          (time ? "night" : "day") + "/" + width + "/" + x + "-" + y + ".webp";
        list.push({
          x,
          y,
          time,
          file,
          distance: Math.hypot(
            (x + 0.5) / dim[0] - box.focus[0],
            (y + 0.5) / dim[1] - box.focus[1],
          ),
        });
      }
  }
  list.sort((a, b) => a.distance - b.distance);
  return { width, list };
}
export function atlas(gl, canvas, invalidate) {
  const cache = new Map(),
    pending = new Map(),
    retries = new Map();
  let wanted = [],
    visible = new Set(),
    version = "",
    closed = false,
    dirty = true,
    tiles,
    pages;
  const table = new Uint8Array(32 * 36);
  // Most phones and 16:9 screens never need all 128 slices.
  const available = Array.from({ length: slots }, (_, i) => slots - 1 - i);
  function bind(unit, kind, tex) {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(kind, tex);
  }
  function storage(unit, kind, smooth) {
    const tex = gl.createTexture();
    bind(unit, kind, tex);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(kind, f, smooth ? gl.LINEAR : gl.NEAREST);
    return tex;
  }
  function upload(image) {
    if (!available.length) {
      const key =
        [...cache.keys()].find((k) => !visible.has(k)) ??
        cache.keys().next().value;
      const old = cache.get(key);
      old.image?.close?.();
      available.push(old.slot);
      cache.delete(key);
    }
    const slot = available.pop();
    if (!gl) return { slot, image };
    bind(8, gl.TEXTURE_2D_ARRAY, tiles);
    gl.texSubImage3D(
      gl.TEXTURE_2D_ARRAY,
      0,
      0,
      0,
      slot,
      edge,
      edge,
      1,
      gl.RGBA,
      gl.UNSIGNED_BYTE,
      image,
    );
    image.close?.();
    return { slot };
  }
  async function load(file) {
    const request = new AbortController();
    pending.set(file, request);
    try {
      const res = await fetch("./atlas/" + file, { signal: request.signal });
      if (!res.ok) throw Error(String(res.status));
      const blob = await res.blob();
      let image;
      if (typeof createImageBitmap === "function")
        image = await createImageBitmap(blob);
      else {
        image = new Image();
        image.src = URL.createObjectURL(blob);
        try {
          await image.decode();
        } finally {
          URL.revokeObjectURL(image.src);
        }
      }
      if (closed || !visible.has(file)) {
        image.close?.();
        return;
      }
      cache.set(file, upload(image));
      dirty = true;
      invalidate();
    } catch (e) {
      if (!request.signal.aborted) retries.set(file, Date.now() + 15000);
    } finally {
      pending.delete(file);
      pump();
    }
  }
  function pump() {
    if (closed) return;
    for (const { file } of wanted) {
      if (pending.size >= 5) break;
      if (
        !cache.has(file) &&
        !pending.has(file) &&
        !(retries.get(file) > Date.now())
      )
        load(file);
    }
  }
  function frame(box, season) {
    const { width, list } = visibleTiles(
      box,
      canvas.width / innerWidth,
      season,
    );
    const key = list.map((v) => v.file).join("|");
    if (key !== version) {
      version = key;
      dirty = true;
      wanted = list.slice(0, slots);
      visible = new Set(wanted.map((t) => t.file));
      for (const [file, request] of pending)
        if (!visible.has(file)) request.abort();
      for (const file of visible)
        if (cache.has(file)) {
          const item = cache.get(file);
          cache.delete(file);
          cache.set(file, item);
        }
    }
    if (gl && width && !tiles) {
      tiles = storage(8, gl.TEXTURE_2D_ARRAY, true);
      gl.texStorage3D(gl.TEXTURE_2D_ARRAY, 1, gl.RGBA8, edge, edge, slots);
      pages = storage(9, gl.TEXTURE_2D, false);
      gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8UI, 32, 36);
    }
    pump();
    if (dirty) {
      table.fill(0);
      let loaded = 0;
      for (const { file, x, y, time } of wanted) {
        if (!cache.has(file)) continue;
        loaded++;
        table[x + 32 * (y + 18 * time)] = cache.get(file).slot + 1;
      }
      if (pages) {
        bind(9, gl.TEXTURE_2D, pages);
        gl.texSubImage2D(
          gl.TEXTURE_2D,
          0,
          0,
          0,
          32,
          36,
          gl.RED_INTEGER,
          gl.UNSIGNED_BYTE,
          table,
        );
      }
      canvas.dataset.resolution = String(width || 2560);
      canvas.dataset.tiles = loaded + "/" + wanted.length;
      dirty = false;
    }
    if (tiles) {
      bind(8, gl.TEXTURE_2D_ARRAY, tiles);
      bind(9, gl.TEXTURE_2D, pages);
    }
    return width;
  }
  return {
    frame,
    paint(ctx, time, width, [left, top, w]) {
      if (!width) return;
      const k = w / width;
      for (const t of wanted) {
        const tile = cache.get(t.file);
        if (!tile || t.time !== time) continue;
        const h = Math.min(cell, (width * 9) / 16 - t.y * cell);
        const x = Math.round(left + t.x * cell * k),
          y = Math.round(top + t.y * cell * k);
        ctx.drawImage(
          tile.image,
          2,
          2,
          cell,
          h,
          x,
          y,
          Math.round(left + (t.x + 1) * cell * k) - x,
          Math.round(top + (t.y * cell + h) * k) - y,
        );
      }
    },
    dispose() {
      closed = true;
      pending.forEach((r) => r.abort());
      cache.forEach((v) => v.image?.close?.());
      cache.clear();
      if (tiles) {
        gl.deleteTexture(tiles);
        gl.deleteTexture(pages);
      }
    },
  };
}
