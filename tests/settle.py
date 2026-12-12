from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda e:print(e))
 import sys
 html=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
 p.route('http://localhost/',lambda route:route.fulfill(content_type='text/html',body=html.replace('function startGame() {','window.check=()=>{'+Path(__file__).with_suffix('.js').read_text()+'};function startGame() {')))
 p.goto('http://localhost/')
 result=p.evaluate('check()')
 print(result)
 for r in result:
  assert r['used'] and r['started'] and r['carried']==[False,0,0,0]
  assert not r['haste'] and r['damage']==30 and r['cards']==(1 if r['died'] else 3)
