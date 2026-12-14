"""Keep the original brush subset intact. Derive the three plaque inscriptions from Ma Shan Zheng."""

from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.pens.recordingPen import DecomposingRecordingPen
from fontTools.fontBuilder import FontBuilder

root = Path(__file__).resolve().parents[1]
letters = set(map(ord, "有凤来仪省亲别墅顾恩思义"))
cmap = {}
glyphs = {".notdef": TTGlyphPen(None).glyph()}
for f in sorted(
    (root / "node_modules/@fontsource/ma-shan-zheng/files").glob("*-normal.woff2")
):
    font = TTFont(f)
    codes = font.getBestCmap()
    needed = letters.intersection(codes) - set(cmap)
    if not needed:
        continue
    em = font["head"].unitsPerEm
    if not cmap:
        builder = FontBuilder(em, isTTF=True)
        metrics = {".notdef": (em, 0)}
    outlines = font.getGlyphSet()
    for cp in sorted(needed):
        dest = TTGlyphPen(None)
        pen = DecomposingRecordingPen(outlines)
        outlines[codes[cp]].draw(pen)
        pen.replay(dest)
        key = f"uni{cp:04X}"
        glyphs[key] = dest.glyph()
        cmap[cp] = key
        metrics[key] = font["hmtx"].metrics[codes[cp]]
assert letters == set(cmap)
builder.setupGlyphOrder(list(glyphs))
builder.setupCharacterMap(cmap)
builder.setupGlyf(glyphs)
builder.setupHorizontalMetrics(metrics)
builder.setupHorizontalHeader(ascent=round(em * 0.88), descent=-round(em * 0.12))
builder.setupNameTable(
    {
        "familyName": "Garden Inscriptions",
        "styleName": "Regular",
        "licenseDescription": "Ma Shan Zheng subset, SIL Open Font License 1.1.",
    }
)
builder.setupOS2()
builder.setupPost()
builder.font.flavor = "woff2"
dest = root / "public/plaques.woff2"
builder.save(dest)
assert letters == set(TTFont(dest).getBestCmap())
print("Ma Shan Zheng", len(cmap))
