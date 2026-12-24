// Read-only presentation of the authoritative skill summary. Keep scoring and SP on the Worker.
const RANKS=[
  ['브론즈',0,'#d9a17b','#734a32'],['실버',200,'#c3d5e5','#596d83'],
  ['골드',400,'#f5d17b','#94702d'],['플래티넘',600,'#a2e2cd','#307e75'],
  ['다이아몬드',750,'#9ad8ff','#3975ae'],['마스터',900,'#d2b2ff','#7851a9'],
  ['레전드',1000,'#ffe4a8','#b26938']
];
const AREAS=['액션','기억','국어','설계','스포츠'];
const MAX_SCORE=1000;
const number=n=>typeof n==='number'&&Number.isFinite(n);
const format=n=>number(n)?n.toLocaleString('ko-KR'):'—';
const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
function rankView(view){
  const score=number(view.score)?clamp(view.score,0,MAX_SCORE):null;
  const index=RANKS.findIndex(r=>r[0]===view.tier);
  const rank=score===null||index<0?null:RANKS[index];
  const next=rank?RANKS[index+1]:null;
  const areas=AREAS.map(name=>{
    const records=(view.records||[]).filter(r=>r.area===name);
    const selected=records.find(r=>r.counted===true&&number(r.points));
    return {name,points:selected?clamp(selected.points,0,MAX_SCORE):null,records};
  });
  const count=number(view.areas)?clamp(view.areas,0,5):areas.filter(a=>a.points!==null).length;
  return {score,rank,next,count,areas,
    progress:score===null?count/5*100:next&&rank?clamp((score-rank[1])/(next[1]-rank[1])*100,0,100):100,
    remaining:next&&score!==null?Math.max(0,next[1]-score):null};
}
const css=`
[data-skill-panel]{--ink:#eef2fa;--muted:#b9c6da;--line:#43506a;--panel:#263145;box-sizing:border-box;width:min(94vw,900px);max-height:85vh;max-height:min(90dvh,900px);overflow:auto;margin:auto;padding:0;border:1px solid var(--line);border-radius:14px;background:#1c2435;color:var(--ink);font:500 14px/1.55 system-ui,-apple-system,"Noto Sans KR",sans-serif;overscroll-behavior:contain}
[data-skill-panel]::backdrop{background:#111827aa}
[data-skill-panel] *{box-sizing:border-box}
[data-skill-panel] .sk-head{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:14px 22px;border-bottom:1px solid var(--line);background:#1c2435}
[data-skill-panel] .sk-head h2{margin:0;font-size:20px;line-height:1.3}
[data-skill-panel] button:where(:not(.kc-season-shop button)){font:inherit;cursor:pointer;min-height:44px;padding:8px 12px;border:1px solid var(--line);border-radius:7px;color:var(--ink);background:#303c53;font-weight:750;touch-action:manipulation}
[data-skill-panel] button:focus-visible{outline:2px solid #c9b9ff;outline-offset:2px}
[data-skill-panel] button:disabled{opacity:.6;cursor:default}
[data-skill-panel] .sk-close{font-size:24px!important;padding:0!important;width:44px;flex:0 0 44px}
[data-skill-panel] .sk-content{padding:18px 22px 24px}
[data-skill-panel] .sk-status{margin:0 0 12px;color:var(--muted);font-size:13px;overflow-wrap:anywhere}
[data-skill-panel] .sk-tabs{display:flex;gap:4px;flex-wrap:wrap;border-bottom:1px solid var(--line);margin-bottom:14px}
[data-skill-panel] .sk-tabs button{flex:1 1 95px;border:0;border-bottom:3px solid transparent;background:transparent;border-radius:4px 4px 0 0;font-size:13px}
[data-skill-panel] .sk-tabs button[aria-pressed=true]{background:#303c53;border-bottom-color:#b1a0ff;color:white}
[data-skill-panel] .sk-hero{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,1fr);gap:12px}
[data-skill-panel] .sk-rank,[data-skill-panel] .sk-season,[data-skill-panel] .sk-area,[data-skill-panel] .sk-record,[data-skill-panel] .sk-hall{background:var(--panel);border:1px solid var(--line);border-radius:9px;padding:14px;min-width:0;overflow-wrap:anywhere}
[data-skill-panel] .sk-rank-line{display:flex;align-items:center;gap:16px}
[data-skill-panel] .sk-emblem{width:96px;height:104px;flex:0 0 96px;display:block}
[data-skill-panel] .sk-rank-label{display:block;font-size:13px;color:var(--muted)}
[data-skill-panel] .sk-rank-name{font-size:clamp(23px,4vw,34px);line-height:1.2;display:block;letter-spacing:-.045em}
[data-skill-panel] .sk-big-score{font-size:19px;font-variant-numeric:tabular-nums;display:block;margin-top:5px}
[data-skill-panel] .sk-meter{height:8px;border-radius:4px;background:#44516a;overflow:hidden;margin-top:9px}
[data-skill-panel] .sk-meter i{display:block;height:100%;border-radius:4px;background:#b5a3fa}
[data-skill-panel] .sk-muted{font-size:12px;color:var(--muted);margin:6px 0 0}
[data-skill-panel] .sk-season h3,[data-skill-panel] .sk-heading{font-size:15px;margin:0 0 8px}
[data-skill-panel] .sk-heading{margin:18px 0 9px}
[data-skill-panel] .sk-season strong{display:block;font-size:20px}
[data-skill-panel] .sk-portrait{min-height:0;margin-top:8px}
[data-skill-panel] .sk-areas{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:8px}
[data-skill-panel] .sk-area{padding:10px}
[data-skill-panel] .sk-area strong{display:block;font-size:17px;margin-top:5px;font-variant-numeric:tabular-nums}
[data-skill-panel] .sk-area .sk-muted{margin:0}
[data-skill-panel] .sk-records{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
[data-skill-panel] .sk-record{padding:12px}
[data-skill-panel] .sk-record-head{display:flex;gap:6px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap}
[data-skill-panel] .sk-record-head strong{font-size:14px}
[data-skill-panel] .sk-counted{color:#b5e6ca;font-size:11px;font-weight:700}
[data-skill-panel] .sk-record-score{display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-top:8px;font-size:13px}
[data-skill-panel] .sk-hall{margin-top:12px}
[data-skill-panel] .sk-hall-row{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);overflow-wrap:anywhere}
[data-skill-panel] .sk-hall-row:last-child{border:0}
[data-skill-panel] details.sk-help{margin-top:14px;color:var(--muted);font-size:12px}
[data-skill-panel] details.sk-help summary{cursor:pointer;min-height:44px;display:flex;align-items:center}
[data-skill-panel] .sk-primary:not(.kc-season-shop button){background:#6251bd;border-color:#8778dc;color:white}
@media(max-width:640px){
 [data-skill-panel]{width:calc(100vw - 16px);max-height:calc(100vh - 20px);max-height:calc(100dvh - 20px)}
 [data-skill-panel] .sk-head{padding:10px 14px}
 [data-skill-panel] .sk-content{padding:12px 14px 18px}
 [data-skill-panel] .sk-hero{grid-template-columns:minmax(0,1fr)}
 [data-skill-panel] .sk-areas{grid-template-columns:repeat(2,minmax(0,1fr))}
 [data-skill-panel] .sk-records{grid-template-columns:minmax(0,1fr)}
 [data-skill-panel] .sk-emblem{width:76px;height:84px;flex-basis:76px}
 [data-skill-panel] .sk-tabs button{flex-basis:45%}
}
`;
function node(tag,cls,text){
  const el=document.createElement(tag);if(cls)el.className=cls;
  if(text!==undefined)el.textContent=text;return el;
}
function button(label,click,cls){
  const el=node('button',cls,label);el.type='button';el.onclick=click;return el;
}
function meter(value,label){
  const el=node('div','sk-meter');el.setAttribute('role','progressbar');el.setAttribute('aria-label',label);
  el.setAttribute('aria-valuemin','0');el.setAttribute('aria-valuemax','100');
  const percent=clamp(number(value)?value:0,0,100);
  el.setAttribute('aria-valuenow',String(Math.round(percent)));
  const fill=node('i');fill.style.width=percent+'%';el.append(fill);return el;
}
function emblem(rank){
  const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg');
  svg.setAttribute('class','sk-emblem');svg.setAttribute('viewBox','0 0 100 110');svg.setAttribute('aria-hidden','true');
  const color=rank?.[2]||'#b7c2d4',dark=rank?.[3]||'#49566c';
  const index=rank?RANKS.indexOf(rank):-1;
  function shape(d,fill,stroke,width){
    const path=document.createElementNS(ns,'path');path.setAttribute('d',d);path.setAttribute('fill',fill);
    path.setAttribute('stroke',stroke);path.setAttribute('stroke-width',width);svg.append(path);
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
function dateKst(ms){
  return number(ms)?new Date(ms).toLocaleDateString('ko-KR',{timeZone:'Asia/Seoul',year:'numeric',month:'numeric',day:'numeric'}):'';
}
function rankPanel(view,index,data){
  const model=rankView(view),hero=node('div','sk-hero'),rank=node('section','sk-rank'),season=node('section','sk-season');
  const line=node('div','sk-rank-line'),copy=node('div'),name=node('strong','sk-rank-name',view.tier||'배치 전');
  name.style.color=model.rank?.[2]||'#e0e7f1';
  copy.append(node('span','sk-rank-label','종합 실력 랭크'),name,node('strong','sk-big-score',model.score===null?model.count+' / 5개 분야 참여':format(model.score)+' / 1,000점'));
  line.append(emblem(model.rank),copy);rank.append(line);
  rank.append(meter(model.progress,model.score===null?'배치 진행률':'현재 등급 승급 진행률'));
  rank.append(node('p','sk-muted',model.score===null?'다섯 분야 모두 기록하면 종합 랭크가 정해져요.':model.next?'다음 '+model.next[0]+'까지 '+format(model.remaining)+'점':'최고 등급 달성'));
  season.append(node('h3',null,view.id?view.title:'역대 최고 기록'));
  if(view.id){
    season.append(node('p','sk-muted',dateKst(view.start)+' ~ '+dateKst(view.end-1)));
    season.append(node('p','sk-muted',index===0?'시즌 종료까지 '+Math.max(0,Math.ceil((view.end-Date.now())/86400000))+'일':'종료된 시즌'));
    season.append(node('span','sk-muted','시즌 누적 획득 SP'),node('strong',null,format(view.earned)+' SP'),node('p','sk-muted','사용 전 누적액 · 현재 잔액과 달라요.'));
    if(view.challenges?.length){
      const extra=node('details','sk-help');
      extra.append(node('summary',null,'추가 도전 '+format(view.challengeSP)+' SP · 게임별 목표 보기'),
        node('p',null,'순위 규칙에 맞춰 처음으로 0보다 높은 기록을 내면 20 SP! 다음 두 목표까지 누적 35·50 SP를 받아요. 종합 랭크는 바뀌지 않아요.'));
      for(const r of view.challenges)extra.append(node('p',null,
        r.title+' · '+r.sp+' SP · 기록 '+format(r.best)+' / 목표 '+format(r.mid)+' → '+format(r.high)));
      season.append(extra);
    }
    if(view.attendance)season.append(node('p','sk-muted','출석 보상 '+format(view.attendance)+' SP 포함'));
  }else season.append(node('p','sk-muted','시즌이 바뀌어도 유지되는 게임별 최고 기록이에요.'));
  if(index===0&&(data.scene||data.outfit)){
    const host=node('div','sk-portrait');season.append(host);
    import('./season-shop.js').then(mod=>{
      const active=x=>x&&(!x.expires||x.expires>Date.now())?x:null;
      const gear=active(data.outfit);
      if(host.isConnected)return mod.portrait(host,gear?.item,gear?.theme,active(data.scene));
    }).catch(()=>{if(host.isConnected)host.textContent='장식 미리보기를 불러오지 못했어요.'});
  }
  hero.append(rank,season);return {hero,model};
}
export async function openSkills(account){
  if(!account||document.querySelector('[data-skill-panel]'))return;
  const teacher=account.role==='teacher',dialog=node('dialog');
  dialog.dataset.skillPanel='1';dialog.setAttribute('aria-labelledby','kc-skill-title');
  const style=node('style',null,css),head=node('header','sk-head'),heading=node('h2',null,teacher?'우리 반 게임 순위':'나의 실력 랭크');
  heading.id='kc-skill-title';
  const close=()=>{if(dialog.open)dialog.close()};
  const closeButton=button('×',close,'sk-close');closeButton.setAttribute('aria-label','닫기');
  const content=node('div','sk-content'),status=node('p','sk-status','불러오는 중…'),body=node('section');
  status.setAttribute('role','status');head.append(heading,closeButton);content.append(status,body);
  dialog.append(style,head,content);
  document.addEventListener('kidscade:account-changed',close);
  dialog.onclose=()=>{document.removeEventListener('kidscade:account-changed',close);dialog.remove()};
  document.body.append(dialog);dialog.showModal();
  const headers={'x-kidscade-login':account.loginId,'content-type':'application/json'};
  async function load(enabled){
    status.textContent='불러오는 중…';
    try{
      const response=await fetch('/api/account/game-records/'+(teacher?'competition':'summary'),{headers,cache:'no-store',method:enabled===undefined?'GET':'POST',body:enabled===undefined?undefined:JSON.stringify({enabled})});
      const data=await response.json();
      if(!dialog.open)return;
      if(!response.ok||!data.ok)throw Error();
      body.replaceChildren();
      if(teacher){
        status.textContent='공개 경쟁 설정';
        const card=node('section','sk-rank');
        card.append(node('h3','sk-heading',data.enabled?'공개 경쟁 켜짐':'공개 경쟁 꺼짐'),node('p','sk-muted','학급 순위와 게임별 공개 시즌 경쟁에 적용돼요. 개인 기록과 업적은 유지돼요.'));
        const toggle=button(data.enabled?'학급 순위 끄기':'학급 순위 켜기',()=>{toggle.disabled=true;void load(!data.enabled)},'sk-primary');card.append(toggle);body.append(card);return;
      }
      const tabs=node('nav','sk-tabs');tabs.setAttribute('aria-label','랭크 기록');
      const labels=['이번 시즌','역대 기록','지난 시즌'];if(data.shop)labels.push('SP 상점');
      const buttons=labels.map((label,index)=>{const b=button(label,()=>render(index));tabs.append(b);return b});
      function render(index){
        dialog.style.width=index===3?'min(96vw,1160px)':'';
        const view=[data.seasons[0],data,data.seasons[1]][index];
        body.replaceChildren(tabs);
        buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
        if(index===3){
          status.textContent='SP 상점 · 배경과 장식을 함께 미리 볼 수 있어요';
          const host=node('div');body.append(host);
          import('./season-shop.js').then(mod=>{if(host.isConnected)return mod.openShop(host,headers,data)}).catch(()=>{if(host.isConnected)host.textContent='상점을 불러오지 못했어요.'});
          return;
        }
        if(!view){status.textContent='기록을 확인할 수 없어요.';return;}
        status.textContent=index===0?'이번 시즌의 나의 성장':index===1?'시즌과 관계없는 최고 기록':'지난 시즌 최종 개인 기록';
        const {hero,model}=rankPanel(view,index,data);body.append(hero,node('h3','sk-heading','분야별 실력'));
        const areas=node('div','sk-areas');
        for(const area of model.areas){
          const card=node('article','sk-area');card.append(node('p','sk-muted',area.name),node('strong',null,area.points===null?'배치 전':format(area.points)+'점'),meter(area.points===null?0:area.points/10,area.name+' 실력 점수'));
          areas.append(card);
        }
        body.append(areas,node('h3','sk-heading','게임별 실력 기록'));
        const records=node('div','sk-records');
        for(const r of view.records||[]){
          const card=node('article','sk-record'),row=node('div','sk-record-head');
          row.append(node('strong',null,r.title),node('span',r.counted?'sk-counted':'sk-muted',r.counted?r.area+' · 종합 반영':r.area));
          const score=node('div','sk-record-score');
          score.append(node('strong',null,r.points===null?'배치 전':r.tier+' · '+format(r.points)+'점'),node('span',null,r.best==null?'기록 없음':'최고 '+format(r.best)+r.unit));
          card.append(row,score,meter(number(r.points)?r.points/10:0,r.title+' 실력 점수'));
          card.append(node('p','sk-muted',r.points===null?'게임을 플레이해 기록을 남겨 보세요.':r.next?'다음 '+r.next.tier+' 목표 '+format(r.next.target)+r.unit:'최고 등급'));
          if(view.id&&number(r.sp))card.append(node('p','sk-muted','시즌 누적 '+format(r.sp)+' SP'));
          records.append(card);
        }
        body.append(records);
        if(index===2){
          const hallBox=node('section','sk-hall');hallBox.append(node('h3','sk-heading','교실전쟁 3D · 우리 반 명예의 전당'));
          const hall=button('지난 시즌 순위 보기',async()=>{
            hall.disabled=true;
            try{
              const res=await fetch('/api/account/game-records/hall',{headers,cache:'no-store'}),result=await res.json();
              if(!hall.isConnected||!dialog.open)return;
              if(!res.ok||result.season!==view.id||!Array.isArray(result.top))throw Error();
              const board=node('div');if(!result.top.length)board.textContent='공개된 지난 시즌 기록이 없어요.';
              let rank=0;result.top.forEach((r,i)=>{if(!i||r.score!==result.top[i-1].score)rank=i+1;const row=node('div','sk-hall-row');row.append(node('strong',null,rank+'위'),node('span',null,r.nickname),node('strong',null,format(r.score)+'점'));board.append(row)});
              hall.replaceWith(board);
            }catch{if(hall.isConnected){hall.textContent='다시 불러오기';hall.disabled=false}}
          });hallBox.append(hall);body.append(hallBox);
        }
        const help=node('details','sk-help');help.append(node('summary',null,'랭크와 SP 계산 방법'),node('p',null,'액션·기억·국어·설계·스포츠 다섯 분야별 최고 실력 점수의 평균을 내림해 종합 랭크를 계산해요. 스포츠는 두 게임 중 높은 실력 점수만 반영해요. 게임별 시즌 순위와 종합 랭크는 별개예요.'),node('p',null,'이번 시즌부터 종합 랭크 게임에서 0보다 큰 첫 기록은 20 SP, 실버까지는 합쳐서 100 SP예요. 최고 기록을 갱신해도 같은 구간의 보상은 한 번만 받아요.'),node('p',null,'새 출석은 한국 시간 하루 5 SP예요. 한 시즌에 5·10·20·30일째 출석하면 각각 15·25·50·100 SP를 더 받아요. 중간에 쉬어도 출석일은 유지돼요.'));body.append(help);
      }
      render(0);
    }catch{
      if(!dialog.open)return;
      body.replaceChildren(button('다시 확인',()=>void load(),'sk-primary'));status.textContent='기록을 확인하지 못했어요.';
    }
  }
  await load();
}
