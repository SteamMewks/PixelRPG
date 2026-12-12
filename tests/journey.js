// Only departure is provisioned. No floor jump, respawn or mid-run refills.
cancelAnimationFrame(rafId);
const rng=circlePlacementRng('journey-map-'+seed);
for(let i=0;i<64;i++)ritualPixels[i]=!ritualCenter(i)&&rng()<.5;
Math.random=circlePlacementRng('journey-play-'+seed);
const difficulty=CHALLENGE_DIFFICULTIES[tier],level=[15,45,75,95][tier];
const party=build.endsWith('-party');
const preset=build.replace('-party','');
const starter=preset==='starter';
if(party){
 for(const npc of roamingAdventurers.slice(1,3))recruitAdventurer(npc);
 closeAdventurerDialog();
}
const entry=starter?1:level;
challengeDifficultySelect.value=difficulty.id;
lab('mode').value=tier;
if(!starter){
 const g=devFloorEquipment(1,preset);
 player.equipment={head:g.headKey,armor:g.armorKey,rightHand:g.weaponKey,leftHand:g.leftKey,
                   accessory1:g.accessory1,accessory2:g.accessory2};
}
if(robe)player.equipment.armor=MAGE_ROBE_KEY;
if(!starter||robe){
 refreshPlayerStats(true);
}
player.gold=goldToBuyExp(levelCostExp(entry));
openExpeditionEntry();
if(!startExpedition(entry)||currentFloor!==1)throw Error('departure failed');
const report={seed,engraving:activeRitualSeed,tier,build,entry,fps,limit,mana,dodge,kite,robe,entryGold:goldToBuyExp(player.restoredExp),
              gear:{...player.equipment},armorStats:GEAR_ITEMS[player.equipment.armor]?.substats,floors:[],outcome:'timeout',cause:null};
