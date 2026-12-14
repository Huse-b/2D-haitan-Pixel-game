from random import Random

from brush import PALETTE, Art
from sprites import COCO, RADISH, SHELL, icon


def pier():
    a = Art(82, 110)
    r = Random(67)
    for x in (24, 55):
        a.box(x, 23, x + 6, 92, 8)
    a.box(6, 20, 76, 28, 40)
    for y in range(25, 83, 19):
        a.line(48, 18, y, 65, y, width=2)
        a.line(51, 60, y + 3, 70, y + 3)
    for y in range(5, 94, 7):
        left = (4 if y < 26 else 18) + r.randrange(-1, 2)
        right = 81 - left
        a.box(left, y, right, y + 7, 8)
        a.box(left + 1, y + 1, right - 1, y + 5, r.choice([12, 17, 17, 18]))
        a.line(7, left + 1, y + 1, right - 1, y + 1)
        a.line(11, left + 2, y + 5, right - 2, y + 5)
        for _ in range(4):
            x = r.randrange(left + 3, right - 11)
            sy = y + r.randrange(2, 5)
            a.line(r.choice([11, 18, 19]), x, sy, x + r.randrange(3, 11), sy)
        for x in [25, 56]:
            a.dot(x, y + 3, 9)
    for x, y in [
        (9, 15),
        (71, 15),
        (10, 28),
        (70, 28),
        (22, 61),
        (59, 61),
        (22, 96),
        (59, 96),
    ]:
        a.box(x - 4, y - 12, x + 4, y, 8)
        a.box(x - 3, y - 11, x + 2, y - 1, 10)
        a.box(x - 3, y - 11, x - 2, y - 2, 12)
        a.oval(x, y - 12, 5, 3, 8)
        a.oval(x, y - 12, 4, 2, 19)
        a.line(11, x - 1, y - 12, x + 1, y - 12)
        for j in (y - 8, y - 6):
            a.line(15, x - 4, j, x + 3, j)
            a.dot(x + 4, j, 11)
    for w, c in [(9, 8), (8, 53), (4, 8)]:
        a.d.ellipse(
            (59 - w, 45 - w, 59 + w, 45 + w),
            outline=PALETTE[c],
            width=4 if w == 8 else 1,
        )
    for dx, dy in [(0, 6), (0, -6), (6, 0), (-6, 0)]:
        a.box(57 + dx, 43 + dy, 61 + dx, 47 + dy, 58)
        a.line(60, 57 + dx, 43 + dy, 60 + dx, 43 + dy)
    return a


def boat():
    a = Art(62, 52)
    a.oval(31, 43, 24, 3, 42)
    a.line(47, 4, 46, 25, 46)
    a.line(51, 37, 47, 55, 47)
    a.line(47, 20, 49, 34, 49)
    a.poly(11, 6, 35, 55, 35, 48, 43, 15, 43, edge=8)
    a.line(13, 9, 37, 52, 37, width=2)
    a.line(53, 10, 39, 50, 39)
    a.box(29, 2, 30, 36, 9)
    a.poly(53, 28, 5, 28, 33, 5, 33, edge=42)
    a.poly(51, 28, 7, 27, 32, 22, 32)
    a.poly(58, 32, 7, 46, 19, 54, 33, 32, 33, edge=56)
    a.poly(23, 33, 14, 43, 19, 46, 24, 33, 21)
    a.poly(60, 33, 28, 51, 30, 52, 32, 33, 32)
    a.poly(58, 28, 2, 16, 4, 28, 6, edge=57)
    return a


def fence(a, x, y, count):
    for j in (y - 13, y - 6):
        a.box(x, j, x + count * 18, j + 4, 9)
        a.box(x, j + 1, x + count * 18, j + 3, 12)
        a.line(19, x, j + 1, x + count * 18, j + 1)
    for i in range(count + 1):
        u = x + 18 * i
        a.oval(u + 2, y, 5, 2, 33)
        a.poly(12, u - 3, y, u - 3, y - 16, u, y - 19, u + 3, y - 16, u + 3, y, edge=8)
        a.line(14, u - 2, y - 15, u, y - 17, u + 1, y - 17)
        a.line(19, u - 2, y - 14, u - 2, y - 2)
        a.line(11, u + 2, y - 14, u + 2, y - 1)
        a.dot(u, y - 11, 9)
        a.dot(u, y - 4, 9)


