import {survival as E} from './survival-sim.mjs';
const old=document.getElementById('app');old.hidden=true;old.style.display='none';
const css=document.createElement('link');css.rel='stylesheet';css.href=new URL('./survival.css',import.meta.url).href;document.head.append(css);
const root=document.createElement('main');root.id='survival';root.innerHTML=`
  <canvas id="sv-sea" aria-label="무한 해전 바다"></canvas>
  <header class="sv-hud"><div><small>이순신 · 무한 해전</small><strong id="sv-round">1차 교전</strong></div><div class="sv-life"><span id="sv-hp"></span><progress id="sv-health" value="1" max="1"></progress></div><div id="sv-time">00:40</div><div id="sv-coins">군자금 9</div><button id="sv-pause" type="button">정지</button></header>
  <div id="sv-note" class="sv-note">좌우에 적을 두면 자동 포격</div>
  <div id="sv-pad" class="sv-pad" role="group" aria-label="이동 조이스틱"><div id="sv-knob"></div></div>
  <div id="sv-modal" class="sv-modal">
    <section class="sv-shop" id="sv-shop" aria-labelledby="sv-title">
      <div class="sv-shophead"><div><small>수군 정비소 · 가상 해전</small><h1 id="sv-title" tabindex="-1">출전 준비</h1><p id="sv-shopstats"></p></div><a class="sv-btn" href="?">역사 캠페인</a></div>
      <div class="sv-ship-choice" id="sv-ship-choice"><span>기함 선택</span><button data-ship="panokseon" type="button">판옥선 · 기동형</button><button data-ship="turtle" type="button">거북선 · 방어형</button></div>
      <div class="sv-layout"><section><h2>무장 상점</h2><p>장비를 고른 뒤 빈 슬롯을 누르세요. 같은 Ⅰ등급 장비에 구매하면 합성됩니다.</p><div id="sv-offers" class="sv-offers"></div><div class="sv-actions"><button id="sv-reroll" type="button"></button><button id="sv-heal" type="button">수리 +45 · 2전</button></div></section>
      <section><h2>내 기함 · 무장 배치</h2><p>장착 슬롯을 고른 후 다른 슬롯을 누르면 이동·교환·합성됩니다.</p><div class="sv-deck"><div id="sv-port" class="sv-side" aria-label="좌현 화포"></div><div class="sv-hull" aria-hidden="true"><span>선수</span><div>水<br>軍</div><span>선미</span></div><div id="sv-starboard" class="sv-side" aria-label="우현 화포"></div></div><div id="sv-support" class="sv-support"></div><div id="sv-synergy" class="sv-synergy"></div><div class="sv-actions"><button id="sv-sell" type="button">선택 장비 판매</button><button id="sv-cancel" type="button">선택 해제</button></div></section></div>
      <p id="sv-message" class="sv-message" role="status" aria-live="polite"></p>
      <footer class="sv-footer"><span>40~50초 생존 · 3차마다 지휘선 격파 · WASD/방향키 또는 조이스틱</span><button id="sv-start" class="sv-primary" type="button">출전하기 →</button></footer>
    </section>
    <section id="sv-result" class="sv-result" hidden><small>무한 해전</small><h1 id="sv-result-title"></h1><p id="sv-result-text"></p><button id="sv-continue" class="sv-primary" type="button"></button><a class="sv-btn" href="?">역사 캠페인</a></section>
  </div>`;
