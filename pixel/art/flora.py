"""Coconut fronds are individual stepped leaflets along a curved spine."""

from math import pi, sin
from random import Random

from brush import Art
from sprites import COLORS, FLOWER


def frond(a, x, y, dx, dy, arch, depth, light):
    points = []
    for i in range(1 + abs(dx)):
        f = i / abs(dx)
        px = round(x + dx * f)
        py = round(y + dy * f - arch * 4 * f * (1 - f))
        points.append((px, py))
    sign = 1 if dx > 0 else -1
    for i in reversed(range(len(points))):
        px, py = points[i]
        f = i / abs(dx)
        size = int((sin(pi * f) ** 0.6) * depth)
        notch = 1 if i % 6 == 5 else 0
        c = light - (1 if i % 6 in (0, 1) else 0)
        a.line(25, px, py, px + sign * 3, py + size + 1 - notch * 4)
        a.line(c - 1, px, py, px + sign * 3, py + size - 1 - notch * 4)
        if size > 4:
            a.line(c, px, py, px + sign * 2, py + size // 2)
        if i % 6 == 3 and size > 5:
            a.line(light + 1, px, py + 1, px + sign * 2, py + size // 2)
    a.line(25, *[n for px, py in points for n in (px, py - 1)])
    a.line(light + 1, *[n for pair in points for n in pair])


def palm():
    trunk = Art(96, 116)
    trunk.oval(53, 108, 19, 4, 17)
    trunk.oval(49, 107, 10, 3, 16)
    for y in range(106, 29, -6):
        x = 49 - round(9 * sin((y - 26) / 26))
        w = 3 + (y - 30) // 30
        trunk.poly(
            11, x - w - 2, y + 2, x - w, y - 6, x + w - 1, y - 7, x + w + 2, y, edge=8
        )
        trunk.line(12, x - w, y + 1, x - w + 1, y - 4, x + 1, y - 5, width=2)
        trunk.line(10, x + w, y - 4, x + w, y - 1)
        trunk.line(14, x - w, y - 4, x - w + 2, y - 5)
    crown = Art(96, 116)
    for spec in [
        (-13, -16, 7, 11, 28),
        (19, -16, 10, 10, 28),
        (-35, -6, 16, 10, 29),
        (38, -8, 11, 10, 29),
        (-45, 10, 13, 12, 29),
        (43, 13, 14, 12, 28),
        (23, 25, 14, 12, 29),
        (-27, 25, 17, 13, 29),
        (-13, 32, 6, 9, 28),
    ]:
        frond(crown, 47, 31, *spec)
    for x, y in [(41, 37), (51, 40), (46, 42)]:
        crown.oval(x, y, 4, 5, 8)
        crown.oval(x, y, 3, 4, 10)
        crown.oval(x - 1, y - 1, 2, 3, 12)
        crown.line(14, x - 2, y - 2, x - 1, y - 3)
    frond(crown, 47, 31, 12, 12, 6, 10, 29)
    return trunk, crown


def bush(a, x, y, r, flowers=True):
    a.oval(x + 1, y, 17, 4, 32)
    for j in range(3):
        for i in range(5):
            cx = x - 13 + i * 6 + r.randrange(4)
            cy = y - 13 + 4 * j + r.randrange(3) + abs(i - 2) * 2
            hue = r.choice([27, 28, 29])
            a.oval(cx, cy, 6, 5, 25)
            a.oval(cx, cy - 1, 5, 4, hue - 1)
            a.line(
                hue,
                cx - 4,
                cy - 1,
                cx - 2,
                cy - 4,
                cx + 1,
                cy - 3,
                cx + 4,
                cy - 1,
                width=2,
            )
            a.line(hue + 1, cx - 3, cy - 3, cx - 1, cy - 4)
            if flowers and r.random() < 0.19:
                a.stamp(cx - 4, cy - 6, FLOWER, COLORS)


def spike(a, x, y):
    for dx, dy, c in [
        (-7, -21, 27),
        (6, -17, 26),
        (-13, -10, 28),
        (14, -11, 27),
        (2, -14, 29),
        (-9, -5, 29),
        (9, -6, 28),
    ]:
        a.poly(
            c,
            x - 2,
            y,
            x + dx // 2 - 4,
            y + dy // 2,
            x + dx,
            y + dy,
            x + dx // 2 + 4,
            y + dy // 2,
            x + 2,
            y,
            edge=25,
        )
        a.line(c + 1, x, y - 3, x + dx, y + dy)


def build():
    r = Random(127)
    trunk, crown = palm()
    trunk.export("palm-trunk")
    crown.export("palm-leaves")
    a = Art(480, 270)
    for x, y in [
        (6, 152),
        (41, 162),
        (202, 140),
        (453, 153),
        (476, 158),
        (59, 202),
        (17, 254),
        (101, 269),
        (132, 275),
        (298, 274),
        (410, 275),
        (449, 270),
        (475, 268),
    ]:
        bush(a, x, y, r)
    for x, y in [
        (26, 154),
        (218, 143),
        (29, 261),
        (86, 269),
        (316, 272),
        (465, 160),
        (54, 217),
        (436, 269),
        (398, 266),
    ]:
        spike(a, x, y)
    a.export("garden")
