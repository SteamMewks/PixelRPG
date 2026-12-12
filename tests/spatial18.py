"""Compare release, strike, and expiry frames to v17. --clips records all 42 casts."""
import argparse
from base64 import b64decode
from io import BytesIO
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument('--clips', action='store_true')
parser.add_argument('keys', nargs='*')
args = parser.parse_args()
if args.clips:
    Path('magic18/clips').mkdir(exist_ok=True)
keys = args.keys or 'prism thunder dark light metal firewall chain icelance drain metalburst thunderfield abyss sunburst metalrain'.split()
capture = """
window.recordSpell=(key,level,record)=>{
  cancelAnimationFrame(rafId);
  Math.random=circlePlacementRng('magic18');
  enterDebugRoom();
  enemies.length=allies.length=0;
  player.mp=player.maxMp=100;
  const y=combatY(player),x=player.x+88;
  const group=key==='chain' ? [[0,0],[39,-33],[52,17],[14,58],[-30,33],[-38,-20]]
    : key==='drain' ? [[0,0],[19,21],[-15,-17]]
    : key==='prism' ? [[0,0],[46,6],[-8,45]]
    : key==='icelance' ? [[0,0],[46,3]]
    : [[0,0]];
  for(const [dx,dy] of group){
    const e=createEnemy('slime',x+dx,player.y+dy,{floor:1,level:3});
    enemies.push(e);
    Object.assign(e,{hp:99999,maxHp:99999,bindTimer:50,combatOffsetY:y-player.y});
  }
  rollAttackOutcome=()=> 'hit';
  const card=makeMagicCard(key,level);
  player.deck.push(card);
  if(!startMagicCast(card,x,y,0))throw Error(key);
  const events=[],frames=[],dt=1/30,chant=activeCasts[0].maxTimer;
  const resolve=resolveStage, strike=spellStrike;
  let tick=0,release=-1;
  resolveStage=(f,e)=>{
    if(release===-1)release=tick;
    events.push([tick,e.kind,e.at,e.x,e.y,e.r]);
    resolve(f,e);
  };
  spellStrike=(f,u,share)=>{
    const d=strike(f,u,share);
    events.push([tick,'hit',u.x,combatY(u),share,d]);
    return d;
  };
  const view=document.createElement('canvas');
  view.width=344;view.height=320;
  const g=view.getContext('2d');
  let stop=Infinity;
  for(;tick<400;tick++){
    update(dt);
    if(!activeCasts.length&&!phenomena.length&&stop===Infinity)stop=tick+10;
    if(tick>=stop)break;
    if((tick+1)*dt<chant-.44)continue;
    if(record){
      render();
      const cx=Math.round((x-13-camera.x)*camera.zoom);
      const cy=Math.round((y-26-camera.y)*camera.zoom);
      g.drawImage(canvas,cx-172,cy-160,344,320,0,0,344,320);
      frames.push(view.toDataURL('image/webp',.94).split(',')[1]);
    }
  }
  if(tick===400||release<0)throw Error('cast timeout '+key);
  return {events,frames,release,tick,chant,mp:player.mp};
};
"""

def run(browser, html, key, level, record):
    page = browser.new_page(viewport=dict(width=480, height=844), has_touch=True)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('http://localhost/', lambda route: route.fulfill(content_type='text/html',body=html))
    page.goto('http://localhost/')
    result = page.evaluate('args=>recordSpell(...args)', [key,level,record])
    page.close()
    assert not errors, errors
    return result

def save(key, scenes):
    font = ImageFont.truetype('DejaVuSans-Bold.ttf', 16)
    frames = []
    for i in range(max(map(len,scenes))):
        board = Image.new('RGB',(1040,352),'#101523')
        draw = ImageDraw.Draw(board)
        for col,scene in enumerate(scenes):
            x=348*col
            draw.text((x+12,6),'Lv '+str(2*col+1),font=font,fill='#ffdc87')
            draw.line((x+65,16,x+330,16),fill='#374355',width=2)
            draw.line((x+65,16,x+65+265*min(1,i/len(scene)),16),fill='#8cd6e8',width=2)
            board.paste(Image.open(BytesIO(b64decode(scene[min(i,len(scene)-1)]))),(x,32))
        frames.append(board)
    frames[0].save(f'magic18/clips/{key}.webp',save_all=True,append_images=frames[1:],
                   duration=33,loop=0,quality=81,method=2)

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    versions=[Path(file).read_text().replace('function startGame() {',capture+'function startGame() {')
              for file in ['magic/PIXEL_QUEST_v17.html','magic18/PIXEL_QUEST_v18.html']]
    for key in keys:
        scenes=[]
        for level in (1,3,5):
            original=run(browser,versions[0],key,level,False)
            revised=run(browser,versions[1],key,level,args.clips)
            scenes.append(revised.pop('frames'))
            original.pop('frames')
            assert original==revised,(key,level,original,revised)
            hits=sum(e[1]=='hit' for e in revised['events'])
            assert hits,(key,level)
            print(key,level,hits,len(scenes[-1]),flush=True)
        if args.clips:
            save(key,scenes)
