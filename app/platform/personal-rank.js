(() => {
  'use strict';
  const gameId=document.currentScript.dataset.rankGame;
  const key={gameId,metric:'performance',mode:'pilot_v1'};
  const api='/api/account/game-records/';
  function student(){
    try{
      const a=window.parent.KidscadeAccount?.account;
      return a?.role==='student'?a.loginId:null;
    }catch{return null;}
  }
  const loginId=student();
  if(!loginId)return;
  let seasonOwner=null,latest=0,best=null;
  const stages=new Map();
  let seasonEnd=0,quizBest=-1;
  function message(record){
    const {tier,points,next}=record.skill;
    const unit=gameId==='high_bridge_builder'?'별 ':gameId==='swipe_spelling'?'정답 ':gameId==='math_pi_memory'?'자리 ': '기록 ';
    return '내 랭크 · '+tier+' '+points+'/1,000 · '+unit+record.best+
      (next?' · '+next.tier+' 목표 '+next.target:' · 최고 등급');
  }
  function show(node,text){
    if(!node)return;
    const line=document.createElement('div');
    line.setAttribute('role','status');
    line.style.cssText='font-size:14px;line-height:1.45;margin:5px 0;font-weight:700;overflow-wrap:anywhere';
    line.textContent=text;
    node.appendChild(line);
    return line;
  }
const RANKS=[
  ['브론즈',0,'#d9a17b','#734a32'],['실버',200,'#c3d5e5','#596d83'],
  ['골드',400,'#f5d17b','#94702d'],['플래티넘',600,'#a2e2cd','#307e75'],
  ['다이아몬드',750,'#9ad8ff','#3975ae'],['마스터',900,'#d2b2ff','#7851a9'],
  ['레전드',1000,'#ffe4a8','#b26938']
];
function emblem(tier){
  if(!document.createElementNS)return null;
  const rank=RANKS.find(row=>row[0]===tier);
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','kr-rank-shield');svg.setAttribute('viewBox','0 0 100 110');svg.setAttribute('aria-hidden','true');
  const color=rank?.[2]||'#b7c2d4',dark=rank?.[3]||'#49566c';
  const index=rank?RANKS.indexOf(rank):-1;
  function shape(d,fill,stroke,width){
    const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill',fill);
    path.setAttribute('stroke',stroke);path.setAttribute('stroke-width',width);svg.appendChild(path);
  }
  shape('M50 5 91 25 86 75 50 104 14 75 9 25Z',dark,color,2);
  shape('M50 15 81 31 77 70 50 92 23 70 19 31Z','#20293b',color,1.5);
  if(index>=0){
    shape('M50 25 69 51 50 79 31 51Z',color,color,1);
    if(index>=2)shape('M24 57 7 39 13 72 35 85 M76 57 93 39 87 72 65 85',dark,color,2);
    if(index>=4)shape('M30 24 23 8 43 17 50 4 57 17 77 8 70 24Z',color,dark,1);
    if(index>=5)shape('M50 36 60 51 50 66 40 51Z',dark,color,1);
  }else shape('M32 52 68 52 M50 34 50 70','none',color,3);
  return svg;
}
  function paint(node,line,record,compare=false){
    line.textContent=message(record);
    if(!node.closest?.('.kc-result')||!record.skill)return;
    line.className='kr-rank-card';
    line.textContent='';
    const add=(tag,cls,text)=>{
      const el=document.createElement(tag);el.className=cls;el.textContent=text;line.appendChild(el);return el;
    };
    const {tier,points,next}=record.skill;
    const prev=record.previousSkill;
    const improved=compare&&Number.isFinite(record.best)&&
      (record.previousBest===null||Number.isFinite(record.previousBest)&&record.best>record.previousBest);
    add('small','kr-rank-label',improved?(record.previousBest===null?'첫 개인 랭크 등록':'개인 최고 기록 갱신'):'현재 게임 실력 랭크');
    const promoted=improved&&prev?.tier&&prev.tier!==tier&&record.previousBest!==null;
    const medals=add('div','kr-rank-emblems','');
    medals.setAttribute('aria-hidden','true');
    if(promoted){
      const old=emblem(prev.tier);
      if(old){old.setAttribute('class','kr-rank-shield kr-rank-old');medals.appendChild(old);}
      const arrow=document.createElement('span');arrow.textContent='→';arrow.className='kr-rank-arrow';medals.appendChild(arrow);
    }
    const current=emblem(tier);
    if(current){current.setAttribute('class','kr-rank-shield'+(promoted?' kr-rank-new':''));medals.appendChild(current);}
    add('strong','kr-rank-tier',promoted?prev.tier+' → '+tier:tier);
    if(promoted)line.className+=' kr-promoted';
    add('span','kr-rank-points',Number.isFinite(points)?points.toLocaleString('ko-KR')+' / 1,000 실력 점수':'배치 전');
    if(Number.isFinite(points)){
      const meter=add('div','kr-rank-meter','');
      meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','실력 점수');
      meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax','1000');meter.setAttribute('aria-valuenow',String(points));
      const fill=document.createElement('i');fill.style.width=Math.max(0,Math.min(100,points/10))+'%';meter.appendChild(fill);
    }
    const unit=gameId==='high_bridge_builder'?'별 ':gameId==='swipe_spelling'?'정답 ':gameId==='math_pi_memory'?'자리 ': '기록 ';
    add('span','kr-rank-detail','개인 최고 '+unit+record.best+(next?' · 다음 '+next.tier+' 목표 '+next.target:' · 최고 등급'));
    if(Number.isFinite(record.seasonSP)&&Date.now()<record.seasonEnd){
      if(compare&&Number.isSafeInteger(record.earnedSP)&&record.earnedSP>0){
        add('strong','kr-earned-sp','이번 도전 +'+record.earnedSP.toLocaleString('ko-KR')+' SP');
        line.className+=' kr-rewarded';
      }
      add('span','kr-rank-sp','이번 시즌 이 게임 누적 '+record.seasonSP.toLocaleString('ko-KR')+' SP');
      // Rank comes from the same server transaction and is only returned for
      // participating, visible students. Never repeat cached public rank.
      if(compare&&Number.isSafeInteger(record.seasonRank)&&record.seasonRank>0){
        const previous=record.previousSeasonRank;
        const improved=Number.isSafeInteger(previous)&&previous>record.seasonRank;
        const rankLine=add('span','kr-season-rank',improved?'시즌 전체 순위 '+previous+'위 → '+record.seasonRank+'위':'시즌 전체 순위 '+record.seasonRank+'위');
        if(improved)rankLine.className+=' kr-rank-up';
      }
    }
  }
  async function submit(node,details){
    const id=++latest;
    if(student()!==loginId||!node)return;
    if(!details){show(node,'이번 모드는 랭크에 반영되지 않아요.');return;}
    if(best && Date.now()<seasonEnd && ((details.stage && stages.get(details.stage)>=details.stars) ||
       (gameId==='swipe_spelling'&&quizBest>=details.correct))){
      const cached=show(node,'');paint(node,cached,best);return;
    }
    const line=show(node,'내 랭크 확인 중…');
    try{
      const response=await fetch(api+'submit',{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({...key,loginId,details})});
      const record=await response.json();
      if(!response.ok||!record.ok||!record.skill)throw Error();
      if(student()!==loginId||id!==latest){line.remove();return;}
      if(record.seasonEnd!==seasonEnd){
        stages.clear();quizBest=-1;seasonEnd=record.seasonEnd;
      }
      if(gameId==='swipe_spelling')quizBest=Math.max(quizBest,details.correct);
      if(details.stage)stages.set(details.stage,Math.max(stages.get(details.stage)||0,details.stars));
      best=record;
      paint(node,line,record,true);
    }catch{
      if(student()!==loginId||id!==latest){line.remove();return;}
      line.textContent='계정 기록을 확인하지 못했어요.';
    }
  }
  if(gameId==='high_seed_fc_manager'){
    // Only credit complete league seasons owned by this account, including resumed saves.
    fetch(api+'ranking?'+new URLSearchParams(key),{cache:'no-store',headers:{'x-kidscade-login':loginId}})
      .then(r=>r.ok?r.json():null).then(data=>{
        if(student()!==loginId||!data?.owner)return;
        seasonOwner=data.owner;
        if(data.best!==null)show(document.getElementById('startScreen')?.querySelector('h1'),message(data));
      }).catch(()=>{});
  }
  function paintReceipt(node,record){
    if(student()!==loginId||!node||node.isConnected===false||!record?.skill||!record.ok)return false;
    const line=show(node,'');paint(node,line,record,true);return true;
  }
  window.KidscadeRank=Object.freeze({submit,paintReceipt,get seasonOwner(){return loginId===student()?seasonOwner:null;}});
})();
