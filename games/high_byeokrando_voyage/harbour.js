(function(){
  'use strict';
  const berths={
    tavern:[24,32],market:[43,43],mission:[61,29],bank:[81,18],
    warehouse:[14,57],shipyard:[85,46],dock:[60,76]
  };
  const narrow={
    tavern:[20,32],market:[50,45],mission:[52,24],bank:[83,13],
    warehouse:[18,57],shipyard:[82,36],dock:[74,73]
  };
  const rigs={coastal:[88],swift:[56,112],haedong:[63,118],grand:[42,86,132]};
  function vessel(type){
    const masts=rigs[type]||rigs.coastal;
    return `<svg viewBox="0 0 190 126" aria-hidden="true">
      <ellipse cx="96" cy="112" rx="79" ry="6" fill="#082d36" opacity=".65"/>
      <path d="M12 116h65m8 3h38m-70 4h39m37-7h49" stroke="#c3efe8" opacity=".7"/>
      <g class="moored">
      <path fill="#45251c" stroke="#281d17" stroke-width="2" d="M8 77Q79 100 177 80L160 106Q101 116 33 105Z"/>
      <path d="M13 83Q89 103 174 85M25 95Q90 111 168 94" stroke="#c48642" stroke-width="3" fill="none"/>
      <path d="M23 89Q96 106 171 90" stroke="#167571" fill="none" stroke-width="5"/>
      <path d="M132 85V64H166V83Z" fill="#b67337"/><path d="M125 66L138 57H158L173 64Z" fill="#163d41"/>
      ${type==='grand'?'<path d="M135 57V46h24v11" fill="#dda751"/><path d="M129 48l11-8h16l10 7" fill="#17333b"/>':''}
      ${masts.map((x,i)=>`<g transform="translate(${x} 89) scale(${type==='swift'?.82:1} ${i===0&&masts.length>1?.79:1})">
        <path d="M0 0V-83" stroke="#432817" stroke-width="3"/>
        <path d="M0-82l22 3 -22 5" fill="#bc3923"/>
        <path d="M-15-67L15-73Q29-48 22-10L-24-8Q-27-43-15-67" fill="#f2d49c" stroke="#70452a"/>
        <path d="M-24-15l47-3v8l-47 2" fill="#16575a"/>
        <path d="M-19-56l39-6m-42 18l45-5m-47 17l48-4m-48 14l48-3" fill="none" stroke="#ad7541" stroke-width="1.6"/>
      </g>`).join('')}</g></svg>`;
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={berths,narrow,vessel};return}
  const B=window.__byeokrandoBridge,$=id=>document.getElementById(id);
  if(!B)return;
  const icons={
    market:'M12 2v18m-6 1h12M3 6h18M6 6l-4 9h8L6 6m12 0-4 9h8l-4-9',
    tavern:'M8 3h8M8 21h8M12 1v2M7 6h10q6 5 0 12H7Q1 11 7 6M5 12h14M12 6v12',
    mission:'M5 4h14v13H8v4h11q4 0 0-4M5 4q-4 0-2 5h2v12h3M9 8h6m-6 4h4',
    shipyard:'M3 19L14 8l3 3L6 22ZM9 5l4-3 9 9-3 4Z',
    bank:'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0M9 9h6v6H9Z',
    warehouse:'M2 10l10-7 10 7M5 10v11h14V10M9 21v-8h6v8M3 10h18',
    dock:'M12 8a3 3 0 1 0 0-6 3 3 0 1 0 0 6v13M7 11h10M3 15q9 13 18 0M3 19v-4h4m10 0h4v4'
  };
  const style=document.createElement('style');
  style.textContent=`
    #harbourMenu,#harbourName,#harbourLife{display:none}
    body.inPort #topbar{height:54px;padding:5px 12px;gap:7px;background:linear-gradient(#163c42,#0c272d);border-bottom:2px solid #e2b875;box-shadow:0 4px 15px #061f2999}
    body.inPort #topbar :is(.brand,.hideSmall),body.inPort :is(#rankBadge,#goalStrip,#locationTitle,#illustrationNote,#objective,.portBoat){display:none!important}
    body.inPort #harbourName{display:block;font:900 19px Georgia,serif;color:#ffdf9a;white-space:nowrap}
    body.inPort #topbar button{background:#15383b;border:1px solid #ae8956;color:#ffecbd;font:700 14px system-ui;min-height:40px;padding:5px 12px;border-radius:13px 4px;white-space:nowrap}
    body.inPort #topbar .pill{color:#ffda89;white-space:nowrap}
    body.inPort #portIllustration{inset:54px 0 0}
    body.inPort #hotspots{inset:54px 0 65px}
    body.inPort #hotspots .hotspot{display:flex;align-items:center;justify-content:center;gap:6px;min-height:46px;padding:4px 12px 4px 6px;border:1px solid #edc075;border-radius:16px 5px;background:linear-gradient(160deg,#24454a,#0b242c);box-shadow:inset 0 0 0 3px #101e20,0 3px 0 #653917,0 6px 10px #130d09aa;color:#fff3cd;font:800 15px system-ui;white-space:nowrap;transition:filter .15s}
    body.inPort #hotspots .hotspot:before{display:none}
    body.inPort #hotspots .hotspot:after{content:'';position:absolute;bottom:-9px;left:calc(50% - 5px);border:5px solid transparent;border-top:6px solid #ebbe71;border-bottom:0}
    body.inPort #hotspots .hotspot[data-site=market]{background:linear-gradient(#a94325,#68291e)}
    body.inPort #hotspots .hotspot[data-site=dock]{background:linear-gradient(#168373,#0d4346);border:2px solid #ffe197}
    body.inPort #hotspots .hotspot:is(:focus-visible,:hover){filter:brightness(1.3)}
    body.inPort #hotspots .hotspot:active{filter:brightness(1.6)}
    .portSeal{width:30px;height:30px;border-radius:50%;padding:4px;box-sizing:border-box;background:#0a1c21a8;color:#ffce7c}
    body.inPort #shipPanel{left:0;bottom:0;width:100%;max-width:none;border:0;border-top:2px solid #c79855;border-radius:0;display:flex;align-items:center;height:64px;background:#0d262ef5;padding-right:108px;box-sizing:border-box}
    body.inPort #shipPanel .panelHead{display:grid;gap:2px;min-width:130px;background:none;border:0}
    body.inPort #shipPanel .panelBody{display:flex;gap:12px;flex:1;align-items:center}
    body.inPort #shipPanel .stat{display:flex;flex-wrap:wrap;justify-content:space-between;flex:1;gap:4px;color:#ffebc9;font:600 12px system-ui;margin:0}
    body.inPort #shipPanel .shipMeta{display:none}
    body.inPort #shipPanel .stat b{white-space:nowrap;text-align:left}
    body.inPort #portViewToggle{bottom:74px!important;right:8px!important}
    body.inPort #shipPanel .bar{order:3;width:100%}
    body.inPort #byeokIntelOpen{bottom:10px!important;left:auto!important;right:10px!important;min-height:42px;background:#205254;border-radius:12px 4px}
    body.inPort #harbourLife{display:block;position:absolute;inset:0;pointer-events:none}
    #berth{position:absolute;left:29%;top:64%;width:clamp(106px,16vw,208px);filter:drop-shadow(0 3px 3px #08263388)}
    .moored{transform-origin:50% 80%;animation:moor 5s ease-in-out infinite alternate}
    .gulls{position:absolute;top:9%;width:100px;animation:gulls 31s linear infinite;filter:drop-shadow(0 1px 1px #314650)}
    @keyframes moor{to{transform:translateY(2px) rotate(1.6deg)}}
    @keyframes gulls{from{left:-110px}to{left:105%}}
    #berth svg{display:block}
    #berth:after{content:'';position:absolute;left:16%;bottom:-2px;width:62%;height:4px;border-top:1px solid #cdf8f9aa;border-bottom:1px solid #a0dfe999;animation:glint 3s alternate infinite ease-in-out}
    @keyframes glint{to{opacity:.2;transform:scaleX(1.42)}}
    @media(prefers-reduced-motion:reduce){#berth:after,.portAnim *{animation:none!important}}
    @media(prefers-reduced-motion:reduce){.gulls,.moored{animation:none!important}.gulls{left:42%}}
    @media(max-width:900px){
      body.inPort #topbar #datePill,body.inPort #shipPanel .stat:nth-child(2),body.inPort #shipPanel .stat:nth-child(3){display:none!important}
    }
    @media(max-width:760px){
      body.inPort #harbourMenu{display:block}
      body.inPort #topbar{padding:4px 6px;gap:4px}
      body.inPort #topbar button{padding:4px 8px;font-size:13px}
      body.inPort #topbar .topBtn:not(#mapBtn,#harbourMenu,#seaMenu){display:none}
      body.inPort.openHarbour #topbar{flex-wrap:wrap;height:auto;z-index:86}
      body.inPort.openHarbour #topbar .topBtn:not(#seaMenu){display:block}
      body.inPort #harbourName{font-size:15px;max-width:32vw;white-space:normal}
      body.inPort #shipPanel{padding-right:88px}
      body.inPort #shipPanel .panelHead{min-width:0;padding:4px 8px;font-size:12px}
      body.inPort #shipPanel #flagshipType,body.inPort #shipPanel .stat:nth-child(5){display:none}
      body.inPort #shipPanel .panelBody{gap:7px;padding:3px}
      body.inPort #shipPanel .stat{font-size:11px;display:grid;grid-template-columns:1fr;gap:2px;white-space:nowrap}
      body.inPort #hotspots .hotspot{min-height:44px;font-size:12px;padding:4px 7px;gap:3px}
      .portSeal{width:23px;height:23px;padding:2px}
      #berth{left:21%;top:61%}
    }
    @media(max-height:500px){
      body.inPort #portViewToggle{bottom:58px!important}
      body.inPort #hotspots{inset:54px 0 56px}
      body.inPort #shipPanel{height:54px}
      body.inPort #byeokIntelOpen{bottom:5px!important}
      #berth{top:49%;width:94px}
    }
  `;
  document.head.append(style);
  const name=document.createElement('div'),menu=document.createElement('button'),life=document.createElement('div');
  name.id='harbourName';menu.id='harbourMenu';menu.className='topBtn';menu.textContent='메뉴';
  $('topbar').prepend(name);$('topbar').append(menu);
  function toggle(open){
    document.body.classList.toggle('openHarbour',open);
    menu.textContent=open?'닫기':'메뉴';menu.setAttribute('aria-expanded',open);
  }
  menu.onclick=()=>toggle(!document.body.classList.contains('openHarbour'));
  document.addEventListener('click',e=>{if(e.target!==menu)toggle(false)});
  life.id='harbourLife';
  life.innerHTML=`<svg class="gulls" viewBox="0 0 110 40"><path d="M1 8q10-5 16 5q5-9 15-9M40 25q6-4 12 4q4-7 11-7M70 10q9-6 15 2q7-9 16-7" fill="none" stroke="#fff5db" stroke-width="2.5"/></svg><div id="berth"></div>`;
  $('portIllustration').append(life);
  const spots=$('hotspots');
  function layout(){
    const s=B.getState(),active=s?.mode==='port'&&spots.style.display==='block';
    document.body.classList.toggle('inPort',active);
    if(!active){toggle(false);return}
    const port=B.getPorts()[s.place];
    name.textContent=port.name;
    const compact=innerWidth<610||innerHeight>innerWidth;
    [...spots.children].forEach((button,i)=>{
      const key=port.fac[i];
      if(!icons[key])return;
      const [x,y]=(compact?narrow:berths)[key];
      button.style.setProperty('left',x+'%','important');
      button.style.top=y+'%';
      button.dataset.site=key;
      if(!button.querySelector('svg'))button.insertAdjacentHTML('afterbegin',`<svg class="portSeal" viewBox="0 0 24 24" aria-hidden="true"><path d="${icons[key]}" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" fill="none"/></svg>`);
    });
    const type=s.fleet[s.flagship]?.type;
    if($('berth').dataset.type!==type){
      $('berth').innerHTML=vessel(type);$('berth').dataset.type=type;
    }
  }
  const observer=new MutationObserver(layout);
  observer.observe(spots,{childList:true,attributes:true,attributeFilter:['style']});
  observer.observe($('flagshipName'),{childList:true});
  window.addEventListener('resize',layout);
})();
