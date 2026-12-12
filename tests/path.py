from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda e:print(e))
 import sys
 html=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
 p.route('http://localhost/',lambda route:route.fulfill(content_type='text/html',body=html.replace('function startGame() {','window.check=(seed,weapon)=>{'+Path(__file__).with_name('path.js').read_text()+'};function startGame() {')))
 for seed in [1,3,4,8,9]:
  p.goto('http://localhost/')
  print(seed,p.evaluate('s=>check(s)',seed),flush=True)
