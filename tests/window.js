cancelAnimationFrame(rafId);
activeRitualSeed='window';
lab('mode').value=0;lab('level').value=15;devFloorBuild.value='melee';
if(!devFloorJump(10))throw Error('jump');
const boss=enemies[0],late=[],early=[],ratio=[];
function damage(){
 Math.random=()=>.5;
 return damageAfterDefense(200,boss,'def',player);
}
const normal=damage();
for(const fps of [20,30,60,90,120,144])for(const duration of [2.5,5]){
 boss.counterWindow=boss.counterDuration=duration;
 for(let i=1;i<=fps*duration;i++){
  if(damage()!==5*normal)early.push([fps,duration,i]);
  update(1/fps);
 }
 if(boss.counterWindow>0)late.push([fps,duration]);
 ratio.push(damage()/normal);
}
return {late,early,ratio};
