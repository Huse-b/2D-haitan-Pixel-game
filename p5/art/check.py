"""Check the actual P5 files against the pixel palette, renderer sizes and alpha contract."""
import json
import os
from pathlib import Path
import subprocess
import sys

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
TOOLS = Path(os.environ.get('ALOHA_ASSET_SCRIPTS', 'D:/youxi-skill/create-game-assets/scripts'))
sys.path.insert(0, str(ROOT.parent / 'pixel' / 'art'))
from brush import PALETTE

SPECS = {
    'mark': (32,48,10), 'milo': (32,48,16), 'visitor': (32,48,12),
    'tower': (64,96,2), 'flag': (24,24,4), 'castle': (44,36,2),
    'tokens': (16,16,4), 'crab': (16,12,3), 'friends': (32,32,2),
}


def check():
    folder = ROOT / 'art'
    records = json.loads((folder / 'manifest.json').read_text(encoding='utf-8'))['assets']
    assert set(records) == set(SPECS) == {p.stem for p in folder.glob('*.png')}
    sprites = []
    decoded = 0
    for name, (w, h, count) in SPECS.items():
        record = records[name]
        assert record['source'] and record['license'] and record['technical_checks_passed']
        assert record['cell'] == [w,h] and record['frames'] == count
        assert record['alpha']
        path = folder / (name + '.png')
        args = [sys.executable, '-B', str(TOOLS / 'asset_report.py'), str(path),
                '--expect-size', f'{w*count}x{h}', '--max-colors', '64', '--json']
        if record['alpha']:
            args.append('--require-alpha')
            sprites.append(str(path))
        subprocess.run(args, check=True, stdout=subprocess.PIPE)
        with Image.open(path) as atlas:
            assert atlas.size == (w*count,h) and atlas.mode == 'RGBA'
            decoded += atlas.width*atlas.height*4
            frames = set()
            for i in range(count):
                frame = atlas.crop((i*w,0,(i+1)*w,h))
                colors = {color for _,color in frame.getcolors(65)}
                assert colors <= {*PALETTE, (0,0,0,0)} and frame.getbbox(), (name, i)
                assert ((0,0,0,0) in colors) == record['alpha'], (name, i)
                frames.add(frame.tobytes())
                if h == 48:
                    assert record['anchor'] == [16,44] and len(colors)-1 <= 24
                    assert frame.getbbox()[3] == 44 and frame.crop((10,43,22,44)).getbbox()
            assert len(frames) >= count//2, name
    subprocess.run([sys.executable, '-B', str(TOOLS / 'build_preview_sheet.py'), *sprites,
                    '--columns','2','--cell-size','384','--out',str(ROOT / 'screenshots/p5-sheet.png')], check=True)
    print('PASS', len(records), 'P5 PNGs,', decoded, 'decoded RGBA bytes')


if __name__ == '__main__':
    check()
