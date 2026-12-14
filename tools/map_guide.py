"""Plan for the painter. Coordinates are illustrative, north is up."""

from pathlib import Path
from PIL import Image, ImageDraw
from random import Random
import math

rng = Random(1417)
root = Path(__file__).resolve().parents[1]
out = root / "build/guides"
out.mkdir(parents=True, exist_ok=True)
w, h = 1600, 900
im = Image.new("RGB", (w, h), "#52665e")
d = ImageDraw.Draw(im)
ink = "#1d322e"
bank = "#b4a786"
water = "#416f69"
pale = "#d8cfae"
gold = "#c5a56e"


def line(points, fill, width=3):
    d.line(points, fill, width=width, joint="curve")


def poly(p, c, stroke=None):
    d.polygon(p, c, stroke, width=2)


def ellipse(x, y, a, b, c):
    d.ellipse((x - a, y - b, x + a, y + b), c)


def rock(x, y, a, b, color="#57645a"):
    for k in range(8):
        u = x + rng.uniform(-a, a) * 0.74
        v = y + rng.uniform(-b * 0.3, b * 0.3)
        r = a * rng.uniform(0.12, 0.35)
        t = b * rng.uniform(0.55, 1.3)
        poly(
            [
                (u - r, v),
                (u - r * 0.65, v - t * 0.74),
                (u, v - t),
                (u + r * 0.54, v - t * 0.63),
                (u + r, v),
            ],
            color,
            ink,
        )
        line([(u - r, v), (u - r * 0.65, v - t * 0.74), (u, v - t)], bank, 2)


def tree(x, y, s=1):
    line([(x, y), (x - 3 * s, y - 28 * s)], ink, int(3 * s + 1))
    for i in range(5):
        u = x + rng.randint(-12, 12) * s
        v = y - rng.randint(12, 36) * s
        ellipse(
            u,
            v,
            12 * s,
            8 * s,
            rng.choice(["#253f36", "#385448", "#496451", "#213d36"]),
        )
        line(
            [(u - 9 * s, v - 3 * s), (u, v - 7 * s), (u + 7 * s, v - 6 * s)],
            "#859172",
            1,
        )


