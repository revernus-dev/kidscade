'use strict';
(() => {
 const $=id=>document.getElementById(id), R=Clap369, sdk=window.KidscadeGame;
 const names=['나','두리','모모','하루'], codes=['000000000','123123000','254321000','516452000'];
 const seats=names.map((name,i)=>{const el=document.createElement('div');el.className='seat';el.innerHTML='<div class="bubble"></div><div class="avatar">●</div><b></b>';el.querySelector('b').textContent=name;$('arena').append(el);return el});
 let n=1, seat=0, alive=[true,true,true,true], successes=0, taps=0, mode='classic', difficulty='normal', phase='idle', deadline=0, timeout=0, clapTimer=0, tick=0, muted=false, audio=null, generation=0, turn=0, best=0;
 const limit=()=>mode==='practice'?Infinity:({easy:7000,normal:5000,hard:3000}[difficulty]);
 const ranked=()=>mode==='classic'&&difficulty==='normal';
 function readBest(){try{return Math.max(0,Number(sdk?.bestRecord()?.value)||0)}catch{return 0}}
 function sound(){if(muted)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();if(audio.state==='suspended')audio.resume().catch(()=>{});const o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(420,audio.currentTime);o.frequency.exponentialRampToValueAtTime(110,audio.currentTime+.08);g.gain.setValueAtTime(.13,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.09);o.connect(g);g.connect(audio.destination);o.start();o.stop(audio.currentTime+.1)}catch{}}
 function clear(){clearTimeout(timeout);clearTimeout(clapTimer);cancelAnimationFrame(tick);timeout=clapTimer=tick=0;}
 function enable(on){$('number').disabled=$('submit').disabled=$('clap').disabled=!on;}
 function bubble(i,value){seats[i].querySelector('.bubble').textContent=value;}
 function flash(i){const e=seats[i];e.classList.remove('hit');void e.offsetWidth;e.classList.add('hit');}
 function paint(){seats.forEach((e,i)=>{e.classList.toggle('active',i===seat&&phase!=='idle');e.classList.toggle('out',!alive[i]);});$('score').textContent=successes;$('best').textContent=best;}
 function show(which){for(const id of ['setup','play','ending'])$(id).hidden=id!==which;}
 function later(fn,ms){const token=generation, t=turn;timeout=setTimeout(()=>{if(token===generation&&t===turn)fn()},ms)}
 function timer(){if(phase!=='human')return;const left=deadline-performance.now();$('timebar').style.width=Number.isFinite(left)?Math.max(0,left/limit()*100)+'%':'100%';$('time').textContent=Number.isFinite(left)?(Math.max(0,left)/1000).toFixed(1)+'초':'시간 무제한';if(left<=0){if(taps)submit();else fail('시간 초과');return;}tick=requestAnimationFrame(timer)}
 function start(){generation++;clear();n=1;seat=0;alive=[true,true,true,true];successes=0;taps=0;mode=$('mode').value;difficulty=$('difficulty').value;best=readBest();phase='ready';show('play');seats.forEach((_,i)=>bubble(i,''));sdk?.start({mode,difficulty});sound();begin()}
 function begin(){clear();turn++;phase=seat===0?'human':'cpu';seats.forEach((_,i)=>bubble(i,''));paint();$('hint').hidden=mode!=='practice';$('hint').textContent='다음 숫자: '+n;$('number').value='';taps=0;$('tapCount').textContent='박수 0회';enable(seat===0);
 if(seat===0){$('status').textContent='내 차례!';deadline=performance.now()+limit();if(matchMedia('(pointer:fine)').matches)$('number').focus({preventScroll:true});timer()}
 else{$('status').textContent=names[seat]+'의 차례';$('timebar').style.width='100%';$('time').textContent='';later(cpu,mode==='practice'?850:Math.max(470,850-Math.floor(n/30)*30))}
 }
 function cpu(){if(phase!=='cpu')return;const wrong=mode==='survival'&&n>=8&&Math.random()<Math.min(.24,.035+n*.0015);if(wrong){alive[seat]=false;bubble(seat,'앗, 실수!');$('status').textContent=names[seat]+' 탈락 · 정답 '+R.answer(n);paint();phase='feedback';later(()=>{if(alive.filter(Boolean).length===1)finish(true,'마지막까지 살아남았어요!');else{seat=R.next(seat,alive);begin()}},1350);return}respond()}
 function respond(){clear();phase='feedback';enable(false);bubble(seat,R.answer(n));flash(seat);if(seat===0){successes++;$('status').textContent='정답!';}else if(R.claps(n))sound();paint();later(()=>{n++;if(n>9999){finish(true,'9999까지 완주!');return}seat=R.next(seat,alive);begin()},seat===0?420:900)}
 function submit(){if(phase!=='human')return;const value=$('number').value;if(R.correct(n,value,taps))respond();else fail('입력 실수');}
 function clap(){if(phase!=='human')return;if(performance.now()>=deadline){fail('시간 초과');return}if($('number').value){$('number').value=''}taps++;$('tapCount').textContent='박수 '+taps+'회';bubble(0,'짝!'.repeat(Math.min(5,taps)));flash(0);sound();clearTimeout(clapTimer);const t=turn;clapTimer=setTimeout(()=>{if(turn===t&&phase==='human')submit()},800)}
 function fail(reason){if(phase!=='human')return;const got=taps?'박수 '+taps+'회':$('number').value||'입력 없음';finish(false,reason+' · '+n+'의 정답은 '+R.answer(n)+' (내 입력: '+got+')')}
 function finish(win,reason,abandoned=false){if(phase==='idle')return;generation++;clear();phase='idle';enable(false);if(ranked()&&!abandoned){sdk?.result({scope:'run',status:win?'completed':'failed',outcome:win?'win':'fail',score:successes,scoreOptions:{unit:'회'},mode,difficulty});best=Math.max(best,readBest())}else sdk?.result({scope:'run',status:abandoned?'abandoned':win?'completed':'failed',outcome:abandoned?undefined:win?'win':'fail',mode,difficulty});$('endTitle').textContent=abandoned?'도전 종료':win?'멋진 승리!':mode==='practice'?'다시 연습해 볼까요?':'아깝다!';$('endScore').textContent=successes+'회 성공';$('endReason').textContent=reason;$('endBest').textContent='클래식 보통 최고 기록 '+best+'회';show('ending')}
 $('numberForm').addEventListener('submit',e=>{e.preventDefault();if(performance.now()>=deadline){fail('시간 초과');return}submit()});
 $('number').addEventListener('input',()=>{if(phase!=='human')return;$('number').value=$('number').value.replace(/[^0-9]/g,'').slice(0,5);if(taps){taps=0;clearTimeout(clapTimer);$('tapCount').textContent='박수 0회';bubble(0,'')}});
 $('clap').addEventListener('click',clap);document.addEventListener('keydown',e=>{if(phase!=='human'||e.repeat)return;if(e.code==='Space'){e.preventDefault();clap()}else if(e.key==='Enter'&&document.activeElement!==$('number')&&document.activeElement!==$('submit')){e.preventDefault();if(performance.now()>=deadline)fail('시간 초과');else submit()}});
 $('start').onclick=start;$('again').onclick=start;$('menu').onclick=()=>show('setup');$('quit').onclick=()=>finish(false,'사용자가 종료했어요.',true);$('mute').onclick=()=>{muted=!muted;$('mute').textContent=muted?'소리 꺼짐':'소리 켜짐';$('mute').setAttribute('aria-pressed',String(muted));sdk?.setMuted(muted)};
 function dispose(){generation++;clear();phase='idle';try{audio?.close().catch(()=>{})}catch{}}
 sdk?.registerCleanup(dispose);window.addEventListener('pagehide',dispose);
 best=readBest();
 try{const runtime=window.KidscadeAvatarV4;runtime?.init().then(()=>{let own='';try{own=localStorage.getItem(runtime.CODE_KEY)||''}catch{}if(runtime.decode(own))codes[0]=own;seats.forEach((e,i)=>{const src=runtime.frame(codes[i],'stand',0);if(!src)return;const img=document.createElement('img');img.alt='';img.src=src;e.querySelector('.avatar').replaceChildren(img)})}).catch(()=>{})}catch{}
})();