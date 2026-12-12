"""Run from repository root. Use --write to regenerate the fixed-seed CSV reports."""
import csv
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

root = Path('magic')
verify_v18 = '--v18' in sys.argv
game = Path('magic18/PIXEL_QUEST_v18.html') if verify_v18 else root / 'PIXEL_QUEST_v17.html'
if '--v19' in sys.argv:
    game = Path('magic19/PIXEL_QUEST_v19.html')
html = game.read_text()
hook = 'function startGame() {'
script = Path(__file__).with_suffix('.js').read_text()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http://localhost/', lambda r: r.fulfill(content_type='text/html',
        body=html.replace(hook, 'window.measure=()=>{'+script+'};'+hook)))
    page.goto('http://localhost/')
    assert not errors, errors
    result = page.evaluate('measure()')
    assert not errors, errors
    for field, header in [
        ('rows','魔法,Lv,補正前,全段実測,全段回数,MP,詠唱秒,最終命中秒,平均損失HP,単発換算DPS,平均損失HP毎MP,実効命中率'),
        ('bouts','INT,DEX,Lv,魔法,戦闘数,移動距離,1段以上命中率,平均命中数,平均損失HP,詠唱込みDPS,平均損失HP毎MP'),
        ('tiers','INT,DEX,最大MP,MATK,魔法,Lv,消費MP,満タンからの回数,詠唱秒,単体,4体合計')]:
        data = result.pop(field)
        print(field, len(data))
        if verify_v18 or '--v19' in sys.argv:
            with (root / (field+'.csv')).open(encoding='utf-8-sig', newline='') as source:
                baseline = list(csv.reader(source))[1:]
            assert baseline == [list(map(str, row)) for row in data], field
        elif '--write' in sys.argv:
            with (root / (field+'.csv')).open('w',encoding='utf-8-sig',newline='') as out:
                csv.writer(out,lineterminator='\n').writerows([header.split(','),*data])
    print(result)
