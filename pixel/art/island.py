"""Draw P2 layers on the P1 palette without changing the style board exports."""

import json
from math import sin
from random import Random

import flora
import props
import sprites
import terrain
from brush import PALETTE, ROOT, Art, strip
from PIL import Image

OUT = ROOT / "island"
OUT.mkdir(exist_ok=True)
records = {}


def save(name, art, count=1, anchor=None, rows=1):
    cols = count // rows
    w, h = art.im.width // cols, art.im.height // rows
    assert cols * rows == count and art.im.size == (w * cols, h * rows)
    assert max(art.im.size) <= 2048
    peak = 0
    for index in range(count):
        x, y = index % cols * w, index // cols * h
        cell = art.im.crop((x, y, x + w, y + h))
        colors = {c for _, c in cell.getcolors(65)}
        assert colors <= {*PALETTE, (0, 0, 0, 0)} and cell.getbbox(), name
        if name != "yard":
            assert (0, 0, 0, 0) in colors
        colors.discard((0, 0, 0, 0))
        peak = max(peak, len(colors))
        if anchor:
            assert cell.getbbox()[3] == 44 and len(colors) <= 24, (
                name,
                index,
                len(colors),
                cell.getbbox(),
            )
    art.im.save(OUT / (name + ".png"), optimize=True)
    records[name] = {
        "file": name + ".png",
        "cell": [w, h],
        "columns": cols,
        "frames": count,
        "anchor": anchor,
        "alpha": name != "yard",
        "max_colors": peak,
    }


def frame(a, x, y, w, h, colors):
    for i, c in enumerate(colors):
        a.box(x + i, y + i, x + w - 1 - i, y + h - 1 - i, c)


def cottage(a):
    r = Random(171)
    a.oval(124, 135, 84, 9, 33)
    frame(a, 58, 64, 139, 71, [8, 10, 12, 21])
    for y in range(72, 132, 6):
        a.line(18, 61, y, 193, y)
        a.line(23, 61, y + 1, 193, y + 1)
    for x in [60, 103, 145, 188]:
        frame(a, x, 79, 8, 54, [8, 11, 12])
        a.line(14, x + 1, 82, x + 1, 130)
    for x in (75, 156):
        frame(a, x - 3, 90, 30, 32, [8, 11, 14, 8, 42, 46])
        a.line(51, x + 3, 103, x + 10, 96, width=3)
        a.line(51, x + 10, 113, x + 20, 103, width=2)
        a.line(9, x + 11, 93, x + 11, 119, width=2)
        a.line(9, x, 105, x + 23, 105, width=2)
        for dx in [-9, 24]:
            frame(a, x + dx, 91, 9, 29, [24, 26, 27])
            for y in range(94, 119, 4):
                a.line(29, x + dx + 1, y, x + dx + 6, y)
        frame(a, x - 5, 118, 34, 9, [8, 11, 12])
        a.line(14, x - 4, 119, x + 27, 119)
        for dx in range(-3, 29, 4):
            a.oval(x + dx, 117, 4, 3, 25)
            a.oval(x + dx, 115, 3, 2, 28)
        for dx in (0, 10, 20):
            a.stamp(x + dx - 2, 109 + r.randrange(4), sprites.FLOWER, sprites.COLORS)
    frame(a, 109, 88, 36, 46, [8, 11, 13, 8, 24, 26])
    for x in range(115, 141, 5):
        a.line(25, x, 93, x, 131)
        a.line(27, x + 1, 94, x + 1, 130)
    for rad, c in [(10, 8), (9, 13), (7, 15), (6, 24), (5, 45)]:
        a.oval(127, 102, rad, rad, c)
    a.line(51, 124, 102, 127, 99, width=2)
    a.oval(136, 119, 2, 2, 8)
    a.dot(136, 118, 15)
    for i in range(3):
        frame(a, 104 - 3 * i, 130 + 4 * i, 47 + 6 * i, 6, [8, 12, 18])
        a.line(21, 106 - 3 * i, 131 + 4 * i, 148 + 3 * i, 131 + 4 * i)
    frame(a, 164, 22, 16, 32, [8, 10, 4])
    frame(a, 161, 19, 22, 8, [8, 16, 19])
    for i in range(4):
        a.line(6, 166, 29 + 4 * i, 172 + i % 2 * 5, 29 + 4 * i)
    # Rows of staggered ceramic shingles and a projecting gable over the door.
    a.poly(8, 46, 83, 72, 30, 182, 30, 209, 83, 205, 88, 48, 88)
    for j in range(7):
        y = 31 + 7 * j
        l = 72 - j * 4
        right = 182 + j * 4
        for x in range(l, right, 10):
            end = min(right + 3, x + 10)
            c = r.choice([57, 58, 58, 58, 4])
            a.poly(c, x, y, end, y, end - 1, y + 7, x + 2, y + 9, x - 2, y + 7, edge=56)
            a.line(59, x + 1, y + 1, end - 2, y + 1)
            a.line(60, x, y + 2, x - 1, y + 5)
    for x, sgn in [(73, -1), (181, 1)]:
        for w, c in [(7, 8), (5, 11), (3, 13), (1, 15)]:
            a.line(c, x, 30, x + sgn * 27, 83, width=w)
    for x in range(66, 187, 10):
        frame(a, x, 26, 11, 7, [8, 12, 14])
        a.line(15, x + 2, 27, x + 8, 27)
    frame(a, 45, 80, 165, 7, [8, 11, 13])
    for x in range(51, 209, 12):
        a.line(9, x, 81, x, 85)
        a.dot(x + 2, 82, 15)
    a.poly(19, 97, 81, 127, 49, 157, 81, edge=8)
    for y in range(60, 81, 5):
        a.line(12, 127 - (y - 53), y, 127 + (y - 53), y)
    for w, c in [(10, 8), (8, 10), (6, 12), (3, 14), (1, 15)]:
        a.line(c, 91, 82, 127, 45, 163, 82, width=w)
    for rad, c in [(12, 8), (11, 12), (10, 14), (9, 9), (8, 42), (7, 45)]:
        a.oval(127, 68, rad, rad, c)
    a.line(51, 121, 68, 127, 62, width=2)
    a.line(8, 119, 68, 135, 68)
    a.line(8, 127, 60, 127, 76)
    for x in (102, 151):
        a.line(8, x, 85, x, 94)
        frame(a, x - 3, 92, 7, 11, [8, 13, 15])
        a.line(8, x - 4, 94, x + 4, 94)
    for x, y in [(48, 133), (64, 139), (188, 139)]:
        flora.bush(a, x, y, r)


