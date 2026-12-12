cancelAnimationFrame(rafId);
Math.random=circlePlacementRng('support-qa');
modalOverlay.classList.remove('active');
lab('mode').value=1;lab('level').value=45;devFloorBuild.value='balanced';
if(!devFloorJump(10))throw Error('lab');
const x=player.x,y=combatY(player);
const enemy=enemies[0];Object.assign(enemy,{x,y:player.y,element:'none',race:'人形',isMirrorBoss:false,combatOffsetY:y-player.y});
const assert=(ok,n)=>{if(!ok)throw Error(n)};
const near=(a,b)=>Math.abs(a-b)<1e-6;
const list=Object.keys(supportBook),catalog=[];
function clean(){
  activeCasts.length=persistentSpells.length=phenomena.length=allies.length=particles.length=popups.length=0;
  for(const u of [player,enemy]){
    u.x=x;u.stunRecovery=0;clearAilments(u);clearSupport(u);
    u.hp=u.maxHp;u.spellShieldHp=u.spellShieldTimer=0;
  }
  refreshPlayerStats(true);battleFX.reset();
}
const spell=(key,l)=>({spellKey:key,magicLevel:l,tx:x,ty:y,angle:0,areaBonusPx:0});
const target=key=>SPELL_TRIGGER_FRIENDLY.has(key)?player:enemy;
const cast=(key,l=3)=>executeMagicSpell(spell(key,l));
const round=n=>Number(n.toFixed(4));
let samples=0;
for(const k of list)for(let l=1;l<=5;l++){
  clean();
  const u=target(k),spec=supportSpec(k,l),card=spell(k,l);
  const name=MAGIC_SPELLS[k].name;
  const atk=player.atk,matk=player.magicAtk;
  const cost=spellMpCost(card);
  catalog.push([name,l,spec.radius,spec.period,spec.strength,...[1,2,3,4].map(n=>round(n*spec.seconds/4)),
    cost,round(spellChantTime(card)),...[5,8,10,15,21].map(m=>Math.floor(m/cost)),healPortion(player,matk,l),guardCapacity(player,matk,spec.strength),player.maxHp,matk]);
  const f=cast(k,l);
  for(let n=1;n<=4;n++){
    if(n>1)updatePersistentSpells(f.period);
    assert(f.index===n&&f.counts.get(u)===n,k+' '+l+' stage '+n);
    if(spec.seconds)assert(near(u.boons[k].left,spec.seconds*n/4),'time '+k);
    if(k==='holycircle'){
      assert(player.atk===Math.round(atk*(1+spec.strength*n/4))&&player.magicAtk===Math.round(matk*(1+spec.strength*n/4)),'holy');
    }
    if(k==='metalguard')assert(player.spellShieldHp===Math.round(guardCapacity(u,matk,spec.strength)*n/4),'shield');
    if(k==='quick'||k==='slow')assert(near(u.boons[k].value,spec.strength*n/4),'speed');
    render();samples++;
  }
  for(const dt of [1/120,1/20,.73,3]){
    clean();const low=cast(k,l);
    for(let t=0;t<low.period*3-1e-8;t+=dt)updatePersistentSpells(Math.min(dt,low.period*3-t));
    assert(low.index===4&&low.counts.get(u)===4,'fps '+k);
    if(spec.seconds)assert(near(u.boons[k].left,spec.seconds),'full '+k);
  }
  for(const hits of [1,2,3]){
    clean();const leave=cast(k,l);
    for(let n=1;n<hits;n++)updatePersistentSpells(leave.period);
    u.x=x+200;updatePersistentSpells((4-hits)*leave.period);
    assert(leave.counts.get(u)===hits,'leave '+k);
    if(spec.seconds)assert(near(u.boons[k]?.left||0,Math.max(0,hits*spec.seconds/4-(4-hits)*leave.period)),'exit time '+k);
    clean();u.x=x+200;
    const enter=cast(k,l);
    updatePersistentSpells((3-hits)*enter.period);
    u.x=x;updatePersistentSpells(hits*enter.period);
    assert(enter.counts.get(u)===hits,'entry '+k);
  }
  clean();const first=cast(k,l);
  updatePersistentSpells(3*first.period);
  const repeat=cast(k,l);
  updatePersistentSpells(3*repeat.period);
  if(spec.seconds)assert((u.boons[k]?.left||0)<=spec.seconds+1e-6,'stack '+k);
  if(k==='shadowbind')assert(!repeat.counts.has(u),'rebind');
}
clean();
const health=player.hp=2,base=player.atk,baseCycle=getAttackTimingProfile().attackCycle;
const power=catalogPower(spell('fire',3));
cast('holycircle');cast('quick');
updatePersistentSpells(1.27);
assert(player.hp===health&&catalogPower(spell('fire',3))>power&&player.atk>base,'physical + magic');
assert(getAttackTimingProfile().attackCycle<baseCycle,'speed gain');
const hostile=resolveEnemySpell(enemy,spell('slow',4),player,{x,y});
assert(hostile&&player.boons.slow&&player.boons.quick,'hostile slow');
updatePersistentSpells(32);
assert(player.atk===base&&near(getAttackTimingProfile().attackCycle,baseCycle),'expiry');
clean();player.heatTimer=2;
const cure=cast('cure',1);
assert(!player.heatTimer,'cure first');
player.shockTimer=4;player.bleedTimer=3;player.curseTimer=4;
updatePersistentSpells(.5);
assert(!player.shockTimer&&!player.curseTimer&&player.bleedTimer,'cure cap');
updatePersistentSpells(.5);assert(!player.bleedTimer,'cure follow');
clean();cast('metalguard');
const hp=player.spellShieldHp;
assert(absorbMetalGuardDamage(player,5)===0&&player.guardImpact>0,'block');
updatePersistentSpells(1.44);
assert(player.spellShieldHp===guardCapacity(player,player.magicAtk,.26)-5,'spent capacity');
clean();const hold=cast('shadowbind',5);
updatePersistentSpells(.45);
assert(!enemy.bindTimer,'escape gap');
updatePersistentSpells(1.41);
assert(near(enemy.bindTimer,1.44),'final hold');
updatePersistentSpells(4.45);
assert(cast('shadowbind',3).counts.has(enemy),'resistance ends');
clean();enemy.isMirrorBoss=true;enemy.bossStage=5;enemy.hp=2;enemy.mirrorHeals=0;
const before=enemy.atk;
resolveEnemySpell(enemy,spell('holycircle',5),enemy);
updatePersistentSpells(1.26);
assert(enemy.hp===2&&battlePower(enemy,'atk')>before&&!enemy.mirrorHeals,'boss holy');
for(let i=0;i<5;i++){enemy.hp=2;resolveEnemySpell(enemy,spell('heal',1),enemy)}
assert(enemy.mirrorHeals===3,'mirror cap');
enemy.isMirrorBoss=false;
clean();createAlly('slime',x,player.y,false,{source:'card'});
createAlly('orc',x,player.y,false,{source:'bracelet'});
const a=allies[0];a.hp=1;
executeAdventurerSpell(a,spell('holycircle',5));
updatePersistentSpells(1.26);
assert(allies.every(u=>u.boons.holycircle.count===4),'ally targets');
const mp=player.mp;
autoCastImbuedSpell(spell('heal',3),enemy,'head');
assert(a.hp>1&&mp===player.mp,'engraving');
assert(techniqueCastEmbeddedMagic({...spell('quick',3),name:'test'}),'embedded');
clean();
// Exercise a support card in the staff companion queue without changing its loot pool.
const st=adventurerStats({lv:45,primary:'INT',weapon:'staff'});
const npc={...adventurerCombatStats(st,'staff'),adventurerId:909,lv:45,adventurerWeapon:'staff',
  magicDeck:[makeMagicCard('quick',3)],x,y:player.y,combatOffsetY:y-player.y,r:12};
