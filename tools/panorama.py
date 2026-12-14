"""Align the outpaint to the unmodified photographic plate and join its two wings."""

import json, hashlib
from pathlib import Path
import numpy as np
import cv2 as cv
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/panoramas"
PROOF = ROOT / "build/v5/M4"
W, H = 3456, 1440
M = 448
cv.setNumThreads(3)


def sha(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def grey(a):
    return cv.createCLAHE(clipLimit=4, tileGridSize=(25, 16)).apply(
        cv.cvtColor(a, cv.COLOR_BGR2GRAY)
    )


def tracks(a, b):
    # Bidirectional feature tracks reject the nonmatching content in the extensions.
    p = cv.goodFeaturesToTrack(a, 9500, 0.008, 9)
    flow = lambda a, b, p: cv.calcOpticalFlowPyrLK(
        a, b, p, None, winSize=(25, 25), maxLevel=3
    )
    q, s, _ = flow(a, b, p)
    r, t, _ = flow(b, a, q)
    valid = (s * t).ravel().astype(bool) & (
        np.linalg.norm(p - r, axis=-1).ravel() < 0.85
    )
    p, q = p[valid, 0], q[valid, 0]
    return p, q


def fit(a, b):
    p, q = tracks(a, b)
    a, ok = cv.estimateAffinePartial2D(p, q, ransacReprojThreshold=2.5, refineIters=15)
    err = np.linalg.norm(np.c_[p, np.ones(len(p))] @ a.T - q, axis=1)
    return a, dict(
        tracks=len(p),
        inliers=int(ok.sum()),
        median=round(float(np.median(err)), 2),
        matrix=a.round(6).tolist(),
    )


def refine(base, wing):
    # Model small variations of scale on opposing sides independently.
    # Use the median residual track per cell, extending smoothly into each
    # wing. Only resample the outpaint. Re-track the result at full resolution.
    p, q = tracks(grey(base), grey(wing[:, M:-M]))
    h, w = base.shape[:2]
    stride = 80
    grid = np.zeros((h // stride, w // stride, 2), dtype=np.float32)
    for y, x in np.ndindex(grid.shape[:2]):
        offset = np.abs(p / stride - [x + 0.5, y + 0.5])
        good = np.max(offset, axis=1) < 0.81
        if good.sum() < 5:
            good = np.max(offset, axis=1) < 1.7
        if good.sum() >= 3:
            grid[y, x] = np.median((q - p)[good], axis=0)
    grid = cv.GaussianBlur(grid, (3, 3), 0.52)
    warp = cv.resize(grid, (w, h), interpolation=cv.INTER_CUBIC)
    warp = cv.copyMakeBorder(warp, 0, 0, M, M, cv.BORDER_REPLICATE)
    warp[:, :, 0] += np.arange(W)
    warp[:, :, 1] += np.arange(H)[:, None]
    return cv.remap(wing, warp, None, cv.INTER_CUBIC, borderMode=cv.BORDER_REFLECT_101)


def gaussian(a):
    g = [a.astype("float32")]
    for _ in range(5):
        g.append(cv.pyrDown(g[-1]))
    return g


def up(a, b):
    return cv.pyrUp(a, dstsize=(b.shape[1], b.shape[0]))


def laplace(a):
    g = gaussian(a)
    return [x - up(y, x) for x, y in zip(g, g[1:])] + [g[-1]]


def blend(core, wing):
    # An interior overlap at each boundary. At coarser scales the low spatial
    # frequencies blend farther, while each high frequency edge is drawn once.
    edge = np.minimum(np.arange(W), np.arange(W)[::-1]) - M
    w = np.tile(np.clip((edge - 5) / 31, 0.0, 1.0), (H, 1)).astype("float32")
    w = w * w * (3 - 2 * w)
    padded = cv.copyMakeBorder(core, 0, 0, M, M, cv.BORDER_REFLECT_101)
    out = None
    for a, b, m in reversed(list(zip(laplace(padded), laplace(wing), gaussian(w)))):
        band = b + (a - b) * m[:, :, None]
        out = band if out is None else up(out, band) + band
    # Clamp the far support of the coarsest Gaussian to preserve the original centre.
    t = np.clip((edge - 62) / 80, 0.0, 1.0).astype("float32")[None, :, None]
    out += t * t * (3 - 2 * t) * (padded - out)
    out = np.rint(out).clip(0, 255).astype("uint8")
    assert np.array_equal(out[:, M + 144 : -M - 144], core[:, 144:-144])
    return out


def make(name):
    ref = ROOT / "originals/scenes" / (name + ".png")
    wide = ROOT / "originals/expansions" / (name + "-wide.png")
    base = cv.resize(
        cv.imread(str(ref)), (W - 2 * M, H), interpolation=cv.INTER_LANCZOS4
    )
    raw = cv.resize(cv.imread(str(wide)), (W, H), interpolation=cv.INTER_LANCZOS4)
    a, info = fit(grey(base), grey(raw[:, M:-M]))
    print(name, info, flush=True)
    assert info["tracks"] > 3000 and info["median"] < 28
    a[:, 2] += np.array([M, 0]) - a[:, :2] @ [M, 0]
    wing = cv.warpAffine(
        raw,
        a,
        (W, H),
        flags=cv.INTER_CUBIC | cv.WARP_INVERSE_MAP,
        borderMode=cv.BORDER_REFLECT_101,
    )
    if info["median"] > 1.9 or info["inliers"] <= 3000:
        raw_info = info
        for iteration in range(2):
            wing = refine(base, wing)
            _, info = fit(grey(base), grey(wing[:, M:-M]))
            print(name, "refined", info, flush=True)
            if info["inliers"] > 3000 and info["median"] < 2.3:
                break
        info["initial"] = raw_info
    assert info["inliers"] > 3000 and info["median"] < 3
    merged = blend(base, wing)
    dest = OUT / (name + ".webp")
    Image.fromarray(cv.cvtColor(merged, cv.COLOR_BGR2RGB)).save(
        dest, quality=96, method=5
    )
    preview = cv.resize(merged, (1440, 600), interpolation=cv.INTER_AREA)
    cv.imwrite(str(PROOF / (name + ".jpg")), preview, [cv.IMWRITE_JPEG_QUALITY, 95])
    seams = np.hstack([merged[:, x - 190 : x + 190] for x in (M, W - M)])
    cv.imwrite(str(PROOF / (name + "-joins.jpg")), seams, [cv.IMWRITE_JPEG_QUALITY, 95])
    info.update(
        source=sha(ref),
        expansion=sha(wide),
        output=sha(dest),
        unmodified_core_width=2560 - 288,
    )
    return info, grey(preview)


def run():
    OUT.mkdir(exist_ok=True, parents=True)
    PROOF.mkdir(exist_ok=True, parents=True)
    report = {}
    for k in (
        "xiao_2",
        "yi_2",
        "heng_2",
        "qinfang",
        "daguan",
        "qiushuang",
        "ouxiang",
        "daoxiang",
    ):
        d, n = k + "_day", k + "_night"
        report[d], day = make(d)
        report[n], night = make(n)
        _, alignment = fit(day, night)
        report[n]["registration"] = alignment
        print(k, alignment)
    (OUT / "sources.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    run()
