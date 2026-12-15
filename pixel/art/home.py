"""Hand-drawn P3 garden objects and Leah's four-direction stride cycle."""

import json

from brush import ROOT, Art, strip
from island import BACK, SIDE, frame, records, save
from PIL import Image
from sprites import APRON, BRAID, COLORS, FLOWER


def walk(direction, stride):
    a = Art(32, 48)
    profile = direction in ("left", "right")
    y = 30 - int(abs(stride) == 2)
    for sign in (-1, 1):
        x = 16 + sign * (1 + stride * 2 if profile else 3)
        lift = max(0, sign * stride)
        frame(a, x - 3, 37, 6, 7 - lift, [0, 4, 6])
        a.box(x - 3, 41 - lift, x + 2, 43 - lift, 0)
        a.line(10, x - 2, 42 - lift, x + 1, 42 - lift)
    if profile:
        frame(a, 11, y, 10, 10, [0, 24, 26])
        a.line(46, 19, y + 3, 19, y + 8)
        a.line(53, 11, y + 5, 18, y + 5)
    else:
        a.stamp(10, y, "\n".join(APRON.strip().splitlines()[:10]), COLORS)
        if direction == "up":
            a.box(12, y + 2, 19, y + 5, 53)
            a.line(24, 12, y + 6, 19, y + 6)
            a.line(53, 14, y + 8, 16, y + 6, 18, y + 8)
    for sign in [1] if profile else [-1, 1]:
        x = 16 if profile else 16 + sign * 6
        u = x - stride * 2 if profile else x
        v = y + 6 + (0 if profile else sign * stride)
        a.line(0, x, y + 3, u, v, width=5)
        a.line(6, x, y + 3, u, v, width=3)
        a.oval(u, v, 2, 2, 0)
        a.oval(u, v, 1, 1, 7)
        frame(a, x - 2, y + 1, 5, 5, [0, 53])
        a.line(46, x - 1, y + 4, x + 1, y + 4)
    if direction == "down":
        a.stamp(7, y - 18, BRAID, COLORS)
    else:
        a.stamp(7, y - 18, "\n".join(BRAID.strip().splitlines()[:7]), COLORS)
        a.stamp(9 if profile else 8, y - 12, SIDE if profile else BACK, COLORS)
        a.line(10, 12, y - 11, 16, y - 11)
    a.stamp(8 if profile or direction == "up" else 16, y - 13, FLOWER, COLORS)
    if direction == "left":
        a.im = a.im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    return a


def bench():
    a = Art(44, 48)
    a.oval(22, 42, 21, 4, 33)
    for x in (6, 32):
        frame(a, x, 17, 6, 27, [8, 11, 12])
        a.line(14, x + 1, 19, x + 1, 37)
    for y in (18, 24, 33):
        frame(a, 3, y, 38, 6, [8, 11, 13])
        a.line(19, 4, y + 1, 38, y + 1)
        a.line(12, 9, y + 3, 14, y + 3)
        for x in (6, 37):
            a.dot(x, y + 2, 9)
    a.poly(19, 3, 33, 7, 29, 36, 29, 40, 33, edge=8)
    a.line(11, 6, 31, 37, 31)
    for x in (2, 36):
        frame(a, x, 27, 6, 9, [8, 12, 14])
    frame(a, 22, 22, 12, 10, [8, 57, 59])
    a.line(53, 24, 26, 31, 26)
    a.line(53, 28, 24, 28, 29)
    return a


def flowers():
    a = Art(44, 48)
    a.oval(22, 42, 20, 4, 33)
    frame(a, 6, 28, 32, 15, [8, 10, 12])
    for x in range(8, 36, 5):
        a.line(9, x, 32, x, 41)
        a.line(13, x + 1, 32, x + 1, 40)
    frame(a, 4, 27, 36, 6, [8, 13, 19])
    for i, x in enumerate(range(5, 42, 5)):
        y = 25 - (i * 7) % 8
        a.oval(x, y, 4, 5, 25)
        a.oval(x, y - 2, 3, 3, 28)
        a.line(30, x - 2, y - 3, x + 1, y)
    for i, (x, y) in enumerate(
        [(3, 21), (10, 14), (17, 20), (24, 13), (31, 19), (27, 25)]
    ):
        colors = COLORS if i % 3 else dict(COLORS, R=12, F=14, c=15)
        a.stamp(x, y, FLOWER, colors)
    return a


def chime(red):
    a = Art(44, 48)
    a.oval(20, 42, 14, 3, 33)
    frame(a, 8, 7, 5, 36, [8, 12, 14])
    frame(a, 5, 6, 33, 5, [8, 12, 19])
    a.line(9, 12, 17, 19, 10, width=2)
    a.line(8, 26, 11, 26, 15)
    a.poly(13, 17, 18, 24, 13, 28, 13, 35, 18, edge=8)
    a.line(15, 21, 16, 29, 16)
    for x, length in [(19, 27), (26, 33), (33, 26)]:
        a.line(9, x, 18, x, length)
        a.oval(x, 20, 1, 1, 15)
        a.oval(x, length, 3, 4, 8)
        a.oval(x, length - 1, 2, 3, 58 if red else 43)
        a.line(60 if red else 54, x - 1, length - 2, x - 1, length + 1)
        a.dot(x, length - 2, 53)
        a.oval(x, length + 4, 1, 1, 14)
    a.stamp(6, 5, FLOWER, COLORS)
    return a


def barrel():
    a = Art(44, 48)
    a.oval(21, 42, 16, 4, 33)
    frame(a, 8, 19, 27, 24, [8, 11, 12])
    for x in range(11, 34, 5):
        a.line(10, x, 21, x, 41)
        a.line(13, x + 1, 21, x + 1, 40)
    for y in (24, 36):
        frame(a, 7, y, 29, 5, [8, 41, 43])
        a.line(54, 10, y + 1, 24, y + 1)
        for x in (11, 30):
            a.dot(x, y + 2, 14)
    for i, c in enumerate([8, 12, 19, 8, 42, 45]):
        a.oval(21, 18, 13 - i, 6 - i, c)
    a.line(51, 14, 18, 19, 17)
    frame(a, 18, 28, 8, 8, [8, 13, 14])
    a.line(8, 22, 32, 22, 36, width=4)
    a.line(19, 22, 31, 22, 35, width=2)
    a.oval(22, 39, 1, 2, 54)
    a.dot(22, 38, 53)
    return a


def build():
    frames = [
        walk(d, s)
        for d in ("down", "left", "right", "up")
        for s in (0, 1, 2, 0, -1, -2)
    ]
    save("stroll", strip(frames), 24, [16, 44])
    save("decor", strip([bench(), flowers(), chime(False), chime(True), barrel()]), 5)
    return records


if __name__ == "__main__":
    sheets = build()
    path = ROOT / "island" / "home.json"
    path.write_text(
        json.dumps(
            {"source": "art/home.py", "palette": "art/palette.gpl", "assets": sheets},
            indent=2,
        )
        + "\n",
        encoding="utf-8",
    )
    print("PASS 24 walking frames, 5 garden objects")
