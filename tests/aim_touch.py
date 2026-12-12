"""Interrupted re-aiming must preserve the selected target through confirmation."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

script = """
window.setupAim = spell => {
  cancelAnimationFrame(rafId);
  enterDebugRoom();
  enemies.length=0;
  player.mp=999;
  const card=makeMagicCard(spell);
  player.deck.push(card);
  activateDeckCard(card.uid);
  render();
};
window.aimState = () => {
  const a=magicTargeting;
  return [a.previewX,a.previewY,a.previewAngle,a.selected,actionCommit.disabled];
};
window.castState = () => {
  const cast=activeCasts[0]||magicPursuit;
  return [cast.tx,cast.ty];
};
"""
with sync_playwright() as pw:
    version = '--v19' in sys.argv
    root = Path(__file__).resolve().parents[1]
    game = root / 'magic19/PIXEL_QUEST_v19.html' if version else next(root.glob('TENFOLD*.html'))
    html = game.read_text()
    source = html.replace('function startGame() {', script+'function startGame() {')
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True)
    page.route('http://localhost/', lambda r: r.fulfill(content_type='text/html',body=source))
    session = page.context.new_cdp_session(page)

    def touch(kind, *points):
        session.send('Input.dispatchTouchEvent', dict(type='touch'+kind, touchPoints=[
            dict(id=i,x=x,y=y) for i,(x,y) in enumerate(points)
        ]))

        if kind in ('End','Cancel'):
            page.evaluate('() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(() => done())))')

    for spell in (['heal'] if version else []) + ['fire', 'thunder']:
        page.goto('http://localhost/')
        page.evaluate('setupAim', spell)
        touch('Start', (150,300))
        touch('Move', (220,300))
        touch('End')
        selected = page.evaluate('aimState()')
        assert selected[3:] == [True,False], selected
        for interrupt in ['cancel','pinch']:
            touch('Start', (160,300))
            touch('Move', (160,345))
            preview = page.evaluate('aimState()')
            assert preview[:3] != selected[:3]
            if interrupt == 'pinch':
                touch('Start', (160,345), (260,300))
                touch('End')
            else:
                touch('Cancel')
            restored = page.evaluate('aimState()')
            print(spell, interrupt, selected, restored)
            assert restored == selected
            assert preview[4]
        if spell == 'thunder':
            # A completed re-aim, unlike an interruption, must replace the angle.
            touch('Start', (160,300))
            touch('Move', (160,345))
            # A deliberate re-aim with a short hold, not a fast fling.
            page.wait_for_timeout(150)
            touch('End')
            changed = page.evaluate('aimState()')
            assert changed[2] != selected[2] and changed[3:] == [True,False]
            selected = changed
        page.locator("#action-commit-btn").tap(timeout=3000)
        page.wait_for_timeout(500)
        assert page.evaluate('castState()') == selected[:2]
