"""Validate every export with the locally installed game art tools."""

import json
import os
import subprocess
import sys
from pathlib import Path

from brush import OUT, PALETTE, ROOT
from PIL import Image

TOOLS = Path(
    os.environ.get("ALOHA_ASSET_SCRIPTS", "D:/youxi-skill/create-game-assets/scripts")
)
# Single-cell dimensions, frames per row, transparent, editable source, role.
SPECS = {
    "style-board": (480, 270, 1, False, "build", "P1 首帧合成参考"),
    "ground": (480, 270, 1, False, "terrain", "沙地、步道及草地的完整底层"),
    "tide": (480, 128, 4, True, "terrain", "岸线与浪花循环，每帧 450 ms"),
    "tiles": (16, 16, 5, False, "terrain", "草、沙、水、干耕地、湿耕地"),
    "palm-trunk": (96, 116, 1, True, "flora", "树干与静态投影"),
    "palm-leaves": (96, 116, 1, True, "flora", "棕榈树冠"),
    "garden": (480, 270, 1, True, "flora", "灌木和花丛前景"),
    "props": (480, 270, 1, True, "props", "固定装饰、栈桥、篱笆与野餐垫"),
    "boards": (42, 56, 1, True, "props", "吧台旁的冲浪板"),
    "bar": (150, 124, 1, True, "bar", "茅草屋顶、酒柜与招牌"),
    "counter": (150, 124, 1, True, "bar", "遮挡店员的吧台前沿与凳子"),
    "player": (32, 48, 2, True, "sprites", "主角正面待机和眨眼"),
    "clerk": (
        32,
        48,
        8,
        True,
        "sprites",
        "莉亚正面待机两帧和招手六格，每格 150 ms，含复用姿势",
    ),
    "radish": (16, 16, 4, True, "sprites", "播种、幼苗、生长、成熟"),
    "items": (16, 16, 6, True, "sprites", "种子袋、浇水壶、小萝卜、贝壳、鱼、椰子水"),
    "shadow": (32, 12, 1, True, "build", "独立脚底阴影"),
    "rack": (140, 28, 1, True, "build", "六格物品样板底框"),
    "flower": (10, 10, 1, True, "build", "花朵标志"),
}


def inspect(name, spec):
    w, h, frames, alpha, source, role = spec
    path = f"assets/{name}.png"
    actor = name in ("player", "clerk")
    limit = 24 if actor else 64
    args = [
        sys.executable,
        "-B",
        str(TOOLS / "asset_report.py"),
        path,
        "--expect-size",
        f"{w * frames}x{h}",
        "--max-colors",
        str(limit + int(alpha)),
        "--json",
    ]
    if alpha:
        args.append("--require-alpha")
    result = subprocess.run(args, cwd=ROOT, capture_output=True, text=True, check=False)
    if result.returncode:
        raise ValueError(result.stdout or result.stderr)
    report = json.loads(result.stdout)["assets"][0]
    with Image.open(ROOT / path) as atlas:
        assert alpha or report["alpha_min"] == 255, name
        stats = []
        for frame in range(frames):
            cell = atlas.crop((frame * w, 0, (frame + 1) * w, h)).convert("RGBA")
            colors = {v for _, v in cell.getcolors(65)}
            assert colors <= {*PALETTE, (0, 0, 0, 0)}, name
            if alpha:
                assert (0, 0, 0, 0) in colors, name
            colors.discard((0, 0, 0, 0))
            assert 0 < len(colors) <= limit, name
            stats.append(len(colors))
            if actor:
                assert (
                    cell.getbbox()[3] == 44
                    and cell.getbbox()[0] > 0
                    and cell.getbbox()[2] < 32
                )
                assert cell.getpixel((14, 43))[3] == cell.getpixel((17, 43))[3] == 255
    report["opaque_colors_per_frame"] = stats
    metadata = {
        "id": name,
        "path": path,
        "role": role,
        "status": "style-study",
        "technical": {
            "cell": [w, h],
            "frames": frames,
            "alpha": alpha,
            "filtering": "nearest",
            "anchor": [16, 44]
            if actor
            else [49, 107]
            if name.startswith("palm")
            else [0, 0],
            "collision": None,
        },
        "source": {
            "kind": "code-authored",
            "file": f"art/{source}.py",
            "creator": "Codex / Pillow",
            "created_at": "2026-12-14",
            "license": "项目内原创样板，未引入外部素材，未另行指定发布许可",
        },
        "verification": {"technical_checks_passed": True, "approved_by": None},
    }
    return report, metadata


def main():
    assert {p.stem for p in OUT.glob("*.png")} == set(SPECS)
    reports, records = zip(
        *(inspect(name, spec) for name, spec in SPECS.items()), strict=True
    )
    review = ROOT / "screenshots"
    review.mkdir(exist_ok=True)
    subprocess.run(
        [
            sys.executable,
            "-B",
            str(TOOLS / "build_preview_sheet.py"),
            *(record["path"] for record in records),
            "--out",
            "screenshots/contact.png",
            "--columns",
            "5",
            "--cell-size",
            "192",
        ],
        cwd=ROOT,
        check=True,
    )
    repeated = Image.new("RGB", (240, 48))
    with Image.open(OUT / "tiles.png") as tiles:
        for i in range(5):
            cell = tiles.crop((i * 16, 0, i * 16 + 16, 16))
            for x in range(3):
                for y in range(3):
                    repeated.paste(cell, (48 * i + x * 16, y * 16))
    repeated.resize((960, 192), Image.Resampling.NEAREST).save(
        review / "tile-repeat.png"
    )
    for basename, data in [
        ("asset-qa", {"ok": True, "assets": reports}),
        (
            "asset-manifest",
            {
                "schema_version": 1,
                "palette": "art/palette.gpl",
                "layout": "scene.js",
                "assets": records,
            },
        ),
    ]:
        (OUT / (basename + ".json")).write_text(
            json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8"
        )
    print(
        f"PASS {len(records)} PNGs, {len(PALETTE)} palette entries, alpha and anchors"
    )


if __name__ == "__main__":
    main()