def picnic(a):
    # Red gingham, scalloped fringe, woven basket, fruit & drink.
    for j in range(33):
        for i in range(66):
            x, y = 69 + i + j // 5, 207 + j
            a.dot(x + 2, y + 2, 33)
            a.dot(x, y, [23, 60, 58][(i // 5) % 2 + (j // 5) % 2])
            if i in (0, 65) and j % 2 == 0:
                a.line(23, x - 2, y, x + 2, y)
    for x, y in [(91, 213), (110, 227)]:
        a.oval(x + 2, y + 1, 11, 6, 16)
    a.oval(90, 207, 8, 10, 9)
    a.oval(90, 208, 6, 8, 13)
    a.oval(90, 208, 5, 7, 9)
    a.poly(12, 76, 205, 104, 205, 101, 217, 79, 217, edge=8)
    for y in range(209, 217, 2):
        a.line(10, 79, y, 101, y)
        for x in range(80 + y % 4, 101, 4):
            a.line(13, x, y, x + 1, y)
    a.oval(90, 205, 14, 4, 8)
    a.oval(90, 205, 13, 3, 14)
    a.oval(90, 205, 11, 2, 9)
    for x, y, c in [(84, 203, 58), (90, 204, 13), (96, 204, 59), (94, 201, 30)]:
        a.oval(x, y, 3, 3, 8)
        a.oval(x, y, 2, 2, c)
        a.dot(x - 1, y - 1, 23)
        a.line(26, x, y - 2, x + 2, y - 4)
    a.oval(110, 226, 10, 6, 8)
    a.oval(110, 226, 9, 5, 23)
    a.oval(110, 226, 7, 3, 51)
    a.poly(26, 101, 222, 119, 222, 115, 228, 108, 230, edge=24)
    a.poly(58, 102, 222, 118, 222, 114, 226, 108, 227, edge=53)
    for x in (106, 109, 113):
        a.dot(x, 224, 8)
    a.paste(icon(COCO), 115, 205)


def surf(a, x, y, c, s):
    a.oval(x + 3, y, 8, 2, 17)
    for j in range(40):
        dx = j // 6
        w = min(6, 1 + j // 2, 41 - j)
        a.line(8, x + dx - w, y - j, x + dx + w, y - j)
        if j and w > 1:
            a.line(c, x + dx - w + 1, y - j, x + dx + w - 1, y - j)
            a.dot(x + dx - w + 2, y - j, 53)
            a.dot(x + dx, y - j, s)
            if j in (9, 10, 13, 14, 15):
                a.line(s, x + dx - w + 1, y - j, x + dx + w - 1, y - j)


def shore_life(a):
    for x, y in [(289, 132), (181, 164), (395, 128), (60, 150)]:
        a.oval(x + 1, y + 1, 5, 2, 18)
        a.stamp(x - 5, y - 5, STAR, {"r": 57, "p": 59, "y": 14})
    for x, y in [
        (155, 159),
        (268, 143),
        (384, 131),
        (289, 107),
        (41, 136),
        (408, 143),
        (125, 168),
        (162, 238),
    ]:
        for dx, dy in [(0, 0), (4, 2), (-3, 1)]:
            a.line(17, x + dx, y + dy, x + dx + 2, y + dy)
            a.dot(x + dx + 1, y + dy - 1, 23)
    a.stamp(243, 135, CRAB, {"r": 56, "p": 59, "y": 60, "w": 23, "d": 0, "s": 18})


STAR = """
.....p.....
....pp.....
....ppr....
pppppyppppp
.rppyyyppr.
..rpypppr..
...ppppp...
..ppr.rpp..
..pr...rp..
"""
CRAB = """
.p.p.........p.p.
ppppp.ww.ww.ppppp
.ppp..wd.wd..ppp.
..rrrppppppprrr..
.p.rpyyyyyyppr.p.
..rrppppppppprr..
.p..rrrrrrrrr..p.
..rr..rr.rr..rr..
.sssssssssssssss.
"""


def build():
    a = Art(480, 270)
    a.paste(pier(), 304, 38)
    a.paste(boat(), 238, 7)
    for x, y in [(264, 119), (76, 159), (385, 138)]:
        a.oval(x + 1, y + 5, 6, 2, 18 if y < 170 else 33)
        a.paste(icon(SHELL), x - 8, y - 8)
    fence(a, 306, 182, 5)
    fence(a, 46, 189, 5)
    a.oval(406, 220, 9, 3, 33)
    a.box(400, 196, 406, 220, 8)
    a.box(401, 196, 404, 219, 12)
    a.box(392, 189, 414, 209, 8)
    a.box(393, 190, 413, 207, 12)
    a.box(395, 192, 411, 206, 22)
    a.paste(icon(RADISH), 395, 191)
    picnic(a)
    shore_life(a)
    a.export("props")
    a = Art(42, 56)
    surf(a, 6, 45, 58, 23)
    surf(a, 16, 49, 23, 13)
    surf(a, 25, 51, 46, 23)
    a.export("boards")