npc.mp=npc.maxMp;npc.hp=npc.maxHp;allies.push(npc);
assert(startAdventurerMagic(npc,enemy)&&npc.mp===npc.maxMp-2,'staff card');
tickAdventurerMagic(npc,10);
updatePersistentSpells(1.08);
assert(npc.boons.quick.count===4&&player.boons.quick.count===4,'staff field');
clean();
const together=list.map(k=>cast(k,5));
for(let i=0;i<14;i++){updatePersistentSpells(.14);battleFX.tick(.14);render()}
assert(together.every(f=>f.index===4&&f.counts.get(target(f.key))===4),'parallel fields');
const cap=player.spellShieldHp;
assert(absorbMetalGuardDamage(player,cap+10)===10&&player.spellShieldHp===0,'overflow');
render();
clean();
cast('quick',5);updatePersistentSpells(1.08);
cast('quick',1);updatePersistentSpells(1.08);
assert(near(player.boons.quick.value,.28)&&near(player.boons.quick.left,28.92),'weak refresh');
clean();
cast('metalguard',5);updatePersistentSpells(1.44);
const left=player.spellShieldTimer,initialGuard=player.spellShieldHp;
absorbMetalGuardDamage(player,10);cast('metalguard',5);updatePersistentSpells(1.44);
assert(player.spellShieldHp===initialGuard-10&&near(player.spellShieldTimer,left-1.44),'guard refresh');
clean();
enemy.isMirrorBoss=true;
cast('shadowbind',5);cast('slow',5);updatePersistentSpells(1.86);
assert(near(enemy.bindTimer,.72)&&near(enemy.boons.slow.value,.16),'boss resistance');
updatePersistentSpells(4);
assert(!cast('shadowbind',5).counts.has(enemy),'boss immunity');
enemy.isMirrorBoss=false;
clean();
const cards=['quick','holycircle'].map(k=>makeMagicCard(k,1));
player.deck.push(...cards);
assert(cards.every(c=>startMagicCast(c,x,y,0))&&mp-player.mp===3,'dual cost');
enemies.length=0;
for(let i=0;i<180;i++)update(1/30);
assert(player.boons.quick.count===4&&player.boons.holycircle.count===4,'dual resolve');
return {catalog,samples};
