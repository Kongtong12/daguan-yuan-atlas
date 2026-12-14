"""Measure only. Estimate one global subpixel plate registration per shot, never deform faces."""

from pathlib import Path
import cv2 as cv
import json
import numpy as np

root = Path(__file__).resolve().parents[1]
cv.setNumThreads(3)
size = np.array([1672, 941])


def features(name):
    data = cv.imread(
        str(root / "originals/scenes" / (name + ".png")), cv.IMREAD_GRAYSCALE
    )
    if data.shape != tuple(size[::-1]):
        data = cv.resize(data, tuple(size))
    return cv.createCLAHE(clipLimit=4, tileGridSize=(24, 15)).apply(data)


def matches(a, b):
    p = cv.goodFeaturesToTrack(a, 6000, 0.005, 9)

    def flow(a, b, p):
        return cv.calcOpticalFlowPyrLK(a, b, p, None, winSize=(29, 29), maxLevel=2)

    q, s, _ = flow(a, b, p)
    r, t, _ = flow(b, a, q)
    valid = (s * t).ravel().astype(bool) & (
        np.linalg.norm(p - r, axis=-1).ravel() < 0.65
    )
    return p[valid, 0], (q - p)[valid, 0]


def solve(i):
    prefix = i + "_"
    p, f = matches(features(prefix + "day"), features(prefix + "night"))
    a = np.column_stack(((p + 0.5) / size, np.ones(len(p))))
    fit = np.zeros((3, 2))
    for _ in range(6):
        err = np.linalg.norm(a @ fit - f, axis=-1)
        mask = err < np.percentile(err, 75)
        fit = np.linalg.lstsq(a[mask], f[mask], rcond=None)[0]
    err = np.linalg.norm(a @ fit - f, axis=-1)
    median = float(np.median(err))
    print(i, len(p), "tracks, median / 90% px", median, np.percentile(err, 90))
    assert len(p) > 650 and median < 1
    uv = fit / size
    assert all(np.linalg.norm([x, y, 1] @ uv) < 0.012 for x in (0, 1) for y in (0, 1))
    return dict(offset=uv.T.round(8).tolist(), median=round(median, 3), tracks=len(p))


(root / "src/registration.json").write_text(
    json.dumps(
        {
            i: solve(i)
            for i in sorted(
                p.stem[:-4] for p in (root / "originals/scenes").glob("*_day.png")
            )
        },
        indent=2,
    )
    + "\n"
)
