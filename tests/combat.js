cancelAnimationFrame(rafId);
enterDebugRoom();
const base=structuredClone(player),room=dungeon;
function setup(seed,weapon,ally){
 let s=seed;
 Math.random=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 Object.assign(player,structuredClone(base));
 player.equipment.rightHand=weapon;player.equipment.leftHand=null;
 allies.length=0;
 refreshPlayerStats(true);
 changeArea(room,room.entrance,{enemies:[],drops:[],circles:[]});
 if(ally)createAlly('slime',player.x,player.y+20,false,{source:'card'});
 const en=createEnemy('slime',player.x+60,player.y,{floor:1,level:3});
 enemies.push(en);
 player.targetId=en.id;
 return en;
}
const out={};
for(const weapon of ['dagger','sword','bow','staff'])for(const ally of [false,true]){
 let dead=0,timeout=0,wins=0,ticks=0,loss=0,xp=0;
 for(let seed=1;seed<=32;seed++){
  const en=setup(seed,weapon,ally);
  if(player.weaponType!==weapon)throw Error(weapon);
  for(let i=0;i<600&&enemies.includes(en)&&!player.dead;i++){update(1/30);ticks++}
  if(!enemies.includes(en))wins++;else if(player.dead)dead++;else timeout++;
  loss+=player.maxHp-player.hp;xp+=player.runExp;
 }
 out[weapon+ally]=[wins,ticks/960,loss/32,xp/32,dead,timeout];
}
setup(1,'dagger',true);
const a=allies[0];
Object.assign(a,{bindTimer:3,quickTimer:2,potionPoisonTimer:2});
enemies[0].aggro=999;enemies[0].bindTimer=3;
for(let i=0;i<60;i++)update(1/30);
out.stunned=[a.quickTimer,a.potionPoisonTimer,a.bindTimer];
out.drain=[];
for(const fps of [20,30,60,90,120,144]){
 let late=0,early=0;
 for(let hp=10;hp<=200;hp+=10){
  const al={hp,maxHp:hp,summonSource:"card"};
  for(let i=1;i<=300*fps;i++){if(drainCardSummonHp(al,1/fps)&&i<300*fps)early++}
  if(al.hp>0)late++;
 }
 out.drain.push([fps,early,late]);
}
setup(42,"sword",false);enemies.length=0;spawnTrainingDummy();
let clock=0;performance.now=()=>clock;
recordTrainingDamage(100);
for(let i=0;i<60;i++){clock+=1000/30;update(1/30)}
updateTrainingReadout(true);
out.training=[trainingReadouts.all.textContent];
menuOverlay.classList.add("active");
for(let i=0;i<180;i++){clock+=1000/30;update(1/30)}
updateTrainingReadout(true);
out.training.push(trainingReadouts.all.textContent,trainingReadouts.five.textContent);
return out;
