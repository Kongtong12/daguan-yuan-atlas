"""Build the local, static Song font subset for characters absent from the preserved Song font (SIL OFL)."""

from pathlib import Path
import re
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.fontBuilder import FontBuilder

root = Path(__file__).resolve().parents[1]
src = root / "src"
words = "".join(f.read_text() for f in src.iterdir() if f.suffix in (".js", ".css"))
words += (root / "index.html").read_text() + " 0123456789"
wanted = set(map(ord, words)).difference(
    TTFont(root / "public/song.woff2").getBestCmap()
)
metrics = {".notdef": (1000, 0)}
glyphs = {".notdef": TTGlyphPen(None).glyph()}
cmap = {}
for path in sorted(
    (root / "node_modules/@fontsource-variable/noto-serif-sc/files").glob(
        "*-wght-normal.woff2"
    )
):
    font = TTFont(path)
    mapping = font.getBestCmap()
    selected = wanted.intersection(mapping)
    if not selected:
        continue
    outlines = font.getGlyphSet(location={"wght": 440})
    for cp in sorted(selected):
        char = outlines[mapping[cp]]
        pen = DecomposingRecordingPen(outlines)
        char.draw(pen)
        dest = TTGlyphPen(None)
        pen.replay(dest)
        name = f"uni{cp:04X}"
        glyphs[name] = dest.glyph()
        metrics[name] = (round(char.width), round(char.lsb))
        cmap[cp] = name
    wanted.difference_update(mapping)
fb = FontBuilder(1000, isTTF=True)
fb.setupGlyphOrder(list(glyphs))
fb.setupCharacterMap(cmap)
fb.setupGlyf(glyphs)
fb.setupHorizontalMetrics(metrics)
fb.setupHorizontalHeader(ascent=1151, descent=-286)
fb.setupNameTable(
    {
        "familyName": "Garden Song",
        "styleName": "Regular",
        "licenseDescription": "Derived from Noto Serif SC. SIL Open Font License, Version 1.1.",
    }
)
fb.setupOS2(sTypoAscender=880, sTypoDescender=-120, usWinAscent=1151, usWinDescent=286)
fb.setupPost()
fb.font.flavor = "woff2"
fb.save(root / "public/song-extra.woff2")
print(len(cmap), "glyphs.", "".join(chr(c) for c in wanted if c > 127))
