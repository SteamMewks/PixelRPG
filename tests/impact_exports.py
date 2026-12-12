"""Regenerate Studio strips locally and check their metadata and embedded bytes."""
import json
import re
from pathlib import Path
import subprocess
import sys
from tempfile import TemporaryDirectory

from PIL import Image

root = Path(__file__).resolve().parents[1]
studio = root / '.agents/skills/pixel-art-studio/scripts/pixel_art.py'
html = next(root.glob('TENFOLD*.html')).read_text()
lower = set(re.findall(r"spellKey:'(\w+)'[^}]*?tier:'lower'", html))
assert lower == {'fire', 'dark', 'thunder', 'metal', 'blizzard', 'light'}, lower
for key in sorted(lower):
    folder = root / 'assets' / key
    with TemporaryDirectory() as out:
        subprocess.run([sys.executable, str(studio), 'render', str(folder/'source.json'),
                        '--out', out, '--columns', '5', '--padding', '0', '--scale', '8'],
                       check=True, stdout=subprocess.DEVNULL)
        assert json.loads((folder/'atlas.json').read_text()) == json.loads((Path(out)/'atlas.json').read_text()), key
        with Image.open(folder/'atlas.png') as a, Image.open(Path(out)/'atlas.png') as b:
            assert a.size == b.size and a.mode == b.mode == 'RGBA' and a.tobytes() == b.tobytes(), key
        print(key, 'metadata and pixels match')
subprocess.run([sys.executable, str(root/'tools/embed_impacts.py'), '--check'], check=True)
