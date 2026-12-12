cancelAnimationFrame(rafId);
for(const npc of roamingAdventurers.slice(1,3))recruitAdventurer(npc);
closeAdventurerDialog();
activeRitualSeed='hud';challengeRunActive=true;enterFloor(1);
const results=[];
for(const effects of [false,true]){
 if(effects)player.quickTimer=12;
 updateHud();
 const watch=new MutationObserver(()=>{});watch.observe(document.body,{childList:true,subtree:true});
 const t=performance.now();
 for(let i=0;i<500;i++){updateHud();refreshPassage()}
 const writes={};
 for(const m of watch.takeRecords()){
 const key=m.target.id||m.target.className||m.target.tagName;writes[key]=(writes[key]||0)+1;
 }
 watch.disconnect();results.push([performance.now()-t,writes]);
}
player.hp--;player.lv++;player.statPoints++;player.runExp+=13;
updateHud();refreshPassage();
if(!hpText.textContent.startsWith('HP '+player.hp+'/')||lvCircle.textContent!==String(player.lv)||!floorMarker.textContent.endsWith('EXP 13'))throw Error('stale display');
return results;
