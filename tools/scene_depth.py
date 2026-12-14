"""Offline relative inverse depth fields. Never modify the photographic plates."""

import argparse
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image
from transformers import AutoImageProcessor, AutoModelForDepthEstimation

root = Path(__file__).resolve().parents[1]
names = sorted(
    p.stem
    for p in (root / "originals/scenes").glob("*_*.png")
    if p.stem.endswith(("_night", "_day"))
)
parser = argparse.ArgumentParser()
parser.add_argument(
    "weights", type=Path, help="Local Depth-Anything-V2-Small-hf directory"
)
parser.add_argument("--cuda", action="store_true")
parser.add_argument("--only", nargs="+", choices=names)
args = parser.parse_args()
device = "cuda" if args.cuda else "cpu"
torch.set_num_threads(5)
processor = AutoImageProcessor.from_pretrained(args.weights, local_files_only=True)
model = (
    AutoModelForDepthEstimation.from_pretrained(args.weights, local_files_only=True)
    .to(device)
    .eval()
)
assert (
    model.config.model_type == "depth_anything"
    and model.config.backbone_config.hidden_size == 384
)
directory = root / "public" / "depth"
directory.mkdir(parents=True, exist_ok=True)
record = directory / "sources.json"
sources = json.loads(record.read_text()) if record.exists() else {}
y, x = np.mgrid[0:288, 0:512]
d = np.minimum.reduce([x / 511, 1 - x / 511, y / 287, 1 - y / 287])
edge = np.clip(d / 0.06, 0, 1)
edge = edge * edge * (3 - 2 * edge)
for name in args.only or names:
    path = root / "originals" / "scenes" / (name + ".png")
    img = Image.open(path).convert("RGB")
    opts = {"size": {"height": 840, "width": 1498}} if name == "ink_day" else {}
    batch = processor(images=img, return_tensors="pt", **opts).to(device)
    with torch.inference_mode():
        z = model(**batch).predicted_depth[0].cpu().numpy()
    if name == "ink_day":
        # Subdivide the estimated relief with engraved detail. The third channel is a
        # water mask surveyed from the new carving.
        h = cv2.resize(z, (2560, 1440), interpolation=cv2.INTER_CUBIC)
        h = np.clip((h - np.percentile(h, 1)) / np.ptp(np.percentile(h, [1, 99])), 0, 1)
        rgb = cv2.resize(np.asarray(img), (2560, 1440)).astype(np.float32) / 255
        luma = cv2.cvtColor(rgb, cv2.COLOR_RGB2GRAY)
        # Only the water surface is animated. Leave steps and bridges sharp.
        water = np.zeros((1440, 2560), np.float32)
        for region in [
            [
                [1051, 198],
                [1081, 205],
                [1064, 254],
                [1101, 275],
                [1083, 292],
                [1042, 306],
                [975, 353],
                [931, 396],
                [899, 390],
                [857, 380],
                [825, 385],
                [791, 422],
                [787, 450],
                [701, 439],
                [667, 400],
                [697, 316],
                [773, 303],
                [906, 350],
                [977, 322],
                [1010, 283],
            ],
            [
                [610, 465],
                [735, 490],
                [913, 464],
                [916, 435],
                [981, 424],
                [1073, 370],
                [1116, 390],
                [1195, 420],
                [1174, 465],
                [1125, 489],
                [1041, 512],
                [918, 541],
                [824, 588],
                [728, 579],
                [713, 558],
                [690, 510],
                [623, 495],
            ],
            [
                [601, 629],
                [658, 627],
                [689, 681],
                [904, 733],
                [897, 749],
                [808, 742],
                [703, 705],
                [606, 676],
            ],
            [[960, 744], [1241, 801], [1209, 811], [1056, 787], [952, 761]],
            [[1173, 871], [1324, 902], [1369, 938], [1300, 931], [1190, 889]],
        ]:
            points = np.int32(np.asarray(region) * [2560 / 1672, 1440 / 941])
            cv2.fillPoly(water, [points], 1.0)
        water = cv2.GaussianBlur(water, (0, 0), 9)
        h = (
            cv2.GaussianBlur(h, (0, 0), 2.2) * 34
            + cv2.GaussianBlur(luma, (0, 0), 1.1) * 3.8
        )
        slope = np.stack([cv2.Sobel(h, -1, 1, 0), cv2.Sobel(h, -1, 0, 1)], axis=-1) / 8
        n = -slope / np.sqrt(1 + (slope**2).sum(-1, keepdims=True))
        atlas = np.dstack([0.5 + 0.5 * n, water])
        Image.fromarray(np.rint(atlas * 255).astype(np.uint8)).save(
            directory / "jade-normal.webp", lossless=True
        )
    z = cv2.resize(z, (512, 288), interpolation=cv2.INTER_CUBIC)
    near, far = np.quantile(z, [0.993, 0.007])
    assert near > far
    z = ((z - far) / (near - far)).clip(0, 1).astype(np.float32)
    z = cv2.bilateralFilter(z, 13, 0.10, 4)
    z = cv2.bilateralFilter(z, 9, 0.06, 3)
    data = np.rint(edge * z * 255).astype(np.uint8)
    # A single byte per sample, no chroma conversion, directly uploadable as R8.
    field = directory / (name + ".r8")
    field.write_bytes(data.tobytes())
    sources[name] = {
        "model": "Depth-Anything-V2-Small-hf",
        "source": hashlib.sha256(path.read_bytes()).hexdigest(),
        "depth": hashlib.sha256(field.read_bytes()).hexdigest(),
    }
    print(name, img.size, "depth range", int(data.min()), int(data.max()), flush=True)
record.write_text(json.dumps(sources, indent=2, sort_keys=True) + "\n")
