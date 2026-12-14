"""Master a continuous cycle from uncompressed footage. Requires FFmpeg with xfade."""

import hashlib, json, os, subprocess, shutil, logging
from pathlib import Path
import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "build/forge"
OUT = ROOT / "public/movies"
FPS = 24
SECONDS = 1.2
OVERLAP = round(SECONDS * FPS)
cv2.setNumThreads(2)


def digest(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def ffmpeg():
    if os.getenv("FFMPEG"):
        return os.environ["FFMPEG"]
    try:
        import imageio_ffmpeg

        return imageio_ffmpeg.get_ffmpeg_exe()
    except ImportError:
        return shutil.which("ffmpeg") or "ffmpeg"


def measure(path):
    cap = cv2.VideoCapture(str(path))
    assert cap.isOpened() and abs(cap.get(cv2.CAP_PROP_FPS) - FPS) < 0.01
    frames = []
    while True:
        ok, img = cap.read()
        if not ok:
            break
        size = list(img.shape[1::-1])
        frames.append(cv2.resize(img, (320, 180), interpolation=cv2.INTER_AREA))
    cap.release()
    data = np.array(frames)
    errors = np.abs(np.diff(data.astype("int16"), axis=0)).mean(axis=(1, 2, 3))
    seam = float(cv2.absdiff(frames[-1], frames[0]).mean())
    return dict(
        frames=len(data),
        pixels=size,
        fps=FPS,
        duration=len(data) / FPS,
        codec="vp9",
        method="xfade",
        overlap_seconds=SECONDS,
        overlap_frames=OVERLAP,
        sha256=digest(path),
        median_delta=round(float(np.median(errors)), 4),
        p95_delta=round(float(np.percentile(errors, 95)), 4),
        largest_delta=round(float(errors.max()), 4),
        seam_delta=round(seam, 4),
    )


def encode(frames, dest, portrait=False):
    # Cycle starts at frame 29. Its last 29 frames blend the tail with 0..28.
    # Across the browser wrap the source advances by exactly one frame.
    n, h, w, _ = frames.shape
    k = OVERLAP
    assert n > 2 * k
    start = (n - 2 * k) / FPS
    filtergraph = (
        f"[0:v]format=yuv444p,split[tail][first];"
        f"[tail]trim=start_frame={k},setpts=PTS-STARTPTS,fps=24[body];"
        f"[first]trim=end_frame={k},setpts=PTS-STARTPTS,fps=24[lead];"
        f"[body][lead]xfade=transition=fade:duration={SECONDS}:offset={start:.8f},"
    )
    if not portrait:
        filtergraph += "scale=1280:720:flags=lanczos,unsharp=5:5:0.46:3:3:0,"
    filtergraph += "setsar=1,format=yuv420p[out]"
    tmp = dest.with_suffix(".part.webm")
    cmd = [
        ffmpeg(),
        "-loglevel",
        "error",
        "-y",
        "-f",
        "rawvideo",
        "-pixel_format",
        "rgb24",
        "-video_size",
        f"{w}x{h}",
        "-framerate",
        "24",
        "-i",
        "pipe:0",
        "-filter_complex_threads",
        "2",
        "-filter_complex",
        filtergraph,
        "-map",
        "[out]",
        "-frames:v",
        str(n - k),
        "-an",
        "-c:v",
        "libvpx-vp9",
        "-g",
        "240",
        "-threads",
        "4",
        "-row-mt",
        "1",
        "-crf",
        "19" if portrait else "21",
        "-b:v",
        "0",
        "-deadline",
        "good",
        "-cpu-used",
        "4",
        str(tmp),
    ]
    with subprocess.Popen(cmd, stdin=subprocess.PIPE) as proc:
        for frame in frames:
            proc.stdin.write(memoryview(np.ascontiguousarray(frame)))
        proc.stdin.close()
        if proc.wait():
            raise RuntimeError(dest)
    info = measure(tmp)
    assert info["frames"] == n - k and info["median_delta"] > 0, info
    info["filtergraph"] = filtergraph
    tmp.replace(dest)
    return info


def grade(frames, reference):
    """Match black point and gain once per shot (no frame-wise flicker)."""
    avg = lambda x: x.reshape(-1, 3).astype(np.float32)
    ref, first = avg(np.asarray(reference)), avg(frames[0])
    gain = np.clip(ref.std(0) / np.maximum(1, first.std(0)), 0.86, 1.2)
    lut = (
        np.clip((np.arange(256)[:, None] - first.mean(0)) * gain + ref.mean(0), 0, 255)
        .round()
        .astype(np.uint8)
    )
    return np.stack([cv2.LUT(frame, lut[None, :, :]) for frame in frames])


def save_json(path, data):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
    tmp.replace(path)


def master(frames, shot, reference, record):
    if "lead" in record:
        frames = frames[: record["lead"]]
    if len(frames) < 96:
        frames = np.concatenate([frames, frames[-2:0:-1]])
    frames = grade(frames, reference)
    entry = {**record, **encode(frames, OUT / (shot.name + ".webm"))}
    manifest = OUT / "credits.json"
    index = json.loads(manifest.read_text()) if manifest.exists() else {}
    index[shot.name] = entry
    save_json(manifest, dict(sorted(index.items())))
    logging.info("%s complete %s", shot.name, json.dumps(entry))
    print(
        shot.name, entry["frames"], entry["seam_delta"], entry["p95_delta"], flush=True
    )


if __name__ == "__main__":
    import sys
    from shots import scenes

    logging.basicConfig(level=logging.INFO, filename=ROOT / "build/video-forge.log")
    if sys.argv[1:] == ["portraits"]:
        (ROOT / "build/v5").mkdir(parents=True, exist_ok=True)
        report = {}
        for i in range(13):
            n = ["daiyu_book", "baoyu_book", "baochai_book"][i] if i < 3 else str(i)
            rgb = ROOT / "build/depth" / (n + ".film")
            w, h = map(int, rgb.with_suffix(".size").read_text().split())
            frames = np.memmap(rgb, mode="r", dtype="uint8", shape=(125, h, w, 3))
            report[n] = encode(frames, ROOT / "public" / (n + ".webm"), True)
            print(n, report[n]["seam_delta"], flush=True)
        (ROOT / "build/v5/portraits.json").write_text(json.dumps(report, indent=2))
    else:
        for name in sys.argv[1:] or scenes:
            r = json.loads((CACHE / (name + ".take.json")).read_text())
            raw = np.load(CACHE / (name + ".npy"), mmap_mode="r")
            assert hashlib.sha256(raw).hexdigest() == r["diffusion_sha256"]
            s = scenes[name]
            ref = ROOT / "originals/scenes" / (s.first + ".png")
            assert digest(ref) == r["inputs"][s.first]
            master(raw, s, Image.open(ref).convert("RGB"), r)
