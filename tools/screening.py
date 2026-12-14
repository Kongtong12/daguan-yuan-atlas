"""Decode every published frame, measure wrap differences and isolate projected light."""

import cv2 as cv
from pathlib import Path
import numpy as np
import json
from seamless import digest, measure, OVERLAP, SECONDS, FPS

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
PROOF = ROOT / "build/v5"
(PROOF / "M2").mkdir(exist_ok=True, parents=True)
cv.setNumThreads(2)


def screen(name, entry, movie):
    path = (DIST / "movies" if movie else DIST) / (name + ".webm")
    assert path.is_file() and digest(path) == entry["sha256"]
    assert entry["overlap_frames"] == OVERLAP and entry["overlap_seconds"] == SECONDS
    assert "xfade=transition=fade:duration=1.2:" in entry["filtergraph"]
    info = measure(path)
    for key in ["frames", "fps", "sha256", "pixels"]:
        assert info[key] == entry[key]
    assert info["fps"] == FPS and info["median_delta"] > 0
    if not movie:
        assert info["frames"] == 96 and info["pixels"] == [768, 1024]
    cap = cv.VideoCapture(str(path))
    mask = None
    if movie:
        mask = cv.imread(str(path.with_suffix(".webp")))
        weight = mask[:, :, 2].astype("float32") / 255
        mean = mask[:, :, 1].astype("float32")
        active = weight > 0
        assert active.any() and not active.all()
    diffs = []
    strip = []
    previous = None
    indices = {0, 1, 2, info["frames"] - 3, info["frames"] - 2, info["frames"] - 1}
    for i in range(info["frames"]):
        ok, bgr = cap.read()
        assert ok
        if i in indices:
            strip.append(
                cv.resize(
                    bgr,
                    (300, 169) if movie else (150, 200),
                    interpolation=cv.INTER_AREA,
                )
            )
        if movie:
            # Same luma residual and limits as the shader. Report over the region that
            # can actually change rather than diluting it with the dark part of a mask.
            luma = cv.resize(
                cv.cvtColor(bgr, cv.COLOR_BGR2GRAY),
                (640, 360),
                interpolation=cv.INTER_AREA,
            )
            light = (luma - mean).clip(-0.27 * 255, 0.27 * 255) * weight * 0.8
            assert np.all(light[~active] == 0)
            sample = light[active]
        else:
            sample = cv.resize(
                cv.cvtColor(bgr, cv.COLOR_BGR2GRAY),
                (240, 320),
                interpolation=cv.INTER_AREA,
            ).astype("float32")
        if previous is not None:
            diffs.append(float(np.mean(np.abs(sample - previous))))
        else:
            first = sample
        previous = sample
    assert not cap.read()[0]
    cap.release()
    cv.imwrite(
        str(PROOF / "M2" / (name + "-wrap.jpg")),
        np.hstack(strip[3:] + strip[:3]),
        [cv.IMWRITE_JPEG_QUALITY, 94],
    )
    wrap = float(np.mean(np.abs(first - previous)))
    median = float(np.median(diffs))
    p95 = float(np.percentile(diffs, 95))
    info.update(
        active_wrap=round(wrap, 5),
        active_median=round(median, 5),
        active_p95=round(p95, 5),
        domain="masked_light" if movie else "portrait_luma",
    )
    print(
        name,
        "RGB",
        info["seam_delta"],
        "light",
        round(wrap, 4),
        round(p95, 4),
        flush=True,
    )
    # One code value allows for VP9 keyframe rounding in very still scenes.
    assert info["seam_delta"] < info["p95_delta"] + 1 and info["seam_delta"] < 2
    assert 0 < median and wrap < p95 + 1
    return info


def run():
    films = json.loads((DIST / "movies/credits.json").read_text())
    portraits = json.loads((PROOF / "portraits.json").read_text())
    assert len(films) == 26 and len(portraits) == 13
    assert {f.stem for f in DIST.rglob("*.webm")} == set(films) | set(portraits)
    assert not any("walk" in p.name for p in ROOT.rglob("*.webm"))
    data = {
        key: screen(key, item, key in films)
        for key, item in (films | portraits).items()
    }
    (PROOF / "M2/motion-report.json").write_text(json.dumps(data, indent=2))


def check_cast():
    """Compare the released still, study, and motion assets to the selected originals."""
    import sys

    global DIST
    DIST = ROOT / "public"
    portraits = json.loads((PROOF / "portraits.json").read_text())
    cast = json.loads((PROOF / "portraits_13_audit.json").read_text())
    assert len(cast) == len(portraits) == 13
    report = {}
    for item in cast:
        name = item["key"]
        movie = portraits[name]
        info = screen(name, movie, False)
        assert info["duration"] == 4 and info["pixels"] == [768, 1024]
        master = ROOT / "originals" / (name + ".png")
        assert digest(master) == item["sha256"]
        web = DIST / (name + ".webp")
        a = cv.imread(str(master))
        b = cv.imread(str(web))
        assert a.shape == b.shape == (2048, 1536, 3)
        info["poster_psnr"] = round(cv.PSNR(a, b), 3)
        assert info["poster_psnr"] > 31
        video = cv.VideoCapture(str(DIST / (name + ".webm")))
        ok, frame = video.read()
        assert ok
        info["first_frame_psnr"] = round(
            cv.PSNR(cv.resize(b, (768, 1024), interpolation=cv.INTER_AREA), frame), 3
        )
        video.release()
        assert info["first_frame_psnr"] > 31
        report[name] = info
    for key in ("xiao", "yi", "heng"):
        original = cv.imread(str(ROOT / "originals/studies" / (key + ".png")))
        study = cv.imread(str(DIST / (key + "-study.webp")))
        assert cv.PSNR(original, study) > 31
    (PROOF / "cast-motion.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    import sys

    if "--cast" in sys.argv:
        check_cast()
    else:
        run()
