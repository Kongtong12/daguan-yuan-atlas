"""Resume checked, ranged downloads for the offline video forge. No user content is sent."""

from concurrent.futures import ThreadPoolExecutor
import argparse, requests, time, hashlib, os, threading
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("path", type=Path)
parser.add_argument("--workers", type=int, default=5)
parser.add_argument("--endpoint", default="https://huggingface.co")
parser.add_argument(
    "--t5",
    action="store_true",
    help="Fetch just T5-XXL FP8 for a separate prompt encoding pass",
)
parser.add_argument(
    "--full", action="store_true", help="Also download original 32-bit T5 shards"
)
parser.add_argument("--model", default="Lightricks/LTX-Video-0.9.5")
parser.add_argument("--revision", default="e58e28c39631af4d1468ee57a853764e11c1d37e")
args = parser.parse_args()
if args.t5:
    args.model = "comfyanonymous/flux_text_encoders"
    args.revision = "6af2a98e3f615bdfa612fbd85da93d1ed5f69ef5"
root = args.path
source = f"{args.endpoint}/{args.model}"
metadata = requests.get(
    f"{args.endpoint}/api/models/{args.model}?blobs=true", timeout=30
).json()
assert metadata["sha"] == args.revision
stride = 32 << 20


def fetch(entry):
    name = entry["rfilename"]
    size = entry["size"]
    path = root / name
    url = f"{source}/resolve/{args.revision}/{name}"
    path.parent.mkdir(parents=True, exist_ok=True)

    def valid(p):
        if not p.is_file() or p.stat().st_size != size:
            return False
        if "lfs" not in entry:
            return (
                hashlib.sha1(f"blob {size}\0".encode() + p.read_bytes()).hexdigest()
                == entry["blobId"]
            )
        digest = hashlib.sha256()
        with p.open("rb") as fh:
            for data in iter(lambda: fh.read(1 << 21), b""):
                digest.update(data)
        return digest.hexdigest() == entry["lfs"]["sha256"]

    if valid(path):
        print("cached", name, flush=True)
        return
    part = path.with_suffix(path.suffix + ".part")
    chunks = (size + stride - 1) // stride
    fd = os.open(part, os.O_RDWR | os.O_CREAT, 0o600)
    os.ftruncate(fd, size)
    journal = path.with_suffix(path.suffix + ".ranges")
    done = set(journal.read_text().split()) if journal.exists() else set()

    def get(i):
        if str(i) in done:
            return
        start = i * stride
        end = min(size, start + stride) - 1
        for retry in range(8):
            try:
                with requests.get(
                    url,
                    stream=True,
                    timeout=100,
                    headers={"Range": f"bytes={start}-{end}"} if chunks > 1 else {},
                ) as r:
                    if r.status_code not in (200, 206) or (
                        chunks > 1
                        and r.headers.get("Content-Range")
                        != f"bytes {start}-{end}/{size}"
                    ):
                        raise ValueError(
                            (r.status_code, r.headers.get("Content-Range"))
                        )
                    pos = start
                    for data in r.iter_content(1 << 18):
                        if pos + len(data) > end + 1:
                            raise ValueError("oversize")
                        pos += os.pwrite(fd, data, pos)
                    if pos != end + 1:
                        raise ValueError("truncated")
                    with journal.open("a") as f:
                        f.write(f"{i}\n")
                    done.add(str(i))
                    if len(done) % 4 == 0 or len(done) == chunks:
                        print(time.strftime("%T"), name, len(done), chunks, flush=True)
                    return
            except Exception as e:
                print(
                    name,
                    i,
                    type(e).__name__,
                    e.args if isinstance(e, ValueError) else "",
                    flush=True,
                )
            time.sleep(3 + retry)
        raise ValueError(f"failed {name} {i}")

    try:
        with ThreadPoolExecutor(args.workers) as pool:
            list(pool.map(get, range(chunks)))
    finally:
        os.close(fd)
    if not valid(part):
        raise ValueError(f"checksum {path}")
    part.replace(path)
    print("verified", name, flush=True)


files = [
    e
    for e in metadata["siblings"]
    if e["rfilename"].startswith(
        (
            "transformer/",
            "vae/",
            "scheduler/",
            "tokenizer/",
            "text_encoder/",
            "model_index",
            "ltx-video-2b-v0.9.5.license",
        )
    )
]
if not args.full:
    files = [e for e in files if not e["rfilename"].startswith("text_encoder/model")]
if args.t5:
    files = [
        e
        for e in metadata["siblings"]
        if e["rfilename"] == "t5xxl_fp8_e4m3fn.safetensors"
    ]
assert files
for entry in sorted(
    files,
    key=lambda x: (
        x["size"] > 2**20,
        x["rfilename"].startswith("text_encoder/"),
        x["size"],
    ),
):
    fetch(entry)
