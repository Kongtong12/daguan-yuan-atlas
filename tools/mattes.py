"""Natural areas in coordinates of the original 16:9 core, measured in thousandths.
The permission channel is feathered INWARD. Black means no motion, including particles.
Green stores mean clip luma. No clip colour or spatial detail is used at runtime.
"""

from pathlib import Path
import json
import numpy as np
import cv2 as cv
from PIL import Image
from shots import scenes
from seamless import digest

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/movies"
PROOF = ROOT / "build/v5/M2"
cv.setNumThreads(3)
# Small circular areas are encoded as cx,cy,rx,ry. Larger areas are polygons.
AREAS = {
    "luxue": [
        [0, 0, 494, 0, 409, 335, 322, 692, 70, 886, 0, 812],
        [701, 572, 27, 59],
        [700, 649, 23, 21],
        [463, 0, 963, 0, 899, 128, 614, 230],
        [813, 474, 1000, 203, 1000, 929, 911, 748],
    ],
    "xiao_1": [
        [0, 0, 340, 0, 210, 225, 145, 800, 0, 900],
        [655, 0, 1000, 0, 1000, 885, 855, 765, 789, 260],
        [490, 335, 575, 335, 575, 627, 490, 644],
    ],
    "xiao_2": [
        [0, 0, 272, 0, 254, 355, 79, 342, 0, 430],
        [192, 657, 400, 820, 654, 740, 696, 986, 338, 992, 278, 826, 167, 688],
        [570, 0, 670, 0, 641, 180, 518, 163],
        [915, 153, 25, 54],
    ],
    "xiao_3": [
        [0, 0, 145, 0, 74, 112, 12, 175, 0, 225],
        [950, 760, 48, 210],
        [286, 125, 365, 125, 365, 208, 286, 208],
        [661, 157, 743, 157, 743, 256, 661, 256],
    ],
    "xiao_4": [
        [0, 0, 521, 0, 562, 498, 430, 505, 351, 460, 126, 472, 122, 378, 0, 390],
        [119, 486, 44, 102],
        [220, 475, 53, 53],
        [561, 39, 682, 26, 655, 186, 551, 180],
    ],
    "yi_1": [
        [0, 0, 389, 0, 268, 400, 184, 240, 0, 480],
        [711, 0, 910, 0, 819, 342, 757, 340],
        [443, 300, 550, 300, 550, 454, 444, 431],
    ],
    "yi_2": [
        [0, 0, 427, 0, 399, 258, 331, 303, 171, 252, 111, 312, 0, 281],
        [829, 0, 990, 0, 826, 380, 697, 389, 653, 205],
        [167, 894, 353, 891, 276, 974, 133, 977],
    ],
    "yi_3": [
        [72, 0, 194, 0, 73, 538, 186, 979, 80, 990, 69, 670],
        [858, 138, 881, 118, 904, 391, 863, 386],
    ],
    "yi_4_day": [
        [455, 0, 694, 0, 599, 230, 495, 369, 432, 393, 427, 193],
        [596, 252, 656, 75, 656, 263, 583, 443, 568, 423],
        [918, 6, 1000, 0, 993, 421, 924, 485, 883, 314],
    ],
    "yi_4_night": [
        [418, 219, 19, 40],
        [460, 260, 19, 42],
        [511, 12, 668, 0, 531, 294, 457, 398],
        [921, 0, 993, 0, 993, 422, 942, 442, 885, 356],
    ],
    "heng_1": [
        [212, 143, 422, 91, 375, 256, 208, 530],
        [487, 294, 697, 388, 721, 482, 607, 595, 482, 359],
        [583, 60, 699, 50, 789, 206, 612, 174],
    ],
    "heng_2": [
        [0, 0, 301, 0, 268, 244, 148, 533, 114, 320, 0, 192],
        [685, 0, 1000, 0, 985, 365, 856, 639, 746, 379],
        [99, 667, 171, 579, 286, 618, 119, 778],
        [235, 834, 728, 810, 772, 995, 223, 995],
    ],
    "heng_3": [[2, 4, 176, 4, 110, 621, 74, 994, 2, 994], [934, 6, 954, 7, 930, 80]],
    "heng_4_day": [
        [0, 0, 333, 0, 333, 428, 226, 464, 168, 383, 85, 342, 0, 445],
        [391, 0, 504, 0, 542, 387, 427, 311],
        [136, 422, 72, 88],
    ],
    "heng_4_night": [
        [0, 0, 333, 0, 333, 428, 226, 464, 168, 383, 85, 342, 0, 445],
        [136, 422, 72, 88],
        [474, 689, 24, 54],
    ],
    "daguan": [
        [93, 938, 278, 850, 405, 865, 350, 995, 97, 995],
        [617, 884, 842, 859, 951, 968, 621, 991],
        [179, 677, 18, 48],
        [820, 673, 18, 51],
    ],
    "qinfang": [
        [0, 0, 375, 0, 230, 307, 32, 482, 0, 375],
        [277, 806, 540, 734, 963, 791, 999, 998, 91, 998],
        [509, 724, 547, 714, 787, 703, 779, 811, 526, 821],
    ],
    "qiushuang": [
        [485, 529, 658, 172, 576, 678, 483, 575],
        [711, 206, 897, 83, 916, 300, 788, 390, 703, 339],
    ],
    "daoxiang": [
        [110, 828, 216, 840, 245, 1000, 128, 1000],
        [173, 324, 23, 78],
        [130, 0, 477, 0, 419, 257, 249, 215, 137, 176],
    ],
    "ouxiang": [
        [357, 768, 484, 591, 913, 589, 990, 980, 316, 1000],
        [282, 0, 511, 0, 389, 223, 335, 215],
        [613, 330, 805, 293, 809, 472, 621, 464],
    ],
    "longcui": [
        [99, 32, 377, 36, 551, 371, 421, 298, 83, 150],
        [315, 763, 484, 753, 579, 994, 415, 994],
        [850, 549, 14, 78],
    ],
    "nuanxiang": [
        [430, 17, 805, 14, 808, 365, 426, 358],
        [920, 0, 986, 16, 985, 439, 823, 470],
    ],
    "fengjie": [
        [254, 135, 44, 82],
        [258, 26, 318, 58, 296, 184, 205, 84],
        [625, 10, 774, 10, 617, 263, 580, 259],
    ],
    "taixu": [
        [380, 660, 518, 641, 616, 661, 613, 760, 396, 777],
        [0, 678, 212, 679, 264, 826, 35, 886],
        [730, 651, 1000, 534, 1000, 829, 744, 773],
    ],
    "ziling": [
        [94, 636, 362, 530, 380, 676, 532, 746, 634, 881, 670, 1000, 112, 1000],
        [0, 0, 293, 0, 180, 283, 60, 581, 0, 744],
        [669, 245, 695, 211, 678, 389, 651, 412],
    ],
}


