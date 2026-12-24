import {overallSkills} from './skill-ranks.mjs';

const themes=['새싹의 시작','여름 대모험','가을 챔피언','겨울 왕국'];
export function seasonAt(time){
  const local=new Date(time+9*3600000);
  const month=local.getUTCMonth();
  const year=local.getUTCFullYear()-(month<2?1:0);
  const index=Math.floor(((month+10)%12)/3);
  return {id:year+'-'+(index+1),title:themes[index],start:Date.UTC(year,2+index*3,1)-9*3600000,end:Date.UTC(year,5+index*3,1)-9*3600000};
}

// Keep completed seasons on their original payout schedule.
export const entryRewards = season => season.id >= '2026-4';
// Points are cumulative per game, never per attempt. Silver includes bronze.
// Extra games award season currency only. Do not mix these results into skill rank.
export const timedBase=36001;
const challenges=[
  ['high_gugudan_stairs','구구단 천국의 계단',10,35],
  ['tod_heaven_stairs','천국의 계단 콩콩!',10,30],
  ['trash_runner','달려라! 분리수거 트럭',8,20],
  ['high_rhythm_dash','리듬 대시',50,200],
  ['music_neon_rift','네온 리프트',50,200],
  ['high_seed_baseball','씨앗 베이스볼',2,5],
  ['snake_math','혼합 계산 스네이크',3,8],
  ['world_flag_master','세계 국기 마스터',5,12,true],
  ['korean_vocab','초등 어휘력 퀴즈',7,16,true],
  ['hanja_test','한자 급수 테스트',10,30],
  ['kor_hand_twist_typing','손 꼬임 타자왕',15,40],
  ['kor_typing_tadak','타닥타닥 한글 타자연습',60,180],
  ['infinite_gugudan','무한루',180,280],
  ['patience_tower','인내의 탑',10,30],
  ['western_quickdraw','정오의 결투',4,10]
];
export const expansionIds=new Set(challenges.map(([id])=>id));

function challengeRewards(rows){
  const scores=new Map(rows.map(row=>[row.game_id,row.best]));
  return challenges.map(([id,title,mid,high,timed])=>{
    const raw=scores.get(id);
    // The tie-break time must never earn points for zero correct answers.
    const best=Number.isSafeInteger(raw)&&raw>0?(timed?Math.floor(raw/timedBase):raw):0;
    const sp=best>=high?50:best>=mid?35:best>0?20:0;
    return {id,title,best,mid,high,sp};
  });
}

export function seasonProfile(season,rows){
  const current=rows.filter(r=>r.season===season.id);
  const profile=overallSkills(current);
  let earned=0;
  for(const r of profile.records){
    r.sp=entryRewards(season)&&r.best>0&&r.points!==null?20:0;
    if(r.points>=200){
      r.sp=20+30+50;
      for(const [threshold,bonus] of [[400,80],[600,120],[750,180],[900,250],[1000,350]]){
        if(r.points>=threshold)r.sp+=bonus;
      }
    }
    earned+=r.sp;
  }
  const challenges=entryRewards(season)?challengeRewards(current):[];
  const challengeSP=challenges.reduce((sum,row)=>sum+row.sp,0);
  return {...season,...profile,challenges,challengeSP,earned:earned+challengeSP};
}
