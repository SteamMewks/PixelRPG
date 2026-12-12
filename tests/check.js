cancelAnimationFrame(rafId);
const rates=[20,30,60,90,120,144], result={poison:[],immune:0,mpLate:0,early:0,regen:0};
for(const f of rates){
 player.potionCd=5;
 for(let i=0;i<5*f;i++)update(1/f);
 const card={kind:'hp_pot',uid:'test'};
 player.deck.push(card);
 player.hp=1;
 dungeon={};activeSeals.set('test',{});
 if(!consumePotion(card))throw Error('potion failed');
 if(player.potionPoisonTimer>0)result.poison.push(f);
 activeSeals.clear();dungeon=null;clearPotionPoisonOutsideCombat();
}
for(let seed=1;seed<=256;seed++){
 let s=seed;
 const rand=()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
 const en={hp:10,mp:0,maxMp:5,enemySpells:[{}]},u={hp:10,bindTimer:3};
 player.stats.VIT=1+Math.floor(rand()*30);
 player.hp=1;player.maxHp=500;player.mp=0;player.maxMp=4+Math.floor(rand()*300);
 player.naturalHpRegenElapsed=player.naturalMpRegenElapsed=0;
 for(let sec=1;sec<=60;sec++){
  let remaining=1;
  while(remaining>0){
   const dt=Math.min(remaining,.005+.045*rand());remaining-=dt;
   if(sec<=6){
    tickAilments(u,dt);updateEnemyMagic(en,dt,null);
    if(remaining>1e-6&&(en.mp>Math.floor((sec-1)/3)||(!u.bindTimer&&!u.stunRecovery)))result.early++;
   }
   tickNaturalHpRegen(dt);tickNaturalMpRegen(dt);
  }
  if((sec===3||sec===6)&&en.mp!==sec/3)result.mpLate++;
 }
 if(!applyAilment(u,'dark'))result.immune++;
 if(player.hp!==1+6*(player.stats.VIT+2)||player.mp!==Math.floor(player.maxMp/4))result.regen++;
}
const crossing={hp:10,bindTimer:.01};tickAilments(crossing,.04);result.crossing=crossing.stunRecovery;
result.speed=[];
for(const f of rates){
 player.quickTimer=20;player.slowAtkTimer=3.6;
 const en={hp:1,bossQuickTimer:3.7};
 for(let i=1;i<=20*f;i++){
  update(1/f);updateEnemyMagic(en,1/f,null);
  if(i===Math.round(3.6*f)&&f%10===0&&player.slowAtkTimer>0)result.speed.push('slow'+f);
  if(i===Math.round(3.7*f)&&f%10===0&&en.bossQuickTimer>0)result.speed.push('boss'+f);
 }
 if(player.quickTimer>0)result.speed.push('quick'+f);
}
result.economy=0;
for(let l=1;l<=120;l++){
 const xp=nextExpForLevel(l);
 if(!(xp>0)||l>1&&xp<nextExpForLevel(l-1))result.economy++;
 for(let i=0;i<=100;i++){
  const q={entryLevel:l,restoredExp:xp,runExp:Math.floor(xp*i/10)};
  const win=settlementRewardGold(q),loss=settlementRewardGold({...q,died:true});
  if(!(win>=loss&&loss>=0))result.economy++;
 }
}
return result;
