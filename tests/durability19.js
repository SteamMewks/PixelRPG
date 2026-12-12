// Test closure only. Run in the game's open 10F arena, with real lab equipment.
cancelAnimationFrame(rafId);
const round=n=>+n.toFixed(3),absent=null;
const builds=['低VIT','標準','高VIT'];
function setup(lv){
  modalOverlay.classList.remove('active');
  Math.random=circlePlacementRng('baseline'+lv);
  activeRitualSeed='support'+lv;
  lab('mode').value=Math.min(3,Math.floor((lv-1)/30));
  lab('level').value=lv;
  devFloorBuild.value='balanced';
  if(!devFloorJump(10))throw Error('floor '+lv);
  const boss=enemies.find(e=>e.isMirrorBoss);
  Object.assign(player,{x:boss.x-92,y:boss.y,targetId:null,deck:[],moveGoal:null,movePath:[],atkState:'idle'});
  allies.length=enemies.length=0;
  return structuredClone(player);
}
function build(base,name){
  clearAilments(player);
  clearSupport(player);
  Object.assign(player,structuredClone(base));
  player.stunRecovery=0;player.heatNext=0;player.shockTimer=0;
  nextEnemyId=101;
  player.boons={};player.shadowLock=null;
  const st=player.stats;
  if(name==='低VIT'||name==='回避'){
    const n=st.VIT-1;st.VIT=1;
    let rest=n;
    for(const k of (name==='回避'?['AGI','LUK','DEX']:['STR','DEX','INT','LUK'])){
      const add=Math.min(99-st[k],rest);
      st[k]+=add;rest-=add;
    }
  }
  if(name==='高VIT'){
    for(const k of ['STR','DEX']){
      const gain=Math.min(99-st.VIT,st[k]-1);
      st[k]-=gain;st.VIT+=gain;
    }
  }
  if(name==='軽装'){player.equipment.head=player.equipment.armor=null}
  refreshPlayerStats(true);
  currentFloor=5;
}
function opponent(k,dx=76,dy=0){
  if(k==='boss'){
    currentFloor=10;spawnMirrorBoss();
    return enemies.at(-1);
  }
  const e=createEnemy(k,player.x+dx,player.y+dy);
  enemies.push(e);return e;
}
function resetFight(){
  modalOverlay.classList.remove('active');
  for(const a of [phenomena,activeCasts,persistentSpells,projectiles,magicEffects,allies,enemies,popups,particles])a.length=0;
  battleFX.reset();
  keys.a=keys.d=false;
}
const burst=[],elements=[],vital=[],attacks=[],ai=[],party=[],heals=[];
const effectiveVit=()=>deriveEquipmentStats().st.VIT;
function stats(u){
  return [u.maxHp,u===player?effectiveVit():u.stats.VIT,u.def,u.mdef,u.evasion,u.perfectDodge,u.shieldDodge||0].map(round);
}
function strike(e,u,scale=1,element=e.isMirrorBoss?e.bossWeaponElement:null){
  const dmg=damageAfterDefense(e.atk*scale,u,'def',e,element,false,{variance:1});
  return u===player?dmg:Math.round(dmg*commanderDefenseMultiplier());
}
function magic(e,u,key){
  const f=makeTimeline(e,{spellKey:key,magicLevel:1,tx:u.x,ty:combatY(u),areaBonusPx:0},{});
  return magicBudget(f,u);
}
function hitStats(e,u){
  let hit=0;
  for(let i=0;i<1500;i++)hit+=rollAttackOutcome(e,u)==='hit';
  return round(hit/1500);
}
const lethal=(hp,d)=>Math.ceil(hp/Math.max(1,d));
function inspect(base,name){
  resetFight();build(base,name);
  const lv=player.lv,normal=opponent('orc'),strong=opponent('dragon_large'),mage=opponent('elemental_large');
  const n=strike(normal,player),h=strike(strong,player,1.5),m=magic(mage,player,'thunderfield');
  const hp=player.maxHp,vit=effectiveVit();
  const hit=hitStats(normal,player),dps=n*hit*(1+.35*normal.critChance)/enemySkillCycle(normal);
  const hpA=Math.round(62.5*lv*(1+Math.min(vit,50)/100+Math.max(0,vit-50)*.006))+vitalityBonus(vit);
  const hpB=Math.round(62.5*(Math.min(lv,30)+.82*Math.max(0,lv-30))*(1+vit/100))+vitalityBonus(vit);
  for(const [proposal,maxHp] of [['現行',hp],['A',hpA],['B',hpB]]){
    const model={lv,maxHp,stats:{VIT:vit}};
    const heal=healPortion(model,player.magicAtk,3);
    vital.push([lv,name,proposal,...stats(player).slice(1),maxHp,n,h,m,lethal(maxHp,n),lethal(maxHp,h),lethal(maxHp,m),maxHp-h,hit,round(dps),round(maxHp/dps),heal,round(heal*2/maxHp),round(heal*3/maxHp)]);
  }
  for(let l=1;l<=5;l++){
    const heal=healPortion(player,player.magicAtk,l);
    heals.push([lv,name,l,hp,player.magicAtk,player.maxMp,heal,round(2*heal/hp),round(3*heal/hp),guardCapacity(player,player.magicAtk,supportSpec('metalguard',l).strength)]);
  }
  const rng=Math.random,id=nextEnemyId;
  Math.random=circlePlacementRng('burst'+lv);
  if(builds.includes(name)){
    for(const k of [...Object.keys(ENEMY_TYPES),'boss']){
      const e=opponent(k);
      const type=enemyChargeType({...e,nextSpecial:'size'});
      const spell=e.enemySpells.at(-1)?.spellKey;
      const charge=strike(e,player,type==='vital'?1.35:ENEMY_CHARGES[type].power);
      const full=spell?magic(e,player,spell):0;
      burst.push([lv,name,k,hp,charge,spell||'',full||null,hp-Math.max(charge,full)]);
    }
    currentFloor=5;
  }
  Math.random=rng;nextEnemyId=id;enemies.length=0;
  if(name!=='標準')return;
  for(const element of ['fire','ice','dark','light','metal','thunder']){
    for(const target of ['none',element,({fire:'ice',ice:'fire',dark:'light',light:'dark',metal:'thunder',thunder:'metal'})[element]]){
      const test={...player,element:target};
      elements.push([lv,element,target,elementMultiplier(element,target,test.race),strike(strong,test,1,element)]);
    }
  }
  const advent=adventurerStats({lv,primary:'STR',weapon:'sword'});
  const companion={...adventurerCombatStats(advent,'sword'),lv,race:'人形',element:'none',sizeTier:'medium'};
  function allyRow(label,u){
    const a=strike(normal,u),b=strike(strong,u,1.5),c=magic(mage,u,'thunderfield'),hit=hitStats(normal,u);
    party.push([lv,label,...stats(u),a,b,c,lethal(u.maxHp,a),lethal(u.maxHp,b),lethal(u.maxHp,c),u.maxHp-b,hit,round(u.maxHp*enemySkillCycle(normal)/(a*hit*(1+.35*normal.critChance)+u.maxHp*enemySkillCycle(normal)*(u.summonSource==='card'?soulDrainMultiplier()/300:0)))]);
  }
  allyRow('プレイヤー',player);allyRow('冒険者・剣',companion);
  for(const k of ['slime','orc','dragon_large','plant_medium','elemental_large'])for(const source of ['card','bracelet']){
    createAlly(k,player.x,player.y,false,{source});allyRow(k+' '+source,allies.at(-1));
  }
  for(const k of [...Object.keys(ENEMY_TYPES),'boss']){
    const e=opponent(k),hit=hitStats(e,player),n=strike(e,player),crit=strike(e,player,1.35);
    const mode=enemyChargeType({...e,nextSpecial:'size'});
    const heavy=strike(e,player,mode==='vital'?1.35:ENEMY_CHARGES[mode].power);
    const spell=e.enemySpells.at(-1)?.spellKey;
    const cycle=enemySkillCycle(e),dps=(n+(crit-n)*e.critChance)*hit/cycle;
    attacks.push([lv,k,e.race,e.sizeTier,e.lv,e.atk,e.magicAtk,e.hitRate,hit,n,crit,mode,heavy,round(enemyChargeSeconds(e,mode)),spell||'',spell?magic(e,player,spell):absent,round(cycle),round(dps),sizeDamageMultiplier(e,player),round(elementMultiplier(e.element,player.element,player.race)),player.maxHp-heavy]);
  }
}
// One-sided survival trials. Leave incoming attacks, enemy movement, charge
// telegraphs, evasion rolls and cooldowns live. Disable only player retaliation.
tryRetaliateAgainst=()=>false;
updateHud=()=>{};
const resolveCharge=finishOrdinaryEnemyCharge,attackRoll=rollAttackOutcome;
let released,rolls,hits;
finishOrdinaryEnemyCharge=(...args)=>{released++;return resolveCharge(...args)};
rollAttackOutcome=(e,u,...rest)=>{
  const result=attackRoll(e,u,...rest);
  if(u===player){rolls++;if(result==='hit')hits++}
  return result;
};
function bout(base,name,kind,aid,seed,proposal='現行'){
  resetFight();build(base,name);
  Math.random=circlePlacementRng('fight'+player.lv+'-'+seed);
  const lv=player.lv,vit=effectiveVit();
  const foes=kind==='ボス'?[opponent('boss')]:kind==='集団'?
    [opponent('orc'),opponent('dragon_large',36,60),opponent('elemental_medium',43,-56)]:[opponent('orc')];
  for(const e of foes){e.aggro=999;e.hate={player:10000}}
  if(proposal!=='現行'){
    player.maxHp=player.hp=vital.find(x=>x[0]===lv&&x[1]===name&&x[2]===proposal)[9];
  }
  const limit=120,dt=1/30;
  let total=0,health=0,blocked=0,used=0,previous=player.hp,avoided=0;
  const originalHeal=healMagicUnit,guard=absorbMetalGuardDamage;
  healMagicUnit=(target,...argv)=>{const delta=originalHeal(target,...argv);if(target===player)health+=delta;return delta};
  absorbMetalGuardDamage=(target,d)=>{const rem=guard(target,d);if(target===player)blocked+=d-rem;return rem};
  const spells=aid==='再回復'?['heal','heal','heal']:aid==='減速'?['slow']:aid==='拘束'?['shadowbind']:aid==='併用'?['metalguard','heal']:aid==='ヒール'?['heal']:aid==='障壁'?['metalguard']:[];
  const cards=spells.map(k=>makeMagicCard(k,3));player.deck.push(...cards);
  released=hits=rolls=0;
  let frames=0;
  for(;frames<limit*30&&!player.dead;frames++){
    keys.a=keys.d=false;
    const charger=foes.find(e=>e.enemyCharge);
    if(charger&&aid==='回避移動'){
      const c=charger.enemyCharge;
      if(Math.hypot(player.x-c.x,combatY(player)-c.y)<c.radius+16)keys[c.x>WORLD_W/2?'a':'d']=true;
    }
    const next=cards[used];
    if(next&&(next.spellKey!=='heal'||player.hp<.6*player.maxHp&&!persistentSpells.some(f=>f.key==='heal'))&&!player.bindTimer&&!activeCasts.length){
      const target=SPELL_TRIGGER_FRIENDLY.has(next.spellKey)?player:foes[0];
      if(startMagicCast(next,target.x,combatY(target),0))used++;
    }
    const pre=foes[0].counterWindow;
    const oldHealth=health;
    update(dt);
    if(!pre&&foes[0].counterWindow&&foes[0].counterDuration===5)avoided++;
    total+=Math.max(0,previous-player.hp+(health-oldHealth));previous=player.hp;
  }
  healMagicUnit=originalHeal;absorbMetalGuardDamage=guard;
  if(foes.some(e=>e.hp<e.maxHp))throw Error('player attacked');
  ai.push([lv,name,kind,aid,proposal,seed,player.maxHp,round(frames*dt),+player.dead,round(total/(frames*dt)),rolls,hits,released,avoided,used,health,blocked,player.hp]);
}
for(const lv of [1,10,15,30,45,60,75,95,100]){
  const base=setup(lv);
  for(const name of [...builds,'回避','軽装'])inspect(base,name);
  for(const name of ['回避','軽装'])for(let i=0;i<5;i++)bout(base,name,'集団','なし',i);
  for(const name of builds)for(const kind of ['単体','集団','ボス']){
    for(let seed=0;seed<5;seed++){
      bout(base,name,kind,'なし',seed);
      if(kind==='集団')for(const plan of ['A','B'])bout(base,name,kind,'なし',seed,plan);
      if([15,45,75,95].includes(lv)){
        if(kind!=='単体'&&name==='標準')for(const aid of ['再回復','減速','拘束'])bout(base,name,kind,aid,seed);
        for(const aid of ['ヒール','障壁','併用','回避移動'])bout(base,name,kind,aid,seed);
      }
    }
  }
}
return {burst,elements,vital,heals,attacks,party,ai};
