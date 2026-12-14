"""Tiki bar, sign and foreground counter. Origin is the upper-left of the roof area."""

from random import Random

from brush import Art
from sprites import COLORS, FLOWER


def post(a, x, y, bottom):
    a.box(x - 3, y, x + 3, bottom, 8)
    a.box(x - 2, y, x + 2, bottom - 1, 10)
    a.box(x - 2, y, x, bottom - 2, 12)
    a.line(13, x - 2, y, x - 2, bottom - 4)
    for k in [y + 10, bottom - 8]:
        a.box(x - 3, k, x + 3, k + 4, 8)
        for j in [k + 1, k + 3]:
            a.line(14, x - 3, j, x + 2, j)
            a.dot(x + 2, j, 11)


def bottle(a, x, y, c):
    a.box(x - 2, y - 6, x + 2, y, 0)
    a.box(x - 1, y - 9, x + 1, y - 6, 0)
    a.box(x - 1, y - 5, x + 1, y - 1, c)
    a.line(c, x, y - 8, x, y - 5)
    a.line(13, x - 1, y - 9, x + 1, y - 9)
    a.line(53, x - 1, y - 4, x - 1, y - 3)
    a.line(22, x - 1, y - 2, x + 1, y - 2)


def sign(a):
    letters = {
        "A": ("01110", "11011", "11011", "11111", "11011", "11011", "11011"),
        "L": ("11000",) * 6 + ("11111",),
        "O": ("01110",) + ("11011",) * 5 + ("01110",),
        "H": ("11011",) * 3 + ("11111",) + ("11011",) * 3,
    }
    a.box(43, 22, 108, 40, 8)
    a.box(44, 21, 107, 39, 8)
    a.box(45, 22, 106, 37, 12)
    a.box(46, 23, 105, 36, 9)
    a.box(47, 24, 104, 35, 10)
    for y in (26, 30, 34):
        a.line(9, 47, y, 104, y)
    for x in (48, 103):
        a.dot(x, 25, 14)
        a.dot(x, 34, 14)
    for n, letter in enumerate("ALOHA"):
        for j, row in enumerate(letters[letter]):
            for i, k in enumerate(row):
                if k == "1":
                    x, y = 57 + n * 8 + i, 26 + j
                    a.dot(x + 1, y + 1, 8)
                    a.dot(x, y, 23 if j < 4 else 15)
    for x in (52, 98):
        a.line(14, x - 1, 29, x + 1, 29)
        a.line(14, x, 28, x, 30)


def thatch(a, r):
    for n in range(3):
        y = 6 + 12 * n
        left, right = 34 - 10 * n, 115 + 10 * n
        a.poly(
            11,
            left,
            y,
            right,
            y,
            right + 11,
            y + 15,
            right + 11,
            y + 17,
            left - 11,
            y + 17,
            left - 11,
            y + 15,
            edge=8,
        )
        for x in range(left, right, 2):
            dx = round(10 * (x - 74) / (right - 74))
            h = r.randint(13, 17)
            shade = r.choice([12, 13, 13, 14])
            a.line(10, x, y, x + dx, y + h, width=3)
            a.line(shade, x, y, x + dx, y + h - 2, width=2)
            a.line(14 if x < 94 else 13, x, y, x + round(dx * 0.67), y + h - 6)
            if r.random() < 0.5:
                a.line(15, x, y + 2, x + round(dx * 0.3), y + 5)
        for x in range(left - 1, right, 3):
            a.line(11, x, y, x + 1, y + 2)
    # Ridge of tied bamboo and two crossed end pegs.
    for x in [32, 117]:
        for s in (-1, 1):
            a.line(8, x - s * 5, 1, x + s * 5, 10, width=4)
            a.line(12, x - s * 5, 1, x + s * 5, 10, width=2)
    a.box(31, 3, 118, 8, 8)
    a.box(32, 4, 117, 7, 11)
    a.line(14, 32, 4, 117, 4)
    for x in range(34, 118, 14):
        a.box(x, 3, x + 2, 8, 9)
        a.line(14, x + 1, 3, x + 1, 7)
    sign(a)
    # Hibiscus sprays and split leaves.
    for x, y in [(29, 31), (35, 24), (122, 34)]:
        a.poly(
            28,
            x,
            y + 6,
            x - 7,
            y + 3,
            x - 10,
            y - 1,
            x - 4,
            y,
            x,
            y + 3,
            x + 4,
            y - 5,
            x + 7,
            y - 6,
            x + 6,
            y + 2,
            x + 11,
            y,
            x + 9,
            y + 6,
            edge=25,
        )
        a.stamp(x - 3, y - 3, FLOWER, COLORS)