document.body.append(root);
const $=id=>document.getElementById('sv-'+id), canvas=$('sea'),ctx=canvas.getContext('2d',{alpha:false});
const key='kidscade.yi_sun_sin.survival.best.v1';let best=0;try{best=Math.max(0,Number(localStorage.getItem(key))||0)}catch{}
let game=E.create(Date.now()),selection=null,message='',lastMode='',lastHud=0,previous=performance.now(),w=1,h=1,dpr=1,zoom=1;
const keys=new Set(),pad={id:null,x:0,y:0};
const roman=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ'];
const itemHint={rapid:'빠른 연사',heavy:'강력한 폭발',scatter:'부채꼴 산탄',fire:'화염 지속 피해',arrow:'세 발 동시 발사',balanced:'균형 잡힌 화포',armor:'최대 내구도 +35',oars:'항해 속도 +12%',crew:'장전 속도 +12%',repair:'교전 종료 수리 +8'};
function resetInput(){keys.clear();pad.id=null;pad.x=pad.y=0;$('knob').style.transform='translate(-50%,-50%)';}
function setMessage(t){message=t;$('message').textContent=t;}
function select(s){selection=s;renderShop();}
function slotButton(i){const item=game.slots[i],b=document.createElement('button');b.type='button';b.className='sv-slot'+(selection?.type==='slot'&&selection.i===i?' chosen':'');const active=selection?.type==='offer'?game.offers[selection.i]:null;
 if(active&&E.items[active].type===E.slotType(i)&&(!item||(item.id===active&&item.tier===1)))b.classList.add('target');
 const label=i<3?'좌현 '+(i+1):i<6?'우현 '+(i-2):'지원 '+(i-5);
 b.textContent=item?label+' · '+roman[item.tier]+' '+E.items[item.id].name:label+' · 빈 슬롯';b.setAttribute('aria-label',b.textContent);
 b.onclick=()=>{if(selection?.type==='offer'){const ok=E.buy(game,selection.i,i);setMessage(ok?'장비 장착 완료!':'장착 위치, 합성 등급 또는 군자금을 확인하세요.');if(ok)selection=null;}
 else if(selection?.type==='slot'){if(selection.i===i)selection=null;else{const ok=E.move(game,selection.i,i);setMessage(ok?'배치를 변경했습니다.':'화포와 지원 장비는 서로 바꿀 수 없어요.');if(ok)selection=null;}}
 else if(item)selection={type:'slot',i};else setMessage('상점에서 장비를 먼저 선택하세요.');renderShop();};return b;}
