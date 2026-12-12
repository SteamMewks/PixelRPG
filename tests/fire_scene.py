"""Top row omits atlas, bottom enables it. Pass a PNG path to save the comparison."""
import base64
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
window.fireScene = async () => {
  cancelAnimationFrame(rafId);
  await fireAtlas.decode();
  Math.random = circlePlacementRng('fire-scene');
  enterDebugRoom();
  const en = createEnemy('slime', player.x+55, player.y, {floor:1,level:3});
  enemies.push(en);
  en.x=player.x+55; en.y=player.y; en.hp=en.maxHp=9999;
  rollPlayerHit = () => true;
  const target = {tx:en.x, ty:combatY(en)};
  const cast = level => {
    executeMagicSpell({spellKey:'fire', magicLevel:level, ...target});
    if (magicEffects.at(-1).level!==level || !magicEffects.at(-1).hit) throw Error('miss');
  };
  const sheet = document.createElement('canvas');
  const w=140, h=142, samples=[0,50,100,180,300];
  sheet.width=w*samples.length; sheet.height=h*2+24;
  const out=sheet.getContext('2d');
  out.fillStyle='#101825'; out.fillRect(0,0,sheet.width,sheet.height);
  out.fillStyle='white'; out.font='14px monospace';
  const draw=ctx.drawImage.bind(ctx);
  let enabled=false, frames=[];
  ctx.drawImage = (img,...args) => {
    if (img===fireAtlas) {
      if (!enabled) return;
      frames.push(args[0]/16);
    }
    draw(img,...args);
  };
  const rows=[];
  cast(1);
  for(let ms=0; ms<=300; ms+=10) {
    if(ms) update(.01);
    // Inject two rapid hits for a layering stress test, bypassing casting delays.
    if(ms===50) cast(3);
    if(ms>=50 && ms<=180){
      const labels=popups.filter(p=>p.kind==='damage' && p.hitTarget===en.id);
      if(labels.length!==2 || Math.abs(labels[0].x-labels[1].x)<36)
        throw Error('overlapping rapid hits at '+ms+' ms');
    }
    const col=samples.indexOf(ms);
    if(col<0) continue;
    out.fillText(ms+' ms',col*w+45,17);
    frames=[];
    const rng=Math.random;
    for(let row=0;row<2;row++) {
      Math.random=circlePlacementRng('draw-'+ms);
      enabled=!!row;
      render();
      const x=Math.round(camera.zoom*(target.tx-Math.round(camera.x)));
      const y=Math.round(camera.zoom*(target.ty-Math.round(camera.y)));
      out.drawImage(ctx.canvas,x-w/2,y-h/2,w,h,col*w,24+h*row,w,h);
    }
    Math.random=rng;
    rows.push(frames);
  }
  return {rows,png:sheet.toDataURL()};
};
"""

with sync_playwright() as pw:
    html = next(ROOT.glob("TENFOLD*.html")).read_text()
    hook = "function startGame() {"
    browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page(viewport=dict(width=390, height=844), offline=True)
    page.route("http://localhost/", lambda route: route.fulfill(
        content_type="text/html", body=html.replace(hook, SCRIPT+hook)))
    page.goto("http://localhost/")
    result = page.evaluate("fireScene()")
    print(result["rows"])
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_bytes(base64.b64decode(result["png"].split(",")[1]))
    assert result["rows"] == [[0], [1,0], [2,1], [4,3], []]