def box_sprite(opened=False):
    a = Art(32, 32)
    a.oval(16, 28, 15, 3, 33)
    for y in [12, 5]:
        frame(a, 2, y, 28, 16 if y == 12 else 10, [8, 11, 13 if y == 5 else 12])
        a.line(19, 4, y + 1, 27, y + 1)
        a.line(11, 5, y + 5, 26, y + 5)
    for x in [5, 23]:
        frame(a, x, 5, 4, 23, [8, 41])
        a.dot(x + 1, 7, 54)
        a.dot(x + 1, 24, 54)
    frame(a, 12, 12, 8, 9, [8, 13, 14])
    a.box(15, 15, 16, 17, 9)
    if opened:
        frame(a, 2, 0, 28, 14, [8, 11, 13, 9, 10])
        frame(a, 2, 12, 28, 7, [8, 12, 8])
        a.line(14, 6, 16, 10, 15, 12, 16)
        a.line(15, 18, 16, 22, 16)
        frame(a, 12, 17, 8, 5, [8, 13, 14])
    return a


def waymark(right):
    a = Art(32, 39)
    a.oval(16, 35, 10, 3, 33)
    frame(a, 13, 9, 6, 28, [8, 12, 14])
    a.poly(11, 1, 4, 22, 4, 30, 13, 22, 22, 1, 22, edge=8)
    a.line(19, 2, 5, 22, 5)
    a.line(15, 6, 13, 22, 13, width=3)
    a.line(15, 17, 8, 22, 13, 17, 18, width=3)
    if not right:
        a.im = a.im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return a


