cancelAnimationFrame(rafId);
const tier=(seed-1)%4,floor=seed<=4?6:9;
Math.random=circlePlacementRng('deep'+seed);
activeRitualSeed='deep'+seed;
lab('mode').value=tier;
lab('level').value=[15,45,75,95][tier];
devFloorBuild.value=weapon;
if(!devFloorJump(floor))throw Error('jump');
let far=0,pot=0,cast=0,i=0;
const near=u=>Math.hypot(player.x-u.x,player.y-u.y);
const goal=magicCircles.slice().sort((a,b)=>near(a)-near(b))[0];
const path=findPath(player.x,player.y,goal.x,goal.y);
let circle;for(const p of path){circle=magicCircles.find(c=>Math.hypot(c.x-p.x,c.y-p.y)<=CIRCLE_TRIGGER_RADIUS);if(circle)break;}
const distance=near(circle);
for(;i<2700&&!player.dead&&circle.state!=='done';i++){
 if(i%6===0){
  const en=enemies.filter(e=>e.hp>0).sort((a,b)=>near(a)-near(b))[0];
  const hp=player.deck.find(c=>c.kind==='hp_pot'),spell=player.deck.find(c=>c.kind==='magic')||(ring&&equippedMagicCards()[0]);
  if(hp&&player.hp<player.maxHp*.4&&player.potionCd<=0&&consumePotion(hp))pot++;
  if(en){
   player.targetId=en.id;
   if(spell&&!magicPursuit&&queueMagicCastWithPursuit(spell,en.x,en.y,0,en.id))cast++;
  }else if(!player.movePath.length&&!activeSeals.size)player.movePath=findPath(player.x,player.y,goal.x,goal.y);
 }
 update(1/30);
 for(const en of enemies)if(near(en)>700)far++;
}
return [goal.id,circle.id,path.length,player.lv,floor,dungeon.method,Math.round(distance),player.dead?'dead':circle.state,i,player.runExp,pot,cast,far];
