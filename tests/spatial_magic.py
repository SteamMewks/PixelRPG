"""From the repository root, run python tests/spatial_magic.py [--record]."""
import argparse
from base64 import b64decode
from io import BytesIO
from pathlib import Path

from playwright.sync_api import sync_playwright

SCENES = ("fire", "meteor", "blizzard", "frostnova")
EX = Path("enhanced/TENFOLD_v16_EX.html")
SPATIAL = Path("spatial/TENFOLD_v16_Spatial.html")
HOOK = "function startGame() {"
SCENE = """
window.playCast=async ([key, record])=>{
  cancelAnimationFrame(rafId);
  Math.random=circlePlacementRng('spatial');
  enterDebugRoom();
  enemies.length=0;
  player.mp=player.maxMp=100;
  const x=player.x+98,y=combatY(player);
  const target=createEnemy('slime',x,player.y,{floor:1,level:3});
  enemies.push(target);
  target.hp=target.maxHp=9999;
  target.bindTimer=50;
  rollPlayerHit=()=>true;

  // Track direct hits independently from fire's periodic HP loss.
  let frame=0;
  const direct=[],original=magicDamageTarget;
  magicDamageTarget=(...args)=>{
    if(args[0]===target)direct.push(frame);
    return original(...args);
  };
  const card=makeMagicCard(key,4);
  player.deck.push(card);
  if(!startMagicCast(card,x,y,0))throw Error('cast '+key);
  const sheet=document.createElement('canvas');
  sheet.width=320;sheet.height=264;
  const g=sheet.getContext('2d');
  const frames=[],state=[],chant=activeCasts[0].maxTimer;
  for(frame=1;frame<=Math.ceil(chant*30)+60;frame++){
    update(1/30);
    state.push([player.mp,player.hp,target.hp,activeCasts[0]?.timer,persistentSpells[0]?.next]);
    if(frame/30-chant<-.55)continue;
    await new Promise(requestAnimationFrame);
    render();
    if(record){
      g.drawImage(canvas,Math.round((player.x+56-camera.x)*camera.zoom)-160,
        Math.round((y-camera.y)*camera.zoom)-143,320,264,0,0,320,264);
      frames.push(sheet.toDataURL('image/png').split(',')[1]);
    }
  }
  return {frames,state,direct,chant};
};
"""


def capture(browser, path, key, record):
    errors = []
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    page.on("pageerror", lambda error: errors.append(str(error)))
    html = path.read_text().replace(HOOK, SCENE + HOOK)
    page.route("http://localhost/", lambda r: r.fulfill(content_type="text/html", body=html))
    page.goto("http://localhost/")
    result = page.evaluate("args => playCast(args)", [key, record])
    page.close()
    assert not errors, errors
    return result


def record_reel(scenes):
    from PIL import Image, ImageDraw
    output = []
    for samples in zip(*scenes):
        sheet = Image.new("RGB", (648, 584), "#101627")
        for n, sample in enumerate(samples):
            x, y = (n % 2) * 328, (n // 2) * 292
            sheet.paste(Image.open(BytesIO(b64decode(sample))), (x, y+24))
            label = SCENES[n].upper().replace("FROSTNOVA", "FROST NOVA")
            ImageDraw.Draw(sheet).text((x+8, y+5), label, fill="#f8dc95")
        output.append(sheet)
    output[0].save(SPATIAL.with_name("casts.webp"), save_all=True,
                   append_images=output[1:], duration=33, loop=0, quality=84, method=3)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--record", action="store_true")
    args = parser.parse_args()
    scenes = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
        for key in SCENES:
            old = capture(browser, EX, key, False)
            new = capture(browser, SPATIAL, key, args.record)
            scenes.append(new.pop("frames"))
            old.pop("frames")
            assert old == new, key
            assert len(new["direct"]) == 1, key
            delay = new["direct"][0]/30 - new["chant"]
            assert abs(delay - (.83 if key == "meteor" else 0)) <= 1/30
            print(key, "direct hit frame", new["direct"][0], flush=True)
    if args.record:
        record_reel(scenes)
