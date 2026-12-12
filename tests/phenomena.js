// Executed inside the game's closure by tests/phenomena.py.
cancelAnimationFrame(rafId);
enterDebugRoom();
const assert=(ok,message)=>{if(!ok)throw Error(message)};
const room=dungeon,base=structuredClone(player),rng=rollAttackOutcome;
const keys=Object.keys(attackBook);
const round=v=>Number(v.toFixed(3));
function setup(int=1,dex=1,seed='measure'){
  Math.random=circlePlacementRng(seed);
  if(typeof clearSupport==="function")clearSupport(player); // Independent attack trials after support casts.
  Object.assign(player,structuredClone(base));
  Object.assign(player.stats,{INT:int,DEX:dex});
  player.equipment.rightHand='staff';player.equipment.leftHand=null;
  refreshPlayerStats(true);allies.length=0;
  changeArea(room,room.entrance,{enemies:[],drops:[],circles:[]});
  player.targetId=null;
  return player.maxMp;
}
function spawn(dx,dy=0){
  const e=createEnemy('slime',player.x+dx,player.y+dy,{floor:1,level:3});
  Object.assign(e,{x:player.x+dx,y:player.y+dy,hp:100000,maxHp:100000,mdef:10,
    element:'none',evasion:0,perfectDodge:0,shieldDodge:0,combatOffsetY:combatY(player)-player.y});
  enemies.push(e);return e;
}
function aim(k,l,d=60){return {spellKey:k,magicLevel:l,tx:player.x+d,ty:combatY(player),angle:0,areaBonusPx:0}}
function clear(){
  particles.length=popups.length=phenomena.length=magicEffects.length=0;battleFX.reset();
}
function simulate(dt,move=()=>{}){
  for(let n=0;n<1000&&phenomena.length;n++){move(dt);advancePhenomena(dt);battleFX.tick(dt)}
  assert(!phenomena.length,'expired');
}
setup();
player.magicAtk=24;
const e=spawn(60),original=structuredClone(e);
const rows=[];
for(const k of keys)for(let l=1;l<=5;l++){
  const card=aim(k,l),trials=80;
  let expected=0,hits=0,full=0,success=0,delay=0;
  for(let i=-3;i<trials;i++){
    Object.assign(e,structuredClone(original));clear();
    Math.random=circlePlacementRng(k+'-'+l+'-'+i);
    rollAttackOutcome=i<0?()=> 'hit':rng;
    const f=executeMagicSpell(card);
    let stages=0,prior=e.hp;
    const dt=1/(i===-3?20:i===-2?120:30);
    for(let j=0;j<1000&&phenomena.length;j++){
      if(i>=0)e.y+=dt*[0,45,-78,98][i%4];
      advancePhenomena(dt);battleFX.tick(dt);
      if(prior>e.hp){stages++;prior=e.hp;if(i===-1)delay=(j+1)*dt}
    }
    const dealt=e.maxHp-e.hp;
    if(i<0){
      const a=f.targets.get(e);
      assert(a&&a.budget===dealt&&a.fraction>.99999,k+' '+l+' missed full budget');
      if(i===-3)full=dealt;
      assert(full===dealt,k+' fps divergence');hits=stages;
    }else{
      assert(dealt<=full,'overrun '+k);
      expected+=dealt;success+=stages;
    }
  }
  const avg=expected/trials,mp=spellMpCost(card),chant=spellChantTime(card);
  rows.push([MAGIC_SPELLS[k].name,l,catalogPower(card),full,hits,mp,chant,delay,avg,avg/(delay+chant),avg/mp,success/hits/trials]
    .map(v=>typeof v==='number'?round(v):v));
}
// Progression: same target formation and stats within each build. The full group
// stays still here so the geometry of the tiers can be compared separately.
const tiers=[];
for(const [int,dex] of [[1,1],[36,18],[80,50]]){
  const mana=setup(int,dex);
  const group=[spawn(60),spawn(90,12),spawn(80,-15),spawn(123,6)];
  const originalGroup=structuredClone(group);
  for(const k of keys)for(const l of [1,3,5]){
    const card=aim(k,l),mp=spellMpCost(card);let one=0,many=0;
    for(let j=0;j<2;j++){
      clear();enemies.length=0;enemies.push(...structuredClone(originalGroup.slice(0,j?4:1)));
      rollAttackOutcome=()=> 'hit';
      executeMagicSpell(card);simulate(1/30);
      const damage=enemies.reduce((sum,u)=>sum+u.maxHp-u.hp,0);
      if(j)many=damage;else one=damage;
    }
    tiers.push([int,dex,mana,player.magicAtk,MAGIC_SPELLS[k].name,l,mp,Math.floor(mana/mp),round(spellChantTime(card)),one,many]);
  }
}
setup(80,50);
const target=spawn(60);
rollAttackOutcome=()=> 'hit';
const casts=[];
for(const k of keys){
  clear();Object.assign(target,structuredClone(original));
  const f=executeMagicSpell(aim(k,5));
  for(let i=0;i<130&&phenomena.length;i++){
    advancePhenomena(1/30);battleFX.tick(1/30);
    if(i%5===0)render();
  }
  casts.push(k);
}
// Isolate each stage, including a miss of the projectile and an escape.
function firePart(y,escape,miss){
  clear();Object.assign(target,structuredClone(original));target.y+=y;
  let rolls=0;
  rollAttackOutcome=()=>miss&&rolls++===0?'miss':'hit';
  const f=executeMagicSpell(aim('fire',5));
  let t=0;
  simulate(1/60,dt=>{t+=dt;if(escape&&t>.28)target.y+=8});
  return round(f.targets.get(target)?.fraction||0);
}
const fire=[firePart(0,false,false),firePart(0,true,false),firePart(0,false,true),firePart(target.r+28,false,false)];
assert(fire[0]===1&&fire[1]===.8&&fire[2]===.5&&fire[3]===.3,'fire parts '+fire);
rollAttackOutcome=()=> 'hit';
const defense=damageAfterDefense,ailment=applyAilment,trigger=tryHeadSpellTriggers;
let guards=0,status=0,procs=0;
damageAfterDefense=(...args)=>{guards++;return defense(...args)};
applyAilment=(...args)=>{status++;return ailment(...args)};
tryHeadSpellTriggers=()=>{procs++};
Object.assign(target,structuredClone(original));target.magicAtk=150;
player.hp=player.maxHp=50000;
assert(resolveEnemySpell(target,aim('blizzard',5),player,{x:player.x,y:combatY(player)}),'enemy cast');
simulate(1/60);
assert(guards===1&&status===1&&procs===1&&player.hp<50000,'enemy budget '+[guards,status,procs]);
damageAfterDefense=defense;applyAilment=ailment;tryHeadSpellTriggers=trigger;
clear();const mp=player.mp;
assert(autoCastImbuedSpell(aim('fire',3),target,'weapon')&&phenomena[0]?.automatic&&player.mp===mp,'engraving');
simulate(1/30);
assert(player.mp===mp&&target.hp<target.maxHp,'auto damage');
for(const sp of Object.values(MAGIC_SPELLS))if(sp.tier==='support'){
  const hp=target.hp;
  executeMagicSpell(aim(sp.spellKey,3));
  for(let i=0;i<150;i++){updatePersistentSpells(1/30);if(i%30===0)render()}
  assert(!phenomena.length&&hp===target.hp,'support '+sp.spellKey);
}
setup(80,50);
const foe=spawn(60);foe.bindTimer=10;
const cards=['fire','blizzard','light'].map(k=>makeMagicCard(k,3));
player.deck.push(...cards);
const oldMp=player.mp,ok=cards.map(c=>startMagicCast(c,foe.x,combatY(foe),0));
assert(ok[0]&&ok[1]&&!ok[2]&&oldMp-player.mp===2,'double cast');
update(.1);
assert(Math.abs(activeCasts[1].maxTimer-activeCasts[1].timer-.05)<1e-7,'second cast');
for(let j=0;j<120;j++)update(1/30);
assert(!activeCasts.length&&foe.hp<foe.maxHp,'double resolve');
setup(80,50);spawn(60);
for(let j=0;j<18;j++)executeMagicSpell(aim(keys[j],5));
const start=performance.now();
for(let j=0;j<60;j++){advancePhenomena(1/30);battleFX.tick(1/30);render();ctx.getImageData(0,0,1,1)}
const load=round((performance.now()-start)/60);
setup();
assert(!phenomena.length,'old scene leaked');
// Timed bouts using the real card queue and live enemy pursuit. The target has
// extended HP to measure the whole spell rather than just its killing blow.
const bouts=[];
const strike=spellStrike;
let damage=0,events=0;
spellStrike=(...args)=>{const d=strike(...args);if(args[0].actor!==player)return d;damage+=d;if(d)events++;return d};
rollAttackOutcome=rng;
for(const [int,dex,l] of [[1,1,1],[36,18,3],[80,50,5]]){
  for(const k of ['fire','blizzard','icelance','chain','meteor','frostnova']){
    let sum=0,elapsed=0,contacts=0,any=0,steps=0,travel=0;
    const n=12,card=makeMagicCard(k,l);
    for(let i=0;i<n;i++){
      setup(int,dex,'arena-'+i);
      const foe=spawn(64+8*(i%5),(i%3-1)*10);
      foe.aggro=999;foe.hate={player:1000};
      const tx=foe.x,ty=combatY(foe);
      player.deck.push(card);
      const ok=startMagicCast(card,tx,ty,Math.atan2(ty-combatY(player),tx-player.x));
      assert(ok,'cast '+k);
      damage=events=0;
      let tick=0;
      for(;tick<300;tick++){
        update(1/30);
        if(!activeCasts.length&&!phenomena.some(f=>f.actor===player&&f.index<f.steps.length))break;
      }
      assert(tick<300&&!player.dead,'combat '+k);
      travel+=Math.hypot(tx-foe.x,ty-combatY(foe));
      elapsed+=(tick+1)/30;
      sum+=damage;contacts+=events;any+=damage>0?1:0;
    }
    bouts.push([int,dex,l,MAGIC_SPELLS[k].name,n,round(travel/n),round(any/n),round(contacts/n),round(sum/n),round(sum/elapsed),round(sum/n/spellMpCost(card))]);
  }
}
spellStrike=strike;
// Route every hostile spell through the normal enemy resolver. The caster
// stands still so every stage can be checked independently of enemy AI.
for(const k of keys){
  setup(36,18);
  const mob=spawn(60);
  mob.magicAtk=16;
  const initial=player.hp=player.maxHp;
  rollAttackOutcome=()=> 'hit';
  const pos={x:player.x,y:combatY(player)};
  assert(resolveEnemySpell(mob,aim(k,3),player,pos),'enemy '+k);
  const f=phenomena[0];
  assert(f.hostile,'hostile '+k);
  for(let i=0;i<180&&phenomena.length;i++){
    advancePhenomena(1/30);battleFX.tick(1/30);
    if(i%10===0)render();
  }
  const account=f.targets.get(player);
  assert(!phenomena.length&&account?.budget===initial-player.hp,'hostile budget '+[k,initial,player.hp,account?.budget]);
}
// Test the actual aim panel rather than only the catalog formula.
setup(80,50);
for(const k of keys){
  const card=makeMagicCard(k,4);
  player.deck.push(card);
  activateDeckCard(card.uid);
  renderActionConfirmPanel();render();
  assert(actionSummary.textContent.includes('全段'+catalogPower(card)),'aim '+k);
  magicTargeting=null;
}
return {rows,tiers,bouts,fire,guards,status,procs,load};
