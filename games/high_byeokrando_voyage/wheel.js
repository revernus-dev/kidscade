(function(){
  'use strict';
  function axis(n){
    const amount=Math.abs(n);
    return amount<=.16?0:Math.sign(n)*Math.min(1,(amount-.16)/.65);
  }
  function readiness(distance,speed,shot,ram){
    return [
      shot<650?'장전 중':'불화살',
      ram<1800?'회복 중':distance>24?'24m 이내':speed<7?'가속 필요':'충각',
      distance>18?'18m 이내':speed>9?'감속 필요':'백병전'
    ];
  }
  if(typeof module!=='undefined'&&module.exports){module.exports={axis,readiness};return}
  const B=window.__byeokrandoBridge;
  if(!B?.helm||!B.sea)return;
  const by=id=>document.getElementById(id),tray=by('sailActions'),keys=B.helm.keys;
  const style=document.createElement('style');
  style.textContent=`
    body.atSea #topbar{background:linear-gradient(#193e44,#102831);border-bottom:2px solid #be9556;box-shadow:0 3px 10px #04151d77;padding-inline:12px;gap:9px}
    body.atSea #topbar .topBtn{background:#193b40;color:#ffebba;border:1px solid #c0975a;border-radius:16px 5px;box-shadow:inset 0 0 0 3px #102831}
    body.atSea #passage{border-left:4px solid #efae51;padding:2px 9px}
    body:not(.atSea) #wakeMeter{display:none}
    #wakeMeter{position:absolute;bottom:-3px;left:0;height:4px;background:#ffcb67;box-shadow:0 0 8px #ffbf4d;pointer-events:none}
    body.atSea #combatHUD{border-radius:3px 18px;border:2px solid #dab775;background:#10292fed;box-shadow:inset 0 0 0 3px #091d24,0 5px 14px #06172366}
    body.atSea #combatHUD.danger{background:#65261ef5;border-color:#ffb261}
    body.atSea #sailActions{--dial:164px;--unit:70px;display:block!important;bottom:max(17px,env(safe-area-inset-bottom));height:var(--dial);width:calc(100% - 44px);max-width:1200px}
    body.atSea #sailActions button:nth-child(-n+4){display:none}
    #rudderPad{width:var(--dial);height:var(--dial);border-radius:50%;position:absolute;bottom:0;left:0;background:radial-gradient(#124954de,#0c252ef0 68%,#8d5a2a 69%,#f2c97a 70%);box-shadow:0 4px 0 #492916,0 7px 15px #03151d88;touch-action:none;pointer-events:auto;user-select:none;cursor:grab}
    #rudderPad svg{width:100%;height:100%;overflow:visible;pointer-events:none}
    #spokes{transform-origin:80px 80px;transition:transform 90ms ease-out}
    #rudderPad text{font:700 12px system-ui;fill:#ffe4aa;text-anchor:middle}
    #rudderPad .lit{fill:#73ffe8}
    #rudderPad.active{box-shadow:0 0 0 3px #72ebca,0 0 24px #67ffcbaa}
    #rudderPad.active #hub{fill:#2e9380}
    #rudderPad #stick{transition:transform 75ms ease-out}
    body.atSea #sailActions button[data-helm]{position:absolute;margin:0;min-width:0;width:var(--unit);height:var(--unit);padding:0;box-sizing:border-box;
      background:radial-gradient(circle at 50% 22%,#34616a,#0e3039 75%);border:2px solid #dab675;border-radius:50%;color:#fff4d1;box-shadow:inset 0 0 0 3px #11272f,0 4px 0 #694225,0 7px 10px #00151a77;font:bold 13px system-ui;transition:transform .1s}
    #sailActions button svg{display:block;width:42%;margin:0 auto 1px;stroke:currentColor;fill:none;stroke-linecap:round;stroke-linejoin:round;stroke-width:1.8}
    body.atSea #sailActions button small{position:absolute;right:-4px;top:-4px;background:#132c33;border:1px solid #bd965b;padding:2px 5px;border-radius:6px;font-size:10px}
    body.atSea #sailActions [data-helm="Space"]{right:0;bottom:0;width:calc(var(--unit)*1.28)!important;height:calc(var(--unit)*1.28)!important;background:radial-gradient(circle at 50% 20%,#d96332,#892611 80%)!important}
    #sailActions [data-helm="KeyR"]{bottom:calc(var(--unit)*1.4);right:4px}
    #sailActions [data-helm="KeyB"]{bottom:calc(var(--unit)*1.14);right:calc(var(--unit)*1.14)}
    #sailActions [data-helm="ShiftLeft"]{bottom:0;right:calc(var(--unit)*1.4)}
    body.atSea #sailActions button[data-helm].waiting{filter:saturate(.35);color:#d4d9d3;font-size:11px}
    body.atSea #sailActions button[data-helm].ready{border-color:#ffe697;box-shadow:inset 0 0 0 3px #362018,0 0 12px #f8c35e88}
    body.atSea #sailActions button[data-helm]:is(:active,.held){transform:scale(.91) translateY(3px);border-color:white;filter:brightness(1.55)}
    body.atSea #sailActions:not(.fighting) button:nth-child(n+6){display:none}
    body.atSea #sailActions:not(.fighting) [data-helm="ShiftLeft"]{right:8px;bottom:6px;width:calc(var(--unit)*1.22);height:calc(var(--unit)*1.22)}
    @media(max-width:680px),(max-height:530px){
      body.atSea #sailActions{--dial:clamp(120px,37vw,144px);--unit:clamp(52px,15vw,60px);width:calc(100% - 24px);bottom:14px}
      body.atSea #topbar{gap:4px;padding-inline:4px}
      body.atSea #passage{padding:1px 4px;font-size:12px}
      body.atSea #topbar .topBtn{padding:4px 7px}
      body.atSea #sailActions button[data-helm]{font-size:11px}
      body.atSea #sailActions button[data-helm].waiting{font-size:10px}
    }
    @media(max-height:440px){body.atSea #sailActions{--dial:112px;--unit:48px;bottom:9px}}
  `;
  document.head.append(style);
  const pad=document.createElement('div');
  pad.id='rudderPad';pad.role='group';pad.setAttribute('aria-label','방향타. 좌우로 조타, 위로 가속, 아래로 감속. 키보드 WASD 또는 방향키');
  pad.innerHTML=`<svg viewBox="0 0 160 160" aria-hidden="true">
    <circle cx="80" cy="80" r="74" fill="none" stroke="#d8b56f" stroke-dasharray="1 4.16" stroke-width="4"/>
    <g id="spokes">${Array.from({length:8},(_,i)=>`<g transform="rotate(${45*i} 80 80)"><path d="M80 80V31" stroke="#61331c" stroke-width="9"/><path d="M80 80V31" stroke="#ca8240" stroke-width="5"/><rect x="76" y="25" rx="3" width="8" height="13" fill="#f8c572"/></g>`).join('')}
    <circle cx="80" cy="80" r="42" stroke="#58301c" stroke-width="12" fill="none"/>
    <circle cx="80" cy="80" r="42" stroke="#dd984d" stroke-width="7" fill="none"/>
    <path d="M74 40L80 26L86 40Z" fill="#ff633d"/></g>
    <text id="faster" x="80" y="21">가속</text><text id="slower" x="80" y="148">감속</text>
    <path d="M11 80l10 -7v14z M149 80l-10 -7v14z" fill="#ffe3a9"/>
    <g id="stick"><circle id="hub" cx="80" cy="80" r="21" fill="#103b42" stroke="#ffdc88" stroke-width="3"/>
    <path d="M80 66l6 14 -6 14 -6 -14Z" fill="#ffe2a1"/><path d="M80 66l6 14H74Z" fill="#ff6d38"/></g></svg>`;
  tray.append(pad);
  const meter=document.createElement('div');meter.id='wakeMeter';by('topbar').append(meter);
  let pointer=null;
  function reset(){
    pointer=null;keys.wheelTurn=keys.wheelDrive=0;
    pad.classList.remove('active');
    by('stick').style.transform='';
  }
  function steer(e){
    if(pointer!==e.pointerId)return;
    const r=pad.getBoundingClientRect();
    const x=axis(2*(e.clientX-r.left)/r.width-1),y=axis(1-2*(e.clientY-r.top)/r.height);
    keys.wheelTurn=x;keys.wheelDrive=y;
    by('stick').style.transform='translate('+x*18+'px,'+(-y*18)+'px)';
  }
  pad.onpointerdown=e=>{
    if(pointer!==null||e.button!==0||B.getState().mode!=='sail')return;
    pointer=e.pointerId;pad.setPointerCapture(pointer);pad.classList.add('active');steer(e);
  };
  pad.onpointermove=steer;
  pad.onpointerup=pad.onlostpointercapture=pad.onpointercancel=e=>{if(e.pointerId===pointer)reset()};
  pad.oncontextmenu=e=>e.preventDefault();
  window.addEventListener('blur',reset);document.addEventListener('visibilitychange',reset);
  const icons=[
    'M4 17L12 10L20 17 M4 10L12 3L20 10 M5 21H19',
    'M4 20L20 4M13 4H20V11M4 14V20H10M6 9Q1 5 9 3Q8 6 12 7',
    'M2 14L20 9L16 18H6ZM7 12V4L15 10M3 21H18M20 4L22 3',
    'M4 3L19 18M3 4L7 11M14 19L19 14M20 3L5 18M21 4L17 11M10 19L5 14'
  ];
  const buttons=[...tray.querySelectorAll('button')].slice(4);
  const names=['전속','불화살','충각','백병전'];
  buttons.forEach((btn,i)=>{
    btn.setAttribute('aria-label',names[i]);
    btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[i]+'"/></svg><span>'+names[i]+'</span>'+btn.querySelector('small').outerHTML;
  });
  let frame;
  function paint(){
    const s=B.getSailState(),enemy=B.sea.enemy();
    if(!s||tray.style.display!=='flex'){reset();return}
    if(pointer!==null&&(by('seaChoice')?.open||by('eventCard').style.display==='block'||document.querySelector('.backdrop.show')))reset();
    const turn=keys.wheelTurn||Number(!!(keys.KeyD||keys.ArrowRight))-Number(!!(keys.KeyA||keys.ArrowLeft));
    by('spokes').style.transform='rotate('+turn*110+'deg)';
    by('faster').classList.toggle('lit',keys.wheelDrive>0||!!keys.KeyW);
    by('slower').classList.toggle('lit',keys.wheelDrive<0||!!keys.KeyS);
    meter.style.width=(s.progress*100)+'%';
    tray.classList.toggle('fighting',!!enemy);
    buttons[0].classList.toggle('held',!!keys.ShiftLeft);
    if(enemy){
      const now=performance.now();
      const labels=readiness(B.sea.ship().position.distanceTo(enemy.position),s.speed,now-s.lastShot,now-s.lastRam);
      labels.forEach((label,i)=>{
        const btn=buttons[i+1],ready=label===names[i+1],span=btn.querySelector('span');
        if(span.textContent!==label){
          span.textContent=label;
          btn.setAttribute('aria-label',ready?label:names[i+1]+' · '+label);
        }
        btn.classList.toggle('waiting',!ready);btn.classList.toggle('ready',ready);
        btn.disabled=!ready;
      });
    }
    frame=requestAnimationFrame(paint);
  }
  new MutationObserver(()=>{cancelAnimationFrame(frame);reset();if(tray.style.display==='flex')frame=requestAnimationFrame(paint)})
    .observe(tray,{attributes:true,attributeFilter:['style']});
})();
