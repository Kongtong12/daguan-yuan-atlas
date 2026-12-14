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


for x in range(130, 1490, 60):
    rock(x, 200, 130, 135 - abs(x - 815) * 0.082, "#42524a")
for i in range(310):
    x, y = rng.randint(145, 1480), rng.randint(172, 760)
    tree(x, y, rng.uniform(0.6, 2))
wall(
    [
        (148, 767),
        (179, 577),
        (152, 513),
        (204, 313),
        (300, 207),
        (595, 162),
        (789, 119),
        (1080, 160),
        (1390, 216),
        (1462, 374),
        (1396, 480),
        (1458, 641),
        (1405, 765),
    ],
    15,
)
arch(1220, 85, 1.17)
river = [
    (1023, 172),
    (1004, 218),
    (1025, 264),
    (982, 330),
    (948, 404),
    (823, 466),
    (699, 546),
    (632, 608),
    (639, 640),
    (782, 663),
    (930, 606),
    (1035, 638),
    (1043, 768),
    (1105, 891),
]
line(river, bank, 48)
line(river, water, 39)
lake = [
    (741, 325),
    (830, 364),
    (969, 325),
    (1051, 371),
    (1119, 380),
    (1071, 450),
    (1130, 489),
    (1023, 533),
    (1050, 569),
    (910, 610),
    (800, 578),
    (708, 620),
    (592, 580),
    (480, 530),
    (513, 422),
    (652, 399),
    (690, 340),
]
poly(lake, water, bank)
for i in range(180):
    x, y = rng.randint(510, 1100), rng.randint(355, 613)
    if im.getpixel((x, y)) == (65, 111, 105):
        line([(x, y), (x + 12, y - 1)], bank, 1)
poly(
    [
        (566, 390),
        (673, 422),
        (703, 442),
        (867, 453),
        (889, 491),
        (834, 511),
        (747, 463),
        (617, 442),
    ],
    "#798065",
    ink,
)
line([(855, 486), (913, 516), (959, 484), (1013, 511), (1107, 465)], pale, 8)
for i in range(6):
    tree(628 + i * 28, 434 + i * 5, 1.3)
house(829, 489, 58)
yard(361, 209, 119, 75, -14, "#857456")
yard(478, 341, 117, 88, -12)
house(454, 501, 68)
for i in range(50):
    tree(rng.randint(192, 443), rng.randint(585, 714), 1.4)
yard(353, 628, 108, 81, 4)
yard(1154, 224, 92, 80, -18)
rock(1145, 303, 84, 49)
rock(1329, 415, 133, 120)
yard(1305, 358, 84, 48, 6)
house(1145, 527, 60)
line([(1107, 525), (1079, 528), (1068, 558)], pale, 6)
yard(1242, 633, 148, 92, 0, "#593d35")
for x in (689, 907):
    house(x, 237, 56)
house(798, 235, 99, "#544e39", 1)
for i in range(9):
    line([(743 - i * 2, 253 + i * 6), (853 + i * 2, 253 + i * 6)], pale, 4)
arch(798, 333, 0.93)
line([(517, 594), (571, 594), (629, 573), (686, 590), (717, 602)], pale, 17)
for x in (587, 630, 673):
    ellipse(x, 603, 18, 11, water)
house(630, 579, 38)
rock(736, 735, 166, 65)
wall([(148, 767), (560, 782), (745, 787), (1004, 774)], 18)
wall([(1075, 774), (1405, 765)], 18)
house(748, 804, 95)
house(1244, 861, 89, "#583831")
house(1340, 881, 46)
im.save(out / "redology_master_guide.png")
