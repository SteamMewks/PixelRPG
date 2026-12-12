from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64decode
import json
js="""window.test=()=>{
cancelAnimationFrame(rafId);
Math.random=circlePlacementRng('reel');enterDebugRoom();
const x=player.x+65,y=combatY(player);
const add=(dx,dy,hp)=>{let e=createEnemy('slime',x+dx,player.y+dy,{floor:1,level:3});enemies.push(e);e.hp=e.maxHp=hp;e.bindTimer=100};
add(0,0,99999);rollPlayerHit=()=>true;
const sheet=document.createElement('canvas'),g=sheet.getContext('2d');
sheet.width=880;sheet.height=6*192;
let state=[],row=0;
function cast(spellKey){executeMagicSpell({spellKey,magicLevel:4,tx:x,ty:y,angle:0})}
function snap(){state.push([enemies.map(e=>e.hp),player.hp,player.mp,player.exp,activeCasts.map(c=>c.timer),droppedItems.map(d=>d.kind),Math.random()])}
for(const k of ['fire','chain','frostnova','abyss','sunburst','metalburst']){
 if(k==='chain'){add(37,-30,99999);add(50,22,99999)}
 cast(k);
 for(let i=1;i<=54;i++){
  update(.02);
  const j=[2,7,14,23].indexOf(i);
  if(j<0)continue;
  render();snap();
  g.drawImage(canvas,(x-camera.x)*camera.zoom-110,(y-camera.y)*camera.zoom-96,220,192,j*220,row*192,220,192);
 }
 row++;
}
for(const k of Object.keys(MAGIC_SPELLS)){cast(k);for(let i=0;i<6;i++){update(.03);render()}snap()}
player.mp=player.maxMp=100;
for(const k of ['fire','dark','light']){
 const card=makeMagicCard(k,2);player.deck.push(card);startMagicCast(card,x,y,0);
}
state.push(activeCasts.length);
for(let i=0;i<180;i++){update(1/30);if(!(i%12)){render();snap()}}
for(let e of enemies)e.hp=1;cast('abyss');snap();
for(let i=0;i<20;i++){update(.02);render()}
for(let i=0;i<18;i++)cast('frostnova');
const start=performance.now();
for(let i=0;i<40;i++){render();ctx.getImageData(0,0,1,1)}
const ms=(performance.now()-start)/40;
player.equipment.rightHand='sword';player.equipment.leftHand=null;refreshPlayerStats(true);
add(-24,0,9999);const target=enemies.at(-1);
player.atkState='idle';player.atkCooldown=0;player.targetId=target.id;
tryStartAttack(target);
let swings=0;
for(let i=0;i<50;i++){update(.016);render();if(player.atkState==='swing')swings++}
if(!swings||target.hp===9999)throw Error('swing');
state.push([swings,target.hp,Math.random()]);
const btn=document.getElementById('fx-toggle');
if(btn){btn.click();render();if(localStorage.getItem('pq.fx')!=='low')throw Error('setting');btn.click()}
debugRoomActive=false;enterFloor(1);if(!enemies.length)add(0,0,100);
enemies[0].hp=17;
saveCurrentFloor();
const saved=JSON.parse(JSON.stringify(floorCache.get(1).state));
changeArea(dungeon,dungeon.entrance,saved);render();
if(enemies[0].hp!==17)throw Error('restore');
return {state,ms,png:sheet.toDataURL()};

};"""
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 for i,path in enumerate([next(Path('.').glob('TEN*.html')),next(Path('enhanced').glob('*.html'))]):
  p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
  p.on('pageerror',lambda e:print('ERROR',e))
  html=path.read_text().replace('function startGame() {',js+'function startGame() {')
  p.route('http://localhost/',lambda r:r.fulfill(body=html,content_type='text/html'))
  p.goto('http://localhost/')
  a=p.evaluate('test()')
  assert a['state'][-18]==2 and not a['state'][-2][0]
  Path(f'enhanced/frames-{i}.png').write_bytes(b64decode(a['png'].split(',')[1]))
  print(i,a['ms'],a['state'][-18],a['state'][-2:])
  if i:assert old==a['state'], 'combat state mismatch'
  old=a['state']
  p.close()
