cancelAnimationFrame(rafId);
let checks=0;
for(const d of CHALLENGE_DIFFICULTIES){
 lab('mode').value=d.tier;lab('level').value=d.minLevel;
 devFloorBuild.value='magic';activeRitualSeed='heal'+d.tier;
 if(!devFloorJump(10))throw Error('jump');
 const boss=enemies[0];
 if(boss.lv!==d.minLevel+19||boss.enemyPotions.length||boss.enemySummonCards.length)throw Error('mirror');
 for(const spellKey of ['heal','holycircle']){
  boss.mirrorHeals=0;
  for(const fraction of [.5,.45,.4,.35,.3]){
   const hp=boss.hp=boss.maxHp*fraction;
   const expected=d.tier===3&&fraction<.5&&fraction>.3;
   resolveEnemySpell(boss,{spellKey,magicLevel:1},boss);
   if(spellKey==='holycircle'&&typeof supportBook!=='undefined'){
    if(boss.hp!==hp||!boss.boons?.holycircle||boss.mirrorHeals)throw Error('holy buff');
    checks++;continue;
   }
   if((boss.hp>hp)!==expected)throw Error([d.id,spellKey,fraction]);
   checks++;
  }
 }
}
return checks;