def build():
    r = Random(21)
    a = Art(150, 124)
    a.poly(18, 18, 89, 132, 89, 149, 112, 126, 121, 23, 121, 11, 111)
    a.box(19, 55, 131, 109, 8)
    for x in range(22, 130, 6):
        a.box(x, 57, x + 4, 106, 9)
        a.line(10, x, 66, x, 96)
    a.box(28, 54, 121, 87, 1)
    for j in (70, 85):
        a.box(26, j, 123, j + 4, 8)
        a.line(12, 26, j, 123, j)
        a.line(10, 27, j + 1, 122, j + 1)
        for x in (33, 39, 48, 54, 93, 101, 107, 116):
            if r.random() < 0.84:
                bottle(a, x, j - 1, r.choice([27, 46, 43, 58, 12]))
    a.box(58, 58, 90, 84, 9)
    a.box(59, 59, 89, 83, 25)
    for x in (18, 131):
        post(a, x, 40, 111)
    a.box(10, 42, 139, 51, 8)
    a.box(11, 44, 138, 48, 10)
    thatch(a, r)
    for x in range(18, 131):
        a.dot(x, 50 + int(5 * (1 - ((x - 18) % 56 / 28 - 1) ** 2)), 8)
    for n, x in enumerate(range(25, 132, 14)):
        y = 51 + int(5 * (1 - ((x - 18) % 56 / 28 - 1) ** 2))
        a.box(x - 1, y - 1, x + 1, y, 0)
        a.oval(x, y + 2, 2, 2, [59, 14, 46, 14][n % 4])
        a.dot(x - 1, y + 1, 53)
        a.dot(x, y + 4, 23)
    a.export("bar")

    a = Art(150, 124)
    a.box(13, 92, 136, 112, 8)
    for x in range(15, 135, 6):
        a.box(x, 93, x + 4, 110, 11)
        a.line(12, x, 94, x, 109)
        a.line(13, x + 1, 95, x + 1, r.randrange(99, 106))
        a.dot(x + 2, 108, 9)
    a.box(11, 87, 138, 95, 8)
    a.box(12, 88, 137, 93, 10)
    a.box(12, 88, 137, 91, 13)
    a.line(15, 12, 88, 137, 88)
    a.line(12, 13, 90, 136, 90)
    a.line(11, 16, 110, 134, 110)
    for x in (25, 32, 109, 121):
        bottle(a, x, 89, 27 if x % 2 else 44)
    for x in (42, 51, 100):
        a.oval(x, 87, 5, 3, 8)
        a.oval(x, 86, 4, 3, 27)
        a.oval(x, 85, 3, 2, 30)
        a.line(23, x - 2, 84, x + 1, 84)
        a.line(57, x, 84, x + 1, 79, x + 3, 79)
    # Two low stools away from the service opening.
    for x in (37, 112):
        a.oval(x + 2, 119, 11, 3, 17)
        for s in (-1, 1):
            a.line(8, x + 4 * s, 108, x + 6 * s, 119, width=4)
            a.line(12, x + 4 * s, 108, x + 6 * s, 118, width=2)
        a.box(x - 5, 114, x + 5, 115, 9)
        a.oval(x, 108, 10, 5, 8)
        a.oval(x, 107, 9, 4, 10)
        a.oval(x, 105, 10, 4, 8)
        a.oval(x, 105, 9, 3, 58)
        a.line(60, x - 5, 103, x + 4, 103)
    a.export("counter")
