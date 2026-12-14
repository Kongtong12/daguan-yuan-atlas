"""Render stereo beds and close-miked Foley at 48 kHz. No sample libraries."""

import json, hashlib, os, subprocess
from pathlib import Path
import numpy as np
from scipy import signal

root = Path(__file__).resolve().parents[1]
dest = root / "public/audio"
dest.mkdir(exist_ok=True, parents=True)
ff = os.environ.get(
    "FFMPEG", str(root / "node_modules/@ffmpeg-installer/linux-x64/ffmpeg")
)
rate = 48000
tau = 2 * np.pi
rnd = np.random.default_rng(26917)
u = rnd.uniform
report = {}


def tline(sec):
    return np.arange(round(sec * rate)) / rate


def unit(a):
    return a / (np.std(a) + 1e-10)


def band(n, lo, hi):
    filt = signal.butter(2, [lo, hi], btype="bandpass", fs=rate, output="sos")
    return unit(signal.sosfilt(filt, rnd.standard_normal(n)))


def mode(a, f, q):
    return signal.lfilter(*signal.iirpeak(f, q, fs=rate), a)


def bank(x, f, q):
    return unit(sum(mode(x, h, q) / np.sqrt(i + 1) for i, h in enumerate(f)))


def field(d):
    return np.zeros((round(d * rate), 2))


def add(out, at, x, pos=None):
    p = u(-0.93, 0.93) if pos is None else pos
    for j, side in enumerate([-1, 1]):
        k = round(rate * at) + round(16 * (1 - side * p))
        n = min(len(x), len(out) - k)
        if n > 0:
            out[k : k + n, j] += x[:n] * np.sqrt((1 + side * p) * 0.5)


def envelope(t, delay, attack, hold, decay):
    a = np.maximum(t - delay, 0)
    return (1 - np.exp(-a / attack)) * np.exp(-np.maximum(0, a - hold) / decay)


def grain(f, sec, q=1):
    t = tline(sec)
    return np.sin(tau * f * t * (1 + 0.03 * q * np.exp(-t * 130))) * envelope(
        t, 0, 0.00025, 0, sec / 7
    )


def wet(kind):
    n = 24
    out = field(n)
    t = tline(n)
    layers = {
        "rain": [(340, 810, 0.32), (1350, 6400, 0.65), (6200, 10500, 0.15)],
        "brook": [(115, 540, 0.51), (560, 1850, 0.5), (2400, 6600, 0.36)],
        "wind": [(60, 260, 0.5), (365, 910, 0.34), (1750, 6300, 0.14)],
        "fire": [(65, 250, 0.48), (430, 990, 0.22), (3500, 7100, 0.15)],
    }
    # Independent moving sheets of sound behind the discrete foreground impacts.
    for i, (lo, hi, gain) in enumerate(layers[kind]):
        for side in [-1, 1]:
            gust = np.sin(tau * t * u(0.08, 0.26) + u(0, 6)) + 0.38 * np.sin(
                tau * t * u(0.27, 1.4)
            )
            add(
                out,
                0,
                band(len(t), lo, hi)
                * gain
                * (1 + gust * (0.39 if kind == "wind" else 0.14)),
                side * 0.81,
            )
    if kind == "wind":
        for i in range(23):
            a = tline(u(0.65, 2.5))
            rustle = band(len(a), 2000, 6800) * np.maximum(
                0, 0.38 + 0.45 * np.sin(tau * a * u(1, 6)) + 0.21 * np.cos(tau * a * 16)
            )
            add(out, u(0, n), 0.26 * rustle * np.sin(np.pi * a / a[-1]) ** 2)
    elif kind == "rain":
        for i in range(1270):
            leaf = i % 4
            f = u(350, 860) if leaf else u(1300, 2470)
            a = tline(0.071)
            # Short broad slap on banana leaves, longer ringing ceramic roof tiles.
            x = grain(f, 0.071) * 1.8 + (0.33 if leaf else 1) * grain(f * 1.65, 0.071)
            x += band(len(a), 1700, 9280) * envelope(a, 0, 0.0004, 0, 0.006)
            add(out, u(0, n), x * u(0.18, 1.3))
    elif kind == "brook":
        for i in range(2550):
            a = tline(0.034)
            f = np.exp(u(np.log(460), np.log(4100)))
            bubble = np.sin(tau * f * a * (1 + a * u(1, 8))) * envelope(
                a, 0, 0.00035, 0, 0.0048
            )
            add(out, u(0, n), bubble * u(0.24, 1.7))
    else:
        for i in range(215):
            a = tline(0.077)
            p = u(-0.68, 0.68)
            x = band(len(a), u(270, 1900), 10300) * np.exp(-a * u(75, 480))
            add(out, u(0, n), (x + 0.62 * grain(u(190, 560), 0.077)) * u(0.26, 3.5), p)
    return out


