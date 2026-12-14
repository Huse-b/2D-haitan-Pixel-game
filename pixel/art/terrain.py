"""Contour masks over full 16 px tiles. Coast and breaking waves share the same profile."""

from math import sin
from random import Random

from brush import PALETTE, Art, strip


def shore(x):
    return round(78 + 0.07 * x + 6 * sin(x / 32) + 3 * sin(x / 15) + 1.4 * sin(x / 7))


def verge(x):
    return round(164 + 21 * sin((x - 24) / 76) + 5 * sin(x / 21) + 2 * sin(x / 8))


def texture(material, seed):
    rng = Random(seed)
    a = Art(16, 16)
    if material in ("dry", "wet"):
        side, top, light, glint = (
            (9, 10, 11, 16) if material == "wet" else (10, 11, 12, 18)
        )
        a.box(0, 0, 15, 15, side - 1)
        a.box(1, 0, 14, 13, side)
        a.box(0, 1, 15, 12, side)
        a.box(1, 1, 14, 12, top)
        a.box(2, 0, 12, 1, light)
        for y in (3, 8):
            a.box(2, y, 13, y, side)
            a.box(3, y + 1, 11, y + 1, light)
            a.box(5, y, 9, y, top)
        a.box(2, 12, 11, 12, light)
        for _ in range(8):
            a.dot(rng.randrange(2, 13), rng.randrange(1, 12), rng.choice([light, side]))
        for x, y in [(3, 2), (11, 8)]:
            a.line(glint, x, y, x + 1, y)
        return a
    base, low, high = {
        "grass": (35, 34, 36),
        "sand": (20, 19, 21),
        "sea": (45, 44, 46),
    }[material]
    a.box(0, 0, 15, 15, base)
    for _ in range(4):
        x, y = rng.randrange(2, 13), rng.randrange(2, 14)
        c = rng.choice([low, high])
        if material == "grass":
            a.line(c, x - 1, y - 1, x, y, x + 2, y - 2)
        else:
            a.box(x - 1, y, x + 2 if material == "sea" else x, y, c)
    return a


def water(variant):
    a = Art(480, 128)
    r = Random(661)
    for x in range(480):
        y = shore(x)
        wobble = round(1.6 * sin(x / 9 + variant * 1.57) + sin(x / 4))
        for depth, c in [(0, 43), (19, 44), (38, 45), (58, 46), (76, 47)]:
            dy = (
                0
                if depth == 0
                else int(5 * sin(x / 34 + depth) + 2 * sin(x / 6 + depth) + 0.045 * x)
            )
            if depth + dy < y:
                a.line(c, x, depth + dy, x, y)
        for depth, c in [(18, 47), (10, 50), (6, 51), (2, 52), (0, 53)]:
            a.line(c, x, y - depth + wobble, x, y + wobble + 1)
        a.dot(x, y + wobble + 2, 49)
    for _ in range(840):
        x, y = r.randrange(480), r.randrange(118)
        width = r.randrange(2, 12)
        dx = ((variant + r.randrange(5)) % 4) - 2
        direction = r.choice([-1, 1, 1])
        if shore(x) - y < 13:
            continue
        g = PALETTE.index(a.im.getpixel((x, y)))
        c = 50 if g == 47 and direction == 1 else g + direction
        a.line(c, x + dx, y, x + dx + width, y)
        if width > 6:
            a.line(c, x + dx + 3, y + 1, x + dx + width - 2, y + 1)
    for k in range(3):
        for x in range(480):
            y = (
                shore(x)
                - 8
                - 17 * k
                + round(2 * sin(x / 11 + k * 5) + sin(x / 5 + variant * 1.57))
            )
            v = (
                sin(x / 14 + k * 14)
                + sin(x / 7 + k * 9)
                + 0.2 * sin(x / 3 + variant * 1.57)
            )
            if v > 0.4:
                a.dot(x, y, [53, 51, 47][k])
                if v > 1.2:
                    a.dot(x, y + 1, [53, 52, 50][k])
            if k == 0 and x % 3 == 0:
                a.dot(x, y + r.randrange(3, 7), 53)
    for i in range(136):
        x = r.randrange(480)
        y = r.randint(1, shore(x) - 8)
        phase = (i + variant) % 4
        if phase:
            a.line(52 if phase == 1 else 53, x - 1, y, x + phase, y)
        if phase == 3 and i % 3 == 0:
            a.line(53, x, y - 2, x, y + 2)
    return a


def terrain():
    r = Random(42)
    a = Art(480, 270)
    field = Art(480, 270)
    for mat, layer in [("sand", a), ("grass", field)]:
        tiles = [texture(mat, i) for i in range(10)]
        for x in range(0, 480, 16):
            for y in range(0, 270, 16):
                layer.paste(r.choice(tiles), x, y)
    for x in range(480):
        y = shore(x)
        a.line(18, x, 0, x, y + 5)
        a.line(19, x, y + 6, x, y + 8 + round(1.5 * sin(x / 4)))
        a.line(22, x, y + 9, x, y + 9 + round(sin(x / 4)))
        y = verge(x) + r.randrange(-2, 2)
        a.line(18, x, y - 2, x, y + 1)
        a.line(33, x, y - 1, x, y + 3)
        a.line(36, x, y, x, y + 2)
        a.paste(field.im.crop((x, y + 2, x + 1, 270)), x, y + 2)
    for i in range(190):
        x, y = r.randrange(480), r.randrange(74, 197)
        if shore(x) + 12 < y < verge(x) - 4:
            a.line(19, x - 2, y, x + 3, y)
            a.line(22, x - 1, y - 1, x + 1, y - 1)
            if i % 5 == 0:
                a.dot(x - 3, y - 1, 18)
    # Sandy footpath from the foreground past the farm.
    for y in range(145, 270):
        left = round(166 + 32 * sin((y - 155) / 33) + 3 * sin(y / 6) + r.uniform(-1, 1))
        right = round(
            254 + 30 * sin((y - 138) / 45) + 6 * sin(y / 10) + r.uniform(-1, 1)
        )
        for x in range(left, right):
            if y < verge(x) - 4:
                continue
            d = min(x - left, right - x)
            a.dot(
                x,
                y,
                33
                if d == 0
                else 18
                if d < 3
                else 19
                if d < 6 or r.random() < 0.04
                else 20,
            )
    for _ in range(1800):
        x, y = r.randrange(480), r.randrange(136, 270)
        if a.im.getpixel((x, y)) != PALETTE[35]:
            continue
        color = r.choice([34, 36, 36, 37])
        a.line(color, x, y, x + r.randrange(1, 4), y)
        if r.random() < 0.15:
            a.line(33, x - 1, y - 1, x, y, x + 3, y, x + 5, y - 2)
            a.line(38, x, y - 2, x + 1, y - 1, x + 2, y - 3)
    for _ in range(75):
        x, y = r.randrange(480), r.randrange(161, 270)
        if a.im.getpixel((x, y)) != PALETTE[35]:
            continue
        a.line(33, x - 1, y + 1, x, y + 2, x + 2, y + 1)
        a.line(23, x - 1, y, x + 1, y)
        a.line(23, x, y - 1, x, y + 1)
        a.dot(x, y, 13)
    return a


def build():
    strip(texture(m, 4) for m in ("grass", "sand", "sea", "dry", "wet")).export("tiles")
    terrain().export("ground")
    strip(water(i) for i in range(4)).export("tide")
