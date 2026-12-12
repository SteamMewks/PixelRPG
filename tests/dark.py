"""Compare the existing shadow burst (top) with the hit atlas (bottom)."""
import base64
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
script = """
window.darkScene = async (stressLevel=0) => {
  cancelAnimationFrame(rafId);
  await darkAtlas.decode();
  Math.random=circlePlacementRng('dark-scene');
  enterDebugRoom();
  const en=createEnemy('slime',player.x+56,player.y,{floor:1,level:3});
  enemies.push(en);
  en.hp=en.maxHp=9999;
  const cast={spellKey:'dark',magicLevel:1,tx:en.x,ty:combatY(en)};
  const draw=ctx.drawImage.bind(ctx);
  if(stressLevel){
    // A synthetic upper load, without casting delays or MP costs.
    let count=0, peak=0, images=0;
    const frames=[0,0,0,0,0], hits=[];
    window.Image=new Proxy(window.Image,{
      construct(target,args){ images++; return new target(...args); }
    });
    ctx.drawImage=(img,...args)=>{
      if(img===darkAtlas){ count++; frames[args[0]/16]++; }
      draw(img,...args);
    };
    for(let ms=0;ms<=2000;ms+=10){
      if(ms)update(.01);
      if(ms<=1100 && ms%100===0){
        for(let n=0;n<8;n++){
          executeMagicSpell({...cast,magicLevel:stressLevel,tx:en.x,ty:combatY(en)});
          const fx=magicEffects.at(-1);
          if(!fx.hit || fx.level!==stressLevel)throw Error('invalid hit at '+ms);
          hits.push(ms);
        }
      }
      count=0;
      render();
      if(count!==hits.filter(t=>ms-t<250).length)throw Error('frame count at '+ms);
      peak=Math.max(peak,count);
    }
    return {peak,frames,images,remaining:magicEffects.filter(f=>f.spellKey==='dark').length};
  }
  const calls=[];
  let enabled=true;
  ctx.drawImage=(img,...args)=>{
    if(img===darkAtlas){
      if(!enabled)return;
      calls.push(args[0]/16);
    }
    draw(img,...args);
  };
  executeMagicSpell({...cast,ty:cast.ty+100});
  en.spellShieldHp=9999;en.spellShieldTimer=1;
  executeMagicSpell(cast);
  render();
  if(calls.length || en.hp!==9999 || en.spellShieldHp===9999)
    throw Error('off-target or blocked hit');
  magicEffects.length=particles.length=popups.length=0;
  en.spellShieldTimer=0;
  executeMagicSpell(cast);
  if(magicEffects.at(-1).level!==1 || en.hp>=9999) throw Error('no damage');
  const sheet=document.createElement('canvas'), w=126, h=144;
  sheet.width=w*6;sheet.height=h*2+20;
  const out=sheet.getContext('2d');
  out.fillStyle='#101825';out.fillRect(0,0,sheet.width,sheet.height);
  out.fillStyle='white';out.font='14px monospace';
  for(let col=0;col<6;col++){
    if(col)for(let i=0;i<5;i++)update(.01);
    out.fillText(col*50+' ms',col*w+40,15);
    const rng=Math.random;
    for(let row=0;row<2;row++){
      enabled=!!row;
      Math.random=circlePlacementRng('draw-'+col);
      render();
      const x=Math.round(camera.zoom*(cast.tx-Math.round(camera.x)));
      const y=Math.round(camera.zoom*(cast.ty-Math.round(camera.y)));
      out.drawImage(ctx.canvas,x-w/2,y-h/2,w,h,col*w,20+row*h,w,h);
    }
    Math.random=rng;
    if(calls.length!==Math.min(col+1,5))throw Error('timing '+col);
  }
  darkAtlas.removeAttribute('src');
  executeMagicSpell(cast);
  render();
  return {calls,png:sheet.toDataURL()};
};
"""
with sync_playwright() as pw:
    html = next(root.glob('TENFOLD*.html')).read_text()
    hook = 'function startGame() {'
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390,height=844),offline=True)
    page.route('http://localhost/', lambda route: route.fulfill(
        content_type='text/html',body=html.replace(hook,script+hook)))
    page.goto('http://localhost/')
    result = page.evaluate('darkScene()')
    print(result['calls'])
    assert result['calls']==list(range(5))
    if len(sys.argv)>1:
        Path(sys.argv[1]).write_bytes(base64.b64decode(result['png'].split(',')[1]))

    for level in (1, 3):
        page.reload()
        load = page.evaluate('level => darkScene(level)', level)
        print(level, load)
        assert load == dict(peak=24, frames=[480]*5, images=0, remaining=0)
