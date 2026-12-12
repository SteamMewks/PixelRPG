cancelAnimationFrame(rafId);
const initial=structuredClone(player),rows=[];
for(const build of ['melee','ranged','magic'])for(let seed=first;seed<first+8;seed++)for(const dodge of [false,true]){
 const tier=(seed-1)%4;
 Math.random=circlePlacementRng('mirror'+seed);
 activeRitualSeed='mirror'+seed;
 Object.assign(player,structuredClone(initial),{spellShieldHp:0,spellShieldTimer:0});
 modalOverlay.classList.remove('active');
 lab('mode').value=tier;lab('level').value=[15,45,75,95][tier];devFloorBuild.value=build;
 if(!devFloorJump(10))throw Error('jump');
 const boss=enemies.find(e=>e.isMirrorBoss);
 let pot=0,i=0,good=0,bad=0;
 for(;i<9000&&!player.dead&&!challengeBossDefeated;i++){
  const charge=boss.enemyCharge;
  keys.d=keys.a=false;
  if(dodge&&charge){
   if(Math.hypot(player.x-charge.x,combatY(player)-charge.y)<charge.radius+10)
    keys[charge.x>WORLD_W/2?'a':'d']=true;
  }else if(i%6===0){
   player.targetId=boss.id;
   const hp=player.deck.find(c=>c.kind==='hp_pot'),spell=player.deck.find(c=>c.kind==='magic')||equippedMagicCards()[0];
   if(hp&&player.hp<player.maxHp*.45&&player.potionCd<=0&&consumePotion(hp))pot++;
   if(spell&&!magicPursuit)queueMagicCastWithPursuit(spell,boss.x,boss.y,0,boss.id);
  }
  const before=boss.counterWindow;
  update(1/30);
  if(!before&&boss.counterWindow>0){if(boss.counterDuration===5)good++;else bad++}
 }
 keys.d=keys.a=false;
 rows.push([build,seed,dodge,challengeBossDefeated?'win':player.dead?'dead':'timeout',i,pot,good,bad,Math.max(0,Math.round(100*boss.hp/boss.maxHp))]);
}
return rows;
