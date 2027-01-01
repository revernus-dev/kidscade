// Port exchange. Cost lots are pooled across ship and warehouse, newest first on sale.
(function(){
  'use strict';
  function quote(s,api,dest,k,n){
    const owned=s.cargo[k]||0;
    const stock=owned+(s.warehouse[k]||0);
    const book=s.tradeBook?.[k];
    // Delivery missions may remove units between visits. Keep remaining costs.
    const lots=Array.isArray(book) && book.length>=stock ? book.slice(0,stock) : Array(stock).fill(null);
    const skill=api.roleSkill('accountant')*.025, rank=api.rankTradeBonus();
    const price=(port,factor)=>Math.round(api.marketPrice(port,k)*factor/5)*5;
    const buy=price(s.place,1-skill-rank*.5);
    const sell=price(s.place,1+skill+rank);
    const away=price(dest,1+skill+rank);
    const take=owned ? lots.slice(-Math.min(n,owned)) : [];
    let income=0, cost=0, returns=0;
    for(const lot of take){
      const local=lot?.port===s.place;
      income+=local?lot.paid:sell;
      cost+=lot?.paid||0;
      if(local) returns++;
    }
    const days=api.days(dest);
    const expires=s.activeRumors.some(r=>r.port===dest && r.good===k && r.until<=s.day+days);
    return {lots,buy,sell,away,days,expires,owned,returns,income,
      profit:take.includes(null)?null:income-cost,
      canBuy:s.money>=buy*n && api.cargoCount()+n<=api.cargoCap(),
      canSell:owned>=n};
  }
  function trade(s,api,dest,k,n,side){
    if(s.mode!=='port'||![1,5].includes(n)||!['buy','sell'].includes(side))return null;
    const q=quote(s,api,dest,k,n), buying=side==='buy';
    if(!(buying?q.canBuy:q.canSell))return null;
    const amount=buying?-q.buy*n:q.income;
    s.money+=amount;
    s.cargo[k]=q.owned+(buying?n:-n);
    s.tradeBook=s.tradeBook||{};
    s.tradeBook[k]=buying?q.lots.concat(Array(n).fill({port:s.place,paid:q.buy})):q.lots.slice(0,-n);
    if(!buying)s.renown+=n-q.returns;
    return {...q,amount};
  }
  if(typeof module!=='undefined' && module.exports){module.exports={quote,trade};return;}
  const B=window.__byeokrandoBridge;
  if(!B?.exchange)return;
  B.exchange.quote=quote;
  const api=B.exchange,ports=B.getPorts(),goods=B.getGoods();
  const $=id=>document.getElementById(id);
  const modal=$('marketModal'),grid=$('goodsGrid');
  const money=v=>v.toLocaleString('ko-KR')+'은';
  const signed=v=>(v>0?'+':'')+money(v);
  let dest,n=1,sort='default',notice='';
  const style=document.createElement('style');
  style.textContent=`#sailActions{gap:4px;z-index:51;max-width:98vw;justify-content:center}
#sailActions button{border:1px solid #bc9765;border-radius:6px;background:#202c2aee;color:#fff4d9;font:700 12px system-ui;touch-action:none;user-select:none;min-width:48px;height:48px;padding:0 4px;cursor:pointer;white-space:nowrap}
#sailActions button small{display:block;color:#e8bb7d}
#sailActions button.held,#sailActions button:active{background:#963d22}
#sailActions button:nth-child(6){border-color:#ed875a}
@media(max-width:960px){
 body:has(#sailActions[style*="flex"]) #shipPanel{bottom:114px;width:180px}
 #navHUD{bottom:114px;width:164px}
 #objective{padding:0 8px}
}
@media(max-width:600px){
 #sailActions{width:240px;flex-wrap:wrap;bottom:49px}
 #sailActions button{width:54px;height:44px}
 body:has(#sailActions[style*="flex"]) #shipPanel{bottom:148px;left:3px;width:45%}
 body:has(#sailActions[style*="flex"]) #shipPanel :is(.panelHead,.shipMeta,.stat:nth-child(n+3)){display:none}
 #navHUD{width:50%;bottom:148px;right:3px}
 #navHUD .compassRow{display:none}
 #combatHUD{max-width:94vw;width:360px}
}
@media(max-height:500px) and (orientation:landscape){
 body:has(#sailActions[style*="flex"]) #shipPanel{display:none}
 #navHUD{bottom:104px;right:3px}
 #navHUD .compassRow{display:none}
 #sailActions{bottom:46px}
}
#marketModal .window{width:min(850px,96vw);max-height:94dvh;background:#f8edd3;border:2px solid #754d30;display:flex;flex-direction:column;overflow:hidden;color:#34271d;font:15px/1.35 system-ui,sans-serif}
#marketModal .winHead{background:#f8edd3;padding:8px 14px;gap:6px}
#marketModal h2{font:900 20px serif;margin:0}
#marketModal .winBody{display:flex;flex-direction:column;min-height:0;padding:0}
#marketModal button,#marketModal select{font:700 14px system-ui;min-height:40px;cursor:pointer;border-radius:6px}
#marketModal button:disabled{opacity:.48;cursor:default}
#voyage-plan{isolation:isolate;position:relative;overflow:hidden;background:linear-gradient(105deg,#153a38,#266565);color:#f9ebce;padding:14px 20px;flex:none}
#voyage-plan .route-art{position:absolute;right:12px;bottom:0;z-index:-1}
#marketModal #routeTo{background:#fff1d0;color:#233f37;border:0;font-size:17px;padding:3px 6px;max-width:47%}
#marketModal .plan-heading{font:900 22px serif}
#ledgerBalance{color:#ffda8a;font-weight:800}
#provisions{margin:5px 0}
#marketModal .tabs{display:flex;align-items:center;gap:5px;margin:0;padding:8px 12px;flex:none}
#marketModal .tabs>*{background:#fff9e9;border:1px solid #c9ac76;color:#47321f;padding:4px 10px}
#marketModal .tabs [aria-pressed=true]{background:#83432b;color:white}
#marketRumorTab{margin-left:auto}
#marketModal #goodsGrid{display:block;overflow:auto;overscroll-behavior:contain;min-height:0;padding:0 12px;scrollbar-color:#b09a72 #f9f0df}
#marketModal #goodsGrid .card{display:grid;grid-template-columns:1fr 1.35fr 1fr 1fr;gap:10px;align-items:center;padding:7px 8px;border:0;border-radius:0;border-top:1px solid #dfc9a3;background:#fff9eb}
#marketModal #goodsGrid .card:nth-child(even){background:#f6e9cd}
#marketModal .card h3{font:900 17px serif;color:#34261c;margin:0}
#marketModal .card small{display:block;font:500 13px system-ui;color:inherit}
#marketModal .card h3 small,#marketModal .quote small{color:#69553c}
#marketModal .card button{padding:5px 2px;background:#185957;color:white;border:none}
#marketModal .card button.sell{background:#71442a}
#marketModal .card button:not(:disabled):active{transform:translateY(2px)}
#marketModal .gain{color:#066657}
#marketModal .loss{color:#a03521}
#marketModal #inventoryCard{display:flex;align-items:center;gap:10px;justify-content:space-between;margin:0!important;padding:10px 14px;background:#f5e5c0;border:0;border-top:2px solid #ba9863;color:#47321f;font-size:14px;flex:none}
#marketModal #toDock{background:#863721;color:#fff5dc;border:none;padding:8px 12px;flex:none}
@media(max-width:600px){
 #marketModal h2{font-size:16px}
 #marketModal .winHead{padding:5px}
 #marketModal button,#marketModal select{font-size:12px}
 #marketModal .tabs{padding:5px;gap:3px}
 #marketModal .tabs>*{padding:2px 5px}
 #marketModal .route-art{display:none}
 #voyage-plan{padding:7px 10px;font-size:13px}
 #marketModal .plan-heading{font-size:16px}
 #marketModal #routeTo{font-size:14px}
 #marketModal #goodsGrid{padding:0 4px}
 #marketModal #goodsGrid .card{gap:4px;padding:6px 3px;grid-template-columns:1fr 1.2fr 1fr 1fr}
 #marketModal .card h3,#marketModal .quote{font-size:13px}
 #marketModal .card small{font-size:11px}
 #marketModal #inventoryCard{padding:7px;gap:5px;font-size:12px}
 #marketModal #toDock{padding:5px}
}
@media(max-height:530px){
 #marketModal .window{overflow-y:auto;display:block}
 #marketModal .winBody{display:block}
 #marketModal #inventoryCard{position:sticky;bottom:0}
 #marketModal #goodsGrid{overflow:visible}
 #voyage-plan{padding:5px 12px}
}`;
  document.head.append(style);
  // One pointer per held control. Preserve native keyboard handling for desktop.
  const actions=$('sailActions'), helm=B.helm,held=new Map();
  actions.replaceChildren();
  function release(id){
    const key=held.get(id);
    held.delete(id);
    if(key && ![...held.values()].includes(key)){
      helm.keys[key]=false;
      actions.querySelector('[data-helm="'+key+'"]').classList.remove('held');
    }
  }
  function releaseAll(){for(const id of held.keys())release(id);}
  window.addEventListener('blur',releaseAll);
  document.addEventListener('visibilitychange',releaseAll);
  new MutationObserver(()=>{if(actions.style.display==='none') releaseAll();})
    .observe(actions,{attributes:true,attributeFilter:['style']});
  for(const [key,name,hint,fire] of [
    ['KeyA','좌현','A'],['KeyD','우현','D'],['KeyS','감속','S'],['KeyW','가속','W'],
    ['ShiftLeft','전속','Shift'],['Space','불화살','Space',helm.shoot],
    ['KeyR','충각','R',helm.ramAttack],['KeyB','백병전','B',helm.attemptBoarding]
  ]){
    const btn=document.createElement('button');
    btn.type='button';btn.dataset.helm=key;
    btn.innerHTML=name+'<small>'+hint+'</small>';
    actions.append(btn);
    if(fire){
      btn.onclick=()=>{if(B.getState().mode==='sail')fire();};
    }else{
      btn.onpointerdown=e=>{
        if(B.getState().mode!=='sail'||e.button!==0)return;
        btn.setPointerCapture(e.pointerId);
        held.set(e.pointerId,key);
        helm.keys[key]=true;
        btn.classList.add('held');
      };
      btn.onpointerup=btn.onpointercancel=btn.onlostpointercapture=e=>release(e.pointerId);
    }
    btn.oncontextmenu=e=>e.preventDefault();
  }
  // The original global sailing hotkeys otherwise swallow Space and select arrows.
  modal.addEventListener('keydown',e=>e.stopPropagation());
  const routes=document.createElement('section');
  routes.id='voyage-plan';
  const tabs=modal.querySelector('.tabs');
  tabs.firstElementChild.hidden=true;
  tabs.before(routes);
  routes.innerHTML=`
    <div class="route-art" aria-hidden="true">
      <svg viewBox="0 0 200 100" width="200" height="100">
        <circle cx="146" cy="37" r="24" fill="#e79a66"/>
        <path fill="#538989" d="M0 72L32 43 49 55 64 48 90 72 147 65 177 40 200 55V80H0Z"/>
        <path fill="#143f42" d="M0 69L20 55 43 67 61 63 86 78 153 74 179 58 200 69V89H0Z"/>
        <g stroke="#e6be7e" stroke-width="2"><path d="M51 83H157M27 88H106M120 88H172M82 93H139M165 79H194M5 79H32"/></g>
        <path stroke="#3c241c" stroke-width="3" d="M90 9V76M126 31V77M55 75L90 17 140 74" fill="none"/>
        <path d="M88 16Q113 26 111 62L66 66Q81 44 88 16M125 35Q144 44 141 63L117 65Z" fill="#ffe1a8"/>
        <path d="M87 25L100 28M83 35L106 37M78 45L110 46M73 55H111M123 45H136M120 54H141" stroke="#9f5937" stroke-width="2"/>
        <path d="M90 10L67 12 90 18" fill="#ed7849"/><path d="M55 69L78 73H136L151 67 140 83H70Z" fill="#46271f" stroke="#efbe7b" stroke-width="2"/>
      </svg>
    </div>
    <div class="plan-heading"><strong id="routeFrom"></strong> → <select aria-label="목적지" id="routeTo"></select></div>
    <div id="provisions"></div><div id="ledgerBalance"></div>`;
  tabs.insertAdjacentHTML('afterbegin',`
    <select id="marketOrder" aria-label="품목 정렬"><option value="default">모든 품목</option><option value="margin">예상 차익순</option><option value="loaded">실은 화물 먼저</option></select>
    <button id="unitOne">1개씩</button><button id="unitFive">5개씩</button>`);
  const foot=$('inventoryCard');
  foot.innerHTML='<div id="tradeNotice" role="status"></div><button id="toDock"></button>';
  const options=$('routeTo');
  options.onchange=()=>{dest=options.value;notice='';draw();};
  $('marketOrder').onchange=e=>{sort=e.target.value;draw();};
  for(const [id,count] of [['unitOne',1],['unitFive',5]]){
    $(id).onclick=()=>{n=count;notice='';draw();};
  }
  $('toDock').onclick=()=>{
    const s=B.getState();
    s.destination=dest;
    if(s.food<api.days(dest)){api.facility('tavern');return;}
    api.facility('dock');
  };
  function exchange(k,side){
    const s=B.getState(),q=trade(s,api,dest,k,n,side);
    if(!q)return;
    const buying=side==='buy';
    if(buying&&s.tutorial===1){s.tutorial=2;api.createHotspots(s.place);}
    const verb=buying?'구매':q.returns===n?'반품':'판매';
    notice=goods[k].name+' '+n+'개 '+verb+' · '+signed(q.amount);
    if(!buying && q.returns<n && q.profit!==null)notice+=' · 매매 차익 '+signed(q.profit);
    api.log(notice);
    api.sfx('coin');
    api.updateUI();
    if(!buying)api.checkDeliveryMissions();
    if(buying)api.objective('출항 준비에서 목적지와 식량을 확인하세요.');
    if(!B.persistState(false))notice+=' · 저장 실패';
    draw();
  }
  function draw(){
    const s=B.getState(),days=api.days(dest);
    $('routeFrom').textContent=ports[s.place].name;
    $('provisions').textContent=ports[dest].faction+' · 항해 '+days+'일 · 식량 '+s.food+'일분'+(s.food<days?' (부족)':'');
    $('ledgerBalance').textContent='보유 '+money(s.money)+'　화물 '+api.cargoCount()+' / '+api.cargoCap();
    $('toDock').textContent=s.food<days?'주막에서 보급':ports[dest].name+' 출항 준비 →';
    $('tradeNotice').textContent=notice||'현재 시세 기준 · 이곳에서 산 물건은 매입가로 반품해요.';
    $('unitOne').setAttribute('aria-pressed',n===1);
    $('unitFive').setAttribute('aria-pressed',n===5);
    const rows=Object.keys(goods).map(k=>({k,...quote(s,api,dest,k,n)}));
    if(sort==='margin')rows.sort((a,b)=>Number(a.expires)-Number(b.expires)||(b.away-b.buy)-(a.away-a.buy));
    if(sort==='loaded')rows.sort((a,b)=>b.owned-a.owned);
    const previous=grid.scrollTop;
    const focus=document.activeElement?.dataset.key;
    grid.replaceChildren();
    for(const q of rows){
      const {k,owned,buy,away,expires}=q;
      const item=document.createElement('div');
      item.className='card';
      const selling=sort==='loaded' && q.canSell && !q.returns && q.profit!==null;
      const gap=selling?q.profit:(away-buy)*n;
      const sellText=q.returns===n?'반품':q.returns?'판매·반품':'판매';
      const label=q.canSell?money(q.income):n===1?money(q.sell):money(q.sell*n);
      item.innerHTML=`<h3>${goods[k].name}<small>보유 ${owned}개</small></h3>
        <div class="quote"><small>${selling?'지금 팔면':expires?'도착 전 소문 종료':'목적지 '+money(away*n)}</small>
        <b class="${gap<0?'loss':'gain'}">${!selling&&expires?'재확인':signed(gap)}</b></div>
        <button class="buy" data-key="${k}-buy">${n}개 구매<small>${money(buy*n)}</small></button>
        <button class="sell" data-key="${k}-sell">${n}개 ${sellText}<small>${label}</small></button>`;
      for(const side of ['buy','sell']){
        const btn=item.querySelector('.'+side);
        btn.disabled=side==='buy'?!q.canBuy:!q.canSell;
        btn.setAttribute('aria-label',goods[k].name+' '+btn.textContent);
        btn.onclick=()=>exchange(k,side);
      }
      grid.append(item);
    }
    grid.scrollTop=previous;
    if(focus)grid.querySelector('[data-key="'+focus+'"]')?.focus({preventScroll:true});
  }
  api.install(()=>{
    const s=B.getState();
    n=1;notice='';sort=api.cargoCount()?'loaded':'default';$('marketOrder').value=sort;
    dest=s.destination!==s.place && ports[s.destination]?s.destination:s.place==='byeokrando'?'mingzhou':'byeokrando';
    options.replaceChildren();
    for(const [id,port] of Object.entries(ports))if(id!==s.place)options.add(new Option(port.name,id));
    options.value=dest;
    $('marketTitle').textContent='상단 교역장';
    grid.scrollTop=0;
    draw();
  });
})();