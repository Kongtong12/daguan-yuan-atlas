// Near and far sound sources share one local impulse and one listening point.
// Each space owns its scheduled voices, so an outgoing space can fade away.
export function soundscape() {
  const ctx = new AudioContext();
  const master = ctx.createGain();
  master.gain.value = 0.7;
  const compressor = ctx.createDynamicsCompressor();
  master.connect(compressor).connect(ctx.destination);
  const rng = (lo, hi) => lo + (hi - lo) * Math.random();
  function noise(seconds, decay = 0) {
    const b = ctx.createBuffer(
      1,
      Math.ceil(ctx.sampleRate * seconds),
      ctx.sampleRate,
    );
    const a = b.getChannelData(0);
    for (let i = 0; i < a.length; i++)
      a[i] = rng(-1, 1) * Math.exp((-decay * i) / a.length);
    return b;
  }
  const air = noise(5),
    room = ctx.createConvolver(),
    wet = ctx.createGain();
  room.buffer = noise(1.8, 6);
  wet.gain.value = 0.17;
  room.connect(wet).connect(master);
  let active;
  function group() {
    const bus = ctx.createGain(),
      voices = new Set(),
      timers = new Set();
    bus.gain.value = 0;
    bus.connect(master);
    bus.connect(room);
    const sources = new Map();
    function point(x) {
      if (!sources.has(x)) {
        const p = ctx.createPanner();
        p.panningModel = "HRTF";
        p.positionX.value = x;
        p.positionZ.value = -1;
        p.connect(bus);
        sources.set(x, p);
      }
      return sources.get(x);
    }
    function add(node, t, duration) {
      voices.add(node);
      node.onended = () => {
        node.disconnect();
        voices.delete(node);
      };
      node.start(t);
      if (duration) node.stop(t + duration);
    }
    function fade(value, seconds) {
      const t = ctx.currentTime;
      bus.gain.cancelScheduledValues(t);
      bus.gain.setValueAtTime(bus.gain.value, t);
      bus.gain.linearRampToValueAtTime(value, t + seconds);
    }
    function repeat(fn, min, max) {
      const tick = () => {
        fn();
        const handle = setTimeout(
          () => {
            timers.delete(handle);
            tick();
          },
          rng(min, max) * 1000,
        );
        timers.add(handle);
      };
      tick();
    }
    function voice(
      x,
      from,
      to,
      level,
      duration,
      delay = 0,
      kind = "sine",
      attack = 0.02,
    ) {
      const t = ctx.currentTime + delay;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(level, t + attack);
      gain.gain.exponentialRampToValueAtTime(0.00001, t + duration);
      const src =
        kind === "noise" ? ctx.createBufferSource() : ctx.createOscillator();
      let f;
      if (kind === "noise") {
        src.buffer = air;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.Q.value = 0.68;
        f = filter.frequency;
        src.connect(filter).connect(gain);
      } else {
        src.type = kind;
        f = src.frequency;
        src.connect(gain);
      }
      f.setValueAtTime(from, t);
      f.exponentialRampToValueAtTime(to, t + duration * 0.78);
      gain.connect(point(x));
      add(src, t, duration + 0.01);
    }
    function wash(x, hz, level, speed) {
      const t = ctx.currentTime;
      const src = ctx.createBufferSource(),
        filter = ctx.createBiquadFilter(),
        vol = ctx.createGain();
      filter.type = "bandpass";
      filter.frequency.value = hz;
      filter.Q.value = 0.65;
      src.buffer = air;
      src.loop = true;
      src.playbackRate.value = rng(0.78, 1.18);
      vol.gain.value = level;
      src.connect(filter).connect(vol).connect(point(x));
      const gust = ctx.createOscillator(),
        amount = ctx.createGain();
      gust.frequency.value = speed;
      amount.gain.value = level * 0.36;
      gust.connect(amount).connect(vol.gain);
      add(gust, t);
      add(src, t);
    }
    function bell(hz) {
      repeat(
        () => {
          for (const [r, g] of [
            [1, 0.078],
            [1.004, 0.044],
            [2.67, 0.03],
            [4.1, 0.008],
            [6.22, 0.005],
          ])
            voice(
              -0.25,
              hz * r,
              hz * r * 0.999,
              g,
              8 / Math.sqrt(r),
              0,
              "sine",
              0.065,
            );
        },
        10,
        18,
      );
    }
    function creek(strength) {
      wash(-0.75, 760, 0.15 * strength, 0.144);
      wash(-0.52, 2900, 0.042 * strength, 0.24);
      repeat(
        () => {
          const f = rng(700, 1720);
          voice(
            -0.75,
            f,
            f * rng(1.25, 1.65),
            rng(0.004, 0.016) * strength,
            0.135,
            0,
            "sine",
            0.008,
          );
        },
        0.08,
        0.46,
      );
    }
    function chirps() {
      repeat(
        () => {
          const f = rng(2020, 2680);
          voice(0.85, f, f * 1.42, 0.021, 0.21);
          voice(0.85, f * 1.46, f * 0.97, 0.014, 0.26, 0.19);
        },
        6.8,
        16,
      );
    }
    function fire() {
      wash(0.5, 205, 0.057, 0.26);
      repeat(
        () =>
          voice(
            0.5,
            rng(540, 3300),
            490,
            rng(0.012, 0.042),
            rng(0.04, 0.16),
            0,
            "noise",
            0.003,
          ),
        0.22,
        0.94,
      );
    }
    function step(act) {
      // Two soft contacts and the latch settle inside the 850 ms cut.
      for (const [x, t] of [
        [-0.22, 0.055],
        [0.2, 0.347],
      ]) {
        voice(x, 158, 60, 0.088, 0.32, t, "sine", 0.016);
        voice(
          x,
          act === 3 ? 590 : 1380,
          326,
          0.128,
          0.26,
          t + 0.01,
          "noise",
          0.018,
        );
      }
      if (act >= 2) {
        voice(-0.4, 227, 98, 0.026, 0.48, 0.235, "triangle", 0.09);
        voice(-0.4, 750, 210, 0.076, 0.49, 0.25, "noise", 0.07);
        voice(-0.4, 316, 146, 0.048, 0.16, 0.66, "triangle", 0.018);
      }
    }
    function start(key, act, night) {
      fade(1, 1.2);
      if (!act) {
        bell(night ? 164.81 : 196);
        wash(0.3, 250, 0.032, 0.088);
        return;
      }
      const window = act > 2 ? 0.5 : 1;
      wash(0.7, night ? 170 : 342, 0.112 * window, 0.121);
      wash(-0.5, 740, 0.042 * window, 0.177);
      if (key === "xiao") {
        if (night) {
          wash(-0.61, 3700, 0.086 * window, 0.125);
          wash(0.85, 1900, 0.062 * window, 0.099);
          repeat(
            () =>
              voice(
                -0.61,
                rng(890, 4300),
                730,
                0.068 * window,
                0.18,
                0,
                "noise",
                0.004,
              ),
            0.052,
            0.18,
          );
        } else {
          creek(act === 2 ? 1 : 0.52 * window);
          wash(0.85, 4100, 0.033 * window, 0.28);
          chirps();
        }
      } else if (key === "yi" || key === "fengjie" || key === "daguan") {
        if (night) fire();
        else chirps();
        if (key === "daguan") bell(146.83);
      } else if (key === "heng") {
        wash(0.62, night ? 475 : 3350, night ? 0.016 : 0.032, 0.185);
        if (night && act === 4) fire();
      } else if (key === "ouxiang") {
        creek(0.53);
        if (night) {
          wash(0.87, 420, 0.12, 0.093);
          fire();
        }
      } else if (key === "longcui" || key === "taixu") {
        wash(0.69, 570, 0.072, 0.212);
        bell(key === "longcui" ? 293.66 : 220);
      } else if (key === "ziling") {
        creek(night ? 0.36 : 0.74);
        wash(-0.68, night ? 800 : 2880, night ? 0.016 : 0.035, 0.17);
        if (night) fire();
        else chirps();
      } else if (["qinfang", "nuanxiang", "daoxiang"].includes(key)) {
        creek(key === "qinfang" ? 1.36 : 0.46);
        if (!night) chirps();
      } else if (night) fire();
      else chirps();
    }
    function stop() {
      for (const timer of timers) clearTimeout(timer);
      fade(0, 1.15);
      setTimeout(() => {
        for (const source of voices) source.stop();
        for (const p of sources.values()) p.disconnect();
        bus.disconnect();
      }, 1250);
    }
    return { start, step, stop };
  }
  let angle = 0;
  return {
    start: () => ctx.resume(),
    enter(...args) {
      active?.stop();
      active = group();
      active.start(...args);
    },
    step: (n) => active?.step(n),
    yaw(x) {
      if (Math.abs(angle - x) < 0.004 || !ctx.listener.forwardX) return;
      angle = x;
      ctx.listener.forwardX.setTargetAtTime(Math.sin(x), ctx.currentTime, 0.09);
      ctx.listener.forwardZ.setTargetAtTime(
        -Math.cos(x),
        ctx.currentTime,
        0.09,
      );
    },
    close() {
      active?.stop();
      master.gain.setTargetAtTime(0.00001, ctx.currentTime, 0.06);
      setTimeout(() => ctx.close(), 380);
    },
  };
}
