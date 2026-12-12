cancelAnimationFrame(rafId);
const rows=[];
for(const died of [false,true]){
 activeRitualSeed='exit1';challengeRunActive=true;enterFloor(3);
 const id=techniqueCurrentList().find(t=>(t.physicalBaseId||t.id)==='dagger_haste')?.id;
 const used=id&&activateTechnique(id);
 Object.assign(player,{spellShieldHp:50,spellShieldTimer:4,quickTimer:5});
 beginSettlement(died);
 settlementConfirm.click();
 const carried=[techniqueBuffActive('haste'),techniqueState.cooldowns[id]||0,player.spellShieldHp,player.quickTimer];
 openExpeditionEntry();
 const started=startExpedition(1);
 rows.push({died,id,used,carried,started,haste:techniqueBuffActive('haste'),damage:absorbMetalGuardDamage(player,30),cards:player.deck.length});
 changeArea(null,village.spawn);
}
return rows;
