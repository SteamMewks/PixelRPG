"""Capture an upward Thunder swipe before and after release. Optional output PNG."""
from io import BytesIO
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
HOOK = """
window.setupThunder = () => {
  cancelAnimationFrame(rafId);
  Math.random=circlePlacementRng('thunder-aim');
  enterDebugRoom();
  enemies.length=0;
  popups.length=0;
  trainingPanel.hidden=true; // The training dummy has been removed.
  const en=createEnemy('slime',player.x,player.y-85,{floor:1,level:3});
  en.x=player.x; en.y=player.y-85; en.hp=50; en.maxHp=100;
  enemies.push(en);
  const card=makeMagicCard('thunder');
  player.deck.push(card);
  player.mp=player.maxMp=Math.max(player.maxMp,spellMpCost(card));
  activateDeckCard(card.uid);
  render();
};
window.inspectAim = () => {
  render();
  const aim=magicTargeting;
  const buttons=[actionInfo,actionCancel,actionCommit].map(b=>{
    const r=b.getBoundingClientRect();
    return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight &&
      b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));
  });
  const tipY=(aim.previewY-Math.round(camera.y))*camera.zoom;
  const en=enemies[0];
  const x=(en.x-Math.round(camera.x))*camera.zoom;
  const y=(en.y+12-Math.round(camera.y))*camera.zoom;
  const hp=[-8,8].map(dx=>Array.from(ctx.getImageData(x+dx,y,1,1).data).slice(0,3));
  return {buttons,tipY,hp,selected:aim.selected,disabled:actionCommit.disabled,
          angle:aim.previewAngle,reach:combatY(player)-aim.previewY};
};
"""

with sync_playwright() as pw:
    html = next(ROOT.glob('TENFOLD*.html')).read_text()
    hook = 'function startGame() {'
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    shots = []
    for w, h in [(320, 568), (390, 844)]:
        page = browser.new_page(viewport=dict(width=w, height=h), has_touch=True,
                                is_mobile=True, offline=True)
        page.route('http://localhost/', lambda r: r.fulfill(
            content_type='text/html', body=html.replace(hook, HOOK+hook)))
        page.goto('http://localhost/')
        page.evaluate('setupThunder()')
        session = page.context.new_cdp_session(page)
        def touch(kind, y=None, x=100):
            session.send('Input.dispatchTouchEvent', dict(type='touch'+kind,
                touchPoints=[] if y is None else [dict(id=0, x=x, y=y)]))
            page.evaluate('() => new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(()=>r())))')

        # Confirm a horizontal direction first, then redirect upwards.
        touch('Start', 290)
        touch('Move', 290, 170)
        touch('End')
        previous = page.evaluate('inspectAim()')
        assert previous['selected'] and previous['angle'] == 0
        touch('Start', 290)
        touch('Move', 230)
        for released in [False, True]:
            if released:
                touch('End')
            state = page.evaluate('inspectAim()')
            print(w, released, state)
            shots.append(page.screenshot())
            assert state['selected'] == released and state['disabled'] != released
            assert state['reach'] == 160 and all(state['buttons'])
            assert state["hp"] == [[220, 68, 68], [22, 32, 43]]
        page.close()

    if len(sys.argv) > 1:
        from PIL import Image, ImageDraw
        sheet = Image.new('RGB', (1444, 868), '#101825')
        draw = ImageDraw.Draw(sheet)
        x = 0
        for i, shot in enumerate(shots):
            image = Image.open(BytesIO(shot))
            label = 'Released' if i % 2 else 'Aiming'
            draw.text((x+8, 4), f'{image.width} x {image.height}   {label}', fill='white')
            sheet.paste(image, (x, 24))
            x += image.width+8
        sheet.save(sys.argv[1])