def permit(regions, w=640, h=360):
    mask = np.zeros((h, w), np.uint8)
    for coords in regions:
        pts = np.rint(np.array(coords).reshape(-1, 2) * [w / 1000, h / 1000]).astype(
            np.int32
        )
        if len(pts) == 2:
            cv.ellipse(mask, tuple(pts[0]), tuple(pts[1]), 0, 0, 360, 255, -1)
        else:
            cv.fillPoly(mask, [pts], 255)
    mask[[0, -1]] = 0
    mask[:, [0, -1]] = 0
    smooth = np.clip(cv.distanceTransform(mask, cv.DIST_L2, 5) / 9, 0, 1)
    return np.uint8(np.rint(255 * smooth**2 * (3 - 2 * smooth)))


def make():
    PROOF.mkdir(parents=True, exist_ok=True)
    report = {}
    for name, shot in scenes.items():
        key = shot.first
        regions = AREAS.get(key) or AREAS[key.rsplit("_", 1)[0]]
        mask = permit(regions)
        video = OUT / (name + ".webm")
        cap = cv.VideoCapture(str(video))
        avg = np.zeros_like(mask, dtype="float32")
        count = 0
        while True:
            ok, img = cap.read()
            if not ok:
                break
            avg += cv.resize(
                cv.cvtColor(img, cv.COLOR_BGR2GRAY),
                (640, 360),
                interpolation=cv.INTER_AREA,
            )
            count += 1
        cap.release()
        assert count >= 75, name
        dest = video.with_suffix(".webp")
        # Store the mask at lossless resolution to avoid ringing in forbidden areas.
        rgb = np.dstack(
            [mask, np.rint(avg / count).astype(np.uint8), np.zeros_like(mask)]
        )
        Image.fromarray(rgb).save(dest, lossless=True, method=5)
        assert np.array_equal(np.asarray(Image.open(dest)), rgb)
        base = cv.resize(
            cv.imread(str(ROOT / "originals/scenes" / (key + ".png"))), (640, 360)
        )
        tint = mask[:, :, None].astype(float) / 510
        cv.imwrite(
            str(PROOF / (name + ".jpg")),
            np.uint8((1 - tint) * base + tint * [100, 215, 255]),
        )
        report[name] = dict(
            coverage=round(np.count_nonzero(mask) / mask.size, 5),
            mask=digest(dest),
            movie=digest(video),
        )
    (PROOF / "permissions.json").write_text(json.dumps(report, indent=2))


if __name__ == "__main__":
    make()
