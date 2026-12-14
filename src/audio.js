// Native Opus stereo carries a small diffuse field around the localised source.
// Listener orientation follows the lens through the eight wide paintings.
const beds = {
  ink: [
    ["wind", -0.37, 0.35],
    ["brook", 0.34, 0.3],
  ],
  xiao: [
    ["wind", -0.58, 0.46],
    ["brook", -0.29, 0.64],
  ],
  yi: [["wind", 0.48, 0.48]],
  heng: [["wind", -0.38, 0.48]],
  daguan: [["wind", -0.51, 0.49]],
  qinfang: [
    ["brook", -0.38, 0.83],
    ["wind", 0.62, 0.35],
  ],
  nuanxiang: [
    ["brook", 0.58, 0.42],
    ["wind", -0.51, 0.24],
  ],
  qiushuang: [["wind", 0.64, 0.49]],
  ouxiang: [
    ["brook", -0.72, 0.52],
    ["wind", 0.55, 0.39],
  ],
  ziling: [
    ["brook", -0.74, 0.56],
    ["wind", -0.42, 0.39],
  ],
  luxue: [
    ["wind", -0.59, 0.41],
    ["fire", 0.59, 0.85],
  ],
  longcui: [["wind", -0.38, 0.45]],
  daoxiang: [
    ["brook", -0.67, 0.51],
    ["wind", 0.38, 0.42],
  ],
  taixu: [["wind", -0.18, 0.41]],
  fengjie: [["wind", -0.38, 0.29]],
};
function reflection(ctx) {
  const hall = ctx.createConvolver(),
    n = Math.round(ctx.sampleRate * 1.92);
  const impulse = ctx.createBuffer(2, n, ctx.sampleRate);
  let seed = 116;
  // Early returns from wood screens and a diffuse, progressively darker tail.
  for (let side = 0; side < 2; side++) {
    const ch = impulse.getChannelData(side);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / ctx.sampleRate;
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      low = 0.72 * low + 0.28 * (seed / 2147483648 - 1);
      if (t > 0.034) ch[i] = low * Math.exp(-4.3 * t);
    }
    for (const [i, d] of [0.017, 0.025, 0.042, 0.059, 0.083].entries())
      ch[Math.round((d + 0.002 * side) * ctx.sampleRate)] = 0.83 / (i + 1);
  }
  hall.buffer = impulse;
  return hall;
}
export function soundscape(resolveURL = (path) => path) {
  const ctx = new AudioContext({ sampleRate: 48000 });
  const master = ctx.createGain(),
    verb = reflection(ctx),
    returns = ctx.createGain();
  master.gain.value = 0.56;
  returns.gain.value = 0.26;
  verb.connect(returns).connect(master);
  master.connect(ctx.destination);
  const cache = new Map();
  let closed = false,
    angle = 0,
    group;
  function load(name) {
    if (!cache.has(name))
      cache.set(
        name,
        fetch(resolveURL("./audio/" + name + ".ogg"))
          .then((r) => {
            if (!r.ok) throw Error(name);
            return r.arrayBuffer();
          })
          .then((bytes) => ctx.decodeAudioData(bytes)),
      );
    return cache.get(name);
  }
  async function voice(name, x, level, loop, space) {
    try {
      const buffer = await load(name);
      if (closed || space?.stopped) return;
      const src = ctx.createBufferSource(),
        gain = ctx.createGain(),
        point = ctx.createPanner();
      src.buffer = buffer;
      src.loop = loop;
      point.panningModel = "HRTF";
      point.rolloffFactor = 0.35;
      point.positionX.value = x * 1.48;
      point.positionY.value =
        name === "bird" ? 0.48 : name === "brook" ? -0.46 : 0;
      point.positionZ.value = -1;
      const bus = space?.bus || master;
      const diffuse = ctx.createGain();
      diffuse.gain.value = loop ? 0.31 : 0.08;
      src.connect(gain);
      gain.gain.value = level;
      gain.connect(diffuse).connect(bus);
      gain.connect(point).connect(bus);
      if (!space) point.connect(verb);
      space?.voices.add(src);
      src.onended = () => {
        space?.voices.delete(src);
        for (const node of [src, gain, point, diffuse]) node.disconnect();
      };
      src.start(0, loop ? ctx.currentTime % buffer.duration : 0);
    } catch (e) {
      if (!closed) document.getElementById("stage").dataset.audioError = name;
    }
  }
  function play(name, x = 0, level = 0.75) {
    return voice(name, x, level, false);
  }
  function fade() {
    const old = group;
    if (!old) return;
    old.stopped = true;
    clearTimeout(old.timer);
    old.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.26);
    setTimeout(() => {
      for (const src of old.voices) src.stop();
      old.bus.disconnect();
    }, 1400);
  }
  function enter(key, act, night, perspective) {
    fade();
    const bus = ctx.createGain();
    group = { bus, voices: new Set() };
    bus.gain.value = 0;
    bus.gain.setTargetAtTime(act === 4 ? 0.68 : 1, ctx.currentTime, 0.31);
    bus.connect(master);
    const tracks =
      perspective ||
      (key === "xiao" && night
        ? [
            ["rain", -0.5, 0.84],
            ["wind", 0.29, 0.22],
          ]
        : beds[key]);
    for (const [name, x, vol] of tracks) voice(name, x, vol, true, group);
    if (perspective) return;
    if (key === "daguan" && night) voice("gong", 0, 0.37, false, group);
    if (key === "ouxiang") voice("flute", 0.44, 0.45, false, group);
    if (key === "taixu") voice("bell", -0.38, 0.42, false, group);
    if (night && ["fengjie", "yi", "qiushuang"].includes(key))
      voice("fire", 0.47, 0.29, true, group);
    if (
      !night &&
      ["xiao", "yi", "qinfang", "daoxiang"].includes(key) &&
      act !== 4
    ) {
      const nest = group;
      nest.timer = setTimeout(
        () => voice("bird", 0.64, 0.23, false, nest),
        5400,
      );
    }
  }
  return {
    start: () => ctx.resume(),
    pause: () => ctx.suspend(),
    enter,
    play,
    step: (n) => play(n > 1 ? "door" : "step", -0.11, 0.61),
    yaw(angleNow) {
      if (
        closed ||
        Math.abs(angleNow - angle) < 0.002 ||
        !ctx.listener.forwardX
      )
        return;
      angle = angleNow;
      ctx.listener.forwardX.setTargetAtTime(
        Math.sin(angle),
        ctx.currentTime,
        0.055,
      );
      ctx.listener.forwardZ.setTargetAtTime(
        -Math.cos(angle),
        ctx.currentTime,
        0.055,
      );
    },
    close() {
      closed = true;
      fade();
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.055);
      setTimeout(() => ctx.close(), 370);
    },
  };
}