if(sweep){
 if(!techniqueCurrentList().some(sk=>sk.id==='staff_sweep'))throw Error('staff sweep unavailable');
 report.sweep=true;
 if(reserve)report.sweepReserve=true;
}
function trySweep(spell){
 if(!sweep)return false;
 const reservedMp=reserve&&spell?spellMpCost(spell):0;
 if(player.mp<(TECHNIQUE_BY_ID.staff_sweep.cost??1)+reservedMp)return false;
 const group=techniqueTargets(TECHNIQUE_TARGET_RANGES.staff_sweep);
 if(group.length<2)return false;
 const before=player.mp,cost=spell&&spellMpCost(spell);
 if(!activateTechnique('staff_sweep',group[0].id))return false;
 count(row,'sweeps');
 row.sweepMp=(row.sweepMp||0)+before-player.mp;
 if(spell&&before>=cost&&player.mp<cost)count(row,'sweepConflict');
 return true;
}
const allocate=()=>{
 if(!player.statPoints)return;
 const draft={...player.stats},weights=DEV_FLOOR_WEIGHTS[starter?'balanced':preset];
 for(let i=0;i<player.statPoints;i++){
  const available=STAT_KEYS.filter(k=>draft[k]<MANUAL_STAT_CAP);
  const score=k=>weights[STAT_KEYS.indexOf(k)]/draft[k];
  draft[available.sort((a,b)=>score(b)-score(a))[0]]++;
 }
 statDraft=draft;renderStatusUI();statusModalGrid.querySelector('#stat-commit').click();
 if(player.statPoints)throw Error('allocation failed');
};
allocate();
let row,health=player.hp;
Object.defineProperty(player,'hp',{configurable:true,get:()=>health,set:v=>{
 if(row){
  row.loss+=Math.max(0,health-Math.max(0,v));
  row.healed+=Math.max(0,v-health);
  if(health>0&&v<=0){
   const stack=new Error().stack;
   report.cause=['heatDamage','finishOrdinaryEnemyCharge','resolveEnemySpell','resolveMirrorArrowImpact',
    'performMirrorOffhandStrike','resolveOrdinaryEnemyArrowImpact','resolveOrdinaryEnemyStrike'].find(n=>stack.includes(n))
    ||(currentFloor===10?'mirror melee':'unclassified');
  }
 }
 health=v;
}});
const near=e=>Math.hypot(e.x-player.x,e.y-player.y);
const count=(obj,k)=>obj[k]=(obj[k]||0)+1;
// Observe ordinary arrows separately from mirror shots and charged attacks.
const arrowState=new WeakMap();
if(arrows){
 report.arrows=true;
 if(sidestep)report.sidestep=true;
 const fire=fireOrdinaryEnemyArrow,impact=resolveOrdinaryEnemyArrowImpact,advance=updateArrows;
 fireOrdinaryEnemyArrow=(enemy,angle)=>{
  fire(enemy,angle);
  arrowState.set(projectiles.at(-1),{});
  count(row,'shots');
 };
 resolveOrdinaryEnemyArrowImpact=(pr,victim)=>{
  const state=arrowState.get(pr),loss=row.loss;
  state.contact=true;
  impact(pr,victim);
  if(victim!==player){count(row,'allyContacts');return}
  count(row,'contacts');
  if(row.loss>loss){
   count(row,'wounds');
   row.arrowLoss=(row.arrowLoss||0)+row.loss-loss;
   if(!state.seen)count(row,'beforeInput');
   else if(!state.free)count(row,'locked');
  }
 };
 updateArrows=dt=>{
  const tracked=projectiles.filter(p=>arrowState.has(p));
  advance(dt);
  for(const p of tracked){
   if(projectiles.includes(p)||arrowState.get(p).contact)continue;
   count(row,isWalkableTile(Math.floor(p.x/TILE),Math.floor(p.y/TILE))?'expired':'wallStops');
  }
 };
}
function reactToArrow(){
 const free=!(player.bindTimer>0)&&!playerIsCasting()&&player.atkState==='idle';
 let threat,soonest=Infinity;
 for(const p of projectiles){
  const state=arrowState.get(p);
  if(!state)continue;
  state.seen=true;
  if(!free)continue;
  state.free=true;
  if(!sidestep||p.sourceEnemy.hp<=0)continue;
  const speed=Math.hypot(p.vx,p.vy),ux=p.vx/speed,uy=p.vy/speed;
  const dx=player.x-p.x,dy=combatY(player)-p.y;
  const along=dx*ux+dy*uy,across=dx*uy-dy*ux;
  if(along<0||Math.abs(across)>player.r+8||along>=soonest)continue;
  threat={ux,uy,across};
  soonest=along;
 }
 if(!threat)return false;
 const {ux,uy,across}=threat;
 // Move perpendicular to the incoming arrow, toward the closer safe side.
 const side=across<0?-1:1;
 const x=uy*side,y=-ux*side;
 if(Math.abs(x)>.4)keys[x>0?'d':'a']=true;
 if(Math.abs(y)>.4)keys[y>0?'s':'w']=true;
 return true;
}
const describe=c=>c.spellKey||c.weaponKey||c.gearKey||c.kind;
const originalCollect=collectDrop;
collectDrop=d=>{
 const success=originalCollect(d);
 if(success)count(row.loot,d.kind);
 return success;
};
const castAlly=startAdventurerMagic;
startAdventurerMagic=(ally,target)=>{
 const before=ally.magicDeck?.length;
 const ok=castAlly(ally,target);
 if(ally.magicDeck?.length<before)count(row.allyCards,ally.magicCast?.spellKey||'mp_pot');
 return ok;
};
const rescue=rescuePlayerWithAwake;
rescuePlayerWithAwake=()=>{
 const ok=rescue();
 if(ok){count(row.used,AWAKE_POTION_KIND);report.cause=null}
 return ok;
};
// Record actual MP restored (full-MP ticks have no effect).
const observeMp=(regen,field)=>dt=>{
 const recovered=regen(dt);
 if(recovered>0)row[field]=(row[field]||0)+recovered;
 return recovered;
};
tickNaturalMpRegen=observeMp(tickNaturalMpRegen,'naturalMp');
if(robeControl){
 report.robeControl=true;
 tickMageRobeMpRegen=()=>0;
}
tickMageRobeMpRegen=observeMp(tickMageRobeMpRegen,'robeMp');
const originalCast=startMagicCast;
startMagicCast=(card,...args)=>{
 const ok=originalCast(card,...args);
 if(ok)count(row.used,(isPermanentCard(card)?'granted:':'card:')+card.spellKey);
 return ok;
};
const every=Math.round(fps/5);
// Track exposure before hit/evade rolls. Multiple circles may overlap.
const resolveCharge=finishOrdinaryEnemyCharge;
finishOrdinaryEnemyCharge=(en,c)=>{
 if(currentFloor<10&&en.hp>0&&(c.type==='large'||resolveHateActor(c.targetKey)===player)){
  count(row,'charges');
  if(Math.hypot(player.x-c.x,combatY(player)-c.y)<=c.radius)count(row,'inside');
 }
 return resolveCharge(en,c);
};
function avoidCharges(){
 const zones=enemies.filter(e=>e.hp>0).map(e=>e.enemyCharge)
   .filter(c=>c&&(c.type==='large'||resolveHateActor(c.targetKey)===player));
 return retreat(zones,6);
}
function kiteMelee(){
 if(playerIsCasting()||player.atkState!=='idle'||magicPursuit)return false;
 const melee=enemies.filter(e=>e.hp>0&&e.normalAttackStyle!=='bow')
   .map(e=>({x:e.x,y:combatY(e),radius:e.normalAttackRange}));
 return retreat(melee,TILE);
}
function retreat(zones,buffer){
 if(!zones.length)return false;
 const yOffset=combatY(player)-player.y;
 const margin=p=>Math.min(...zones.map(c=>Math.hypot(p.x-c.x,p.y+yOffset-c.y)-c.radius));
 let best=margin(player),direction='';
 if(best>buffer)return false;
 // Estimate one input interval on a disposable footprint. Only WASD moves the player.
 const step=player.speed*(player.slowTimer>0?.55:1)*every/fps;
 for(const dir of ['a','d','w','s','aw','as','dw','ds']){
  const p={x:player.x,y:player.y,footRadius:player.footRadius};
  const scale=step/Math.sqrt(dir.length);
  moveWithWalls(p,(dir.includes('d')-dir.includes('a'))*scale,(dir.includes('s')-dir.includes('w'))*scale);
  const score=margin(p);
  if(score>best){direction=dir;best=score}
 }
 for(const key of direction)keys[key]=true;
 return !!direction;
}
for(let floor=1;floor<=11;floor++){
 if(currentFloor!==floor)throw Error('unexpected floor '+currentFloor);
 row={floor,method:dungeon.method,lv:player.lv,hp:player.hp,mp:player.mp,maxHp:player.maxHp,loss:0,healed:0,
      used:{},allyCards:{},loot:{},xp:player.runExp,ticks:0};
 report.floors.push(row);
 if(floor===11){
  const choice=ensureChallengeRewardChoices()[0];
  if(!claimChallengeReward(0))throw Error('reward failed');
  report.reward=choice.label;
  passage.click();
  if(!pendingSettlement)throw Error('no settlement');
  report.outcome='clear';
 }else{
  const stairs=dungeon.stairs;
  for(;row.ticks<fps*limit&&!player.dead;row.ticks++){
   if(atTile(stairs)&&!activeSeals.size&&!mirrorBossAlive())break;
   if(row.ticks%every===0){
    allocate();
    for(const d of [...droppedItems])if(near(d)<=PICKUP_REACH&&totalCardCount()<deckLimit())collectDrop(d);
    const target=enemies.filter(e=>e.hp>0).sort((a,b)=>near(a)-near(b))[0];
    const danger=target?.enemyCharge;
    keys.w=keys.s=keys.a=keys.d=false;
    if(arrows&&reactToArrow()){
     count(row,'sideInputs');
    }else if(danger&&floor===10){
     if(Math.hypot(player.x-danger.x,combatY(player)-danger.y)<danger.radius+12)
      keys[danger.x>WORLD_W/2?'a':'d']=true;
    }else if(dodge&&floor<10&&avoidCharges()){
     count(row,'dodgeInputs');
    }else if(target){
     player.targetId=target.id;
     const potion=player.deck.find(c=>c.kind==='hp_pot');
     if(potion&&player.hp<.45*player.maxHp&&!player.potionCd&&consumePotion(potion))count(row.used,potion.kind);
     const spell=player.deck.find(c=>c.kind==='magic'&&c.spellKey==='fire')||equippedMagicCards()[0];
     if(mana&&spell&&player.mp<spellMpCost(spell)&&!player.potionCd&&player.hp>=.45*player.maxHp){
      const mp=player.deck.find(c=>c.kind==='mp_pot');
      if(mp&&consumePotion(mp))count(row.used,mp.kind);
     }
     if(!trySweep(spell)&&spell){
      count(row,'spellChecks');
      if(player.mp<spellMpCost(spell)){
       count(row,'lowMp');
       if(kite&&floor<10&&kiteMelee())count(row,'kiteInputs');
      }else if(!magicPursuit)queueMagicCastWithPursuit(spell,target.x,target.y,0,target.id);
     }
    }else if(!activeSeals.size&&!player.movePath.length&&!playerIsCasting()){
     player.movePath=findPath(player.x,player.y,(stairs.x+.5)*TILE,(stairs.y+.5)*TILE);
    }
   }
   if(row.ticks%(30*fps)===0&&row.ticks>0&&enemies.length){
    const en=enemies.find(e=>e.id===player.targetId)||enemies[0];
    console.log(JSON.stringify({floor,t:row.ticks/fps,pos:[player.x,player.y],enemy:[en.x,en.y,en.hp],
      sight:mirrorBowLineClear(player,en),reach:player.atkRange,range:near(en),state:player.atkState,
      seal:activeSeals.size,charge:en.nextSpecial,bind:player.bindTimer,chant:!!magicPursuit}));
   }
   update(1/fps);
  }
  keys.w=keys.s=keys.a=keys.d=false;
 }
 row.companions=allies.filter(isHumanCompanion).map(a=>({name:a.name,hp:a.hp,lv:a.lv,cards:a.magicDeck?.length}));
 row.endMp=player.mp;row.endHp=player.hp;row.endLv=player.lv;row.xp=player.runExp-row.xp;
 row.cleared=magicCircles.filter(c=>c.state==='done').length;
 console.log(JSON.stringify(row));
 if(player.dead){report.outcome='dead';beginSettlement(true);break}
 if(floor===11)break;
 if(!atTile(dungeon.stairs)||activeSeals.size||mirrorBossAlive()){
  report.stall={pos:[player.x,player.y],seals:activeSeals.size,enemies:enemies.map(e=>[e.typeKey,e.hp,near(e)]),move:player.movePath.length};
  break;
 }
 refreshPassage();passage.click();
}
report.xp=player.runExp;
report.seconds=report.floors.reduce((s,r)=>s+r.ticks,0)/fps;
row=null;
if(pendingSettlement){
 const before=player.gold;
 settlementConfirm.click();
 report.gold=player.gold-before;
 report.kept=player.deck.map(describe);
}
report.gems={...player.gems};
return report;
