"""From the repo root: python tests/verify19.py [--durability] [--out ./results]."""
import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright


def run(browser, suite):
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    hook = 'function startGame() {'
    source = Path('magic19/PIXEL_QUEST_v19.html').read_text()
    script = Path(__file__).with_name(suite + '.js').read_text()
    html = source.replace(hook, 'window.run19=()=>{' + script + '};' + hook)
    page.route('http://localhost/', lambda r: r.fulfill(body=html, content_type='text/html'))
    page.goto('http://localhost/')
    assert not errors, errors
    result = page.evaluate('run19()')
    if suite == 'support19':
        assert result['samples'] == 140 and len(result['catalog']) == 35
        page.evaluate('document.querySelector("#fx-toggle").click()')
        page.reload()
        assert '控えめ' in page.locator('#fx-toggle').text_content()
    else:
        assert len(result['ai']) == 1605
    assert not errors, errors
    print(suite, {k: len(v) if isinstance(v, list) else v for k, v in result.items()}, flush=True)
    page.close()
    return result


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--durability', action='store_true')
parser.add_argument('--out', type=Path)
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for name in ['support19'] + (['durability19'] if args.durability else []):
        result = run(browser, name)
        if args.out:
            args.out.mkdir(parents=True, exist_ok=True)
            (args.out / (name + '.json')).write_text(json.dumps(result, ensure_ascii=False))
