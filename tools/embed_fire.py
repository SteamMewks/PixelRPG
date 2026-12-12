"""Refresh the offline Fire impact from the Studio export."""
import base64
import json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
folder = root / 'assets/fire'
html = next(root.glob('TENFOLD*.html'))
frames = json.loads((folder/'atlas.json').read_text())['frames']
ends = []
for i, frame in enumerate(frames):
    assert frame['rect'] == [16*i, 0, 16, 16]
    assert frame['pivot'] == [8, 8]
    assert frame['duration_ms'] > 0
    ends.append((ends[-1] if ends else 0) + frame['duration_ms'])
assert len(ends) == 5
png = base64.b64encode((folder/'atlas.png').read_bytes()).decode()
before, rest = html.read_text().split('// BEGIN FIRE ATLAS')
_, after = rest.split('// END FIRE ATLAS')
html.write_text(before + f"""// BEGIN FIRE ATLAS
      const fireFrameEnds = {ends};
      const fireAtlas = new Image();
      fireAtlas.src = 'data:image/png;base64,{png}';
      // END FIRE ATLAS""" + after)
