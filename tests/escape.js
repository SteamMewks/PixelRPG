cancelAnimationFrame(rafId);
challengeRunActive=true;player.equipment.leftHand=null;
const result={maps:0,single:0,blocked:0,double:0,trapped:0,late:[],early:[]};
function reach(pos){
 const open=new Set([pos]);
 for(const tile of open)for(const next of [tile+1,tile-1,tile+MAP_COLS,tile-MAP_COLS])
  if(isWalkableTile(next%MAP_COLS,Math.floor(next/MAP_COLS)))open.add(next);
 return open;
}
const tile=p=>Math.floor(p.x/TILE)+MAP_COLS*Math.floor(p.y/TILE);
function place(n){
 player.x=(n%MAP_COLS+.5)*TILE;player.y=(Math.floor(n/MAP_COLS)+.5)*TILE;
}
const canLeave=area=>[...activeSeals.values()].some(s=>s.escapeTiles.some(p=>area.has(p.r*MAP_COLS+p.c)));
for(let seed=1;seed<=48;seed++){
 activeRitualSeed='exit'+seed;Math.random=circlePlacementRng(activeRitualSeed);
 floorCache.clear();dungeon=null;
 enterFloor([3,6,9][seed%3]);result.maps++;
 for(const mc of magicCircles){
  activeSeals.clear();place(tile(mc));activateCircleSeal(mc);
  const area=reach(tile(mc));result.single++;
  if(!canLeave(area))result.blocked++;
  for(const other of magicCircles){
   if(other===mc||nearby(other,mc)>CIRCLE_SEAL_RADIUS+CIRCLE_TRIGGER_RADIUS)continue;
   function nearby(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
   const entry=[...area].find(n=>{place(n);return nearby(player,other)<=CIRCLE_TRIGGER_RADIUS});
   if(entry===undefined)continue;
   place(entry);activateCircleSeal(other);result.double++;
   if(!canLeave(reach(entry)))result.trapped++;
   activeSeals.delete(other.id);
  }
 }
}
const mc=magicCircles[0];
for(const fps of [20,30,60,90,120,144]){
 activeSeals.clear();place(tile(mc));activateCircleSeal(mc);
 const e=activeSeals.get(mc.id).escapeTiles[0];
 place(e.r*MAP_COLS+e.c);
 for(let n=1;n<=3*fps;n++){
  updateEscapeBand(1/fps);
  if(n<3*fps&&!activeSeals.size)result.early.push(fps);
 }
 if(activeSeals.size)result.late.push(fps);
}
// Force identical bands to isolate the independent release rule.
activeSeals.clear();place(tile(mc));activateCircleSeal(mc);
const copy={...mc,id:1000};activateCircleSeal(copy);
const pos=activeSeals.get(mc.id).escapeTiles[0];
place(pos.r*MAP_COLS+pos.c);
updateEscapeBand(2);
player.isMoving=true;updateEscapeBand(.03);player.isMoving=false;
updateEscapeBand(1);
result.overlap=[activeSeals.size];
updateEscapeBand(2);result.overlap.push(activeSeals.size);
updateEscapeBand(3);result.overlap.push(activeSeals.size);
return result;
