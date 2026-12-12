"""Test the deck's real pointer handlers with Chromium touch input."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(has_touch=True, is_mobile=True, viewport=dict(width=390, height=844))
    html = next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
    page.route('http://localhost/', lambda r: r.fulfill(content_type='text/html', body=html))
    page.goto('http://localhost/')
    bar = page.locator('#quick-deck-bar')
    session = page.context.new_cdp_session(page)

    def touch(kind, *xs):
        session.send('Input.dispatchTouchEvent', dict(type='touch' + kind, touchPoints=[
            dict(x=x, y=y, id=i) for i, x in enumerate(xs)
        ]))

    box = bar.bounding_box()
    y = box['y'] + box['height'] / 2
    bar.evaluate("""el => {
        el.addEventListener('pointercancel', () => window.cancelAt = el.scrollLeft);
        el.addEventListener('click', () => window.clicked = true);
    }""")
    touch('Start', 240)
    touch('Move', 185)
    touch('Cancel')
    page.wait_for_timeout(250)
    cancelled = bar.evaluate('el => [window.cancelAt, el.scrollLeft]')
    bar.focus()
    bar.evaluate('el => el.click()')
    print('cancel, after 250ms, click received:', cancelled, page.evaluate('!!window.clicked'))
    assert cancelled[0] > 0 and cancelled[1] == cancelled[0]
    assert page.evaluate('!!window.clicked')

    # A normal release after a flick must still coast and suppress a stray click.
    bar.evaluate("""el => {
        window.clicked = false;
        el.scrollLeft = 0;
        el.addEventListener('pointerup', () => window.releasedAt = el.scrollLeft);
    }""")
    touch('Start', 240)
    touch('Move', 185)
    touch('End')
    page.wait_for_timeout(250)
    released = bar.evaluate('el => [window.releasedAt, el.scrollLeft]')
    print('release, after 250ms:', released)
    assert 0 < released[0] < released[1]
    assert not page.evaluate('window.clicked')
    # Chromium can consume a tap while scrolling to stop the flick.
    page.wait_for_timeout(1000)
    page.touchscreen.tap(240, y)
    page.wait_for_timeout(500)
    assert page.evaluate('window.clicked')

    # A second stationary touch must not steal an in-progress deck swipe.
    bar.evaluate('el => {el.scrollLeft = 0; window.clicked = false;}')
    touch('Start', 250)
    touch('Move', 210)
    touch('Start', 210, 110)
    touch('Move', 150, 110)
    touch('Move', 125, 110)
    # CDP may acknowledge touchMove before Chromium dispatches the final pointermove.
    bar.evaluate('''el => new Promise((resolve, reject) => {
        const deadline = performance.now() + 1500;
        function check() {
            if (el.scrollLeft === 125) return resolve();
            if (performance.now() > deadline) return reject(Error('drag stopped at ' + el.scrollLeft));
            requestAnimationFrame(check);
        }
        check();
    })''')
    distance = bar.evaluate('el => el.scrollLeft')
    touch('End')
    page.wait_for_timeout(400)
    print('two-finger drag, click received:', distance, page.evaluate('window.clicked'))
    assert distance == 125
    assert not page.evaluate('window.clicked')
