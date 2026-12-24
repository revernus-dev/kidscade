(() => {
  'use strict';

  if (window.__patienceTowerReworkLoaded) return;
  window.__patienceTowerReworkLoaded = true;

  const params = new URLSearchParams(location.search);
  const EMBEDDED = Boolean(window.__patienceDuelEmbedded) || params.get('ptDuel') === '1';
  const VERSION = '20261215-1';
  const ASSET_ROOT = '/assets/game/2d/platformer-art';

  // Stop only the legacy named RAF loop. The rework owns its own RAF reference.
  const nativeRAF = window.requestAnimationFrame.bind(window);
  const legacyRAF = window.requestAnimationFrame;
  window.requestAnimationFrame = function patienceTowerRafGuard(callback) {
    if (callback && callback.name === 'loop') return 0;
    return legacyRAF.call(window, callback);
  };
  setTimeout(() => {
    if (window.requestAnimationFrame && window.requestAnimationFrame.name === 'patienceTowerRafGuard') {
      window.requestAnimationFrame = legacyRAF;
    }
  }, 180);

  const wrap = document.getElementById('wrap');
  if (!wrap) return;

  const skinDefs = Object.freeze({
    green: {label:'초록 탐험가', glow:'#7ee7ba'},
    blue: {label:'파랑 탐험가', glow:'#8fc2ff'},
    pink: {label:'분홍 탐험가', glow:'#ff9ebc'},
    yellow: {label:'노랑 탐험가', glow:'#ffd75a'},
    beige: {label:'모래 탐험가', glow:'#ead7ad'}
  });
  const skinNames = Object.keys(skinDefs);
  const storedSkin = (() => { try { return localStorage.getItem('patienceTowerSkinV3'); } catch (_) { return null; } })();
  let selectedSkin = skinDefs[params.get('ptSkin')] ? params.get('ptSkin') : (skinDefs[storedSkin] ? storedSkin : (EMBEDDED ? 'blue' : 'green'));

  const css = document.createElement('style');
  css.id = 'patienceTowerReworkStyle';
  css.textContent = `
    #wrap{background:#0b1020!important;isolation:isolate}
    #pt3Game{position:absolute;inset:0;width:100%;height:100%;display:block;background:#11182b;touch-action:none}
    .pt3-hud{position:absolute;z-index:8;left:12px;top:10px;display:flex;gap:7px;flex-wrap:wrap;max-width:calc(100vw - 130px);pointer-events:none}
    .pt3-pill{display:flex;align-items:center;gap:6px;padding:7px 10px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:rgba(5,10,24,.60);backdrop-filter:blur(10px);box-shadow:0 8px 24px rgba(0,0,0,.20);font-size:13px;font-weight:800;color:#eaf2ff}
    .pt3-pill b{color:#ffe477}.pt3-pill .danger{color:#ff8ba0}.pt3-zone{color:#bcd7ff!important}
    .pt3-tools{position:absolute;right:10px;top:10px;z-index:11;display:flex;gap:7px}.pt3-tools button,.pt3-menu button{font:inherit;border:1px solid rgba(255,255,255,.16);border-radius:14px;color:#f7fbff;background:rgba(8,15,34,.66);font-weight:900;box-shadow:0 9px 26px rgba(0,0,0,.22);cursor:pointer}.pt3-tools button{padding:9px 10px}
    .pt3-toast{position:absolute;z-index:14;left:50%;top:72px;transform:translate(-50%,-8px);opacity:0;pointer-events:none;padding:9px 13px;border:1px solid rgba(255,255,255,.18);border-radius:999px;background:rgba(4,10,23,.78);backdrop-filter:blur(10px);font-size:13px;font-weight:900;color:#fff;transition:.22s;white-space:nowrap}.pt3-toast.show{opacity:1;transform:translate(-50%,0)}
    .pt3-menu{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:18px;background:radial-gradient(circle at 50% 18%,rgba(116,178,255,.16),transparent 34%),linear-gradient(180deg,rgba(5,10,24,.34),rgba(3,6,15,.82));backdrop-filter:blur(5px)}.pt3-menu.hidden{display:none}
    .pt3-card{width:min(720px,95vw);max-height:calc(100dvh - 28px);overflow:auto;padding:24px;border:1px solid rgba(255,255,255,.18);border-radius:28px;background:linear-gradient(180deg,rgba(13,23,48,.90),rgba(7,12,27,.94));box-shadow:0 28px 90px rgba(0,0,0,.46);text-align:center;color:#f7fbff}.pt3-kicker{font-size:12px;letter-spacing:.18em;color:#90b8e8;font-weight:1000}.pt3-card h1{margin:3px 0 6px;font-size:clamp(38px,6vw,66px);line-height:.95;letter-spacing:-.06em}.pt3-sub{margin:10px auto 16px;max-width:590px;color:#b9c9df;font-size:14px;line-height:1.55;word-break:keep-all}
    .pt3-skins{display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin:10px auto 16px}.pt3-skin{width:76px;min-height:88px;padding:7px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;background:rgba(255,255,255,.055)!important}.pt3-skin img{width:50px;height:50px;object-fit:contain}.pt3-skin span{font-size:10px;color:#cbd8e9}.pt3-skin.selected{outline:3px solid var(--skinGlow,#fff);background:rgba(255,255,255,.13)!important;transform:translateY(-2px)}
    .pt3-main-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.pt3-start{font-size:19px!important;padding:14px 22px!important;color:#1b1b14!important;background:linear-gradient(135deg,#ffe477,#ff9c69)!important;border:0!important}.pt3-duel{font-size:17px!important;padding:13px 18px!important;color:#061321!important;background:linear-gradient(135deg,#80e8ff,#8b9bff)!important;border:0!important}.pt3-options{display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin:14px auto 0}.pt3-toggle{display:flex;gap:7px;align-items:center;padding:9px 11px;border-radius:999px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12);font-size:12px;color:#c5d3e6;font-weight:800}.pt3-help,.pt3-load{margin-top:10px;color:#8fa3be;font-size:11px;line-height:1.55}
    .pt3-mobile{position:absolute;z-index:16;left:0;right:0;bottom:0;display:none;justify-content:space-between;align-items:end;padding:0 16px 16px;pointer-events:none}.pt3-pad-group{display:flex;gap:10px;pointer-events:auto}.pt3-pad{width:72px;height:72px;border-radius:24px;border:1px solid rgba(255,255,255,.18);background:rgba(8,16,35,.54);backdrop-filter:blur(10px);display:grid;place-items:center;color:#fff;font-size:28px;font-weight:1000;box-shadow:0 12px 28px rgba(0,0,0,.28);touch-action:none;user-select:none}.pt3-jump{width:88px;height:88px;border-radius:30px;font-size:14px;background:linear-gradient(135deg,rgba(255,228,119,.36),rgba(255,121,151,.28))}
    .pt3-pause-screen{position:absolute;z-index:24;inset:0;display:none;place-items:center;background:rgba(3,6,15,.50);backdrop-filter:blur(3px);pointer-events:none}.pt3-pause-screen.show{display:grid}.pt3-pause-label{font-size:42px;font-weight:1000;color:#fff}.pt3-zone-banner{position:absolute;z-index:13;left:50%;top:115px;transform:translateX(-50%) scale(.92);opacity:0;pointer-events:none;text-align:center;padding:10px 18px;border-radius:18px;border:1px solid rgba(255,255,255,.18);background:rgba(5,10,24,.72);backdrop-filter:blur(9px);transition:.25s}.pt3-zone-banner.show{opacity:1;transform:translateX(-50%) scale(1)}.pt3-zone-banner b{display:block;font-size:23px}.pt3-zone-banner span{font-size:11px;color:#aebfda}
    @media (hover:none),(max-width:760px){.pt3-mobile{display:flex}.pt3-pill{font-size:11px;padding:6px 8px}.pt3-hud{max-width:calc(100vw - 104px)}.pt3-card{padding:19px 13px}.pt3-skin{width:64px;min-height:74px}.pt3-skin img{width:42px;height:42px}.pt3-help{display:none}}
    ${EMBEDDED ? '.pt3-tools{display:none!important}.pt3-duel{display:none!important}.pt3-options{display:none!important}' : ''}
  `;
  document.head.appendChild(css);

  const A = p => `${ASSET_ROOT}/${p}`;
  const playerAsset = (color, pose) => A(`extended/aliens/alien-${color}-${pose}.png`);
  const assets = {
    enemy:{snail:A('extended/enemies/snail.png'),snail2:A('extended/enemies/snail-walk.png'),slime:A('extended/enemies/slime.png'),slime2:A('extended/enemies/slime-walk.png'),slimeGreen:A('extended/enemies/slime-green.png'),slimeGreen2:A('extended/enemies/slime-green-walk.png'),frog:A('extended/enemies/frog.png'),frog2:A('extended/enemies/frog-leap.png'),bee:A('extended/enemies/bee.png'),bee2:A('extended/enemies/bee-fly.png'),ghost:A('extended/enemies/ghost-normal.png'),ghost2:A('extended/enemies/ghost.png'),worm:A('extended/enemies/worm.png'),worm2:A('extended/enemies/worm-walk.png'),spinner:A('extended/enemies/spinner.png'),spinner2:A('extended/enemies/spinner-spin.png'),bat:A('extended/enemies/bat.png'),bat2:A('extended/enemies/bat-fly.png')},
    tile:{castle:A('base/tiles/castle-half-mid.png'),stone:A('base/tiles/stone-half-mid.png'),grass:A('base/tiles/grass-half-mid.png'),snow:A('base/tiles/snow-half-mid.png')},
    item:{spikes:A('base/items/spikes.png'),spring:A('base/items/springboard-up.png'),cloud1:A('base/items/cloud1.png'),cloud2:A('base/items/cloud2.png'),heart:A('base/hud/hud-heart-full.png'),flagGreen:A('base/items/flag-green.png'),flagBlue:A('base/items/flag-blue.png')},
    bg:A('base/backgrounds/bg-castle.png')
  };
  const player = {};
  for (const color of skinNames) player[color] = {stand:playerAsset(color,'stand'),walk1:playerAsset(color,'walk1'),walk2:playerAsset(color,'walk2'),jump:playerAsset(color,'jump'),hurt:playerAsset(color,'hurt')};

  const imageMap = new Map(); let assetsReady=false, assetsFailed=0;
  const paths = [...Object.values(player).flatMap(v=>Object.values(v)),...Object.values(assets.enemy),...Object.values(assets.tile),...Object.values(assets.item),assets.bg];
  function loadImage(src){ if(imageMap.has(src))return imageMap.get(src).promise; const img=new Image(); const rec={img,ok:false}; rec.promise=new Promise(resolve=>{img.onload=()=>{rec.ok=true;resolve(rec)};img.onerror=()=>{assetsFailed++;resolve(rec)}}); imageMap.set(src,rec);img.src=src;return rec.promise; }
  function getImage(src){const r=imageMap.get(src);return r&&r.ok?r.img:null}
  const preloadPromise=Promise.allSettled([...new Set(paths)].map(loadImage)).then(()=>{assetsReady=true;updateLoadText()});

  wrap.innerHTML = `<canvas id="pt3Game" width="900" height="540"></canvas><div class="pt3-hud"><div class="pt3-pill">생명 <b class="danger" id="heartNow">♥♥♥</b><span id="regenText"></span></div><div class="pt3-pill">현재 <b id="heightNow">0m</b></div><div class="pt3-pill">최고 <b id="heightBest">0m</b></div><div class="pt3-pill">낙하 <b class="danger" id="fallNow">0m</b></div><div class="pt3-pill">구역 <b class="pt3-zone" id="zoneNow">성문</b></div><div class="pt3-pill" style="display:none">모드 <b id="modeText">분노</b></div></div><div class="pt3-tools"><button id="muteBtn">🔊</button><button id="pauseBtn">⏸</button><button id="restartBtn">R</button></div><div id="toast" class="pt3-toast"></div><div id="zoneBanner" class="pt3-zone-banner"><b>성문</b><span>첫 발판부터 천천히</span></div><div id="pauseScreen" class="pt3-pause-screen"><div class="pt3-pause-label">일시정지</div></div><div class="pt3-mobile"><div class="pt3-pad-group"><div class="pt3-pad" data-ptkey="left">◀</div><div class="pt3-pad" data-ptkey="right">▶</div></div><div class="pt3-pad-group"><div class="pt3-pad pt3-jump" data-ptkey="jump">JUMP</div></div></div><div class="pt3-menu" id="menu"><div class="pt3-card card"><div class="pt3-kicker">KIDSCADE · PLATFORM CHALLENGE</div><h1>인내의 탑</h1><p class="pt3-sub">내 캐릭터로 몬스터와 함정을 피해 끝없이 올라가세요. 높아질수록 탑의 생태와 발판이 바뀝니다.</p><div class="pt3-skins" id="skinPicker">${skinNames.map(c=>`<button class="pt3-skin${c===selectedSkin?' selected':''}" data-skin="${c}" style="--skinGlow:${skinDefs[c].glow}"><img src="${player[c].stand}" alt=""><span>${skinDefs[c].label}</span></button>`).join('')}</div><div class="pt3-main-actions"><button class="pt3-start" id="startBtn">도전 시작</button>${EMBEDDED?'':'<button class="pt3-duel" id="duelBtn">⚔️ 1:1 · 3분 높이 대전</button>'}</div><div class="pt3-options options"><label class="pt3-toggle"><input type="checkbox" id="practiceChk"> 연습 · 50m 체크포인트</label><label class="pt3-toggle"><input type="checkbox" id="easyChk"> 관대한 판정</label></div><div class="pt3-help">A/D 또는 ←/→ 이동 · Space/W/↑ 점프 · R 재시작 · P 일시정지 · M 음소거</div><div class="pt3-load" id="assetLoadText">그래픽 에셋 준비 중…</div></div></div>`;

  const picker=document.getElementById('skinPicker');
  const avatarNotice=document.createElement('div');
  avatarNotice.hidden=true;avatarNotice.style.cssText='margin:12px auto;color:#e2e8f0;text-align:center';
  const avatarPreview=document.createElement('canvas');avatarPreview.width=86;avatarPreview.height=90;
  avatarPreview.setAttribute('aria-hidden','true');avatarNotice.append(avatarPreview,document.createElement('br'),document.createTextNode('내 새싹 아바타로 도전!'));
  picker.after(avatarNotice);
  function refreshAvatarPicker(){
    const api=window.KidscadeGameAvatar,c=avatarPreview.getContext('2d');
    c.clearRect(0,0,86,90);
    const shown=!!api?.outfit&&api.drawPlatform(c,43,86,88,1,'idle',0,api.outfit);
    picker.hidden=shown;picker.style.display=shown?'none':'';
    avatarNotice.hidden=!shown;
  }
  window.KidscadeGameAvatar?.ready.then(refreshAvatarPicker).catch(()=>{});
  window.addEventListener('storage',refreshAvatarPicker);
  document.addEventListener('kidscade:storage-changed',refreshAvatarPicker);
  const canvas=document.getElementById('pt3Game'),ctx=canvas.getContext('2d');ctx.imageSmoothingEnabled=true;
  const ui={heart:document.getElementById('heartNow'),regen:document.getElementById('regenText'),height:document.getElementById('heightNow'),best:document.getElementById('heightBest'),fall:document.getElementById('fallNow'),zone:document.getElementById('zoneNow'),mode:document.getElementById('modeText'),menu:document.getElementById('menu'),start:document.getElementById('startBtn'),practice:document.getElementById('practiceChk'),easy:document.getElementById('easyChk'),pause:document.getElementById('pauseBtn'),restart:document.getElementById('restartBtn'),mute:document.getElementById('muteBtn'),toast:document.getElementById('toast'),load:document.getElementById('assetLoadText'),zoneBanner:document.getElementById('zoneBanner'),pauseScreen:document.getElementById('pauseScreen')};
  function updateLoadText(){if(!ui.load)return;ui.load.textContent=!assetsReady?'그래픽 에셋 준비 중…':assetsFailed?`에셋 ${assetsFailed}개를 못 불러와 일부는 대체 그래픽으로 표시됩니다.`:'Kenney 플랫포머 에셋 준비 완료'}
  updateLoadText();

  const W=900,H=540,WORLD_W=900,PX_PER_M=44,MAX_HEARTS=3,REGEN_TIME=180,LEFT=38,RIGHT=862;
  const zones=[{min:0,name:'성문',note:'기본 몬스터와 발판 익히기',top:'#284d79',mid:'#182744',bottom:'#17172d',tile:'castle'},{min:120,name:'덩굴 회랑',note:'개구리와 벌이 길을 흔듭니다',top:'#1b4d57',mid:'#17363c',bottom:'#162532',tile:'grass'},{min:260,name:'빙결 탑',note:'좁은 발판과 유령을 조심하세요',top:'#243d68',mid:'#172747',bottom:'#13192f',tile:'snow'},{min:420,name:'용암 첨탑',note:'회전 함정과 긴 벌레의 최종 구간',top:'#59253a',mid:'#341b31',bottom:'#1d142a',tile:'stone'}];
  const zoneAt=m=>{let z=zones[0];for(const c of zones)if(m>=c.min)z=c;return z}; const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)); const meter=y=>Math.max(0,Math.floor((-y-22)/PX_PER_M));
  const bestLoad=()=>{try{return Number(localStorage.getItem('patienceTowerBestM')||0)}catch(_){return 0}},bestSave=v=>{try{localStorage.setItem('patienceTowerBestM',String(v))}catch(_){}};
  const randomSeed=()=>{if(window.crypto&&crypto.getRandomValues){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]||1}return(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0||1}; let worldSeed=randomSeed(),rng;
  function makeRng(seed){let a=seed>>>0||1;return()=>{a=(a+0x6D2B79F5)|0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296}}
  function resetRng(){rng=EMBEDDED&&window.__patienceDuelEmbedded?Math.random:makeRng(worldSeed)} const rand=(a,b)=>a+rng()*(b-a),chance=p=>rng()<p;
  const input={left:false,right:false,jump:false,jumpPressed:false,jumpReleased:false};
  const state={started:false,paused:false,practice:false,easy:false,time:0,cameraY:-440,targetCameraY:-440,shake:0,hearts:3,regenTimer:0,bestMeter:bestLoad(),runBest:0,lastCheckpoint:0,checkpoint:{x:92,y:-22,meter:0},zoneName:'성문',zoneTimer:0,muted:false};
  const hero={x:92,y:-22,prevY:-22,vx:0,vy:0,halfW:14,halfH:19,face:1,onGround:false,groundId:null,coyote:0,jumpBuffer:0,jumpHold:0,invincible:0,squash:0,skin:selectedSkin,hurt:0,trail:[]};
  const jumpPhysics=Object.freeze({
    normal:Object.freeze({launch:-590,holdAccel:700,holdTime:.17,gravity:1580,minVy:-860,maxFall:1120,spring:-760}),
    easy:Object.freeze({launch:-605,holdAccel:680,holdTime:.18,gravity:1480,minVy:-880,maxFall:1080,spring:-780})
  });
  const movePhysics=Object.freeze({
    normal:Object.freeze({groundAccel:3950,iceAccel:1550,airAccel:2450,maxSpeed:326,groundFriction:.80,iceFriction:.985,airFriction:.992}),
    easy:Object.freeze({groundAccel:3950,iceAccel:1550,airAccel:2450,maxSpeed:345,groundFriction:.80,iceFriction:.985,airFriction:.992})
  });
  const duelOpponent={active:false,x:92,y:-22,targetX:92,targetY:-22,vx:0,vy:0,face:1,skin:'pink',onGround:false,nickname:'상대',lastAt:0};
  function setOpponentPose(pose){
    if(!EMBEDDED||!pose||!Number.isFinite(Number(pose.x))||!Number.isFinite(Number(pose.y))){duelOpponent.active=false;return}
    const x=clamp(Number(pose.x),LEFT,RIGHT),y=clamp(Number(pose.y),-100000,500);
    if(!duelOpponent.active||Math.hypot(duelOpponent.x-x,duelOpponent.y-y)>520){duelOpponent.x=x;duelOpponent.y=y}
    duelOpponent.active=true;duelOpponent.targetX=x;duelOpponent.targetY=y;
    duelOpponent.vx=clamp(Number(pose.vx)||0,-1200,1200);duelOpponent.vy=clamp(Number(pose.vy)||0,-1600,1600);
    duelOpponent.face=Number(pose.face)<0?-1:1;duelOpponent.skin=skinDefs[pose.skin]?pose.skin:'pink';
    duelOpponent.outfit=window.KidscadeGameAvatar?.outfitCode(pose.outfit)||null;
    duelOpponent.onGround=Boolean(pose.onGround);duelOpponent.nickname=String(pose.nickname||'상대').slice(0,12);duelOpponent.lastAt=performance.now();
  }
  function updateDuelOpponent(dt){
    if(!duelOpponent.active)return;
    const t=1-Math.pow(.004,dt);
    duelOpponent.x+=(duelOpponent.targetX-duelOpponent.x)*t;
    duelOpponent.y+=(duelOpponent.targetY-duelOpponent.y)*t;
    if(performance.now()-duelOpponent.lastAt>3200)duelOpponent.active=false;
  }
  function getDuelPose(){const outfit=window.KidscadeGameAvatar?.outfit;return{x:hero.x,y:hero.y,vx:hero.vx,vy:hero.vy,face:hero.face,skin:hero.skin,onGround:hero.onGround,...(outfit?{outfit}:{})}}

  let platforms=[],hazards=[],enemies=[],pickups=[],particles=[],nextId=1,topY=0,lastPlat=null;const byId=new Map();
  function addPlatform(x,y,w,type='normal',extra={}){const p={id:nextId++,x,y,w,h:18,type,baseX:x,prevX:x,range:extra.range||0,speed:extra.speed||0,phase:extra.phase??rand(0,Math.PI*2),active:true,touched:false,timer:0,respawn:0,zone:extra.zone||zoneAt(meter(y)).tile};platforms.push(p);byId.set(p.id,p);return p}
  const addEnemy=(type,p,offset,speed=1)=>enemies.push({id:nextId++,type,platformId:p.id,offset,phase:rand(0,Math.PI*2),speed}); const addHazard=(p,offset)=>hazards.push({id:nextId++,platformId:p.id,offset});
  function populate(p,m){if(p.type==='ground'||p.w<86||m<18)return;let c=m<90?.17:m<220?.27:m<420?.35:.42;if(['moving','crumble','cloud'].includes(p.type))c*=.58;if(chance(c)){const pool=m<90?['snail','slime','slimeGreen']:m<220?['slime','frog','snail','bee']:m<420?['frog','bee','ghost','bat','worm']:['ghost','spinner','worm','bee','bat'];addEnemy(pool[Math.floor(rng()*pool.length)],p,rand(22,Math.max(23,p.w-22)),rand(.72,1.38))}else if(m>45&&chance(m>360?.17:.11))addHazard(p,rand(22,Math.max(23,p.w-22)));if(m>55&&chance(.025))pickups.push({id:nextId++,platformId:p.id,offset:rand(28,Math.max(29,p.w-28)),phase:rand(0,Math.PI*2),active:true})}
  function typeAt(m){const r=rng();if(m>420&&r<.16)return'cloud';if(m>300&&r<.30)return'crumble';if(m>240&&r<.42)return'ice';if(m>155&&r<.54)return'moving';if(m>80&&r<.64)return'spring';return'normal'}
  function generateUntil(target){while(topY>target){const m=meter(topY),d=clamp(m/560,0,1);let gap=rand(80,112+d*34);if(m>260)gap=rand(92,140);if(m>420)gap=rand(96,147);const y=topY-gap;let w=clamp(rand(160-d*72,226-d*98),74,226);if(m>320&&chance(.18))w=rand(70,96);let center=lastPlat.x+lastPlat.w/2+rand(-(245-d*15),(245-d*15));center=clamp(center,LEFT+44+w/2,RIGHT-44-w/2);let x=center-w/2,type=typeAt(m),extra={};if(type==='moving'){w=clamp(w+12,100,180);x=clamp(x,LEFT+95,RIGHT-95-w);extra.range=rand(36,92);extra.speed=rand(.72,1.2)}if(type==='cloud')w=clamp(w,104,165);const p=addPlatform(x,y,w,type,extra);populate(p,m);lastPlat={x,y,w};topY=y}}
  function resetWorld(){resetRng();platforms=[];hazards=[];enemies=[];pickups=[];particles=[];nextId=1;byId.clear();addPlatform(-40,0,980,'ground',{zone:'castle'});addPlatform(58,-94,172);addPlatform(278,-190,152);const p=addPlatform(540,-295,182);lastPlat={x:p.x,y:p.y,w:p.w};topY=p.y;generateUntil(EMBEDDED?-36000:-9000)}
  function burst(x,y,color='#dce8f8',n=6){for(let i=0;i<n;i++)particles.push({x,y,vx:(Math.random()-.5)*190,vy:-30-Math.random()*140,life:.3+Math.random()*.4,size:2+Math.random()*3,color})}
  let seasonRunBest=0;
  function seasonTowerStart(){seasonRunBest=0;window.KidscadeGame?.beginSeasonRun?.(!EMBEDDED&&!state.practice&&!state.easy);}
  function damage(text,sx){if(hero.invincible>0||!state.started)return;state.hearts--;state.regenTimer=0;hero.invincible=1.35;hero.hurt=.38;state.shake=.48;hero.vx=(hero.x<sx?-1:1)*250;hero.vy=-300;toast(text);noise();burst(hero.x,hero.y,'#ff7995',9);if(state.hearts<=0){window.KidscadeGame?.finishSeasonRun?.(seasonRunBest,{completed:true,practice:state.practice,easy:state.easy,duel:EMBEDDED,hearts:0,height:seasonRunBest});seasonTowerStart();state.hearts=3;respawn();toast(state.practice&&state.checkpoint.meter>0?'체크포인트에서 다시 시작':'생명을 모두 잃어 입구로 돌아갑니다')}}
  function respawn(){const p=state.practice&&state.checkpoint.meter>0?state.checkpoint:{x:92,y:-22};hero.x=p.x;hero.y=p.y;hero.prevY=p.y;hero.vx=hero.vy=0;hero.onGround=false;hero.groundId=null;hero.invincible=1.5;hero.hurt=.4;state.targetCameraY=Math.min(-440,hero.y-H*.56)}
  function updatePlatforms(dt){for(const p of platforms){p.prevX=p.x;if(p.type==='moving')p.x=p.baseX+Math.sin(state.time*p.speed+p.phase)*p.range;if(['crumble','cloud'].includes(p.type)&&p.touched&&p.active){p.timer+=dt;if(p.timer>(p.type==='cloud'?1.05:.78)){p.active=false;p.respawn=0;burst(p.x+p.w/2,p.y)}}if(!p.active&&['crumble','cloud'].includes(p.type)){p.respawn+=dt;if(p.respawn>5.5){p.active=true;p.touched=false;p.timer=p.respawn=0}}}}
  function checkpoint(p){if(!state.practice||!p.active||['crumble','cloud','spring'].includes(p.type))return;const m=meter(hero.y);if(m>=state.lastCheckpoint+50){const mark=Math.floor(m/50)*50;state.lastCheckpoint=mark;state.checkpoint={x:clamp(hero.x,LEFT+30,RIGHT-30),y:hero.y,meter:mark};toast(`${mark}m 체크포인트 저장`)}}
  function updateHero(dt){hero.prevY=hero.y;if(hero.invincible>0)hero.invincible-=dt;if(hero.hurt>0)hero.hurt-=dt;const ground=byId.get(hero.groundId);if(hero.onGround&&ground?.type==='moving')hero.x+=ground.x-ground.prevX;const axis=(input.right?1:0)-(input.left?1:0);if(axis)hero.face=axis;const mp=state.easy?movePhysics.easy:movePhysics.normal;const accel=hero.onGround?(ground?.type==='ice'?mp.iceAccel:mp.groundAccel):mp.airAccel;hero.vx+=axis*accel*dt;if(!axis){const friction=hero.onGround?(ground?.type==='ice'?mp.iceFriction:mp.groundFriction):mp.airFriction;hero.vx*=Math.pow(friction,dt*60);if(hero.onGround&&Math.abs(hero.vx)<6)hero.vx=0}hero.vx=clamp(hero.vx,-mp.maxSpeed,mp.maxSpeed);if(input.jumpPressed)hero.jumpBuffer=state.easy?.20:.15;else hero.jumpBuffer=Math.max(0,hero.jumpBuffer-dt);hero.coyote=hero.onGround?(state.easy?.18:.13):Math.max(0,hero.coyote-dt);if(hero.jumpBuffer>0&&hero.coyote>0){const jp=state.easy?jumpPhysics.easy:jumpPhysics.normal;hero.jumpBuffer=hero.coyote=0;hero.onGround=false;hero.groundId=null;hero.vy=jp.launch;hero.jumpHold=jp.holdTime;hero.squash=-.6;beep(420)}const jp=state.easy?jumpPhysics.easy:jumpPhysics.normal;if(input.jump&&hero.jumpHold>0&&hero.vy<0){hero.vy-=jp.holdAccel*dt;hero.jumpHold-=dt}if(input.jumpReleased&&hero.vy<-150){hero.vy*=.55;hero.jumpHold=0}input.jumpPressed=input.jumpReleased=false;hero.vy=clamp(hero.vy+jp.gravity*dt,jp.minVy,jp.maxFall);const prevBottom=hero.prevY+hero.halfH;hero.x=clamp(hero.x+hero.vx*dt,LEFT+hero.halfW,RIGHT-hero.halfW);hero.y+=hero.vy*dt;const newBottom=hero.y+hero.halfH;hero.onGround=false;hero.groundId=null;if(hero.vy>=0){let land=null;for(const p of platforms){const verticalGrace=state.easy?12:8;if(!p.active||prevBottom>p.y+verticalGrace||newBottom<p.y-verticalGrace)continue;const horizontalGrace=state.easy?7:4,l=hero.x-hero.halfW-horizontalGrace,r=hero.x+hero.halfW+horizontalGrace,overlap=Math.min(r,p.x+p.w)-Math.max(l,p.x);if(overlap<(state.easy?1:3))continue;if(!land||p.y<land.y)land=p}if(land){hero.y=land.y-hero.halfH;hero.vy=0;hero.onGround=true;hero.groundId=land.id;hero.coyote=state.easy?.16:.11;if(land.type==='spring'){hero.onGround=false;hero.groundId=null;hero.vy=jp.spring;beep(690)}else if(['crumble','cloud'].includes(land.type))land.touched=true;checkpoint(land)}}hero.squash+=(0-hero.squash)*(1-Math.pow(.001,dt));const m=meter(hero.y);seasonRunBest=Math.max(seasonRunBest,m);state.runBest=Math.max(state.runBest,m);if(m>=20&&!state.rewardReported){state.rewardReported=true;try{window.KidscadeGame?.milestone?.('wardrobe_goal',{completed:true});}catch(_){}}if(m>state.bestMeter){state.bestMeter=m;bestSave(m)}const z=zoneAt(m);if(z.name!==state.zoneName){state.zoneName=z.name;state.zoneTimer=2.4;ui.zoneBanner.querySelector('b').textContent=z.name;ui.zoneBanner.querySelector('span').textContent=z.note;ui.zoneBanner.classList.add('show')}if(state.zoneTimer>0&&(state.zoneTimer-=dt)<=0)ui.zoneBanner.classList.remove('show');if(hero.y>140){damage('바닥까지 추락',hero.x);respawn()}if(!EMBEDDED&&topY>state.cameraY-5400)generateUntil(state.cameraY-10500);state.targetCameraY=Math.min(-440,hero.y-H*.56);state.cameraY+=(state.targetCameraY-state.cameraY)*(1-Math.pow(.035,dt*60));hero.trail.push({x:hero.x,y:hero.y,life:.24,skin:hero.skin});if(hero.trail.length>14)hero.trail.shift();for(const t of hero.trail)t.life-=dt;hero.trail=hero.trail.filter(t=>t.life>0)}
  function enemyPose(e){const p=byId.get(e.platformId);if(!p?.active)return null;const t=state.time*e.speed+e.phase;if(['snail','slime','slimeGreen'].includes(e.type)){const span=Math.max(8,p.w-44),u=(Math.sin(t*.9)+1)/2;return{x:p.x+22+span*u,y:p.y-18,w:34,h:30,flip:Math.cos(t*.9)<0}}if(e.type==='frog')return{x:p.x+clamp(e.offset,24,p.w-24),y:p.y-18-Math.max(0,Math.sin(t*1.75))*34,w:38,h:34};if(e.type==='bee'||e.type==='bat')return{x:p.x+p.w/2+Math.sin(t*1.15)*Math.min(72,p.w*.48),y:p.y-65+Math.sin(t*2.2)*18,w:40,h:34,flip:Math.cos(t*1.15)<0};if(e.type==='ghost')return{x:p.x+p.w/2+Math.sin(t*.72)*Math.min(62,p.w*.42),y:p.y-54+Math.sin(t*1.5)*22,w:42,h:44};if(e.type==='worm')return{x:p.x+clamp(e.offset,22,p.w-22),y:p.y-30,w:30,h:48};if(e.type==='spinner')return{x:p.x+p.w/2+Math.sin(t*.9)*Math.min(55,p.w*.35),y:p.y-46,w:42,h:42,rot:t*2.8}}
  const hit=(a,b,aw,ah,bw,bh)=>Math.abs(a.x-b.x)*2<aw+bw&&Math.abs(a.y-b.y)*2<ah+bh;
  function collisions(){const me={x:hero.x,y:hero.y},pw=hero.halfW*2*(state.easy?.74:.86),ph=hero.halfH*2*(state.easy?.78:.90);for(const h of hazards){const p=byId.get(h.platformId);if(!p?.active)continue;const q={x:p.x+clamp(h.offset,20,p.w-20),y:p.y-10};if(hit(me,q,pw,ph,24,13))damage('가시에 찔렸습니다',q.x)}for(const e of enemies){const q=enemyPose(e);if(q&&hit(me,q,pw,ph,q.w*(state.easy?.54:.68),q.h*(state.easy?.54:.68)))damage('몬스터에 부딪혔습니다',q.x)}for(const it of pickups){const p=byId.get(it.platformId);if(!it.active||!p?.active)continue;const q={x:p.x+clamp(it.offset,18,p.w-18),y:p.y-44+Math.sin(state.time*3+it.phase)*5};if(hit(me,q,pw,ph,26,26)){it.active=false;state.hearts=Math.min(3,state.hearts+1);toast('생명 회복!');burst(q.x,q.y,'#8ff0bc',10)}}}
  function update(dt){if(!state.started||state.paused)return;state.time+=dt;if(state.shake>0)state.shake-=dt;updatePlatforms(dt);updateHero(dt);updateDuelOpponent(dt);collisions();for(const p of particles){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=460*dt}particles=particles.filter(p=>p.life>0);if(state.hearts<3&&(state.regenTimer+=dt)>=REGEN_TIME){state.hearts++;state.regenTimer=0}updateHud()}
  function updateHud(){const m=meter(hero.y);ui.heart.textContent='♥'.repeat(state.hearts)+'♡'.repeat(3-state.hearts);ui.height.textContent=`${m}m`;ui.best.textContent=`${state.bestMeter}m`;ui.fall.textContent=`${Math.max(0,state.runBest-m)}m`;ui.zone.textContent=zoneAt(m).name;ui.mode.textContent=state.practice?'연습':'분노';if(state.hearts<3){const s=Math.ceil(REGEN_TIME-state.regenTimer);ui.regen.textContent=`(+${Math.floor(s/60)}:${String(s%60).padStart(2,'0')})`}else ui.regen.textContent=''}
  function img(src,x,y,w,h,flip=false,alpha=1,rot=0){const im=getImage(src);if(!im)return false;ctx.save();ctx.globalAlpha=alpha;ctx.translate(x,y);if(rot)ctx.rotate(rot);if(flip)ctx.scale(-1,1);ctx.drawImage(im,-w/2,-h/2,w,h);ctx.restore();return true}
  function background(){const z=zoneAt(meter(state.cameraY+H*.45)),g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,z.top);g.addColorStop(.55,z.mid);g.addColorStop(1,z.bottom);ctx.fillStyle=g;ctx.fillRect(0,0,W,H);const bg=getImage(assets.bg);if(bg){ctx.save();ctx.globalAlpha=.07;for(let y=-100;y<H+150;y+=120)for(let x=70;x<W;x+=260)ctx.drawImage(bg,x,y,160,110);ctx.restore()}}
  function drawPlatform(p){if(!p.active)return;const sy=p.y-state.cameraY;if(sy<-80||sy>H+80)return;let src=assets.tile[p.zone]||assets.tile.castle;if(p.type==='cloud')src=assets.item.cloud1;const im=getImage(src);if(p.type==='cloud'&&im){for(let x=p.x;x<p.x+p.w;x+=58)ctx.drawImage(im,x,sy-17,62,38);return}ctx.fillStyle='rgba(0,0,0,.25)';ctx.fillRect(p.x+3,sy+7,p.w,p.h+6);if(im){for(let x=p.x;x<p.x+p.w;x+=48)ctx.drawImage(im,x,sy-5,Math.min(52,p.x+p.w-x),32)}else{ctx.fillStyle='#527b67';ctx.fillRect(p.x,sy,p.w,24)}if(p.type==='spring')img(assets.item.spring,p.x+p.w/2,sy-16,34,32);if(p.type==='ice'){ctx.fillStyle='rgba(180,236,255,.28)';ctx.fillRect(p.x,sy,p.w,20)}if(p.type==='crumble'){ctx.strokeStyle='rgba(65,34,28,.55)';ctx.beginPath();ctx.moveTo(p.x+p.w*.35,sy);ctx.lineTo(p.x+p.w*.5,sy+19);ctx.stroke()}if(p.type==='moving'){ctx.strokeStyle='rgba(115,238,255,.28)';ctx.beginPath();ctx.moveTo(p.baseX-p.range,sy+30);ctx.lineTo(p.baseX+p.range+p.w,sy+30);ctx.stroke()}}
  function enemySrc(type,alt){return alt?(assets.enemy[type+'2']||assets.enemy[type]):assets.enemy[type]}
  function drawAvatar(actor,pose,outfit){
    const name=pose==='walk1'||pose==='walk2'?'walk':pose;
    const step=name==='jump'?Math.max(0,Math.min(7,Math.round((actor.vy+590)/180))):Math.floor(state.time*10)%8;
    return window.KidscadeGameAvatar?.drawPlatform(ctx,0,29,64,1,name,step,outfit)===true;
  }
  function drawDuelOpponent(){
    if(!EMBEDDED||!duelOpponent.active)return;
    const sy=duelOpponent.y-state.cameraY,x=clamp(duelOpponent.x,LEFT+28,RIGHT-28);
    if(sy<-42||sy>H+42){
      const top=sy<0,ey=top?68:H-76;
      ctx.save();ctx.globalAlpha=.92;ctx.fillStyle='rgba(42,14,30,.82)';ctx.strokeStyle='#fb7185';ctx.lineWidth=2;
      ctx.beginPath();ctx.roundRect(x-48,ey-14,96,28,9);ctx.fill();ctx.stroke();
      ctx.fillStyle='#ffd8e0';ctx.font='700 11px system-ui';ctx.textAlign='center';ctx.fillText((top?'▲ ':'▼ ')+duelOpponent.nickname+' '+meter(duelOpponent.y)+'m',x,ey+4);ctx.restore();return;
    }
    const pose=!duelOpponent.onGround?'jump':Math.abs(duelOpponent.vx)>18?(Math.floor(state.time*12)%2?'walk1':'walk2'):'stand';
    const src=player[duelOpponent.skin]?.[pose]||player.pink?.stand;
    ctx.save();ctx.globalAlpha=.78;ctx.translate(duelOpponent.x,sy);ctx.scale(duelOpponent.face<0?-1:1,1);ctx.shadowColor='#fb7185';ctx.shadowBlur=15;
    if(!drawAvatar(duelOpponent,pose,duelOpponent.outfit||null)&&!img(src,0,0,54,58)){ctx.fillStyle='#fb7185';ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill()}ctx.restore();
    ctx.save();ctx.font='800 10px system-ui';ctx.textAlign='center';const label=duelOpponent.nickname||'상대',w=Math.max(42,ctx.measureText(label).width+14);
    ctx.fillStyle='rgba(54,17,35,.82)';ctx.strokeStyle='#fb7185';ctx.lineWidth=1.5;ctx.beginPath();ctx.roundRect(duelOpponent.x-w/2,sy-43,w,19,7);ctx.fill();ctx.stroke();ctx.fillStyle='#ffe1e7';ctx.fillText(label,duelOpponent.x,sy-30);ctx.restore();
  }
  function draw(){background();let sx=0,sy=0;if(state.shake>0){sx=(Math.random()-.5)*8;sy=(Math.random()-.5)*8}ctx.save();ctx.translate(sx,sy);for(const p of platforms)drawPlatform(p);for(const h of hazards){const p=byId.get(h.platformId);if(p?.active)img(assets.item.spikes,p.x+clamp(h.offset,20,p.w-20),p.y-state.cameraY-10,40,22)}const alt=Math.floor(state.time*7)%2===0;for(const e of enemies){const q=enemyPose(e);if(q&&q.y-state.cameraY>-70&&q.y-state.cameraY<H+80)img(enemySrc(e.type,alt),q.x,q.y-state.cameraY,q.w,q.h,q.flip,e.type==='ghost'?.78:1,q.rot||0)}for(const it of pickups){const p=byId.get(it.platformId);if(it.active&&p?.active)img(assets.item.heart,p.x+clamp(it.offset,18,p.w-18),p.y-state.cameraY-44+Math.sin(state.time*3+it.phase)*5,26,26)}if(state.practice&&state.checkpoint.meter>0)img(EMBEDDED?assets.item.flagBlue:assets.item.flagGreen,state.checkpoint.x,state.checkpoint.y-state.cameraY-26,38,48);for(const t of hero.trail){ctx.save();ctx.globalAlpha=Math.max(0,t.life/.2)*.18;ctx.fillStyle=skinDefs[t.skin].glow;ctx.beginPath();ctx.arc(t.x,t.y-state.cameraY,9,0,Math.PI*2);ctx.fill();ctx.restore()}drawDuelOpponent();if(!(hero.invincible>0&&Math.floor(state.time*18)%2===0)){let pose=hero.hurt>0?'hurt':!hero.onGround?'jump':Math.abs(hero.vx)>18?(Math.floor(state.time*12)%2?'walk1':'walk2'):'stand';const src=player[hero.skin][pose];ctx.save();ctx.translate(hero.x,hero.y-state.cameraY);ctx.scale(hero.face<0?-1:1,1);ctx.shadowColor=skinDefs[hero.skin].glow;ctx.shadowBlur=10;if(!drawAvatar(hero,pose,window.KidscadeGameAvatar?.outfit||null)&&!img(src,0,0,54,58)) {ctx.fillStyle=skinDefs[hero.skin].glow;ctx.beginPath();ctx.arc(0,0,18,0,Math.PI*2);ctx.fill()}ctx.restore()}for(const p of particles){ctx.save();ctx.globalAlpha=Math.max(0,p.life/.7);ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y-state.cameraY,p.size,0,Math.PI*2);ctx.fill();ctx.restore()}ctx.restore()}

  let audioCtx=null,masterGain=null;function initAudio(){if(audioCtx)return;try{audioCtx=new(window.AudioContext||window.webkitAudioContext)();masterGain=audioCtx.createGain();masterGain.gain.value=state.muted?0:.16;masterGain.connect(audioCtx.destination)}catch(_){}}function beep(freq=440){if(!audioCtx||state.muted)return;const o=audioCtx.createOscillator(),g=audioCtx.createGain(),t=audioCtx.currentTime;o.type='square';o.frequency.value=freq;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.035,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.06);o.connect(g);g.connect(masterGain);o.start(t);o.stop(t+.08)}function noise(){if(!audioCtx||state.muted)return;beep(120)}function toast(t){ui.toast.textContent=t;ui.toast.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>ui.toast.classList.remove('show'),1500)}
  function start(){initAudio();if(!EMBEDDED)worldSeed=randomSeed();Object.assign(state,{started:true,paused:false,practice:Boolean(ui.practice.checked)&&!EMBEDDED,easy:Boolean(ui.easy.checked)&&!EMBEDDED,time:0,cameraY:-440,targetCameraY:-440,shake:0,hearts:3,regenTimer:0,runBest:0,lastCheckpoint:0,checkpoint:{x:92,y:-22,meter:0},zoneName:'성문',zoneTimer:0});seasonTowerStart();Object.assign(hero,{x:92,y:-22,prevY:-22,vx:0,vy:0,face:1,onGround:false,groundId:null,coyote:0,jumpBuffer:0,invincible:0,hurt:0,trail:[],skin:selectedSkin});resetWorld();ui.menu.classList.add('hidden');updateHud();toast(EMBEDDED?'대전 시작!':'탑 등반 시작!')}
  function restart(){if(state.started){state.started=false;start()}} function pause(){if(!state.started)return;state.paused=!state.paused;ui.pause.textContent=state.paused?'▶':'⏸';ui.pauseScreen.classList.toggle('show',state.paused)} function mute(v){state.muted=v;ui.mute.textContent=v?'🔇':'🔊';if(masterGain)masterGain.gain.setTargetAtTime(v?0:.16,audioCtx.currentTime,.02)}
  ui.start.addEventListener('click',start);ui.pause.addEventListener('click',pause);ui.restart.addEventListener('click',restart);ui.mute.addEventListener('click',()=>{initAudio();mute(!state.muted)});document.getElementById('duelBtn')?.addEventListener('click',()=>location.href='/games/patience-tower-duel/');
  document.querySelectorAll('.pt3-skin').forEach(b=>b.addEventListener('click',()=>{if(state.started)return;selectedSkin=b.dataset.skin;hero.skin=selectedSkin;try{localStorage.setItem('patienceTowerSkinV3',selectedSkin)}catch(_){}document.querySelectorAll('.pt3-skin').forEach(x=>x.classList.toggle('selected',x===b))}));
  function setKey(code,down){if(code==='ArrowLeft'||code==='KeyA')input.left=down;if(code==='ArrowRight'||code==='KeyD')input.right=down;if(code==='Space'||code==='ArrowUp'||code==='KeyW'){if(down&&!input.jump)input.jumpPressed=true;if(!down&&input.jump)input.jumpReleased=true;input.jump=down}}
  document.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','Space','KeyA','KeyD','KeyW','KeyP','KeyR','KeyM','Enter'].includes(e.code)){e.preventDefault();e.stopPropagation()}if(e.code==='Enter'&&!state.started)start();if(e.code==='KeyP'&&state.started&&!EMBEDDED)pause();if(e.code==='KeyR'&&state.started&&!EMBEDDED)restart();if(e.code==='KeyM')mute(!state.muted);setKey(e.code,true)},true);document.addEventListener('keyup',e=>setKey(e.code,false),true);window.addEventListener('blur',()=>Object.assign(input,{left:false,right:false,jump:false,jumpPressed:false,jumpReleased:false}));
  document.querySelectorAll('[data-ptkey]').forEach(b=>{const k=b.dataset.ptkey,on=e=>{e.preventDefault();if(k==='left')input.left=true;if(k==='right')input.right=true;if(k==='jump'){if(!input.jump)input.jumpPressed=true;input.jump=true}},off=e=>{e.preventDefault();if(k==='left')input.left=false;if(k==='right')input.right=false;if(k==='jump'){if(input.jump)input.jumpReleased=true;input.jump=false}};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('pointerleave',off)});
  let last=performance.now();function loop2(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;update(dt);draw();nativeRAF(loop2)}resetRng();resetWorld();updateHud();draw();nativeRAF(loop2);preloadPromise.then(draw);window.__patienceTowerRework=Object.freeze({version:VERSION,embedded:EMBEDDED,get skin(){return selectedSkin},getPose:getDuelPose,setOpponentPose});
})();
