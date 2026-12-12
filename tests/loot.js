cancelAnimationFrame(rafId);
challengeRunActive=true;
let tables=0,invalid=0;
for(const d of CHALLENGE_DIFFICULTIES){
 challengeDifficulty=d;challengeEntryLevel=d.minLevel;
 for(let floor=1;floor<=10;floor++){
  currentFloor=floor;
  const rates=Object.values(floorLootLevelRates(floor));
  if(rates.some(n=>n<0)||Math.abs(rates.reduce((a,b)=>a+b)-1)>1e-8)invalid++;
  for(let seed=1;seed<=64;seed++){
   activeRitualSeed='test-'+seed;
   const profile=currentFloorRitualProfile();
   const keys=profile.enemies.flatMap(({family})=>['small','medium','large'].map(size=>{
    const slot=family+'_'+size;return RITUAL_SLOT_TO_KEY[slot]||slot;
   }));
   const items=keys.map(key=>seedEnemyDropTable(key));
   if(new Set(keys).size!==12||items.filter(t=>t.potionKind==='hp_pot').length!==6)invalid++;
   for(const t of items){
    tables++;
    if(!t.rareEquipment||!t.socketedEquipment||new Set(t.spells).size!==3||
       t.equipment.some(({key,kind,level})=>(kind==='weapon'?WEAPONS:GEAR_ITEMS)[key]?.level!==level))invalid++;
   }
  }
 }
}
return {tables,invalid};
