cancelAnimationFrame(rafId);
const rng=circlePlacementRng('journey-map-1');
for(let i=0;i<64;i++)ritualPixels[i]=!ritualCenter(i)&&rng()<.5;
activeRitualSeed=engravingSeed();Math.random=circlePlacementRng('corner');
lab('mode').value=2;lab('level').value=75;devFloorBuild.value='ranged';
if(!devFloorJump(5))throw Error('jump');
magicCircles.length=0;
const result=[];
for(const fps of [20,30,60]){
 Object.assign(player,{x:2047.382990642116,y:671.382990642116,atkState:'idle',atkCooldown:0,movePath:[]});
 const start={x:player.x,y:player.y};
 const en=createEnemy('mazoku_small',1999.9518328997137,593.61403588695,{level:79});
 Object.assign(en,{isTrainingDummy:true,hp:1000000,maxHp:1000000});
 enemies.length=projectiles.length=0;enemies.push(en);
 player.targetId=en.id;
 for(let i=0;i<fps*6;i++)update(1/fps);
 result.push([fps,Math.round(Math.hypot(player.x-start.x,player.y-start.y)),en.maxHp-en.hp]);
}
return result;