function renderShop(){
 const st=E.stats(game);$('title').textContent=game.wave===1?'첫 출전 준비':game.wave+'차 교전 준비';
 $('shopstats').textContent='군자금 '+game.coins+'전 · 내구도 '+Math.ceil(game.hp)+' / '+st.maxHp+' · 최고 '+best+'차';
 $('ship-choice').hidden=game.cleared!==0||game.seconds>0;for(const b of $('ship-choice').querySelectorAll('button')){b.classList.toggle('chosen',b.dataset.ship===game.ship);b.setAttribute('aria-pressed',String(b.dataset.ship===game.ship));}
 $('offers').replaceChildren();game.offers.forEach((id,i)=>{const b=document.createElement('button');b.type='button';b.className='sv-offer'+(selection?.type==='offer'&&selection.i===i?' chosen':'');if(!id){b.textContent='구매 완료';b.disabled=true;}else{const item=E.items[id];b.innerHTML='<strong></strong><small></small><span></span>';b.querySelector('strong').textContent=item.name+' Ⅰ';b.querySelector('small').textContent=item.family+' · '+itemHint[id]+(item.type==='gun'?' · '+item.damage+'×'+item.count:'');b.querySelector('span').textContent=E.price(id)+'전';b.disabled=game.coins<E.price(id);b.onclick=()=>{setMessage('장착할 슬롯을 선택하세요.');select({type:'offer',i});};}$('offers').append(b);});
 for(const [id,indices] of [['port',[0,1,2]],['starboard',[3,4,5]],['support',[6,7]]])$(id).replaceChildren(...indices.map(slotButton));
 $('synergy').textContent='시너지 · 연사 '+st.counts.연사+'개 (장전 ×'+st.rapid.toFixed(2)+') · 중포 '+st.counts.중포+'개 (피해 ×'+st.heavy.toFixed(2)+') · 화공 '+st.counts.화공+'개 (화염 ×'+st.fire.toFixed(2)+')';
 $('reroll').textContent='다시 뽑기 · '+E.rerollCost(game)+'전';$('reroll').disabled=game.coins<E.rerollCost(game);$('heal').disabled=game.coins<2||game.hp>=st.maxHp;
 $('sell').disabled=selection?.type!=='slot';$('cancel').disabled=!selection;$('start').disabled=!game.slots.slice(0,6).some(Boolean);
 $('message').textContent=message;
}
for(const b of $('ship-choice').querySelectorAll('button'))b.onclick=()=>{if(game.seconds||game.cleared)return;const prior=E.stats(game).maxHp;game.ship=b.dataset.ship;const next=E.stats(game).maxHp;game.hp=Math.max(1,Math.min(next,game.hp+next-prior));setMessage(game.ship==='turtle'?'거북선은 느리지만 피해를 덜 받습니다.':'판옥선은 이동 속도가 빠릅니다.');renderShop();};
$('reroll').onclick=()=>{if(E.reroll(game)){selection=null;setMessage('새 장비가 도착했습니다.');renderShop();}};
$('heal').onclick=()=>{if(E.heal(game)){setMessage('선체를 수리했습니다.');renderShop();}};
$('sell').onclick=()=>{if(selection?.type==='slot'&&E.sell(game,selection.i)){selection=null;setMessage('장비를 판매했습니다.');renderShop();}};
$('cancel').onclick=()=>{selection=null;setMessage('선택 해제');renderShop();};
$('start').onclick=()=>{if(E.start(game)){selection=null;message='';resetInput();syncMode();}};
function updateBest(){if(game.cleared>best){best=game.cleared;try{localStorage.setItem(key,String(best));}catch{}}}
function syncMode(){
 if(lastMode===game.mode)return;lastMode=game.mode;resetInput();updateBest();
 const shop=game.mode==='shop',play=game.mode==='playing';$('modal').hidden=play;$('shop').hidden=!shop;$('result').hidden=shop||play;$('pad').hidden=!play;$('pause').disabled=!play;
 if(shop){renderShop();$('title').focus?.();}
 if(!shop&&!play){const paused=game.mode==='paused';$('result-title').textContent=paused?'잠시 정박':'교전 종료';$('result-text').textContent=paused?'계속하기를 누르면 같은 전투로 돌아갑니다.':'완료 '+game.cleared+'차 · 격파 '+game.kills+'척 · 전공 '+game.score+' · 최고 '+best+'차';$('continue').textContent=paused?'계속하기':'새 출전';$('continue').focus();}
}
function pause(){if(E.pause(game))syncMode();}
function resume(){if(E.resume(game)){previous=performance.now();syncMode();}}
$('pause').onclick=pause;$('continue').onclick=()=>{if(game.mode==='paused'){resume();return;}game=E.create(Date.now());selection=null;message='';syncMode();};
window.KidscadeGame?.registerPauseHandlers?.({pause,resume});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
window.addEventListener('blur',()=>{resetInput();pause();});
const movement=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD']);
window.addEventListener('keydown',e=>{if(game.mode==='playing'&&movement.has(e.code)){keys.add(e.code);e.preventDefault();}if(e.code==='Escape'&&game.mode==='playing'){e.preventDefault();pause();}});
window.addEventListener('keyup',e=>keys.delete(e.code));
function movePad(e){const r=$('pad').getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width*.36),y=(e.clientY-r.top-r.height/2)/(r.height*.36),m=Math.max(1,Math.hypot(x,y));pad.x=x/m;pad.y=y/m;$('knob').style.transform='translate(calc(-50% + '+pad.x*35+'px),calc(-50% + '+pad.y*35+'px))';}
$('pad').onpointerdown=e=>{if(game.mode!=='playing'||pad.id!==null)return;e.preventDefault();pad.id=e.pointerId;$('pad').setPointerCapture(e.pointerId);movePad(e);};
$('pad').onpointermove=e=>{if(pad.id===e.pointerId)movePad(e);};
function release(e){if(pad.id===e.pointerId){pad.id=null;pad.x=pad.y=0;$('knob').style.transform='translate(-50%,-50%)';}}
$('pad').onpointerup=release;$('pad').onpointercancel=release;$('pad').onlostpointercapture=release;
function size(){w=root.clientWidth||innerWidth;h=root.clientHeight||innerHeight;dpr=Math.min(2,devicePixelRatio||1);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);zoom=Math.max(.4,Math.min(1.15,Math.min(w/950,h/630)));}
window.addEventListener('resize',size);size();
function ship(x,y,a,r,color,player=false,hit=false,turtle=false){ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.fillStyle='#d4f0ed55';for(let i=0;i<3;i++){ctx.beginPath();ctx.ellipse(-r-8-i*10,0,8,5+i*2,0,0,Math.PI*2);ctx.fill();}
 ctx.fillStyle=hit?'#fff3cf':color;ctx.strokeStyle=player?'#f9d99b':'#4f3938';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(r*1.25,0);ctx.lineTo(r*.55,-r*.54);ctx.lineTo(-r*.9,-r*.46);ctx.lineTo(-r*1.05,0);ctx.lineTo(-r*.9,r*.46);ctx.lineTo(r*.55,r*.54);ctx.closePath();ctx.fill();ctx.stroke();
 ctx.fillStyle=turtle?'#557b72':player?'#9d643e':'#684958';ctx.fillRect(-r*.5,-r*.37,r*.95,r*.74);ctx.strokeStyle='#ead7ad88';for(let i=-2;i<=2;i++){ctx.beginPath();ctx.moveTo(i*r*.17,-r*.35);ctx.lineTo(i*r*.17,r*.35);ctx.stroke();}
 if(player){for(let i=0;i<6;i++){const p=game.slots[i];if(!p)continue;const xx=(i%3-1)*r*.55,side=i<3?-1:1;ctx.fillStyle=E.items[p.id].color;ctx.fillRect(xx-3,side<0?-r*.65:r*.36,6,r*.29);}}else{ctx.fillStyle='#f9d2b2';ctx.fillRect(-3,-r*.42,6,r*.84);}
 ctx.restore();}
