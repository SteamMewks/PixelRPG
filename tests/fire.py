"""Offline mobile Canvas hit, miss, fallback and frame boundaries."""
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]
script = """
window.testFire = async () => {
  cancelAnimationFrame(rafId);
  await fireAtlas.decode();
  Math.random=circlePlacementRng('fire-test');
  enterDebugRoom();
  const en=createEnemy('slime',player.x+45,player.y,{floor:1,level:3}); enemies.push(en);
  en.x=player.x+45;en.y=player.y;en.hp=en.maxHp=9999;
  const cast={spellKey:'fire',magicLevel:1,tx:en.x,ty:combatY(en)};
  const calls=[], draw=ctx.drawImage.bind(ctx);
  ctx.drawImage=(img,...args)=>{
    if(img===fireAtlas)calls.push(args[0]/16);
    draw(img,...args);
  };
  rollPlayerHit=()=>false;
  executeMagicSpell(cast);
  render();
  if(calls.length || en.hp!==9999)throw Error('miss');
  magicEffects.length=particles.length=0;
  rollPlayerHit=()=>true;
  executeMagicSpell(cast);
  const fx=magicEffects.at(-1);
  if(fx.level!==1 || !fx.hit || en.hp>=9999)throw Error('hit');
  camera.x=cast.tx-camera.w/(2*camera.zoom);
  camera.y=cast.ty-camera.h/(2*camera.zoom);
  const pictures=[];
  for(const ms of [0,...fireFrameEnds]){
    fx.life=fx.maxLife-ms/1000;
    render();
    pictures.push(ctx.canvas.toDataURL());
  }
  fireAtlas.removeAttribute('src');
  fx.life=fx.maxLife;
  render();
  pictures.push(ctx.canvas.toDataURL());
  return {calls,pictures};
};
"""
with sync_playwright() as pw:
    html = next(root.glob('TENFOLD*.html')).read_text()
    source = (html.replace('function startGame() {',script+'function startGame() {'))
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
    page = browser.new_page(viewport=dict(width=390,height=844),offline=True)
    page.route("http://localhost/", lambda route: route.fulfill(content_type="text/html",body=source))
    page.goto("http://localhost/")
    result = page.evaluate('testFire()')
    print(result['calls'])
    assert result['calls']==list(range(5))
    if __name__=='__main__':
        import sys, base64
        if len(sys.argv)>1:
            for i,data in enumerate(result['pictures']):
                Path(sys.argv[1],f'fire{i}.png').write_bytes(base64.b64decode(data.split(',')[1]))