def yard():
    r = Random(42)
    a = Art(480, 270)
    grass = [terrain.texture("grass", i) for i in range(12)]
    for x in range(0, 480, 16):
        for y in range(0, 270, 16):
            a.paste(r.choice(grass), x, y)
    for y in range(270):
        for x in range(480):
            d = min(
                abs(y - (181 + 9 * sin(x / 50))) - 15 + max(0, 100 - x),
                abs(x - (128 + 9 * sin(y / 12))) - 19 + max(0, y - 178),
                abs(x - (215 + 17 * sin(y / 22))) - 19 + max(0, 184 - y),
            )
            d += r.randrange(-1, 2) + 1.7 * sin(x / 6 + y / 4)
            if d < 5:
                a.dot(
                    x,
                    y,
                    33
                    if d > 3
                    else 18
                    if d > 1
                    else 19
                    if d > -2 or r.random() < 0.06
                    else 20,
                )
    for i in range(1000):
        x = r.randrange(478)
        y = r.randrange(70, 269)
        if a.im.getpixel((x, y)) != PALETTE[35]:
            continue
        a.line(34, x - 2, y, x, y + 1, x + 2, y - 1)
        a.dot(x - 1, y - 1, 37)
        if i % 13 == 0:
            a.line(23, x - 1, y - 1, x + 1, y - 1)
            a.line(23, x, y - 2, x, y)
            a.dot(x, y - 1, 13)
    a.paste(terrain.water(2).im.crop((0, 0, 480, 44)), 0, 0)
    for y in (49, 63):
        for x in range(-8, 510, 24):
            flora.bush(a, x, y + r.randrange(-4, 3), r, y == 63)
    props.fence(a, 249, 78, 8)
    props.fence(a, 48, 215, 5)
    house = Art(222, 150)
    cottage(house)
    save("house", house)
    a.paste(waymark(True), 437, 146)
    for x in [280, 312, 344, 376]:
        a.oval(x + 2, 138, 16, 4, 33)
        frame(a, x - 16, 104, 32, 36, [8, 12, 18, 10])
        a.line(14, x - 14, 105, x + 12, 105)
        for dx in (-13, 12):
            a.dot(x + dx, 137, 15)
    for x, y in [
        (415, 74),
        (460, 72),
        (425, 108),
        (451, 104),
        (21, 150),
        (85, 224),
        (72, 243),
        (126, 236),
        (383, 245),
        (427, 246),
        (459, 238),
        (34, 243),
    ]:
        flora.bush(a, x, y, r)
        flora.spike(a, x - 10, y + 1)
    for x in [0, 22, 52, 79, 118, 154, 179, 258, 297, 367, 395, 420, 447, 478]:
        flora.bush(a, x, r.randint(264, 279), r)
    for x, y in [(18, 117), (430, 110), (464, 126)]:
        for part in flora.palm():
            a.paste(part, x - 49, y - 107)
    save("yard", a)
    save("chest", strip([box_sprite(), box_sprite(True)]), 2)
    save("sign", waymark(False))
    b = Art(480, 270)
    b.paste(props.pier(), 304, 38)
    props.shore_life(b)
    props.picnic(b)
    props.fence(b, 298, 199, 5)
    save("strand", b)
    save("sail", props.boat())


