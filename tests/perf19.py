"""Measure frame costs in Chromium. Run from the repository root."""
from pathlib import Path
from statistics import median

from playwright.sync_api import sync_playwright
js=Path('tests/phenomena.js').read_text().split('function simulate')[0]+"""
const results=[];
const support=Object.keys(MAGIC_SPELLS).filter(k=>MAGIC_SPELLS[k].tier==='support');
for(const list of [['heal'],support,[...keys,...support]]){
  setup(80,50);
  const tf=spawn(60);rollAttackOutcome=()=> 'hit';
  const samples=[];
  for(let rep=0;rep<3;rep++){
    clear();
    persistentSpells.length=0;
    if(typeof clearSupport==="function"){clearSupport(player);clearSupport(tf)}
    tf.hp=tf.maxHp;
    for(const k of list)executeMagicSpell(aim(k,5,SPELL_TRIGGER_FRIENDLY.has(k)?0:60));
    const start=performance.now();
    for(let i=0;i<48;i++){
      updatePersistentSpells(1/30);advancePhenomena(1/30);battleFX.tick(1/30);
      render();ctx.getImageData(0,0,1,1);
    }
    samples.push(round((performance.now()-start)/48));
  }
  results.push([list.length,...samples]);
}
return results;
"""
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path='/usr/bin/chromium', args=['--no-sandbox'])
    for file in ['magic19/PIXEL_QUEST_v19.html', 'magic18/PIXEL_QUEST_v18.html']:
        page = browser.new_page(viewport=dict(width=390, height=844), has_touch=True)
        hook = 'function startGame() {'
        html = Path(file).read_text().replace(hook, 'window.bench=()=>{' + js + '};' + hook)
        page.route('http://localhost/', lambda r: r.fulfill(body=html, content_type='text/html'))
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto('http://localhost/')
        for count, *samples in page.evaluate('bench()'):
            print(file, count, samples, 'median ms', median(samples), flush=True)
        assert not errors, errors
        page.close()
