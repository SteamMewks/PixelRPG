"""Exercise real area damage and Canvas rendering in an offline training room."""
import base64
from pathlib import Path
import sys

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = """
window.impactScene=async ({key,ends,level,mode})=>{
  cancelAnimationFrame(rafId);
  const atlas=ATLAS;
  await atlas.decode();
  Math.random=circlePlacementRng('impact-'+key);
  enterDebugRoom();
  enemies.length=0;
  const sx=player.x,sy=combatY(player);
  const cast={spellKey:key,magicLevel:level,tx:sx+80,ty:sy,angle:0};
  const spawn=(dx,dy)=>{
    const en=createEnemy('slime',sx+dx,sy+dy,{floor:1,level:3});
    en.x=sx+dx;en.y=sy+dy-(en.combatOffsetY||0);
    en.hp=en.maxHp=99999;
    enemies.push(en);
    return en;
  };
  const cone=MAGIC_SPELLS[key].shape==='cone';
  const hits=cone?[spawn(42,-29),spawn(key==='light'&&level===1?48:67,33)]:[spawn(42,-7),spawn(85,8)];
  const shield=spawn(Math.min(125,spellReachPx(MAGIC_SPELLS[key],cast)-1),0);
  shield.spellShieldHp=99999;shield.spellShieldTimer=9;
  const miss=spawn(67,0), outside=spawn(10,90), dead=spawn(55,0);
  dead.hp=0;
  rollPlayerHit=en=>en!==miss;
  rollAttackOutcome=(al,en)=>en===miss?'miss':'hit';
  let enabled=true, calls=[], allocated=0;
  const draw=ctx.drawImage.bind(ctx);
  window.Image=new Proxy(window.Image,{construct(T,args){allocated++;return new T(...args)}});
  ctx.drawImage=(img,...args)=>{
    if(img===atlas){
      if(ctx.globalCompositeOperation!=='source-over')throw Error('impact washed out by compositing');
      if(!enabled)return;
      calls.push([args[0]/16,args[4]+16,args[5]+16]);
    }
    draw(img,...args);
  };
  const strike=()=>{
    if(mode==='ally')executeAdventurerSpell(player,cast);
    else executeMagicSpell(cast);
    if(magicEffects.at(-1).level!==level)throw Error('level');
  };
  const centers=()=>hits.map(e=>[Math.round(e.x),Math.round(combatY(e))]);
  const verify=(expected,tag)=>{
    if(JSON.stringify(calls)!==JSON.stringify(expected))
      throw Error(tag+': '+JSON.stringify(calls)+' vs '+JSON.stringify(expected));
  };
  if(mode==='load'){
    for(let i=0;i<6;i++)hits.push(spawn(45+i*7,0));
    const stamps=[];
    let total=0,peak=0;
    for(let ms=0;ms<=1500;ms+=10){
      if(ms)update(.01);
      if(ms<=350&&ms%50===0){
        for(const [i,e] of hits.entries()){
          e.x=player.x+38+i*7;e.y=combatY(player)-(e.combatOffsetY||0);
        }
        stamps.push([ms,centers()]);
        strike();
      }
      calls=[];render();
      const expected=[];
      for(const [start,coords] of stamps){
        const f=ends.findIndex(t=>ms-start<t);
        if(f>=0)for(const xy of coords)expected.push([f,...xy]);
      }
      verify(expected,ms);
      total+=calls.length;peak=Math.max(peak,calls.length);
    }
    if(allocated||magicEffects.some(f=>f.spellKey===key))throw Error('retained effects or Image allocation');
    return {total,peak,allocated};
  }
  const coords=centers();
  strike();
  const fx=magicEffects.at(-1);
  if(hits.some(e=>e.hp===e.maxHp)||shield.spellShieldHp===99999||
     [shield,miss,outside].some(e=>e.hp!==e.maxHp))throw Error('combat fixture');
  const sheet=document.createElement('canvas'),w=188,h=132;
  sheet.width=w*(ends.length+1);sheet.height=2*h+22;
  const out=sheet.getContext('2d');
  out.fillStyle='#121928';out.fillRect(0,0,sheet.width,sheet.height);
  out.fillStyle='white';out.font='14px monospace';
  // Move one victim after impact. Marks must stay at the contact points.
  if(mode==='ally')hits[0].x+=30;
  const rng=Math.random;
  for(const [col,ms] of [0,...ends].entries()){
    fx.life=fx.maxLife-ms/1000;
    out.fillText(ms+' ms',col*w+65,16);
    for(let row=0;row<2;row++){
      enabled=!!row;calls=[];
      Math.random=circlePlacementRng('frame-'+ms);
      render();
      verify(row&&col<ends.length?coords.map(xy=>[col,...xy]):[],ms);
      const x=Math.round(camera.zoom*(sx+73-Math.round(camera.x)));
      const y=Math.round(camera.zoom*(sy-Math.round(camera.y)));
      out.drawImage(ctx.canvas,x-w/2,y-h/2,w,h,col*w,22+row*h,w,h);
    }
    if(col<ends.length){
      fx.life=fx.maxLife-(ends[col]-1)/1000;
      calls=[];render();verify(coords.map(xy=>[col,...xy]),ends[col]-1);
    }
  }
  Math.random=rng;
  atlas.removeAttribute('src');fx.life=fx.maxLife;
  calls=[];render();verify([],'fallback');
  return {png:sheet.toDataURL()};
};
"""


def check(key, ends):
    html = next(ROOT.glob('TENFOLD*.html')).read_text()
    hook = 'function startGame() {'
    source = html.replace(hook, SCRIPT.replace('ATLAS', key+'Atlas')+hook)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
        page = browser.new_page(viewport=dict(width=390,height=844),offline=True)
        page.route('http://localhost/',lambda route:route.fulfill(content_type='text/html',body=source))
        for mode, level in [('player',1),('ally',3),('player',5),('load',5)]:
            page.goto('http://localhost/')
            result = page.evaluate('input=>impactScene(input)',dict(key=key,ends=ends,mode=mode,level=level))
            png = result.pop('png',None)
            print(key, mode, level, result)
            if mode=='player' and level==5 and len(sys.argv)>1:
                Path(sys.argv[1]).write_bytes(base64.b64decode(png.split(',')[1]))
