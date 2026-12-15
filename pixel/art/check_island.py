"""Check the playtest art independently of P1 exports. Run after island.py."""

import json
import os
import subprocess
import sys
from pathlib import Path

from brush import PALETTE, ROOT
from PIL import Image

TOOLS = Path(
    os.environ.get("ALOHA_ASSET_SCRIPTS", "D:/youxi-skill/create-game-assets/scripts")
)
SPECS = {
    "yard": (480, 270, 1, 1),
    "house": (222, 150, 1, 1),
    "chest": (32, 32, 2, 1),
    "sign": (32, 39, 1, 1),
    "strand": (480, 270, 1, 1),
    "sail": (62, 52, 1, 1),
    "icons": (16, 16, 15, 1),
    "hero": (32, 48, 43, 2),
    "leah": (32, 48, 16, 1),
    "portrait": (32, 32, 1, 1),
    "stroll": (32, 48, 24, 1),
    "decor": (44, 48, 5, 1),
}


def check():
    folder = ROOT / "island"
    records = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))[
        "assets"
    ]
    records.update(
        json.loads((folder / "home.json").read_text(encoding="utf-8"))["assets"]
    )
    assert set(SPECS) == set(records) == {path.stem for path in folder.glob("*.png")}
    names = []
    total = 0
    for name, (w, h, cols, rows) in SPECS.items():
        rec = records[name]
        assert rec["cell"] == [w, h] and rec["columns"] == cols
        assert rec["frames"] == cols * rows
        assert rec["alpha"] == (name != "yard")
        path = "island/" + rec["file"]
        names.append(path)
        args = [
            sys.executable,
            "-B",
            str(TOOLS / "asset_report.py"),
            path,
            "--expect-size",
            f"{w * cols}x{h * rows}",
            "--max-colors",
            "65",
        ]
        if rec["alpha"]:
            args.append("--require-alpha")
        subprocess.run(args, cwd=ROOT, check=True)
        with Image.open(ROOT / path) as atlas:
            total += atlas.width * atlas.height * 4
            assert max(atlas.size) <= 2048
            for i in range(cols * rows):
                x, y = i % cols * w, i // cols * h
                frame = atlas.crop((x, y, x + w, y + h)).convert("RGBA")
                colors = {color for _, color in frame.getcolors(65)}
                assert colors <= {*PALETTE, (0, 0, 0, 0)}
                assert ((0, 0, 0, 0) in colors) == rec["alpha"]
                colors.discard((0, 0, 0, 0))
                assert 0 < len(colors) <= rec["max_colors"]
                if name in ("hero", "leah", "stroll"):
                    assert len(colors) <= 24 and rec["anchor"] == [16, 44]
                    assert frame.getbbox()[3] == 44
    subprocess.run(
        [
            sys.executable,
            "-B",
            str(TOOLS / "build_preview_sheet.py"),
            *names,
            "--columns",
            "5",
            "--cell-size",
            "200",
            "--out",
            "screenshots/home-contact.png",
        ],
        cwd=ROOT,
        check=True,
    )
    print(
        f"PASS {len(names)} island PNGs, {total} decoded RGBA bytes, 126 character frames"
    )


if __name__ == "__main__":
    check()
