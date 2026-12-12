from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 p.on('pageerror',lambda e:print(e))
 import sys
 html=Path(sys.argv[1]).read_text() if len(sys.argv)>1 else next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
 p.route('http://localhost/',lambda route:route.fulfill(content_type='text/html',body=html.replace('function startGame() {','window.check=(seed,weapon)=>{'+Path(__file__).with_name('run.js').read_text()+'};function startGame() {')))
 for seed in range(1,13):
  for weapon in ['dagger','staff']:
   p.goto('http://localhost/')
   row=p.evaluate('([s,w])=>check(s,w)',[seed,weapon])
   print(seed,weapon,row,flush=True)
   assert row[1:3]==[20,0] and row[4]=='done' and row[-1]==0