function render(){
 ctx.setTransform(dpr,0,0,dpr,0,0);const grad=ctx.createLinearGradient(0,0,w,h);grad.addColorStop(0,'#1e7295');grad.addColorStop(1,'#164c70');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 const cx=Math.max(w/(2*zoom),Math.min(E.W-w/(2*zoom),game.x)),cy=Math.max(h/(2*zoom),Math.min(E.H-h/(2*zoom),game.y));
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(zoom,zoom);ctx.translate(-cx,-cy);
 ctx.strokeStyle='#9edcec25';ctx.lineWidth=1.5;for(let y=Math.max(0,Math.floor((cy-h/(2*zoom))/75)*75);y<Math.min(E.H,cy+h/(2*zoom)+75);y+=75)for(let x=Math.max(0,Math.floor((cx-w/(2*zoom))/110)*110);x<Math.min(E.W,cx+w/(2*zoom)+110);x+=110){const q=Math.sin(x*.03+y*.02+game.seconds*.8)*12;ctx.beginPath();ctx.moveTo(x+q,y);ctx.quadraticCurveTo(x+18+q,y-5,x+35+q,y);ctx.stroke();}
 ctx.strokeStyle='#addce5a0';ctx.lineWidth=5;ctx.strokeRect(0,0,E.W,E.H);
 for(const e of game.enemies){const t=E.enemyTypes[e.type];ship(e.x,e.y,e.a,t.r,t.color,false,e.hit>0);if(e.type==='boss'||e.hp<e.maxHp){ctx.fillStyle='#102838';ctx.fillRect(e.x-t.r,e.y-t.r-10,t.r*2,4);ctx.fillStyle=e.type==='boss'?'#f5ac73':'#e3b5a1';ctx.fillRect(e.x-t.r,e.y-t.r-10,t.r*2*Math.max(0,e.hp/e.maxHp),4);}}
 ship(game.x,game.y,game.a,25,game.ship==='turtle'?'#b7c2a3':'#bd8c57',true,game.invuln>0,game.ship==='turtle');
 for(const p of game.shots){ctx.strokeStyle=p.color;ctx.lineWidth=p.r;ctx.beginPath();ctx.moveTo(p.x-p.vx*.035,p.y-p.vy*.035);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle=p.color;ctx.beginPath();ctx.arc(p.x,p.y,p.r,0,Math.PI*2);ctx.fill();}
 for(const e of game.effects){const f=e.age/e.life;ctx.globalAlpha=1-f;ctx.fillStyle=e.color;ctx.strokeStyle=e.color;if(e.type==='number'){ctx.font='bold 16px system-ui';ctx.textAlign='center';ctx.fillText(e.amount,e.x,e.y-f*28);}else{ctx.lineWidth=e.type==='sink'?4:2;ctx.beginPath();ctx.arc(e.x,e.y,5+f*(e.type==='sink'?45:23),0,Math.PI*2);ctx.stroke();for(let k=0;k<6;k++){const a=k*Math.PI/3;ctx.fillRect(e.x+Math.cos(a)*f*26-2,e.y+Math.sin(a)*f*26-2,4,4);}}ctx.globalAlpha=1;}
 ctx.restore();
}
function syncHud(){const st=E.stats(game);$('round').textContent=game.wave+'차 교전';$('hp').textContent=Math.ceil(game.hp)+' / '+st.maxHp;$('health').max=st.maxHp;$('health').value=game.hp;$('coins').textContent='군자금 '+game.coins+'전';const left=Math.max(0,Math.ceil(E.duration(game)-game.time));$('time').textContent=game.wave%3===0&&left===0?'지휘선 격파':('00:'+String(left).padStart(2,'0'));$('note').textContent=game.wave%3===0?'지휘선을 격파하고 생존하세요 · 격파 '+game.kills+'척':'좌우 자동 포격 · 격파 '+game.kills+'척';}
function frame(now){const dt=Math.min(.05,(now-previous)/1000);previous=now;const x=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0),y=(keys.has('KeyS')||keys.has('ArrowDown')?1:0)-(keys.has('KeyW')||keys.has('ArrowUp')?1:0);E.step(game,dt,{x:pad.id===null?x:pad.x,y:pad.id===null?y:pad.y});syncMode();if(now-lastHud>100){syncHud();lastHud=now;}render();requestAnimationFrame(frame);}
syncMode();syncHud();requestAnimationFrame(frame);