def icons():
    from sprites import CAN, COCO, FISH, ICON, RADISH, SEEDS, SHELL, icon

    wood = Art(16, 16)
    wood.poly(
        12,
        1,
        9,
        6,
        7,
        5,
        3,
        7,
        3,
        8,
        6,
        13,
        2,
        15,
        5,
        13,
        8,
        9,
        10,
        6,
        14,
        2,
        14,
        edge=8,
    )
    wood.line(19, 2, 10, 7, 8, 13, 4)
    wood.line(10, 5, 12, 7, 10, 12, 7)
    wood.oval(3, 12, 2, 2, 9)
    wood.oval(3, 12, 1, 1, 18)
    fish = Art(16, 16)
    fish.stamp(0, 2, FISH, dict(ICON, V=59, u=14, B=58, m=60, d=56, L=15, i=7))
    chest = Art(16, 16)
    chest.paste(box_sprite().im.resize((16, 16), Image.Resampling.NEAREST), 0, 0)
    rod = Art(16, 16)
    rod.line(8, 1, 15, 10, 2, 13, 1, width=2)
    rod.line(13, 2, 13, 10, 2, 13, 1)
    rod.oval(6, 12, 2, 2, 24)
    rod.dot(6, 12, 54)
    rod.line(41, 13, 2, 13, 9)
    rod.oval(13, 10, 2, 3, 8)
    rod.oval(13, 10, 1, 2, 58)
    rod.line(53, 12, 9, 14, 9)
    sun = Art(16, 16)
    for i, j in [(0, 1), (1, 0), (1, 1), (-1, 1)]:
        for d in [-1, 1]:
            z = d * (5 if i * j else 7)
            sun.line(
                12, 8 + i * z, 8 + j * z, 8 + i * (z - d), 8 + j * (z - d), width=2
            )
    for rad, c in [(5, 10), (4, 13), (3, 14)]:
        sun.oval(8, 8, rad, rad, c)
    sun.line(15, 5, 8, 7, 5)
    coin = Art(16, 16)
    for rad, c in [(7, 8), (6, 12), (5, 15), (4, 13), (3, 14)]:
        coin.oval(8, 8, rad, rad, c)
    coin.line(11, 8, 5, 8, 11, width=2)
    coin.line(53, 3, 6, 5, 4)
    bag = Art(16, 16)
    frame(bag, 5, 0, 6, 6, [8, 13, 22])
    frame(bag, 1, 6, 14, 9, [8, 10, 12])
    frame(bag, 2, 3, 12, 11, [8, 11, 12])
    frame(bag, 2, 2, 12, 6, [8, 12, 13])
    frame(bag, 4, 9, 8, 6, [8, 12, 13])
    frame(bag, 6, 6, 4, 4, [8, 15])
    bag.line(7, 4, 3, 9, 3)
    book = Art(16, 16)
    frame(book, 1, 1, 14, 15, [8, 12, 22])
    frame(book, 1, 0, 14, 13, [8, 25, 26])
    book.line(46, 4, 1, 4, 11)
    book.line(14, 11, 3, 8, 5, 10, 7, 12, 4, 11, 3)
    book.line(58, 6, 11, 6, 15, width=2)
    bed = Art(16, 16)
    frame(bed, 0, 2, 3, 12, [8, 12])
    frame(bed, 2, 5, 6, 5, [8, 23])
    frame(bed, 2, 8, 14, 5, [8, 10, 13])
    frame(bed, 7, 5, 9, 6, [8, 57, 59])
    bed.line(22, 9, 6, 9, 9)
    bed.line(8, 14, 12, 14, 14, width=2)
    save(
        "icons",
        strip(
            [icon(g) for g in [SEEDS, CAN, RADISH, SHELL, FISH, COCO]]
            + [wood, fish, chest, rod, sun, coin, bag, book, bed]
        ),
        15,
    )


SIDE = """
..kkkkkkkkkk..
.kbbrrrbbbbrk.
.krrbbbbrbbhk.
.kbbhbhrhppbk.
.kbhbbbhpsssk.
.khhkbbkstttk.
.khbspbktkkstk
.khhssbktkkttk
..khhbpstccsk.
..khhhkttttsk.
....kkkpsssk..
......kkkkk...
"""
BACK = """
..kkkkkkkkkkkk..
.krbbrrrbbbrbbk.
.kbrrbbbrbbbbrk.
.kbbbbbhbbhbbbk.
.kbhbbbhbbhbbhk.
.khbbbhhbbbhhhk.
kshhbhhhbbhhbhsk
kphhhhhhhhhhhhpk
.khhbhbhhhbhhhk.
..kkhhhhhhhhkk..
....kkkkkkkk....
......kppk......
"""


def hero(direction, stride=0, blink=False, hand=0):
    a = Art(32, 48)
    side = direction in ("left", "right")
    up = direction == "up"
    bob = -int(abs(stride) == 2)
    y = 30 + bob
    for sign in (-1, 1):
        x = 16 + sign * (1 if side else 3) + (sign * stride * 2 if side else 0)
        lift = max(0, sign * stride)
        frame(a, x - 3, 37 + bob, 6, 7 - bob - lift, [0, 41])
        a.line(43, x - 2, 38, x + 1, 38)
        a.box(x - 3, 41 - lift, x + 2, 43 - lift, 0)
        a.line(10, x - 2, 42 - lift, x + 1, 42 - lift)
    if side:
        frame(a, 11, y, 10, 10, [0, 41, 43])
        a.line(57, 18, y + 1, 21, y + 4, width=2)
        frame(a, 9, y + 2, 6, 7, [0, 10, 12])
        a.line(14, 10, y + 3, 13, y + 3)
    else:
        torso = sprites.OVERALLS.strip().splitlines()[:10]
        a.stamp(10, y, "\n".join(torso), sprites.COLORS)
        if up:
            frame(a, 11, y + 1, 10, 9, [0, 10, 12])
            a.line(14, 12, y + 3, 19, y + 3)
            a.dot(16, y + 5, 15)
    for sign in [1] if side else [-1, 1]:
        x = 16 if side else 16 + sign * 6
        dx = -stride * 2 if side else 0
        dy = sign * stride if not side else 0
        if hand:
            dx = 4 if side else sign * 2
            dy = -hand
        for width, color in [(5, 0), (3, 6)]:
            a.line(color, x, y + 3, x + dx, y + 6 + dy, width=width)
        a.oval(x + dx, y + 6 + dy, 2, 2, 0)
        a.oval(x + dx, y + 6 + dy, 1, 1, 7)
        frame(a, x - 2, y + 1, 5, 5, [0, 53])
        a.line(46, x - 1, y + 4, x + 1, y + 4)
    head = Art(32, 32)
    head.stamp(
        9 if side else 8,
        19,
        SIDE if side else BACK if up else sprites.FACE,
        sprites.COLORS,
    )
    head.stamp(6 if side else 5, 11, sprites.HAT, sprites.COLORS)
    if blink and not up:
        for x in [18] if side else [12, 18]:
            head.box(x, 25, x + 1, 25, 7)
    a.paste(head, 0, bob + int(blink))
    if direction == "left":
        a.im = a.im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return a


