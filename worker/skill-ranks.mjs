// Pilot thresholds. Re-evaluate with classroom play before granting any rewards.
const tiers=['브론즈','실버','골드','플래티넘','다이아몬드','마스터','레전드'];
const points=[0,200,400,600,750,900,1000];
const rules=new Map([
  ['high_classroom_war_3d',[0,1000,2500,5000,8000,12000,20000]],
  ['math_pi_memory',[0,5,10,20,30,50,100]]
]);

export function skillFor(gameId,best){
  const marks=rules.get(gameId);
  if(!marks)return null;
  if(!Number.isSafeInteger(best)||best<0)return {tier:'배치 전',points:null};
  const i=marks.findLastIndex(mark=>best>=mark);
  const next=marks[i+1];
  const score=next===undefined?1000:points[i]+Math.floor(
    (best-marks[i])*(points[i+1]-points[i])/(next-marks[i]));
  return {tier:tiers[i],points:score,next:next===undefined?null:{tier:tiers[i+1],target:next}};
}

// Machin formula, same precision guard as the game. Compute once per isolate.
let prefix;
export function piDetails(raw){
  const digits=raw?.digits;
  if(typeof digits!=='string'||digits.length<1||digits.length>1000)return null;
  if(!prefix){
    function atan(x){
      let term=10n**1012n/x,sum=term;
      for(let k=3n;term;k+=2n){
        term=-term/(x*x);
        sum+=term/k;
      }
      return sum;
    }
    prefix=String(16n*atan(5n)-4n*atan(239n)).slice(1,1001);
  }
  return prefix.startsWith(digits)?{count:digits.length}:null;
}

const volleyball='high_seed_volleyball', spelling='swipe_spelling';
const football='high_seed_fc_manager', bridge='high_bridge_builder';
rules.set(volleyball,[0,100,200,300,400,450,500]);
rules.set(spelling,[0,10,14,16,18,19,20]);
rules.set(football,[0,100,200,300,400,600,700]);
rules.set(bridge,[0,10,25,45,65,90,120]);

// Accept only game outcomes. Never trust a submitted skill score or tier.
function volley(d){
  const level=['easy','normal','hard','boss'].indexOf(d.difficulty);
  if(level<0 || d.mode!=='cpu'||![7,11].includes(d.target)||
     ![d.player,d.cpu].every(n=>Number.isInteger(n)&&n>=0&&n<=9999)||
     Math.max(d.player,d.cpu)<d.target||Math.abs(d.player-d.cpu)<2||
     (Math.max(d.player,d.cpu)>d.target&&Math.abs(d.player-d.cpu)!==2))return null;
  const won=d.player>d.cpu;
  const score=won?[100,200,300,400][level]+Math.floor((level===3?100:99)*(d.player-d.cpu)/d.target)
    :Math.floor(99*d.player/d.cpu);
  return {score};
}

function league(d){
  if(![1,2].includes(d.division)||!Array.isArray(d.table)||d.table.length!==4||
    !Number.isInteger(d.rank)||d.rank<1||d.rank>4)return null;
  let balance=0,goals=0,draws=0,previous;
  for(const row of d.table){
    const {w,l,draw,gf,ga}=row||{};
    if(![w,l,draw,gf,ga].every(n=>Number.isInteger(n)&&n>=0&&n<=999)||
       w+l+draw!==12||gf<w||ga<l)return null;
    balance+=w-l;goals+=gf-ga;draws+=draw;
    const pts=3*w+draw,gd=gf-ga;
    if(previous&&(pts>previous.pts || (pts===previous.pts&&
      (gd>previous.gd||(gd===previous.gd&&gf>previous.gf)))))return null;
    previous={pts,gd,gf};
  }
  if(balance||goals||draws%2)return null;
  const team=d.table[d.rank-1];
  const bonus=Math.min(99,Math.max(0,team.gf-team.ga));
  return {score:(2-d.division)*400+(4-d.rank)*100+bonus};
}

const validators=new Map([
  [volleyball,volley],[football,league],
  [spelling,d=>d.mode==='standard'&&d.total===20&&Number.isInteger(d.correct)&&
    d.correct>=0&&d.correct<=20?{score:d.correct}:null],
  [bridge,d=>Number.isInteger(d.stage)&&d.stage>=1&&d.stage<=40&&
    Number.isInteger(d.stars)&&d.stars>=1&&d.stars<=3?{stage:d.stage,score:d.stars}:null]
]);

export function pilotDefinition(id,metric,mode){
  if(metric!=='performance'||mode!=='pilot_v1'||!validators.has(id))return null;
  return {personal:true,pilot:true,stages:id===bridge,strategy:'best',
    normalizeDetails:validators.get(id),computeValue:d=>d.score};
}

const games=[
  ['high_classroom_war_3d','교실전쟁 3D','액션','점'],
  ['math_pi_memory','원주율 외우기','기억','자리'],
  [spelling,'마춤뻡 뀌주','국어','문제'],
  [bridge,'다리야 버텨줘!','설계','별'],
  [volleyball,'씨앗 배구','스포츠','점'],
  [football,'풋살 히스토리그','스포츠','점']
];

export function overallSkills(rows){
  const leaders=new Map();
  const records=games.map(([id,title,area,unit])=>{
    const best=rows.find(row=>row.game_id===id)?.best??null;
    const skill=skillFor(id,best);
    const item={id,title,area,unit,best,...skill};
    if(skill.points!==null && skill.points>(leaders.get(area)?.points??-1))leaders.set(area,item);
    return item;
  });
  const selected=[...leaders.values()].sort((a,b)=>b.points-a.points).slice(0,5);
  for(const item of selected)item.counted=true;
  const score=selected.length===5?Math.floor(selected.reduce((n,r)=>n+r.points,0)/5):null;
  const tier=score===null?'배치 전':tiers[points.findLastIndex(p=>score>=p)];
  return {score,tier,areas:selected.length,records};
}
