cancelAnimationFrame(rafId);
Math.random=circlePlacementRng('battle'+seed);
challengeRunActive=true;activeRitualSeed='run'+seed;
player.equipment.rightHand=weapon;player.equipment.leftHand=null;
refreshPlayerStats(true);enterFloor(1);
const cx=x=>(x+.5)*TILE;
let errors=0,n=0;
for(let r=0;r<MAP_ROWS&&n<20;r++)for(let c=0;c<MAP_COLS&&n<20;c++){
 if(isWalkableTile(c,r))continue;
 let best=Infinity;
 for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
 if(isWalkableTile(c+i,r+j)&&canOccupy(cx(c+i),cx(r+j),player.footRadius))best=Math.min(best,i*i+j*j);
 if(!Number.isFinite(best))continue;
 const end=findPath(player.x,player.y,cx(c),cx(r)).at(-1);
 if(end){n++;if(Math.round(((end.x-cx(c))**2+(end.y-cx(r))**2)/TILE**2)>best)errors++}
}
let far=0,pot=0,cast=0,i=0;
const near=u=>Math.hypot(player.x-u.x,player.y-u.y);
const circle=magicCircles.slice().sort((a,b)=>near(a)-near(b))[0];
const distance=near(circle);
for(;i<2700&&!player.dead&&circle.state!=='done';i++){
 if(i%6===0){
  const en=enemies.filter(e=>e.hp>0).sort((a,b)=>near(a)-near(b))[0];
  const hp=player.deck.find(c=>c.kind==='hp_pot'),spell=player.deck.find(c=>c.kind==='magic');
  if(hp&&player.hp<player.maxHp*.4&&player.potionCd<=0&&consumePotion(hp))pot++;
  if(en){
   player.targetId=en.id;
   if(spell&&!magicPursuit&&queueMagicCastWithPursuit(spell,en.x,en.y,0,en.id))cast++;
  }else if(!player.movePath.length&&!activeSeals.size)player.movePath=findPath(player.x,player.y,circle.x,circle.y);
 }
 update(1/30);
 for(const en of enemies)if(near(en)>700)far++;
}
return [dungeon.method,n,errors,Math.round(distance),player.dead?'dead':circle.state,i,player.runExp,pot,cast,far];