def actors():
    frames = []
    dirs = ["down", "left", "right", "up"]
    for d in dirs:
        frames.extend([hero(d), hero(d, blink=True)])
        frames.extend(hero(d, s) for s in (0, 1, 2, 0, -1, -2))
    frames.extend(hero("down", hand=h) for h in (2, 5, 9, 10, 7, 3))
    for action in ["water", "cast", "reel"]:
        for d in dirs:
            for i, h in enumerate([2, 6, 9, 6] if action == "reel" else [7, 10, 7, 4]):
                a = hero(d, hand=h)
                x = 7 if d == "left" else 23
                if action == "water":
                    tool = sprites.icon(sprites.CAN).im.resize(
                        (12, 12), Image.Resampling.NEAREST
                    )
                    if d != "left":
                        tool = tool.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
                    tool = tool.rotate(
                        (0, 18, 32, 16)[i] * (1 if d == "left" else -1),
                        resample=Image.Resampling.NEAREST,
                    )
                    a.paste(tool, x - 6, 28 - h // 2)
                else:
                    a.line(8, x - 1, 39 - h, x + 3, 30 - h, width=2)
                    a.line(13, x, 38 - h, x + 3, 30 - h)
                    a.oval(x + 2, 37 - h, 2, 2, 0)
                    a.dot(x + 2, 37 - h, 55)
                frames.append(a)
    atlas = Art(43 * 32, 96)
    atlas.paste(strip(frames[:43]), 0, 0)
    atlas.paste(strip(frames[43:]), 0, 48)
    save("hero", atlas, 86, [16, 44], rows=2)
    leah = [sprites.character(True, i) for i in [0, 0, 1, 0, 2, 3, 4, 3, 4, 2]]
    for i in range(6):
        a = sprites.character(True, 0)
        x = [21, 19, 17, 15, 14, 14][i]
        y = [28, 25, 23, 23, 24, 25][i]
        a.line(0, 20, 34, x + 4, y + 7, width=5)
        a.line(7, 20, 34, x + 4, y + 7, width=3)
        a.paste(
            sprites.icon(sprites.COCO).im.resize((11, 11), Image.Resampling.NEAREST),
            x - 1,
            y,
        )
        leah.append(a)
    save("leah", strip(leah), 16, [16, 44])
    portrait = Art(32, 32)
    portrait.paste(leah[0], 0, -8)
    save("portrait", portrait)
    sheet = Art(32 * 16, 48 * 7)
    for i, f in enumerate(frames + leah):
        sheet.paste(f, i % 16 * 32, i // 16 * 48)
    sheet.im.resize((1024, 672), Image.Resampling.NEAREST).save(
        ROOT / "screenshots/game-actors.png"
    )


if __name__ == "__main__":
    (ROOT / "screenshots").mkdir(exist_ok=True)
    yard()
    icons()
    actors()
    (OUT / "manifest.json").write_text(
        json.dumps(
            {
                "source": "art/island.py",
                "palette": "art/palette.gpl",
                "status": "P2 playtest",
                "assets": records,
            },
            ensure_ascii=False,
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print("PASS", len(records), "P2 sheets, 86 hero frames and 16 clerk frames")
