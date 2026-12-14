"""Verify both local releases against the selected films and browser reports."""

import hashlib
import json
import zipfile
from pathlib import Path

base = Path(__file__).resolve().parents[1]
proof = base / "build"
files = json.loads((proof / "site-files.json").read_text())
assert "index.html" in files and "ferry.js" in files
assert len([f for f in files if f.startswith("scenes/")]) == 97
assert {f for f in files if f.startswith("atlas/")} == {
    f"atlas/{season}/{width}/{x}-{y}.webp"
    for season in ("day", "night")
    for width in (4096, 8192, 16384)
    for x in range(width // 512)
    for y in range((width * 9 // 16 + 511) // 512)
}
assert len([f for f in files if f.endswith(".webm")]) == 39
assert len([f for f in files if f.endswith(".ogg")]) == 17
assert not any("walk" in f for f in files)
assert not any("walk" in f.name for f in base.rglob("*.webm"))
site = {f: base / "dist" / f for f in files}
ink = proof / "v5"
review = ink / "M5"


def read(path):
    return json.loads(path.read_text())


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


atlas = proof / "atlas"
seams = read(atlas / "seams.json")
assert len(seams) == 6 and sum(r["count"] for r in seams) == 2864
assert all(r["maximum"] < 12 and r["mean"] < 5 for r in seams)
captures = read(atlas / "browser.json")
assert {(r["width"], r["id"]) for r in captures} == {
    (width, site_id) for width in (1920, 1366, 390) for site_id in (16, 6)
}
for capture in captures:
    ready, requested = map(int, capture["tiles"].split("/"))
    assert ready == requested > 0 and capture["level"] == "16384"
    assert capture["backend"] == ("static" if capture["width"] == 1366 else "webgl2")


credits = read(site["movies/credits.json"])
portraits = read(ink / "portraits.json")
motion = read(ink / "M2/motion-report.json")
assert len(credits) == 26 and len(portraits) == 13
assert set(motion) == set(credits) | set(portraits)
for name, meta in motion.items():
    film = site[("movies/" if name in credits else "") + name + ".webm"]
    assert digest(film) == meta["sha256"] == (credits | portraits)[name]["sha256"]
    assert meta["method"] == "xfade" and meta["overlap_seconds"] == 1.2
    assert meta["active_wrap"] < meta["active_p95"] + 1 and meta["seam_delta"] < 2
    assert (ink / "M2" / (name + "-wrap.jpg")).is_file()
sharp = read(review / "sharpness.json")
assert not sharp["errors"] and len(sharp["report"]) == 6
regions = [zone for pic in sharp["report"].values() for zone in pic.values()]
assert len(regions) == 32 and all(
    zone["max"] == 0 and zone["edgeRatio"] == 1 for zone in regions
)
for name in sharp["report"]:
    assert (review / ("native-" + name + ".png")).is_file()
for name in ["M1/routes", "M3/rooms", "M3/portraits", "M3/studies", "M4/pans"]:
    assert (ink / (name + ".jpg")).is_file()
for p in (base / "originals/prompts").glob("*.json"):
    for ref in read(p).get("refs", []):
        assert (base / ref).is_file(), ref

for name in [
    "portraits_13_audit.jpg",
    "rooms_v5_audit.jpg",
    "studies.jpg",
    "tablets.jpg",
]:
    assert (ink / name).is_file()
assert len(read(ink / "cast-motion.json")) == 13
for viewport in [1920, 1366, 390]:
    result = read(ink / "M1/survey.json")
    assert not result["errors"]
    cases = [r for r in result["results"] if r["width"] == viewport]
    assert len({a["id"] for r in cases for a in r["tags"]}) == 16
    assert min(r["distance"] for r in cases) >= 24
movement = read(ink / "M1/motion.json")
assert movement["stepPixels"] == 4 and movement["movesPerScene"] == 320
assert movement["returnToView"] and len(movement["records"]) == 3
for sample in movement["records"]:
    assert sample["checks"] > 300 and not sample["jumps"] and sample["restored"]
    assert sample["maximum"] < 0.2 and sample["drift"] < 0.2
rain = read(ink / "rain/proof.json")
assert {x["width"] for x in rain} == {390, 1440, 320, 844}
assert len([name for name in site if name.startswith("rain/")]) == 8
for capture in rain:
    assert len(capture["visited"]) == 21
    assert capture["visited"][4:7] == ["arrival", "shelter", "look"]
    assert capture["visited"][-4:] == ["parrot", "day", "desk", "after"]
for picture in ["daiyu", "eight"]:
    assert (ink / f"rain/{picture}.jpg").is_file()
for task in ["walk", "objects"]:
    data = read(ink / ("M3/" + task + ".json"))
    assert {x["width"] for x in data} == {1920, 390}
    for x in data:
        if task == "walk":
            assert len(set(x["trace"])) == 14 and "" not in x["trace"]
            assert x["interrupted"] == ["click", "wheel", "Escape"]
        else:
            assert (
                len(x["checks"]) == 19 and len({c["room"] for c in x["checks"]}) == 14
            )
cinema = read(ink / "M3/cinema.json")
assert not cinema["errors"] and [len(route) for route in cinema["results"]] == [
    15,
    15,
    23,
]
sound = read(review / "audio.json")
decode = read(review / "decode.json")
assert set(sound) == set(decode["decoded"]) and not decode["errors"]
assert decode["headings"][0] < 0 < decode["headings"][1]
assert sum(a["bytes"] for a in sound.values()) == decode["total"] < 4000000
for name, item in sound.items():
    assert item["sha256"] == digest(site["audio/" + name + ".ogg"])
panos = read(base / "public/panoramas/sources.json")
assert len(panos) == 16
for name, item in panos.items():
    assert item["output"] == digest(site["scenes/" + name + ".webp"])
    assert item["inliers"] > 3000 and item["median"] < 3
    if "registration" in item:
        assert item["registration"]["median"] < 1
for mode, size in (("desktop", (1920, 1080)), ("mobile", (390, 844))):
    data = json.loads((review / f"{mode}.json").read_text())
    assert (data["viewport"]["width"], data["viewport"]["height"]) == size
    assert not data["errors"] and data["black"] == 0
    assert len(set(data["seen"])) == 14
    assert set(data["clips"]) == set(credits)
    for k in ("xiao", "yi", "heng"):
        for t in ("day", "night"):
            for i in (1, 2, 3):
                assert any(
                    c["scene"] == f"{k}_{i}_{t}"
                    and c["to"] == f"{k}_{i+1}_{t}"
                    and c["push"][-1] == 1.065
                    for c in data["cuts"]
                )
            assert all(
                f"{k}_2_{t}-{side}" in data["images"] for side in ("left", "right")
            )
    for name in panos:
        assert all(name + end in data["images"] for end in ("", "-left", "-right"))
    for k in ("ziling", "nuanxiang", "daoxiang", "luxue", "ouxiang", "taixu", "ink"):
        assert all(f"{k}_{t}" in data["images"] for t in ("day", "night"))
    for name, clip in data["clips"].items():
        assert clip["end"] > clip["start"] and clip["delta"] > 0
        assert data["uploaded"][name] >= 2
    for image in data["images"]:
        assert (review / f"{mode}-{image}.jpg").is_file()


def pack(title, entries):
    path = proof / f"大观园-{title}.zip"
    tmp = path.with_suffix(".zip.part")
    with zipfile.ZipFile(tmp, "w", zipfile.ZIP_DEFLATED) as archive:
        for name, source in sorted(entries.items()):
            assert "_walk_" not in name
            assert source.is_file() and not source.is_symlink()
            compressed = source.suffix in {
                ".webp",
                ".webm",
                ".woff2",
                ".jpg",
                ".png",
                ".ogg",
            }
            codec = zipfile.ZIP_STORED if compressed else zipfile.ZIP_DEFLATED
            archive.write(source, arcname=name, compress_type=codec)
    with zipfile.ZipFile(tmp) as archive:
        assert set(archive.namelist()) == set(entries)
        for name, source in entries.items():
            assert archive.read(name) == source.read_bytes()
    tmp.replace(path)
    print("Verified", path.name, len(entries), "files", path.stat().st_size, "bytes")


pack("独立站", site)
modules = ["src", "tools", "tests", "originals", "public"]
roots = [
    "package.json",
    "package-lock.json",
    "README.md",
    "PROMPTS.md",
    ".gitignore",
    "index.html",
]
project = {f: base / f for f in roots}
for folder in modules:
    for path in (base / folder).rglob("*"):
        if path.is_file() and "__pycache__" not in path.parts:
            project[path.relative_to(base).as_posix()] = path
project.update({"dist/" + f: path for f, path in site.items()})
for width in (1920, 1366, 390):
    for shot in ("map", "detail-16", "detail-6", "moon", "walk-1", "walk-2", "walk-4", "walk-5"):
        name = f"{shot}-{width}.jpg"
        project["build/atlas/" + name] = atlas / name
for name in (
    "day-overview.jpg", "night-overview.jpg", "seams.json", "browser.json",
    "大观园·春昼-16K.jpg", "大观园·灯夜-16K.jpg",
    "东池至山庵·春昼.jpg", "东池至山庵·灯夜.jpg",
):
    project["build/atlas/" + name] = atlas / name
for folder in ("M1", "M2", "M3", "M4", "M5", "media", "inscriptions", "rain"):
    for item in (ink / folder).rglob("*"):
        if item.suffix in {".jpg", ".json", ".png"} and "failure" not in item.name:
            project[item.relative_to(base).as_posix()] = item
for name in [
    "大观园-画稿对照.html",
    "潇湘馆·秋雨送灯.html",
    "site-files.json",
    "scenes.json",
    "anchors.jpg",
    "guides/redology_master_guide.png",
    "garden-study/大观园舆图考据与重绘提案.pdf",
    "Ink/baseline.sha256",
    "v5/portraits.json",
    "v5/portraits_13_audit.jpg",
    "v5/portraits_13_audit.json",
    "v5/rooms_v5_audit.jpg",
    "v5/cast-motion.json",
    "v5/studies.jpg",
    "v5/tablets.jpg",
    "v5/overviewp.jpg",
    "v5/macro.jpg",
]:
    project["build/" + name] = proof / name
pack("完整项目", {"daguan-yuan/" + f: p for f, p in project.items()})
