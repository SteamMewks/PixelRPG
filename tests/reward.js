cancelAnimationFrame(rafId);
let total=0;
for(const d of CHALLENGE_DIFFICULTIES)for(let seed=1;seed<=8;seed++)for(let idx=0;idx<3;idx++){
 activeRitualSeed='reward'+seed;
 challengeDifficulty=d;challengeEntryLevel=d.minLevel;
 challengeRunActive=challengeBossDefeated=true;
 player.deck=Array.from({length:12},()=>makeMagicCard('fire',1));
 enterFloor(11);
 const gem=ensureChallengeRewardChoices()[2].gemId,before=player.gems[gem];
 if(!claimChallengeReward(idx)||claimChallengeReward((idx+1)%3))throw Error('duplicate or missing reward');
 const uid=challengeRewardCardUid;
 beginSettlement(false);settlementConfirm.click();
 if(player.deck.length!==(idx===2?9:10))throw Error('capacity');
 if(idx===2?player.gems[gem]!==before+d.gems:player.deck.filter(c=>c.uid===uid).length!==1)throw Error('missing');
 total++;
}
return total;
