"""Pixel drawing primitives. All coordinates are logical pixels, bounds inclusive."""

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "assets"
OUT.mkdir(exist_ok=True)
PALETTE = [
    tuple(map(int, row.split()[:3])) + (255,)
    for row in (ROOT / "art/palette.gpl").read_text(encoding="utf-8").splitlines()
    if row.strip() and row.strip()[0].isdigit()
]
assert len(set(PALETTE)) == len(PALETTE) == 64


class Art:
    def __init__(self, w, h):
        self.im = Image.new("RGBA", (w, h))
        self.d = ImageDraw.Draw(self.im)

    def box(self, x, y, x2, y2, c):
        self.d.rectangle((x, y, x2, y2), PALETTE[c])

    def line(self, c, *pts, width=1):
        self.d.line(pts, PALETTE[c], width=width)

    def dot(self, x, y, c):
        self.d.point((x, y), PALETTE[c])

    def poly(self, c, *pts, edge=None):
        self.d.polygon(pts, PALETTE[c], None if edge is None else PALETTE[edge])

    def oval(self, x, y, rx, ry, c):
        self.d.ellipse((x - rx, y - ry, x + rx, y + ry), PALETTE[c])

    def stamp(self, x, y, glyph, colors, flip=False):
        for j, row in enumerate(glyph.strip().splitlines()):
            row = row.strip()
            for i, k in enumerate(row[::-1] if flip else row):
                if k != ".":
                    self.dot(x + i, y + j, colors[k])

    def paste(self, obj, x, y):
        self.im.alpha_composite(obj.im if isinstance(obj, Art) else obj, (x, y))

    def export(self, name):
        self.im.save(OUT / (name + ".png"), optimize=True)


def strip(parts):
    parts = list(parts)
    w, h = parts[0].im.size
    row = Art(w * len(parts), h)
    for i, part in enumerate(parts):
        assert part.im.size == (w, h)
        row.paste(part, i * w, 0)
    return row
