"""A second finger must not erase an active engraving stroke or alter its seed."""
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(has_touch=True, is_mobile=True, viewport=dict(width=390, height=844))
    html = next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
    html = html.replace('function startGame() {', 'window.openEntry=openExpeditionEntry; function startGame() {')
    page.route('http://localhost/', lambda r: r.fulfill(content_type='text/html', body=html))
    page.goto('http://localhost/')
    page.evaluate('openEntry()')
    session = page.context.new_cdp_session(page)
    cells = page.locator('#ritual-grid .ritual-pixel')
    cells.first.scroll_into_view_if_needed()
    points = cells.evaluate_all("""cells=>cells.map(el=>{
        const r = el.getBoundingClientRect();
        return {x:r.x+r.width/2, y:r.y+r.height/2};
    })""")

    def touch(kind, *indices):
        session.send('Input.dispatchTouchEvent', dict(type='touch' + kind, touchPoints=[
            dict(id=i, **points[index]) for i, index in enumerate(indices)
        ]))

    def state():
        return page.evaluate("""() => [
            [...document.querySelectorAll('.ritual-pixel.is-on')].map(el=>Number(el.dataset.index)),
            document.getElementById('ritual-seed').textContent
        ]""")

    touch('Start', 0)
    touch('Move', 1)
    touch('Move', 2)
    touch('End')
    reference = state()
    assert reference[0] == [0, 1, 2], reference
    page.locator('#ritual-clear').evaluate('el => el.click()')
    touch('Start', 0)
    touch('Move', 1)
    touch('Start', 1, 0)
    touch('Move', 2, 0)
    touch('Move', 2, 8)
    touch('Cancel')
    actual = state()
    print('single vs two touches:', reference, actual)
    assert reference == actual
    touch('Start', 2)
    touch('End')
    assert state()[0] == [0, 1]
