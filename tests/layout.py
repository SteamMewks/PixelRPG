from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 p=b.new_page()
 html=next(Path(__file__).resolve().parent.parent.glob('*.html')).read_text()
 p.route('http://localhost/',lambda r:r.fulfill(content_type='text/html',body=html))
 p.goto('http://localhost/')
 for w,h in [(320,568),(360,640),(390,844),(768,1024),(844,390),(1280,720)]:
  p.set_viewport_size(dict(width=w,height=h))
  p.wait_for_timeout(250)
  print(w,h,p.evaluate('''()=>Array.from(document.querySelectorAll("button")).filter(b=>b.checkVisibility({visibilityProperty:true,opacityProperty:true})&&!b.disabled).map(b=>{
   const r=b.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2,top=document.elementFromPoint(x,y);
   return b.contains(top)?null:[b.id||b.className,Math.round(x),Math.round(y),top?.id]
  }).filter(Boolean)'''))
  for target in ['menu-open','help-open','help-close']:
   p.locator('#'+target+'-btn').click(timeout=3000)
  if p.locator('#menu-close-btn').is_visible():
   p.locator('#menu-close-btn').click(timeout=3000)
  assert p.locator('#menu-open-btn').is_visible()
