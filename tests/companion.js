cancelAnimationFrame(rafId);
enterDebugRoom();
const results={wasted:0,needed:0,casts:0,stale:0};
for(const key of ADVENTURER_MAGIC_POOL)for(const lv of [1,2,3]){
 const card={kind:'magic',spellKey:key,magicLevel:lv};
 const mp=spellMpCost(card);
 for(const scenario of ['empty','far','dry','ready']){
  const a={x:player.x,y:player.y,combatOffsetY:0,hp:50,maxHp:50,mp:scenario==='dry'?0:mp,
   maxMp:50,stats:player.stats,adventurerId:1,summonSource:'adventurer',adventurerWeapon:'staff',
   magicDeck:scenario==='empty'?[{kind:'mp_pot'}]:[card,{kind:'mp_pot'}],magicPotionCd:0};
  const target={x:a.x+(scenario==='far'?185:20),y:a.y,combatOffsetY:0,r:10};
  startAdventurerMagic(a,target);
  const drank=!a.magicDeck.some(c=>c.kind==='mp_pot');
  if(drank&&scenario!=='dry')results.wasted++;
  if(drank&&scenario==='dry')results.needed++;
  if(a.magicCast&&scenario==='ready'){
   results.casts++;a.hp=0;markCompanionDown(a);
   const awake=makeAwakePotion();player.deck.push(awake);
   if(!awakenCompanion(a,awake))throw Error("Awakening failed");
   const before=magicEffects.length;tickAdventurerMagic(a,1);tickAdventurerMagic(a,10);
   if(magicEffects.length>before)results.stale++;
  }
 }
}
return results;