def wall(points, width=12):
    line(points, ink, width + 6)
    line(points, bank, width)
    line([(x, y - width // 2) for x, y in points], ink, 4)


def house(x, y, r, roof="#36413a", hall=0):
    b = r * 0.47
    d.rectangle(
        (x - r * 0.8, y - b * 0.57, x + r * 0.8, y),
        fill="#81684e",
        outline=ink,
        width=3,
    )
    for i in range(-3, 4):
        line([(x + i * r * 0.23, y - b * 0.55), (x + i * r * 0.23, y)], pale, 3)
    for j in range(hall + 1):
        t = y - b * 0.42 - b * j * 0.5
        a = r * (1 - 0.22 * j)
        poly(
            [
                (x - a, t - b * 0.23),
                (x - a * 0.8, t - b * 0.19),
                (x - a * 0.56, t - b * 0.66),
                (x + a * 0.56, t - b * 0.66),
                (x + a * 0.8, t - b * 0.19),
                (x + a, t - b * 0.23),
                (x + a * 0.81, t),
                (x - a * 0.81, t),
            ],
            roof,
            ink,
        )
        line(
            [
                (x - a, t - b * 0.23),
                (x - a * 0.8, t),
                (x + a * 0.8, t),
                (x + a, t - b * 0.23),
            ],
            gold,
            2,
        )
        line([(x - a * 0.64, t - b * 0.7), (x + a * 0.64, t - b * 0.7)], bank, 2)


def yard(x, y, a, b, t=0, c="#36413a"):
    p = [
        (x - a * 0.82, y - b * 0.34 - t),
        (x + a * 0.83, y - b * 0.34 + t),
        (x + a, y + b + t),
        (x - a, y + b - t),
    ]
    poly(p, "#8a9178")
    wall(p + p[:1], 9)
    house(x, y + 10, a * 0.7, c)
    house(x - a * 0.65, y + b * 0.6 - t, a * 0.25, c)
    house(x + a * 0.65, y + b * 0.65 + t, a * 0.26, c)
    for i in range(6):
        tree(x + rng.randint(-42, 42), y + b * 0.7, 0.65)
    house(x + 8, y + b + 8, a * 0.22, c)


def arch(x, y, s):
    for j in [-1, 0, 1]:
        u = x + 41 * j * s
        for i in [-1, 1]:
            line(
                [(u + 20 * s * i, y), (u + 20 * s * i, y - s * (56 - abs(j) * 15))],
                pale,
                4,
            )
        line(
            [
                (u - 24 * s, y - s * (46 - abs(j) * 15)),
                (u + 24 * s, y - s * (46 - abs(j) * 15)),
            ],
            pale,
            8,
        )
        line(
            [
                (u - 28 * s, y - s * (52 - abs(j) * 15)),
                (u + 28 * s, y - s * (52 - abs(j) * 15)),
            ],
            ink,
            4,
        )


# A diagonal landform, a long central void, two unevenly folded shores.
# The lower wall is intentionally discontinuous at wooded edges.
for x in range(-90, 1640, 58):
    crest = 130 + abs(x - 675) * 0.085 + 68 * math.sin(x * 0.009) + rng.randrange(0, 46)
    rock(x, crest, 122, 116, "#476467")
for i in range(690):
    x, y = rng.randrange(0, 1600), rng.randrange(44, 920)
    tree(x, y, rng.uniform(0.68, 2.2))
for x, y, a, b in [
    (92, 534, 219, 222),
    (610, 165, 134, 145),
    (1376, 414, 211, 223),
    (1205, 836, 116, 60),
]:
    rock(x, y, a, b)
# Inlet, pond and sinuous outlet.
lake = [
    (982, 195),
    (1055, 229),
    (967, 277),
    (945, 307),
    (1017, 350),
    (1107, 379),
    (1151, 425),
    (1109, 479),
    (1033, 470),
    (935, 521),
    (864, 518),
    (793, 554),
    (744, 574),
    (636, 605),
    (622, 643),
    (733, 671),
    (790, 661),
    (903, 695),
    (1062, 730),
    (1171, 742),
    (1320, 836),
    (1298, 881),
    (1141, 781),
    (1015, 763),
    (880, 722),
    (784, 702),
    (714, 705),
    (571, 664),
    (576, 577),
    (643, 518),
    (600, 481),
    (556, 404),
    (675, 383),
    (757, 353),
    (904, 327),
    (900, 287),
]
poly(lake, water, bank)
line([(589, 609), (491, 597), (416, 552), (285, 557)], water, 22)
for i in range(68):
    x, y = rng.randrange(674, 970), rng.randrange(380, 497)
    line([(x, y), (x + rng.randint(4, 31), y)], "#699790", 1)
# Walks and local bridges, each with its own bend.
for route in [
    [
        (598, 796),
        (512, 697),
        (594, 593),
        (353, 607),
        (207, 433),
        (439, 326),
        (379, 211),
        (630, 192),
        (783, 250),
    ],
    [
        (790, 259),
        (1069, 156),
        (1221, 245),
        (1362, 375),
        (1246, 503),
        (1132, 631),
        (920, 637),
        (865, 746),
        (606, 787),
    ],
    [(431, 344), (614, 431), (790, 458), (925, 382), (1040, 316)],
    [(1266, 526), (1077, 502), (868, 512)],
]:
    line(route, ink, 13)
    line(route, bank, 9)
yard(354, 571, 110, 67, -7, "#264c48")
for i in range(60):
    x, y = rng.randint(190, 260), rng.randint(551, 659)
    line([(x, y), (x + 5, y - 85)], "#167466", 3)
yard(220, 406, 90, 44, -12)
yard(453, 309, 87, 55, 6)
yard(344, 170, 113, 48, -11, "#bf9960")
for i in range(27):
    ellipse(rng.randrange(214, 298), rng.randrange(109, 211), 9, 6, "#f8e8c6")
# Northern ceremonial spine against ridges, not an enclosed square compound.
house(783, 195, 126, "#8b6840", 1)
for x in (614, 934):
    house(x, 211, 54)
for i in range(9):
    line([(736 - i * 2, 205 + i * 6), (830 + i * 2, 205 + i * 6)], pale, 4)
arch(783, 284, 0.85)
house(1081, 197, 63, "#cdb283")
house(1134, 200, 34, "#aa8965")
yard(1279, 254, 96, 61, 13, "#364e4c")
rock(1240, 338, 98, 51)
house(1367, 430, 84)
for i in range(17):
    ellipse(rng.randint(1266, 1335), rng.randint(363, 424), 5, 4, "#bf5242")
house(1158, 511, 77, "#31413f", 1)
line([(1120, 490), (1092, 500), (1076, 493)], bank, 10)
# Waterside opera stage, joined at two corners by a crooked trestle.
line([(482, 408), (710, 452), (810, 434), (895, 402), (987, 397)], bank, 12)
house(805, 449, 62, "#324245")
yard(1084, 613, 146, 70, 9, "#674039")
for i in range(35):
    ellipse(rng.randint(930, 1004), rng.randint(543, 649), 9, 7, "#d79592")
line([(482, 572), (549, 570), (608, 555), (653, 576), (708, 582)], pale, 21)
for x in (568, 608, 648):
    ellipse(x, 580, 13, 9, water)
house(608, 557, 48)
rock(607, 738, 102, 64)
wall([(325, 750), (502, 773), (611, 787), (856, 785), (1038, 801)], 17)
wall([(1150, 802), (1270, 781)], 13)
house(611, 805, 81, "#664731")
house(1100, 797, 37)
house(833, 862, 97, "#613534")
house(970, 873, 47)
arch(1107, 69, 0.58)
im.save(out / "redology_master_guide.png")
