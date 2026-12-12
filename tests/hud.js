cancelAnimationFrame(rafId);
for(const npc of roamingAdventurers.slice(1,3))recruitAdventurer(npc);
closeAdventurerDialog();
activeRitualSeed='hud';challengeRunActive=true;enterFloor(1);
const results=[];
for(const effects of [false,true]){
 if(effects)player.quickTimer=12;
 updateHud();
 const watch=new MutationObserver(()=>{});watch.observe(document.body,{childList:true,attributes:true,subtree:true});
 const t=performance.now();
 for(let i=0;i<500;i++){updateHud();refreshPassage()}
 const writes={};
 for(const m of watch.takeRecords()){
 const key=(m.target.id||m.target.className||m.target.tagName)+' '+m.attributeName;writes[key]=(writes[key]||0)+1;
 }
 watch.disconnect();results.push([performance.now()-t,writes]);
}
player.hp--;player.lv++;player.statPoints++;player.runExp+=13;
updateHud();refreshPassage();
if(!hpText.textContent.startsWith('HP '+player.hp+'/')||lvCircle.textContent!==String(player.lv)||!floorMarker.textContent.endsWith('EXP 13'))throw Error('stale display');
const badge=document.getElementById('stat-pending-badge');
if(badge.hidden)throw Error('missing points badge');
player.statPoints=0;
const btn=document.querySelector('[data-tech-id]');
techniqueState.cooldowns[btn.dataset.techId]=1.5;
updateHud();
if(!badge.hidden||!btn.disabled||!btn.title.endsWith('残り1.5秒'))throw Error('cooldown or badge stale');
techniqueState.cooldowns[btn.dataset.techId]=0;
updateHud();
if(btn.title.includes('残り1.5秒')||btn.disabled===techniqueReadiness(btn.dataset.techId).ready)throw Error('cooldown not cleared');
enterFloor(3);
for(const point of [dungeon.stairs,dungeon.entrance]){
 player.x=(point.x+.5)*TILE;player.y=(point.y+.5)*TILE;
 refreshPassage();
 const hidden=point!==dungeon.stairs;
 if(passage.hidden!==hidden||checkpointReturn.hidden!==hidden||floorMarker.hidden)throw Error('stale stairs');
}
return results;