def pluck(f, harmonic):
    # Karplus–Strong fractional delay loop. Two taps provide a fractional
    # period and the low-pass loss of the bridge. A comb models finger position.
    period = rate / f
    N = int(period)
    d = period - N
    loss = 0.995 if harmonic else 0.998
    den = np.zeros(N + 2)
    den[0] = 1
    den[N : N + 2] = -loss * np.array([1 - d, d])
    seed = band(N, 70, 3560)
    seed -= np.roll(seed, round(0.19 * N))
    if harmonic:
        seed = (seed + np.roll(seed, N // 2)) * 0.5
    x = signal.lfilter([1], den, np.pad(seed, (0, 5 * rate - N)))
    a = tline(5)
    body = bank(x, [103, 149, 210, 282, 612, 1209, 2516], 11)
    return envelope(a, 0, 0.002, 0.06, 0.92) * (0.54 * body + 0.7 * unit(x))


def metal(pitch, d, ratios, decay):
    a = tline(d)
    x = np.zeros_like(a)
    for i, r in enumerate(ratios):
        # Light beating of nearby circumferential modes.
        x += (
            (
                np.sin(tau * pitch * r * a)
                + 0.36 * np.sin(tau * (pitch * r + u(0.6, 2.7)) * a)
            )
            * envelope(a, 0, 0.001 + 0.0008 * i, 0, decay / (1 + 0.31 * i))
            / (1 + 0.55 * i)
        )
    return x


def foley(kind):
    out = field(dict(qin=7, flute=8, bell=6, gong=8, silver=3, china=2).get(kind, 2.4))
    if kind == "qin":
        add(out, 0.03, pluck(97.999, False), -0.11)
        add(out, 1.19, 0.65 * pluck(146.83, True), 0.15)
    elif kind in ["gong", "bell", "china", "silver"]:
        f, decay = dict(
            gong=(109.85, 1.42),
            bell=(518, 1.12),
            china=(935, 0.34),
            silver=(1390, 0.29),
        )[kind]
        for i in range(3 if kind == "silver" else 1):
            add(
                out,
                0.016 + i * 0.187,
                metal(
                    f * [1, 1.195, 1.332][i],
                    len(out) / rate,
                    [1, 1.49, 2.018, 2.711, 3.85, 5.17],
                    decay,
                ),
                i * 0.15,
            )
    elif kind == "jade":
        a = tline(0.47)
        add(
            out,
            0.018,
            grain(490, 0.14) + 0.5 * grain(2441, 0.14) + 0.33 * grain(4140, 0.14),
            0.04,
        )
        add(
            out,
            0.024,
            0.45
            * bank(rnd.standard_normal(len(a)), [407, 705, 1309], 8)
            * np.exp(-a * 55),
            0.05,
        )
        out = out[:rate]
    elif kind == "step":
        for i in range(2):
            a = tline(0.48)
            sole = bank(band(len(a), 42, 2700), [91, 147, 216, 607, 1570], 3)
            add(
                out,
                0.01 + i * 0.49,
                sole
                * (
                    envelope(a, 0, 0.004, 0, 0.04)
                    + 0.48 * envelope(a, 0.074, 0.008, 0.083, 0.068)
                )
                + 0.18 * band(len(a), 850, 4100) * envelope(a, 0.03, 0.02, 0.066, 0.07),
                (-1) ** i * 0.26,
            )
        out = out[: int(1.34 * rate)]
    elif kind == "door":
        a = tline(1.7)
        v = np.sin(np.pi * a / 1.7) ** 2
        friction = signal.sawtooth(
            tau
            * np.cumsum(69 + 38 * v + 17 * np.sin(a * 10) + band(len(a), 18, 55) * 3)
            / rate,
            0.91,
        )
        add(out, 0.145, bank(friction, [112, 317, 490, 899], 10) * v * 0.23, 0.31)
        for i in [0.017, 0.11, 1.435]:
            add(
                out,
                i,
                grain(97, 0.34) + grain(265, 0.34) + 0.32 * grain(1135, 0.34),
                -0.24,
            )
    elif kind == "paper":
        a = tline(1.05)
        add(
            out,
            0.01,
            band(len(a), 1270, 8100)
            * (
                envelope(a, 0.02, 0.065, 0.14, 0.09)
                + 0.55 * envelope(a, 0.24, 0.03, 0.28, 0.134)
            ),
            0.1,
        )
        out = out[: int(1.15 * rate)]
    elif kind == "oar":
        a = tline(2)
        add(
            out,
            0,
            (band(len(a), 140, 670) + 0.4 * band(len(a), 1150, 5300))
            * envelope(a, 0.01, 0.12, 0.25, 0.27),
            -0.1,
        )
        for i in range(172):
            at = min(1.69, rnd.exponential(0.42))
            f = u(390, 2350)
            add(
                out,
                0.057 + at,
                grain(f, 0.076, 3) * u(0.3, 2.4) * np.exp(-at),
                at * 0.68 - 0.32,
            )
    elif kind == "spark":
        for i in range(18):
            a = tline(0.12)
            add(
                out,
                u(0, 1.6),
                u(0.1, 1)
                * (
                    band(len(a), 220, 9100) * np.exp(-a * u(59, 245))
                    + 0.56 * grain(u(145, 810), 0.12)
                ),
            )
    elif kind == "bird":
        for i in range(4):
            a = tline(0.214)
            freq = 2260 + 610 * np.sin(18 * a) + u(-280, 180)
            add(
                out,
                0.07 + i * 0.274,
                np.sin(tau * np.cumsum(freq) / rate) * np.sin(a * np.pi / a[-1]) ** 2,
                0.33,
            )
    elif kind == "flute":
        for i, (at, f, d) in enumerate(
            [
                (0, 523.25, 1.9),
                (1.45, 587.33, 1.18),
                (2.25, 783.99, 2.18),
                (4.1, 659.25, 1.17),
                (5.15, 587.33, 2.78),
            ]
        ):
            a = tline(d)
            phase = (
                tau
                * np.cumsum(f * (1 - 0.017 * np.exp(-a * 16) + 0.0028 * np.sin(31 * a)))
                / rate
            )
            flute = (
                np.sin(phase)
                + 0.225 * np.sin(phase * 2)
                + 0.054 * np.sin(phase * 3)
                + 0.028 * band(len(a), 1080, 3900)
            )
            add(out, 0.02 + at, flute * np.sin(a * np.pi / d) ** 1.34, 0.29)
    else:
        raise ValueError(kind)
    return out


def save(name, x, loop):
    if loop:
        blend = 2 * rate
        a = np.linspace(0, np.pi / 2, blend, endpoint=False)[:, None]
        x[:blend] = x[-blend:] * np.cos(a) + x[:blend] * np.sin(a)
        x = x[:-blend]
    else:
        x[-4800:] *= np.linspace(1, 0, 4800)[:, None]
    x = 0.86 * np.tanh(x / np.std(x) * (0.13 if loop else 0.107))
    file = dest / (name + ".ogg")
    subprocess.run(
        [
            ff,
            "-loglevel",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(rate),
            "-ac",
            "2",
            "-i",
            "-",
            "-c:a",
            "libopus",
            "-b:a",
            "120k",
            "-vbr",
            "on",
            str(file),
        ],
        input=x.astype("<f4").tobytes(),
        check=True,
    )
    raw = subprocess.check_output(
        [ff, "-loglevel", "error", "-i", str(file), "-f", "f32le", "-"]
    )
    samples = np.frombuffer(raw, dtype="<f4").reshape(-1, 2)
    assert samples.shape == x.shape and np.isfinite(samples).all()
    seam = float(np.max(np.abs(samples[0] - samples[-1])))
    threshold = float(np.quantile(np.abs(np.diff(samples, axis=0)), 0.9999))
    if loop:
        assert seam < threshold, (name, seam, threshold)
    peak = float(abs(samples).max())
    assert 0.05 < peak < 1.15, (name, peak)
    report[name] = dict(
        loop=loop,
        seconds=len(x) / rate,
        peak=peak,
        rms=float(samples.std()),
        wrap=seam,
        p9999=threshold,
        bytes=file.stat().st_size,
        sha256=hashlib.sha256(file.read_bytes()).hexdigest(),
    )
    print(name, len(x) / rate, peak, seam, flush=True)


if __name__ == "__main__":
    for name in ["rain", "brook", "wind", "fire"]:
        save(name, wet(name), True)
    for name in [
        "step",
        "door",
        "qin",
        "bell",
        "gong",
        "jade",
        "flute",
        "bird",
        "china",
        "paper",
        "oar",
        "silver",
        "spark",
    ]:
        save(name, foley(name), False)
    size = sum(s["bytes"] for s in report.values())
    print(size)
    assert size < 4000000
    proof = root / "build/v5/M5"
    proof.mkdir(exist_ok=True, parents=True)
    (proof / "audio.json").write_text(json.dumps(report, indent=2))
