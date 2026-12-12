"""Embed 16px Studio impact strips into the single offline HTML."""
import argparse
import base64
import json
from pathlib import Path

from PIL import Image

root = Path(__file__).resolve().parents[1]


def embed(html, key):
    folder = root / 'assets' / key
    meta = json.loads((folder / 'atlas.json').read_text())
    frames = meta['frames']
    ends = []
    for i, frame in enumerate(frames):
        duration = frame['duration_ms']
        if (frame['rect'] != [16*i, 0, 16, 16] or frame['pivot'] != [8, 8]
                or type(duration) is not int or duration <= 0):
            raise ValueError(f'{key}: invalid frame {i}')
        ends.append((ends[-1] if ends else 0) + duration)
    png = folder / 'atlas.png'
    with Image.open(png) as image:
        if (not ends or image.format != 'PNG' or image.mode != 'RGBA'
                or image.size != (16*len(ends), 16)):
            raise ValueError(f'{key}: expected a transparent horizontal strip')
        image.verify()
    data = base64.b64encode(png.read_bytes()).decode()
    start, end = (f'// {tag} {key.upper()} ATLAS' for tag in ('BEGIN', 'END'))
    before, rest = html.split(start)
    _, after = rest.split(end)
    return before + f"""{start}
      const {key}FrameEnds = {ends};
      const {key}Atlas = new Image();
      {key}Atlas.src = 'data:image/png;base64,{data}';
      {end}""" + after


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--check', action='store_true', help='fail on stale embedded assets')
    args = parser.parse_args()
    path = next(root.glob('TENFOLD*.html'))
    original = html = path.read_text()
    for key in ('fire', 'dark', 'thunder', 'metal', 'blizzard', 'light'):
        html = embed(html, key)
    if html != original:
        if args.check:
            raise SystemExit('Run python tools/embed_impacts.py to update embedded assets')
        path.write_text(html)


if __name__ == '__main__':
    main()
