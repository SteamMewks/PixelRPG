cancelAnimationFrame(rafId);
Math.random=circlePlacementRng('battle'+seed);
challengeRunActive=true;activeRitualSeed='run'+seed;
player.equipment.rightHand='dagger';player.equipment.leftHand=null;
refreshPlayerStats(true);enterFloor(1);
const stairs=dungeon.stairs;
const track=()=>findPath(player.x,player.y,(stairs.x+.5)*TILE,(stairs.y+.5)*TILE);
const path=track();
if(!path.length)throw Error('no stairs');
const hash=JSON.stringify(path).split('').reduce((v,k)=>(Math.imul(v,31)+k.charCodeAt(0))|0,0);
const samples=[];
for(let i=0;i<9;i++){
 const start=performance.now();track();samples.push(performance.now()-start);
}
return [dungeon.method,path.length,hash,samples.sort((a,b)=>a-b)[4]];
