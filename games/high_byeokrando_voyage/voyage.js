(function(){
  'use strict';
  const encounters=[
    ['표류하는 어선','작은 어선이 돛을 잃고 떠밀려 와요.','예인줄을 건넨다',8,4,0],
    ['급한 편지','뱃사공이 다음 항구에 편지를 전해 달래요.','심부름을 맡는다',4,0,75],
    ['바다에 뜬 짐','물에 빠진 상자의 주인이 사례를 약속했어요.','상자를 건진다',10,2,90]
  ];
  function settle(state,trip){
    const event=encounters[trip.pledge];
    if(!event || trip.paid || state.mode!=='sail')return;
    trip.paid=true;
    const [title,,,tired,fame,silver]=event;
    state.fatigue=Math.min(100,state.fatigue+tired);
    state.renown+=fame;
    state.money+=silver;
    return title+' · '+terms(event);
  }
  function terms([,,,t,f,m]){
    return [m && m+'은',f && '명성 +'+f,'피로 +'+t].filter(Boolean).join(' · ');
  }
  if(typeof module!=='undefined' && module.exports){module.exports={settle};return}
  const B=window.__byeokrandoBridge,V=B.voyage,A=B.exchange,ports=B.getPorts();
  const el=id=>document.getElementById(id), modal=el('mapModal');
  const style=document.createElement('style');
  style.textContent=`
    #hotspots .hotspot{border:1px solid #f7d58a;border-radius:5px;background:#302317ed;color:#fff0cb;box-shadow:0 3px 0 #24160c,0 5px 12px #22190866;min-height:42px;font-size:14px}
    #hotspots .hotspot:before{content:attr(data-seal);background:#953a24;color:#ffedbc;padding:3px;margin-right:6px;border-radius:3px}
    #hotspots .hotspot[data-seal="航"]{background:#13504c}
    #hotspots .hotspot:hover{background:#75441c}
    #mapModal .mapWindow{width:min(1080px,97vw);height:min(740px,96vh);display:flex;flex-direction:column}
    #mapModal .mapBody{display:grid;grid-template-columns:1fr 265px;flex:1;min-height:0}
    #mapModal .mapSide{position:static;width:auto;overflow:auto;padding:14px}
    #mapModal .mapSide h3{margin:0 0 6px}
    #mapModal #mapWrap{height:100%;min-height:0;position:relative}
    #mapModal.chart :is(#worldMap,.mapBtns),#mapModal:not(.chart) #seaChart{display:none}
    #seaChart{position:absolute;inset:0;background:repeating-radial-gradient(ellipse at 8% 85%,#174850 0 39px,#23535a 40px 41px);overflow:hidden}
    #seaChart svg{width:100%;height:100%}
    #seaChart button{position:absolute;transform:translate(-50%,-50%);background:#ffedbe;color:#35230f;min-height:40px;padding:4px 7px;border:2px solid #754d29;border-radius:7px;font-size:14px;white-space:nowrap}
    #seaChart button.home{background:#14372f;color:white;border-color:#92ecd8}
    #seaChart button[aria-pressed=true]{background:#9b371c;color:white;border-color:#ffce66;box-shadow:0 0 0 3px #ffbf4866}
    #mapModal #mapRouteCard{font-size:14px;line-height:1.65}
    #mapModal .mapSide button,#chartSwitch{min-height:42px}
    #chartSwitch{margin-left:auto;margin-right:10px}
    #seaChoice{background:#fff0ca;color:#392510;width:min(84vw,360px);border:4px double #97632b;border-radius:12px;padding:22px}
    #seaChoice::backdrop{background:#00181eaa}
    #seaChoice button{display:block;width:100%;margin-top:12px;min-height:46px}
    @media(max-width:720px) and (orientation:portrait){
      #mapModal .mapBody{grid-template-columns:1fr;grid-template-rows:56% 44%}
      #mapModal .mapSide{padding:10px}
      #mapModal .mapSide :is(hr,br){display:none}
      #mapModal #mapPortDesc{display:none}
      #mapModal .winHead h2{font-size:15px}
    }
    @media(max-height:510px){#mapModal .mapBody{grid-template-columns:1fr 218px}#seaChart button{min-height:31px;font-size:12px}}
    @media(max-width:720px){
      #rankBadge,#goalStrip,#placeDesc,#topbar .pill:last-of-type{display:none!important}
      #topbar .topBtn{white-space:nowrap;font-size:12px;padding:5px 3px}
      #hotspots .hotspot{font-size:13px;padding:4px 7px;animation:none;white-space:nowrap}
      #hotspots .hotspot:before{display:none}
      #hotspots .hotspot[data-seal="航"]{left:71%!important}
      #hotspots .hotspot[data-seal="船"]{left:min(86%,calc(100% - 36px))!important}
      #shipPanel{bottom:74px;max-width:46vw}
    }`;
  document.head.append(style);
  const seals={market:'市',dock:'航',mission:'令',warehouse:'倉',tavern:'客',bank:'銀',shipyard:'船'};
  new MutationObserver(()=>{
    const fac=ports[B.getState().place]?.fac||[];
    [...el('hotspots').children].forEach((node,i)=>node.dataset.seal=seals[fac[i]]||'');
  }).observe(el('hotspots'),{childList:true});
  const coords={byeokrando:[57,34],donghae:[85,32],namhae:[57,54],dengzhou:[24,36],
    mingzhou:[26,69],quanzhou:[16,89],hakata:[87,75],tsushima:[84,53],liaodong:[34,13],nuzhen:[77,10]};
  const chart=document.createElement('div');
  chart.id='seaChart';
  chart.innerHTML=`<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
    <path fill="#cfb57a" stroke="#fbdf99" stroke-width=".6" d="M0 0H100L78 17 69 21 74 39 61 56 54 52 57 43 49 32 53 26 45 16 31 24 40 9 19 22 14 31 31 34 17 43 26 67 20 81 9 100H0Z M100 59L80 72 84 88 96 77 100 77Z M84 48l-4 10 4-2Z"/>
    <path id="courseLine" stroke="#ffe095" stroke-width="1" stroke-dasharray="2 1" fill="none"/></svg>`;
  el('mapWrap').append(chart);
  for(const [id,[x,y]] of Object.entries(coords)){
    const btn=document.createElement('button');
    btn.textContent=ports[id].name;
    btn.style.cssText='left:'+x+'%;top:'+y+'%';
    btn.dataset.port=id;
    btn.onclick=()=>V.select(id);
    chart.append(btn);
  }
  const toggle=document.createElement('button');
  modal.querySelector('.winHead').insertBefore(toggle,modal.querySelector('.closeBtn'));
  toggle.id='chartSwitch';
  toggle.onclick=()=>{
    if(!modal.classList.contains('chart'))return openChart();
    modal.classList.remove('chart');
    toggle.textContent='약도';
    modal.querySelector('h2').textContent='동아시아 항해지도';
    V.original();
  };
  function openChart(){
    modal.classList.add('chart');
    modal.querySelector('h2').textContent='항로 약도';
    toggle.textContent='세계지도';
    toggle.hidden=!window.d3||!window.topojson;
    V.showModal('mapModal');
    const s=B.getState();
    V.select(s.destination||s.place);
  }
  function detail(id){
    const s=B.getState(),home=s.place===id;
    for(const btn of chart.querySelectorAll('button')){
      btn.classList.toggle('home',btn.dataset.port===s.place);
      btn.setAttribute('aria-pressed',String(btn.dataset.port===id));
    }
    el('courseLine').setAttribute('d','M'+coords[s.place]+' L'+coords[id]);
    el('setDestBtn').style.display=home||s.mode!=='port'?'none':'block';
    modal.querySelector('.mapSide').scrollTop=0;
    if(home){el('mapRouteCard').textContent='현재 항구예요. 다른 항구를 눌러 시세를 비교하세요.';return}
    const goods=B.getGoods();
    const best=Object.keys(goods).map(k=>{
      const q=A.quote(s,A,id,k,1);
      return {name:goods[k].name,gain:q.away-q.buy,expires:q.expires};
    }).filter(q=>!q.expires&&q.gain>0).sort((a,b)=>b.gain-a.gain)[0];
    const km=V.dist(s.place,id);
    el('mapRouteCard').innerHTML=`<b>${ports[s.place].name} → ${ports[id].name}</b>
      <div>${km}km · ${A.days(id)}일 · 위험 ${km>750?'높음':km>350?'보통':'낮음'}</div>
      <div>보유 식량 ${s.food}일</div>
      <div>${best?best.name+' 1개 차익 +'+best.gain+'은':'추천 상품 없음'}</div><small>현재 시세 기준 · 입항 시 변동 가능</small>`;
  }
  const dialog=document.createElement('dialog');
  dialog.id='seaChoice';
  document.body.append(dialog);
  function pause(trip){
    if(dialog.open)return true;
    if(trip.encountered||trip.progress<.18||trip.progress>=.37||document.querySelector('.backdrop.show'))return false;
    trip.encountered=true;
    const index=(B.getState().day+Object.keys(ports).indexOf(trip.destination))%encounters.length;
    const e=encounters[index];
    dialog.innerHTML=`<small>${ports[trip.destination].name}행 · 항해 중</small><h2>${e[0]}</h2><p>${e[1]}</p>
      <b>입항하면 ${terms(e)}</b><button class="primary">${e[2]}</button><button>그대로 항해한다</button>`;
    const [accept,skip]=dialog.querySelectorAll('button');
    accept.onclick=()=>{trip.pledge=index;dialog.close()};
    skip.onclick=()=>dialog.close();
    Object.keys(B.helm.keys).forEach(k=>B.helm.keys[k]=false);
    dialog.showModal();
    return true;
  }
  V.install(openChart,detail,pause,trip=>{
    const summary=settle(B.getState(),trip);
    if(summary)A.log(summary);
  });
})();
