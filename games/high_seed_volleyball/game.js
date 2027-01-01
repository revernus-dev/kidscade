(function(){
'use strict';
const W=960,H=540,GROUND=470,NETX=480,NETTOP=282,NETW=18,FIXED=1/120,SERVE_CHARGE_TIME=1.3;
const BALL_GRAVITY=900,PLAYER_GRAVITY=1420,PLAYER_MAX=455,AIR_MAX=425;
const DEBUG=new URLSearchParams(location.search).has('debug');
const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false});
const DPR=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(W*DPR);canvas.height=Math.round(H*DPR);ctx.setTransform(DPR,0,0,DPR,0,0);ctx.imageSmoothingEnabled=true;
const menu=document.getElementById('menu'),result=document.getElementById('result'),help=document.getElementById('help'),pauseLayer=document.getElementById('pauseLayer');
const app=document.getElementById('app'),tip=document.getElementById('tip'),pad2=document.getElementById('pad2'),serveText=document.getElementById('serveText'),serveGauge=document.getElementById('serveGauge'),serveGaugeFill=document.getElementById('serveGaugeFill'),serveGaugeLabel=document.getElementById('serveGaugeLabel');
const scoreEls=[document.querySelector('#score1 span'),document.querySelector('#score2 span')],rallyEl=document.getElementById('rallyInfo');
const keys=Object.create(null),touch=Object.create(null);
const inputCache=[{l:false,r:false,j:false,s:false,aim:0},{l:false,r:false,j:false,s:false,aim:0}];
const audioDefs={jump:['../../assets/audio/sfx/movement/jump-cartoon-01.mp3',.22],hit:['../../assets/audio/sfx/combat/impact-heavy-01.mp3',.18],cheer:['../../assets/audio/sfx/success/cheer-yay-01.mp3',.24],win:['../../assets/audio/sfx/success/victory-fanfare-01.mp3',.28]};
const audioPools={};
Object.entries(audioDefs).forEach(([k,[src,vol]])=>{audioPools[k]={i:0,a:Array.from({length:4},()=>{const a=new Audio(src);a.preload='auto';a.volume=vol;return a})}});
function sound(name,rate=1){const pool=audioPools[name];if(!pool)return;const a=pool.a[pool.i++%pool.a.length];try{a.pause();a.currentTime=0;a.playbackRate=rate;a.play().catch(()=>{})}catch(e){}}
function clamp(v,a,z){return Math.max(a,Math.min(z,v))}
function lerp(a,b,t){return a+(b-a)*t}

let mode='cpu',difficulty='normal',cpuStyle='mixed',target=7,playing=false,paused=false,last=0,acc=0,practice=false,simTime=0,renderDirty=true;
let score=[0,0],serveSide=0,rally=0,bestRally=readBestRally(),hintTimer=0;
function readBestRally(){try{return Number(localStorage.getItem('seedVolleyBestRally'))||0}catch{return 0}}
let hitStop=0,matchBest=0;
let phase='serve',phaseTimer=.9,shake=0,particles=[],trailTimer=0,practiceStage=0;

function player(side){
 return {side,x:side===0?250:710,y:GROUND-48,w:72,h:96,vx:0,vy:0,onGround:true,state:'GROUND',jumpLatch:false,smashLatch:false,attack:0,slideTimer:0,recover:0,land:0,run:0,face:side===0?1:-1,touches:0,cheer:false,receive:0,swingTime:0};
}
let p=[player(0),player(1)];
let ball={x:300,y:210,vx:0,vy:0,r:18,lastTouch:-1,hitLock:0,speedCap:520,trail:Array.from({length:7},()=>({x:300,y:210,a:0})),trailHead:0};
const CHARACTER_ROOT='../../assets/game/characters/people/kenney-platformer-characters/';
function makeSpriteSet(name){const pose=(poseName)=>{const img=new Image();img.src=CHARACTER_ROOT+name+'/poses/'+name+'-'+poseName+'.png';return img};return {stand:pose('stand'),walk1:pose('walk1'),walk2:pose('walk2'),jump:pose('jump'),action:pose('action1'),cheer:pose('cheer1'),hurt:pose('hurt')}}
const athleteSprites=[makeSpriteSet('player'),makeSpriteSet('female')];

const kit=window.KidscadeAvatarV4;
const rivals=['423501000','712312100','a40a42800','963672000','c52c54a00'];
let rival=0;
function rotateCpuAvatarPreset(){
 rival=difficulty==='boss'?4:(rival+1+Math.floor(Math.random()*3))%4;
}
function savedOutfit(){
 for(const host of [window.parent,window]){
   try{
     const parts=kit.decode(host.localStorage.getItem(kit.CODE_KEY));
     if(parts)return parts;
   }catch{/* Cross-origin embeds and disabled storage use the local default. */}
 }
 return kit.blank()
}
function poseFor(me){
 const step=Math.floor(simTime*10)%8;
 if(me.cheer&&me.onGround&&me.state!=='SLIDE')return ['victory',Math.min(7,Math.floor((.75-phaseTimer)*11))];
 if(me.state==='SLIDE')return ['dive',Math.min(5,Math.floor((.31-me.slideTimer)*20))];
 if(me.recover>0)return ['recover',Math.min(5,Math.floor(me.recover*25))];
 if(me.swingTime>0)return ['attack',Math.min(7,2+Math.floor((.3-me.swingTime)*20))];
 if(me.attack>0)return ['attack',me.attack>.1?1:2];
 if(me.receive>0)return ['receive',Math.floor(me.receive*20)];
 if(!me.onGround)return [Math.abs(me.x-NETX)<105?'block':'jump',Math.round(clamp((me.vy+620)/180,0,7))];
 if(me.land>0)return ['land',Math.min(3,Math.floor(me.land*32))];
 if(Math.abs(me.vx)>34)return [Math.abs(me.vx)>260?'run':'walk',step];
 if(phase==='serve'&&serveSide===me.side)return ['toss',Math.round(serveCharge*6)];
 return ['idle',step];
}
function courtPose(name,step){
 const pose=kit.motionPose(name,step);
 // The portrait faces left, but the striking arm is on the right.
 pose.mirrorHead=true;
 if(name==='walk'||name==='run')pose.lean=-pose.lean;
 if(name==='jump'||name==='block'){
   // Body flight is already handled by physics. Animate the limbs around that arc.
   pose.lift=0;pose.drop=0;
   pose.fold=[.16,.38,.56,.49,.34,.23,.13,.21][step];
   pose.stride=[.15,.3,.45,.42,.32,.22,.14,.08][step];
   pose.raise=(name==='block'?[.5,.85,1,1.1,1.1,1,.84,.5]:[.21,.44,.69,.82,.76,.58,.41,.29])[step];
   pose.jumpArms=pose.raise*.37;
   pose.lean=[16,9,0,-8,-9,0,6,12][step];
 }else if(name==='land'){
   const weight=[.08,.48,1,.64][step];
   pose.fold=.56*weight;pose.drop=42*weight;pose.lean=24*weight;pose.raise=.28;
 }else if(name==='receive'||name==='recover'){
   const weight=step/(name==='recover'?5:4);
   pose.fold=.62*weight;pose.drop=56*weight;pose.lean=38*weight;
   pose.raise=name==='receive'?.38+.38*weight:.23;
   pose.reach=name==='receive'?.78*weight:0;
 }else if(name==='dive'){
   pose.fold=.36+.05*step;pose.drop=0;pose.raise=.77+.06*step;
   pose.stride=.38;pose.reach=.84;
 }else if(name==='victory'){
   const joy=[.24,.55,.92,1,.97,.74,.9,.72][step];
   pose.lift=0;pose.raise=joy;pose.fold=.45*(1-joy);
   pose.swing=.26*Math.sin(step*1.4);pose.wink=step===3||step===4;
 }else if(name==='toss'){
   pose.raise=.45+step*.097;pose.lean=-step*4;
 }else if(name==='idle'){
   pose.fold=.15;pose.drop=10;pose.raise=.21;
 }
 return pose;
}
class VolleyAvatarActor{
 constructor(side){this.side=side;this.frames=new Map()}
 refreshOutfit(){
   if(!kit)return;
   this.parts=this.side?kit.decode(rivals[rival]):savedOutfit();
   this.frames.clear();renderDirty=true;
 }
 sprite(name,step){
   const key=name+step;
   if(this.frames.has(key))return this.frames.get(key);
   const tile=document.createElement('canvas');
   tile.width=172;tile.height=270;
   const c=tile.getContext('2d');c.scale(.25,.25);
   const pose=courtPose(name,step);
   if(!this.side)pose.seasonGear=window.KidscadeSeasonGear;
   kit.render(c,this.parts,pose,false);
   if(this.frames.size>=48)this.frames.delete(this.frames.keys().next().value);
   this.frames.set(key,tile);
   return tile;
 }
 render(ctx,me){
   if(!kit?.ready||!this.parts)return false;
   const [name,step]=poseFor(me),tile=this.sprite(name,step);
   const diving=name==='dive',foot=me.y+me.h/2;
   const moving=name==='run'||name==='walk';
   const direction=diving||name==='recover'?me.face:moving?Math.sign(me.vx):(me.side?-1:1);
   ctx.save();
   ctx.fillStyle=me.side?'#186bad66':'#07845f77';
   ctx.beginPath();ctx.ellipse(me.x,GROUND+3,me.onGround?34:21,5,0,0,7);ctx.fill();
   ctx.translate(me.x,foot);ctx.scale(direction,1);
   if(diving||name==='recover'){
     const progress=diving?[.35,.65,.85,.96,1,1][step]:step/5;
     ctx.translate(-26*progress,-41*progress);
     ctx.rotate(Math.PI*.5*progress);
   }
   ctx.imageSmoothingEnabled=false;
   ctx.drawImage(tile,-42,-129,84,132);ctx.restore();
   return true;
 }
}
const volleyAvatars=[new VolleyAvatarActor(0),new VolleyAvatarActor(1)];
function refreshTeams(){
 volleyAvatars[0].refreshOutfit();
 if(kit&&kit.encode(volleyAvatars[0].parts)===rivals[rival])rival=(rival+1)%rivals.length;
 volleyAvatars[1].refreshOutfit();
}
document.addEventListener('kidscade:storage-changed',event=>{
 if(kit&&event.detail?.key===kit.CODE_KEY)refreshTeams();
});
document.addEventListener('kidscade:season-gear',()=>{volleyAvatars[0].frames.clear();renderDirty=true;});
if(kit)kit.init().then(refreshTeams).catch(()=>{renderDirty=true});
let serveArmed=false,serveCharging=false,serveCharge=0,cpuServeTarget=.55;

const bg=document.createElement('canvas');bg.width=W;bg.height=H;const b=bg.getContext('2d');
(function buildBackground(){
 const rect=(color,x,y,w,h)=>{b.fillStyle=color;b.fillRect(x,y,w,h)};
 const sky=b.createLinearGradient(0,0,0,404);
 sky.addColorStop(0,'#51c2ed');sky.addColorStop(1,'#ffefd0');
 b.fillStyle=sky;b.fillRect(0,0,W,H);
 for(const [x,y] of [[56,117],[255,70],[540,152],[764,91],[397,210]]){
   rect('#e3f7fc',x-22,y+9,119,9);rect('#fffdf4',x-13,y,97,12);
   rect('#fffdf4',x+10,y-13,54,14);rect('#fffdf4',x+21,y-20,24,8);
 }
 for(const x of [0,72,790,884]){
   for(let i=0;i<12;i++){
     const height=10+Math.round(9*Math.sin(i*.28))*5;
     rect('#89c8c3',x+i*10,395-height,10,height);
     rect('#69b8b3',x+i*10,395-height*.6,10,height);
   }
 }
 rect('#3bacc8',0,394,W,58);rect('#65d8d6',0,416,W,36);
 rect('#b9f1e2',0,440,W,18);rect('#fff6dc',0,450,W,14);
 rect('#f7d18b',0,458,W,82);rect('#ffe4a7',0,474,W,66);
 for(let i=0;i<74;i++){
   rect('#def9f4',(i*131)%W,398+(i*13)%47,5+i%21,2);
   rect('#efbd78',(i*71)%W,481+(i*17)%57,3+i%6,3);
 }
 rect('#fffdf0',0,GROUND-2,W,5);
 for(const x of [0,NETX+9])rect(x?'#529dc9':'#35ae84',x,GROUND+3,NETX-9,4);
})();


function setPhase(next,time){phase=next;phaseTimer=time}
function resetEntities(server){
 hitStop=0;p=[player(0),player(1)];serveSide=server;resetCpuPoint();
 const sx=server===0?305:655;ball.x=sx;ball.y=220;ball.vx=0;ball.vy=0;ball.lastTouch=-1;ball.hitLock=0;ball.trail.forEach(t=>{t.x=sx;t.y=220;t.a=0});ball.trailHead=0;
 rally=0;rallyEl.textContent='랠리 0';serveArmed=false;serveCharging=false;serveCharge=0;ball.speedCap=520;cpuServeTarget=-1;updateServeGauge(0,false);setPhase('serve',.42);renderDirty=true;
 const cpuServing=(mode==='cpu'||mode==='practice')&&server===1;const serveKey=matchMedia('(pointer: coarse)').matches?'공격':server===0?'S':'↓';serveText.textContent=cpuServing?'파랑 팀 서브 충전':(server===0?'초록 팀':'파랑 팀')+' · '+serveKey+' 꾹 누르고 떼서 서브';serveText.classList.add('show');
}
function startGame(){
 mode=document.querySelector('.mode.active[data-mode]')?.dataset.mode||'cpu';difficulty=document.getElementById('difficulty').value;
 cpuStyle=mode==='cpu'?document.getElementById('cpuStyle').value:'mixed';
 target=Number(document.getElementById('target').value)||7;practice=mode==='practice';practiceStage=0;
 score=[0,0];matchBest=0;cpuState.shotMean=720;cpuState.shotCount=0;cpuState.coverage=0;cpuState.samples=0;playing=true;paused=false;simTime=0;last=performance.now();acc=0;if(mode==='cpu'||mode==='practice')rotateCpuAvatarPreset();refreshTeams();menu.classList.add('hidden');result.classList.add('hidden');pauseLayer.classList.add('hidden');pad2.classList.toggle('hidden',mode!=='2p');app.classList.toggle('solo',mode!=='2p');document.getElementById('pauseBtn').textContent='⏸';
 document.getElementById('matchInfo').textContent=practice?'연습 모드 · 최고 '+bestRally:target+'점 · 2점 차 승리';updateScore();resetEntities(0);showTip(practice?'먼저 좌우로 움직여 공 아래에 자리 잡아 보세요.':'공을 쫓지 말고 먼저 타점으로 이동하세요.',2600);app.focus();
 try{window.KidscadeGame?.start?.({mode,difficulty,target})}catch(_){}
}
function updateScore(){scoreEls[0].textContent=score[0];scoreEls[1].textContent=score[1];
 const label=practice?'':pointLabel(score[0],score[1],target);
 matchInfo.classList.toggle('clutch',!!label);
 if(!practice)matchInfo.textContent=label||target+'점 · 2점 차 승리';
}
function showTip(text,ms=1800){tip.textContent=text;tip.classList.add('show');clearTimeout(hintTimer);hintTimer=setTimeout(()=>tip.classList.remove('show'),ms)}
function pressed(name){return !!(keys[name]||touch[name])}
function inputFor(i){
 const out=inputCache[i];
 if(i===0){out.l=pressed('KeyA')||pressed('p1left');out.r=pressed('KeyD')||pressed('p1right');out.j=pressed('KeyW')||pressed('p1jump');out.s=pressed('KeyS')||pressed('p1smash')}
 else{out.l=pressed('ArrowLeft')||pressed('p2left');out.r=pressed('ArrowRight')||pressed('p2right');out.j=pressed('ArrowUp')||pressed('p2jump');out.s=pressed('ArrowDown')||pressed('p2smash')}
 out.aim=0;return out;
}

function capBallBody(obj){const max=obj.speedCap||520,s=Math.hypot(obj.vx,obj.vy);if(s>max){obj.vx*=max/s;obj.vy*=max/s}obj.vx=clamp(obj.vx,-600,600);obj.vy=clamp(obj.vy,-650,650)}
function resolveNetBody(obj,prevX,prevY){
 const r=obj.r||ball.r;
 if(Math.min(prevY,obj.y)-r>GROUND||Math.max(prevY,obj.y)+r<NETTOP-16)return;

 const segX=obj.x-prevX,segY=obj.y-prevY,segLen2=segX*segX+segY*segY;
 const capR=NETW*.5+4,touchR=r+capR;

 // Swept circle against the rounded net cap. Checking the whole travelled segment
 // prevents a fast serve from appearing on the far side without a collision.
 if(segLen2>0){
   const t=clamp(((NETX-prevX)*segX+(NETTOP-prevY)*segY)/segLen2,0,1);
   const hx=prevX+segX*t,hy=prevY+segY*t,dx=hx-NETX,dy=hy-NETTOP,dist=Math.hypot(dx,dy);
   if(dist<touchR&&hy<NETTOP+24){
     const nx=dist?dx/dist:(prevX<NETX?-1:1),ny=dist?dy/dist:-1;
     obj.x=NETX+nx*(touchR+.2);obj.y=NETTOP+ny*(touchR+.2);
     const vn=obj.vx*nx+obj.vy*ny;
     if(vn<0){obj.vx-=(1.76*vn)*nx;obj.vy-=(1.76*vn)*ny}
     obj.vx*=.92;obj.vy*=.92;capBallBody(obj);return;
   }
 }

 // Swept collision against the vertical sides of the net. Use the expanded
 // boundary for the ball radius and interpolate Y at the exact crossing time.
 const left=NETX-NETW/2-r,right=NETX+NETW/2+r;
 if(segX>0&&prevX<=left&&obj.x>=left){
   const t=(left-prevX)/segX,y=prevY+segY*t;
   if(y+r>NETTOP&&y-r<GROUND){
     obj.x=left-.2;obj.y=y;obj.vx=-Math.abs(obj.vx)*.82;capBallBody(obj);return;
   }
 }else if(segX<0&&prevX>=right&&obj.x<=right){
   const t=(right-prevX)/segX,y=prevY+segY*t;
   if(y+r>NETTOP&&y-r<GROUND){
     obj.x=right+.2;obj.y=y;obj.vx=Math.abs(obj.vx)*.82;capBallBody(obj);return;
   }
 }

 // Static overlap fallback for very low velocities or numerical edge cases.
 const dx=obj.x-NETX,dy=obj.y-NETTOP,dist=Math.hypot(dx,dy);
 if(dist<touchR&&obj.y<NETTOP+24){
   const nx=dist?dx/dist:(prevX<NETX?-1:1),ny=dist?dy/dist:-1;
   obj.x=NETX+nx*(touchR+.2);obj.y=NETTOP+ny*(touchR+.2);
   const vn=obj.vx*nx+obj.vy*ny;if(vn<0){obj.vx-=(1.76*vn)*nx;obj.vy-=(1.76*vn)*ny}
   obj.vx*=.92;obj.vy*=.92;capBallBody(obj);return;
 }
 if(obj.y+r>NETTOP&&obj.y-r<GROUND&&obj.x>left&&obj.x<right){
   if(prevX<NETX){obj.x=left-.2;obj.vx=-Math.abs(obj.vx)*.82}
   else{obj.x=right+.2;obj.vx=Math.abs(obj.vx)*.82}
   capBallBody(obj);
 }
}
function stepBallBodySingle(obj,dt){
 const px=obj.x,py=obj.y;obj.vy+=BALL_GRAVITY*dt;obj.x+=obj.vx*dt;obj.y+=obj.vy*dt;obj.vx*=Math.pow(.9992,dt*60);const r=obj.r||ball.r;
 if(obj.x-r<0){obj.x=r;obj.vx=Math.abs(obj.vx)*.83}else if(obj.x+r>W){obj.x=W-r;obj.vx=-Math.abs(obj.vx)*.83}
 if(obj.y-r<0){obj.y=r;obj.vy=Math.abs(obj.vy)*.78}
 resolveNetBody(obj,px,py);capBallBody(obj);
}
function stepBallBody(obj,dt){
 const travel=Math.hypot(obj.vx,obj.vy)*dt;
 const steps=clamp(Math.ceil(travel/3),1,8),sub=dt/steps;
 for(let i=0;i<steps;i++)stepBallBodySingle(obj,sub);
}
function predictBallLanding(){
 const g={x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy,r:ball.r,speedCap:ball.speedCap};let t=0;
 for(let i=0;i<720;i++){stepBallBody(g,FIXED);t+=FIXED;if(g.y+g.r>=GROUND)return {x:g.x,t}}
 return {x:g.x,t:6};
}

const cpuState={think:0,targetX:710,jumpTimer:0,attackTimer:0,aim:0,predX:710,predT:1,shotCooldown:0,
 observedTouch:null,reaction:0,shotError:0,attackCheck:0,recordShot:false,shotMean:720,shotCount:0,coverage:0,samples:0};
function resetCpuPoint(){
 Object.assign(cpuState,{think:0,targetX:710,jumpTimer:0,attackTimer:0,aim:0,predX:710,predT:1,shotCooldown:0,
  observedTouch:null,reaction:0,shotError:0,attackCheck:0,recordShot:false});
}

const CPU_LEVELS={
 easy:{
   think:.15,err:134,dead:22,behind:18,airTrack:.32,jumpLead:.31,reaction:.34,attackCheck:.13,
   slideMargin:115,slideBuffer:-.06,shotCooldown:.24,oppPrediction:0
 },
 normal:{
   think:.080,err:54,dead:12,behind:23,airTrack:.62,jumpLead:.48,reaction:.15,attackCheck:.085,
   slideMargin:175,slideBuffer:.035,shotCooldown:.17,oppPrediction:.20
 },
 hard:{
   think:.045,err:18,dead:7,behind:25,airTrack:.82,jumpLead:.54,reaction:.075,attackCheck:.045,
   slideMargin:225,slideBuffer:.065,shotCooldown:.14,oppPrediction:.55
 },
 boss:{
   // Boss wins by reading the play, not by twitching every physics frame.
   // Self-play showed that hyper-reactive movement jumped/slid too early and became weaker than Hard.
   think:.035,err:4,dead:5,behind:27,airTrack:.88,jumpLead:.52,reaction:.035,attackCheck:.035,
   slideMargin:215,slideBuffer:.02,shotCooldown:.105,oppPrediction:1
 }
};
// Read the player's defensive position at each new return, never future inputs.
function coverageBias(){
 return cpuState.samples>=2?clamp(cpuState.coverage*.52,-65,65):0;
}
function homePosition(style){
 if(style==='safe')return 746;
 if(style==='best')return 663;
 if(style==='predict'&&cpuState.shotCount>=2)return 720+clamp((cpuState.shotMean-720)*.48,-68,68);
 return 720;
}
// Cache all 16 pairs so simulation ticks don't allocate fresh configurations.
const CPU_STYLES={
 safe:{serveMax:.52,description:'뒤에서 기다리며 안정적으로 받아 넘겨요.'},
 mixed:{serveMax:.78,description:'중앙에서 수비하고 공격 방향을 바꿔요.'},
 best:{serveMax:1,description:'네트에 붙어 빠른 강타와 강서브를 노려요.'},
 predict:{serveMax:1,description:'내가 자주 서는 위치와 타구 방향을 기억해 빈 곳을 노려요.'}
};
const CPU_PAIRS=Object.fromEntries(Object.entries(CPU_LEVELS).map(([level,skills])=>[
 level,Object.fromEntries(Object.entries(CPU_STYLES).map(([style,plan])=>[
   style,{...skills,...plan,serveStyle:style,attackStyle:style}
 ]))
]));
function cpuConfig(){
 const level=CPU_PAIRS[difficulty]||CPU_PAIRS.normal;
 return level[cpuStyle]||level.mixed;
}


function cpuBallClone(){
 return {x:ball.x,y:ball.y,vx:ball.vx,vy:ball.vy,r:ball.r,speedCap:ball.speedCap||520};
}
function simulateCpuSmashLanding(me,aim){
 // Simulate the actual upcoming player/ball contact, not just the pre-contact ball.
 // The old version changed raw ball velocity before collision, so its predicted shot
 // could disagree completely with the real smash and even drive the ball into its own court.
 const g=cpuBallClone(),m={...me,attack:.18,state:'ATTACK',onGround:false};
 let contacted=false,t=0;
 for(let i=0;i<24;i++){
   // Approximate the airborne player's next position during the short contact window.
   m.vy+=PLAYER_GRAVITY*FIXED;m.x+=m.vx*FIXED;m.y+=m.vy*FIXED;
   const floorY=GROUND-m.h*.5;if(m.y>floorY){m.y=floorY;m.vy=0;m.onGround=true}
   stepBallBody(g,FIXED);t+=FIXED;

   const c=colliderFor(m),ex=c.rx+g.r,ey=c.ry+g.r,qx=(g.x-c.cx)/ex,qy=(g.y-c.cy)/ey,d2=qx*qx+qy*qy;
   if(d2>=1)continue;

   const qlen=Math.sqrt(d2)||.0001,ux=qx/qlen,uy=qy/qlen;
   g.x=c.cx+ux*ex;g.y=c.cy+uy*ey;
   let nx=ux/ex,ny=uy/ey,nlen=Math.hypot(nx,ny)||1;nx/=nlen;ny/=nlen;

   let rvx=g.vx-m.vx,rvy=g.vy-m.vy,vn=rvx*nx+rvy*ny;
   if(vn<0){rvx-=(1+1.06)*vn*nx;rvy-=(1+1.06)*vn*ny}
   else{rvx+=nx*92;rvy+=ny*92}
   g.vx=rvx+m.vx*.42;g.vy=rvy+m.vy*.18;

   const courtDir=m.side===0?1:-1,profiles={
     '-2':{vx:300,vy:285},'-1':{vx:340,vy:245},'0':{vx:405,vy:195},'1':{vx:450,vy:150},'2':{vx:485,vy:115}
   },profile=profiles[String(aim)]||profiles['0'];
   g.vx=lerp(g.vx,courtDir*profile.vx,.72);g.vy=lerp(g.vy,profile.vy,.78);g.speedCap=520;capBallBody(g);
   contacted=true;break;
 }
 if(!contacted)return {x:g.x,t,valid:false,contacted:false};

 for(let i=0;i<300;i++){
   stepBallBody(g,FIXED);t+=FIXED;
   if(g.y+g.r>=GROUND){
     const valid=me.side===0?g.x>NETX+34:g.x<NETX-34;
     return {x:g.x,t,valid,contacted:true};
   }
 }
 return {x:g.x,t,valid:false,contacted:true};
}
function chooseCpuAttackAim(me){
 const cfg=cpuConfig(),opp=p[1-me.side],aims=cfg.attackStyle==='safe'?[0,-1,1]:cfg.attackStyle==='mixed'?[-1,0,1]:[-2,-1,0,1,2],candidates=aims.map(aim=>({aim,...simulateCpuSmashLanding(me,aim)}));
 const valid=candidates.filter(q=>q.valid&&q.contacted);
 if(!valid.length)return null;

 if(cfg.attackStyle==='safe'){
   const neutral=valid.find(q=>q.aim===0);
   if(neutral)return neutral.aim;
   const center=me.side===0?720:240;
   return valid.slice().sort((a,b)=>Math.abs(a.x-center)-Math.abs(b.x-center))[0].aim;
 }

 valid.forEach(q=>{
   const lo=opp.side===0?42:NETX+42,hi=opp.side===0?NETX-42:W-42;
   const futureOpp=clamp(opp.x+opp.vx*q.t*cfg.oppPrediction,lo,hi);
   const separation=Math.abs(q.x-futureOpp);
   // A nearby fast shot can be harder to return than a distant slow lob.
   const recoveryPressure=separation/Math.max(.18,q.t-.12);
   const safeCourt=me.side===0
     ?(q.x>NETX+42&&q.x<W-48?24:0)
     :(q.x>48&&q.x<NETX-42?24:0);
   const mirroredOpp=me.side===0?W-futureOpp:futureOpp,mirroredX=me.side===0?W-q.x:q.x;
   const behindBonus=(mirroredOpp>285&&mirroredX<220)||(mirroredOpp<210&&mirroredX>300)?26:0;
   const wrongFoot=(opp.vx>45&&q.x<futureOpp)||(opp.vx<-45&&q.x>futureOpp)?18*cfg.oppPrediction:0;
   const pressure=cfg.attackStyle==='best'? .24 : cfg.attackStyle==='predict'? .12 : .03;
   const tactical=cfg.attackStyle==='predict'?Math.abs(q.x-(240+coverageBias()))*.5:
     cfg.attackStyle==='best'?Math.max(0,1-q.t)*65:0;
   q.score=separation+safeCourt+wrongFoot+behindBonus+pressure*recoveryPressure+tactical;
 });
 valid.sort((a,b)=>b.score-a.score);
 if(cfg.attackStyle==='mixed'&&valid.length>1&&Math.random()<.28)return valid[1].aim;
 return valid[0].aim;
}
function predictCpuJumpIntercept(me){
 const g=cpuBallClone(),floorY=GROUND-me.h*.5,dt=1/60;
 let t=0;
 for(let i=0;i<55;i++){
   stepBallBody(g,dt);t+=dt;
   if(g.y+g.r>=GROUND)break;
   if(g.x<NETX-18||g.x>W-18)continue;
   if(g.y<175||g.y>390)continue;
   const rawY=floorY-620*t+.5*PLAYER_GRAVITY*t*t;
   const jumpY=t<.88?Math.min(floorY,rawY):floorY;
   const playerCenterY=jumpY-13;
   const verticalOK=Math.abs(g.y-playerCenterY)<78;
   const horizontalReach=AIR_MAX*t+88;
   const horizontalOK=Math.abs(g.x-me.x)<horizontalReach;
   if(verticalOK&&horizontalOK)return {x:g.x,y:g.y,t};
 }
 return null;
}
function cpuInput(dt){
 const cfg=cpuConfig(),me=p[1],out=inputCache[1];
 cpuState.jumpTimer=Math.max(0,cpuState.jumpTimer-dt);
 cpuState.attackTimer=Math.max(0,cpuState.attackTimer-dt);
 cpuState.shotCooldown=Math.max(0,cpuState.shotCooldown-dt);
 cpuState.think-=dt;
 cpuState.attackCheck=Math.max(0,cpuState.attackCheck-dt);

 // Do not plan against a stationary held ball, or move after choosing serve power.
 if(phase!=='play'){
   cpuState.observedTouch=null;
   out.l=out.r=out.j=out.s=false;out.aim=0;return out;
 }
 // React once to a new opponent strike (including a serve), rather than
 // sampling a fresh error every think tick and accidentally averaging it out.
 if(cpuState.observedTouch!==ball.lastTouch){
   cpuState.observedTouch=ball.lastTouch;
   cpuState.reaction=ball.lastTouch===1?0:cfg.reaction;
   cpuState.shotError=(Math.random()-.5)*cfg.err;
   cpuState.recordShot=ball.lastTouch!==1;
   cpuState.jumpTimer=cpuState.attackTimer=0;
   cpuState.think=0;
   cpuState.targetX=me.x;
 }
 cpuState.reaction=Math.max(0,cpuState.reaction-dt);
 if(cpuState.reaction>0){
   out.l=out.r=out.j=out.s=false;out.aim=0;return out;
 }

 if(cpuState.think<=0){
   cpuState.think=cfg.think;
   const pred=predictBallLanding();
   cpuState.predX=pred.x;cpuState.predT=pred.t;
   const onMySide=pred.x>NETX;
   const error=cpuState.shotError;
   if(cpuState.recordShot){
     if(onMySide&&ball.lastTouch===0){
       cpuState.coverage=lerp(cpuState.coverage,p[0].x-240,cpuState.samples===0?1:.32);
       cpuState.samples=Math.min(20,cpuState.samples+1);
       cpuState.shotMean=lerp(cpuState.shotMean,pred.x,cpuState.shotCount===0?1:.35);
       cpuState.shotCount=Math.min(20,cpuState.shotCount+1);
     }
     cpuState.recordShot=false;
   }

   if(onMySide){
     // All levels use the same correct "slightly behind the landing point" idea.
     // Difficulty now changes precision and reaction speed, not a contradictory offset.
     const speedBias=clamp(Math.abs(ball.vx)*.032,0,14);
     cpuState.targetX=clamp(pred.x+cfg.behind+speedBias+error,NETX+58,W-44);
   }else{
     const oppThreat=clamp((p[0].x-250)*(.12+.10*cfg.oppPrediction),-38,38);
     const home=homePosition(cfg.attackStyle);
     cpuState.targetX=clamp(home+oppThreat+error*.12,630,810);
   }

   // Once airborne, better levels refresh direct-ball tracking more often and more precisely.
   // Easy no longer gets the same perfect every-frame tracking as Hard.
   if(phase==='play'&&!me.onGround&&me.state!=='SLIDE'&&me.recover<=0){
     const direct=clamp(ball.x+18+error*.18,NETX+56,W-42);
     cpuState.targetX=lerp(cpuState.targetX,direct,cfg.airTrack);
   }

   if(phase==='play'&&me.onGround&&me.recover<=0&&me.state!=='SLIDE'){
     // On uncertain serve reads the beginner prioritizes a standing receive.
     const grounded=cfg.attackStyle==='safe'&&ball.lastTouch===-1&&Math.abs(error)>24;
     const intercept=grounded?null:predictCpuJumpIntercept(me);
     if(intercept&&intercept.t>.08&&intercept.t<cfg.jumpLead){
       cpuState.targetX=clamp(intercept.x+14+error*.10,NETX+58,W-44);
       cpuState.jumpTimer=.055;
     }
   }
 }

 // Slide only when running is genuinely becoming too late. Higher difficulties
 // leave a larger safety buffer, so they rescue borderline balls without random dives.
 if(phase==='play'&&me.onGround&&me.state!=='SLIDE'&&me.recover<=0&&ball.vy>0&&cpuState.predX>NETX){
   const gap=Math.abs(cpuState.predX-me.x);
   const runNeed=Math.max(0,gap-48)/PLAYER_MAX;
   const maxSlideReach=PLAYER_MAX*Math.max(0,cpuState.predT)+cfg.slideMargin;
   if(cpuState.predT<.54&&cpuState.predT<runNeed+cfg.slideBuffer&&gap<maxSlideReach){
     cpuState.targetX=clamp(cpuState.predX,NETX+50,W-38);
     if(!me.smashLatch)cpuState.attackTimer=.045;
   }
 }

 const close=Math.abs(ball.x-me.x),vertical=Math.abs(ball.y-(me.y-18));
 const attackWindow=phase==='play'&&!me.onGround&&me.recover<=0&&me.state!=='SLIDE'&&ball.x>NETX-28&&close<92&&vertical<88;
 if(attackWindow&&(cfg.attackStyle!=='safe'||rally>=2)&&cpuState.shotCooldown<=0&&cpuState.attackCheck<=0&&!me.smashLatch){
   cpuState.attackCheck=cfg.attackCheck;
   const plannedAim=chooseCpuAttackAim(me);
   if(plannedAim!==null){
     cpuState.aim=plannedAim;
     cpuState.attackTimer=.045;
     cpuState.shotCooldown=cfg.shotCooldown;
   }else{
     // A bad smash is worse than a controlled receive. If no simulated attack
     // clears the net, stay passive and let the normal contact pop the ball up.
     cpuState.attackTimer=0;
   }
 }

 const dead=cfg.dead;
 out.l=me.x>cpuState.targetX+dead;
 out.r=me.x<cpuState.targetX-dead;
 out.j=cpuState.jumpTimer>0;
 out.s=cpuState.attackTimer>0;
 out.aim=cpuState.aim;
 return out;
}
function beginSlide(me,dir){
 me.state='SLIDE';me.slideTimer=.31;me.recover=0;me.onGround=true;me.vy=0;me.vx=dir*640;me.face=dir;me.y=GROUND-me.h*.5;shake=Math.max(shake,.8);sound('jump',.86);
}
function updatePlayer(me,inp,dt){
 if(me.contact&&(me.contact.age+=dt)>.46)me.contact=null;
 me.swingTime=Math.max(0,me.swingTime-dt);me.receive=Math.max(0,me.receive-dt);
 me.attack=Math.max(0,me.attack-dt);me.slideTimer=Math.max(0,me.slideTimer-dt);me.recover=Math.max(0,me.recover-dt);me.land=Math.max(0,me.land-dt);
 const pressedAttack=inp.s&&!me.smashLatch;const dir=(inp.r?1:0)-(inp.l?1:0);const floorY=GROUND-me.h*.5;
 if(me.recover>0){me.state='RECOVER';me.vx*=Math.pow(.74,dt*60);me.y=floorY;me.vy=0;me.onGround=true}
 else if(me.state==='SLIDE'){
   me.vx*=Math.pow(.992,dt*60);me.x+=me.vx*dt;me.y=floorY;me.vy=0;me.onGround=true;
   if(me.slideTimer<=0){me.recover=.22;me.state='RECOVER';me.vx*=.32}
 }else{
   const accel=me.onGround?5000:2600,max=me.onGround?PLAYER_MAX:AIR_MAX;if(inp.l){me.vx-=accel*dt;me.face=-1}if(inp.r){me.vx+=accel*dt;me.face=1}if(!inp.l&&!inp.r)me.vx*=Math.pow(me.onGround?.58:.91,dt*60);me.vx=clamp(me.vx,-max,max);
   if(inp.j&&!me.jumpLatch&&me.onGround){me.vy=-620;me.onGround=false;me.state='JUMP';me.land=0;sound('jump',1.06)}
   if(pressedAttack&&phase==='play'){if(me.onGround&&dir!==0)beginSlide(me,dir);else if(!me.onGround){me.attack=.18;me.state='ATTACK'}}
   if(me.state!=='SLIDE'){me.vy+=PLAYER_GRAVITY*dt;me.x+=me.vx*dt;me.y+=me.vy*dt}
 }
 me.jumpLatch=inp.j;me.smashLatch=inp.s;me.run+=Math.abs(me.vx)*dt*.045;
 // Keep the leading end of the dive on the player's own side.
 const left=me.state==='SLIDE'&&me.face<0?89:36;
 const right=me.state==='SLIDE'&&me.face>0?89:36;
 me.x=clamp(me.x,me.side?NETX+NETW/2+left:left,me.side?W-right:NETX-NETW/2-right);
 if(me.state!=='SLIDE'&&me.recover<=0){
   if(me.y>=floorY){const wasAir=!me.onGround;if(wasAir&&me.vy>170){me.land=.12;burst(me.x,GROUND-3,5);shake=Math.max(shake,1.2)}me.y=floorY;me.vy=0;me.onGround=true;me.state=Math.abs(me.vx)>28?'RUN':'GROUND'}
   else if(me.attack<=0){me.onGround=false;me.state='JUMP'}
 }
}

function shotAimFor(me,inp){
 if(me.side===1&&(mode==='cpu'||mode==='practice')&&Number.isFinite(inp.aim))return inp.aim;
 if(Number.isFinite(inp.aim)&&inp.aim!==0)return inp.aim;
 const towardOpponent=me.side===0?inp.r:inp.l,towardOwn=me.side===0?inp.l:inp.r;
 return towardOpponent?1:towardOwn?-1:0;
}
function colliderFor(me){
 if(me.state==='SLIDE')return {cx:me.x+me.face*28,cy:GROUND-29,rx:55,ry:30};
 if(me.attack>0&&!me.onGround)return {cx:me.x+(me.side?-1:1)*10,cy:me.y-8,rx:40,ry:52};
 if(!me.onGround)return {cx:me.x+(me.side?-1:1)*4,cy:me.y-6,rx:36,ry:52};
 return {cx:me.x,cy:me.y-6,rx:35,ry:51};
}
function collidePlayer(me,inp){
 if(ball.hitLock>0)return;const c=colliderFor(me),ex=c.rx+ball.r,ey=c.ry+ball.r,qx=(ball.x-c.cx)/ex,qy=(ball.y-c.cy)/ey,d2=qx*qx+qy*qy;if(d2>=1)return;
 const qlen=Math.sqrt(d2)||.0001,ux=qx/qlen,uy=qy/qlen;ball.x=c.cx+ux*ex;ball.y=c.cy+uy*ey;
 let nx=ux/ex,ny=uy/ey,nlen=Math.hypot(nx,ny)||1;nx/=nlen;ny/=nlen;
 const smash=me.attack>0&&!me.onGround&&me.state!=='SLIDE',dive=me.state==='SLIDE';ball.speedCap=520;let rvx=ball.vx-me.vx,rvy=ball.vy-me.vy,vn=rvx*nx+rvy*ny;
 if(vn<0){const restitution=smash?1.06:dive?1.00:.96;rvx-=(1+restitution)*vn*nx;rvy-=(1+restitution)*vn*ny}else{rvx+=nx*92;rvy+=ny*92}
 ball.vx=rvx+me.vx*(smash?.42:dive?.34:.28);ball.vy=rvy+me.vy*(smash?.18:.12);
 const courtDir=me.side===0?1:-1;
 if(smash){
   const aim=shotAimFor(me,inp),profiles={
     '-2':{vx:300,vy:285},'-1':{vx:340,vy:245},'0':{vx:405,vy:195},'1':{vx:450,vy:150},'2':{vx:485,vy:115}
   },profile=profiles[String(aim)]||profiles['0'],targetVX=courtDir*profile.vx,targetVY=profile.vy;
   ball.vx=lerp(ball.vx,targetVX,.72);ball.vy=lerp(ball.vy,targetVY,.78);me.attack=0;me.swingTime=.30;hitStop=.045;shake=Math.max(shake,4.2);burst(ball.x,ball.y,11);sound('hit',1.04)
 }
 else{
   const minForward=dive?145:115,forward=ball.vx*courtDir;if(forward<minForward)ball.vx+=courtDir*(minForward-forward)*.72;
   // A receive must actually pop the ball upward. The old lerp could leave a fast
   // descending ball with almost no rebound, so guarantee a minimum lift while
   // still preserving stronger physically-reflected bounces.
   const lift=dive?-510:-390-Math.max(0,-ny)*100;
   if(ball.vy>lift)ball.vy=lift;
   if(!dive)me.receive=.24;
   if(dive){burst(ball.x,ball.y,5);shake=Math.max(shake,1.8);sound('hit',1.24)}else sound('hit',1.44);
 }
 me.contact=smash||dive?{x:ball.x,y:ball.y,age:0,dive}:null;
 capBallBody(ball);ball.hitLock=.07;
 if(ball.lastTouch!==me.side){ball.lastTouch=me.side;me.touches++;rally++;matchBest=Math.max(matchBest,rally);rallyEl.textContent='랠리 '+rally;if(practice){if(rally>bestRally){bestRally=rally;try{localStorage.setItem('seedVolleyBestRally',String(bestRally))}catch{}document.getElementById('matchInfo').textContent='연습 모드 · 최고 '+bestRally}practiceCoach(me,smash,dive)}}
}
function practiceCoach(me,smash,dive){if(me.side!==0)return;if(practiceStage===0){practiceStage=1;showTip('좋아요! 이제 W로 점프해서 더 높은 타점을 만들어 보세요.',1800)}else if(practiceStage===1&&!me.onGround){practiceStage=2;showTip('공중에서 S를 누르면 강타! 방향키를 함께 누르면 길이를 조절해요.',2100)}else if(practiceStage===2&&smash){practiceStage=3;showTip('마지막 기술: 땅에서 방향키+S를 누르면 슬라이딩 수비!',2100)}else if(practiceStage===3&&dive){practiceStage=4;showTip('조작 완료! 이제 긴 랠리에 도전하세요.',2200)}}
function updateServeGauge(power,show=true){
 power=clamp(power,0,1);serveGaugeFill.style.width=Math.round(power*100)+'%';serveGaugeLabel.textContent=power>=.98?'MAX POWER!':('서브 파워 '+Math.round(power*100)+'%');serveGauge.classList.toggle('hidden',!show);
}
function burst(x,y,n){for(let i=0;i<n&&particles.length<52;i++)particles.push({x,y,vx:(Math.random()-.5)*230,vy:(Math.random()-.5)*190-45,t:.34})}
function simulateServeLanding(power,side=serveSide){
 power=clamp(power,0,1);const ease=power*power*(3-2*power),dir=side===0?1:-1,me=p[side];
 const g={x:me.x+dir*44,y:me.y-82,vx:dir*lerp(300,540,ease),vy:-lerp(480,440,ease),r:ball.r,speedCap:lerp(570,720,ease)};
 let t=0,netHit=false;
 for(let i=0;i<360;i++){
   const beforeX=g.x,beforeVX=g.vx;stepBallBody(g,FIXED);t+=FIXED;
   if((beforeX-NETX)*(g.x-NETX)<=0&&Math.sign(beforeVX)!==Math.sign(g.vx))netHit=true;
   if(g.y+g.r>=GROUND)return {x:g.x,t,valid:side===1?(g.x>38&&g.x<NETX-30):(g.x< W-38&&g.x>NETX+30),netHit};
 }
 return {x:g.x,t,valid:false,netHit:true};
}
function chooseCpuServePower(){
 const cfg=cpuConfig(),opp=p[0],candidates=[];
 for(let i=0;i<=20;i++){
   const power=i/20;if(power>cfg.serveMax+.001)continue;
   const res=simulateServeLanding(power,1);
   if(!res.valid||res.netHit)continue;
   const boundarySafety=Math.min(res.x-38,(NETX-30)-res.x);
   const futureOpp=clamp(opp.x+opp.vx*res.t*cfg.oppPrediction,42,NETX-42);
   const separation=Math.abs(res.x-futureOpp);
   const fastBonus=power*(cfg.serveStyle==='best'?75:cfg.serveStyle==='predict'?16:8);
   // A habitual deep defender leaves the short service lane open and vice versa.
   const bias=coverageBias();
   const placement=cfg.serveStyle==='predict'?clamp((bias/65)*(170-res.x),-120,120):0;
   const wrongFoot=(opp.vx>40&&res.x<futureOpp)||(opp.vx<-40&&res.x>futureOpp)?18*cfg.oppPrediction:0;
   candidates.push({power,...res,score:placement+separation+Math.min(70,boundarySafety)*.10+fastBonus+wrongFoot});
 }
 if(!candidates.length)return Math.min(.5,cfg.serveMax);

 if(cfg.serveStyle==='safe'){
   candidates.sort((a,b)=>(Math.abs(a.x-270)+a.power*30)-(Math.abs(b.x-270)+b.power*30));
   const pool=candidates.slice(0,Math.min(4,candidates.length));
   return pool[Math.floor(Math.random()*pool.length)].power;
 }

 candidates.sort((a,b)=>b.score-a.score);
 if(cfg.serveStyle==='mixed'&&candidates.length>2&&Math.random()<.35){
   return candidates[1+Math.floor(Math.random()*Math.min(2,candidates.length-1))].power;
 }
 return candidates[0].power;
}
function launchServe(power=0){
 power=clamp(power,0,1);const dir=serveSide===0?1:-1,ease=power*power*(3-2*power);
 ball.x=p[serveSide].x+dir*44;ball.y=p[serveSide].y-82;
 ball.vx=dir*lerp(300,540,ease);ball.vy=-lerp(480,440,ease);ball.speedCap=lerp(570,720,ease);ball.hitLock=.14;p[serveSide].swingTime=.3;
 if(power>.72){shake=Math.max(shake,2.8);burst(ball.x,ball.y,8)}
 setPhase('play',0);serveCharging=false;serveCharge=0;serveText.classList.remove('show');updateServeGauge(0,false);sound('hit',lerp(1.32,.98,ease));
}
function scorePoint(winner){
 if(phase!=='play')return;if(practice){sound('cheer',1.04);resetEntities(winner===0?1:0);showTip('괜찮아요. 다시 타점을 잡아 이어 가요!',900);return}
 p[winner].cheer=true;score[winner]++;updateScore();sound('cheer',winner===0?1.07:.98);serveSide=1-winner;setPhase('point',.75);serveText.textContent=(winner===0?'초록 팀':'파랑 팀')+' 득점!';serveText.classList.add('show');const a=score[0],bb=score[1],done=Math.max(a,bb)>=target&&Math.abs(a-bb)>=2;if(done){phase='finish';phaseTimer=.72;serveSide=a>bb?0:1}
}
function finish(winner){if(!playing)return;playing=false;renderDirty=true;serveText.classList.remove('show');document.getElementById('resultTitle').textContent=mode==='cpu'?(winner===0?'승리!':'아쉽지만 패배했어요'):(winner===0?'초록 팀':'파랑 팀')+' 승리!';document.getElementById('resultOutcome').textContent=mode==='cpu'?(winner===0?'WIN':'LOSS'):'MATCH';document.getElementById('resultOutcome').setAttribute?.('data-outcome',mode==='cpu'?(winner===0?'win':'loss'):'match');document.getElementById('resultTeamA').textContent=mode==='cpu'?'나 · 초록 팀':'초록 팀';document.getElementById('resultTeamB').textContent=mode==='cpu'?'CPU · 파랑 팀':'파랑 팀';document.getElementById('resultScoreA').textContent=String(score[0]);document.getElementById('resultScoreB').textContent=String(score[1]);document.getElementById('resultText').textContent='최고 랠리 '+matchBest+'회 · '+target+'점제';result.classList.remove('hidden');sound('win',1);
 const resultViewToken=window.KidscadeResultAwards?.begin(document.getElementById('resultText'));
 window.KidscadeRank?.submit(document.getElementById('resultText'),mode==='cpu'&&target>=7?
   {mode,difficulty,target,player:score[0],cpu:score[1]}:null);
 try{window.KidscadeGame?.result?.({scope:'match',status:'completed',resultViewToken,outcome:winner===0?'win':'loss',mode,difficulty,target,winner,playerScore:score[0],opponentScore:score[1],bestRally:matchBest})}catch(_){}}
function updateBall(dt){ball.hitLock=Math.max(0,ball.hitLock-dt);stepBallBody(ball,dt)}
function updateParticles(dt){for(let i=particles.length-1;i>=0;i--){const q=particles[i];q.t-=dt;if(q.t<=0){particles.splice(i,1);continue}q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=420*dt}}
function update(dt){
 if(hitStop>0){hitStop-=dt;return}
 simTime+=dt;const in0=inputFor(0),in1=mode==='cpu'||mode==='practice'?cpuInput(dt):inputFor(1);updatePlayer(p[0],in0,dt);updatePlayer(p[1],in1,dt);updateParticles(dt);shake=Math.max(0,shake-dt*18);
 if(phase==='serve'){
   const me=p[serveSide],dir=serveSide===0?1:-1,serveInput=serveSide===0?in0:in1;ball.x=me.x+dir*44;ball.y=me.y-82+Math.sin(simTime*8)*3;ball.vx=ball.vy=0;
   const cpuServing=(mode==='cpu'||mode==='practice')&&serveSide===1;
   if(cpuServing){
     phaseTimer-=dt;
     if(phaseTimer<=0){
       if(cpuServeTarget<0)cpuServeTarget=chooseCpuServePower();
       serveCharging=true;serveCharge=Math.min(cpuServeTarget,serveCharge+dt/SERVE_CHARGE_TIME);
       updateServeGauge(serveCharge,true);
       if(serveCharge>=cpuServeTarget)launchServe(serveCharge);
     }
   }else{
     if(!serveInput.s&&!serveCharging)serveArmed=true;
     if(serveArmed&&serveInput.s){serveCharging=true;serveCharge=Math.min(1,serveCharge+dt/SERVE_CHARGE_TIME);updateServeGauge(serveCharge,true)}
     else if(serveCharging&&!serveInput.s){launchServe(serveCharge)}
   }
   return;
 }
 if(phase==='point'){phaseTimer-=dt;if(phaseTimer<=0)resetEntities(serveSide);return}if(phase==='finish'){phaseTimer-=dt;if(phaseTimer<=0)finish(serveSide);return}if(phase!=='play')return;
 updateBall(dt);collidePlayer(p[0],in0);collidePlayer(p[1],in1);trailTimer-=dt;if(trailTimer<=0){trailTimer=1/45;const t=ball.trail[ball.trailHead];t.x=ball.x;t.y=ball.y;t.a=1;ball.trailHead=(ball.trailHead+1)%ball.trail.length}for(const t of ball.trail)t.a=Math.max(0,t.a-dt*3.8);
 if(ball.y+ball.r>=GROUND){ball.y=GROUND-ball.r;ball.vx=ball.vy=0;scorePoint(ball.x<NETX?1:0)}
}

const lowMotion=window.matchMedia('(prefers-reduced-motion: reduce)');
const smashButtons=[1,2].map(i=>document.querySelector('[data-key="p'+i+'smash"]'));
const matchInfo=document.getElementById('matchInfo');
function pointLabel(a,b,goal){
  if(Math.max(a,b)<goal-1)return '';
  if(a===b)return '듀스';
  return Math.max(a,b)>=goal&&Math.abs(a-b)>=2?'경기 종료':'매치 포인트';
}
function actionLabel(me,serving,moving){
  if(serving)return '서브 꾹';
  if(me.recover>0)return '회복 중';
  if(me.state==='SLIDE')return '수비 중';
  if(!me.onGround)return '강타';
  return moving?'슬라이드':'방향 + 수비';
}
function syncCourt(){
  for(let i=0;i<(mode==='2p'?2:1);i++){
    const input=inputCache[i],btn=smashButtons[i];
    const label=actionLabel(p[i],phase==='serve'&&i===serveSide,!!input.l!==!!input.r);
    if(btn.textContent!==label){
      btn.textContent=label;
      btn.dataset.air=String(label==='강타');
    }
  }
  rallyEl.classList.toggle('hot',rally>=10);
}
function athleteMotion(me,color,number){
  ctx.save();
  const feet=me.y+me.h/2;
  if(!lowMotion.matches){
    const squash=.11*Math.sin(Math.PI*me.land/.12);
    const stretch=me.onGround?0:.05*clamp(-me.vy/620,0,1);
    const hop=me.cheer&&me.onGround?18*Math.sin(Math.PI*clamp((.75-phaseTimer)/.58,0,1)):0;
    ctx.translate(me.x,feet-hop);
    ctx.scale(1+squash-stretch,1-squash+stretch);
    ctx.translate(-me.x,-feet);
    if(me.state==='SLIDE'){
      ctx.fillStyle='#fff2bd';
      for(let i=0;i<9;i++){
        const t=(simTime*3+i*.37)%1;
        ctx.fillRect(me.x-me.face*(18+t*56),GROUND-5-18*Math.sin(t*Math.PI),5*(1-t),4);
      }
    }
  }
  drawAthlete(me,color,number);
  ctx.restore();
}
function drawContact(me){
  const hit=me.contact;
  if(!hit)return;
  const age=hit.age;
  if(age>.46)return;
  ctx.save();
  const t=age/.46;
  ctx.globalAlpha=Math.min(1,(1-t)*2);
  const accent=hit.dive?'#4ef5d1':'#ffb329';
  if(!lowMotion.matches){
    ctx.strokeStyle=accent;ctx.lineWidth=5*(1-t);
    ctx.beginPath();ctx.arc(hit.x,hit.y,20+48*t,0,Math.PI*2);ctx.stroke();
    for(let i=0;i<10;i++){
      const a=i*Math.PI/5+me.side*.25;
      const r=27+t*57;
      ctx.beginPath();ctx.moveTo(hit.x+Math.cos(a)*r,hit.y+Math.sin(a)*r);
      ctx.lineTo(hit.x+Math.cos(a)*(r+17),hit.y+Math.sin(a)*(r+17));ctx.stroke();
    }
  }
  const x=clamp(hit.x,88,W-88),y=clamp(hit.y-62-(lowMotion.matches?0:t*24),92,GROUND-85);
  ctx.textAlign='center';ctx.font='900 25px system-ui';ctx.lineJoin='round';
  ctx.strokeStyle='#122642';ctx.lineWidth=6;ctx.fillStyle=accent;
  const label=hit.dive?'슬라이드 세이브!':'스파이크!';
  ctx.strokeText(label,x,y);ctx.fillText(label,x,y);
  ctx.restore();
}

function drawAthlete(me,color,number){
 if(volleyAvatars[me.side]?.render(ctx,me,number)){
   if(DEBUG){const c=colliderFor(me);ctx.strokeStyle=me.side===0?'#16a34a':'#2563eb';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(c.cx,c.cy,c.rx,c.ry,0,0,Math.PI*2);ctx.stroke()}
   return;
 }
 // Avatar data/API unavailable: keep the existing Kenney character as a safe fallback.
 const set=athleteSprites[me.side];let img=set.stand;if(me.state==='SLIDE'||me.state==='RECOVER')img=set.hurt;else if(me.attack>0)img=set.action;else if(!me.onGround)img=set.jump;else if(Math.abs(me.vx)>38)img=(Math.floor(me.run)%2===0?set.walk1:set.walk2);
 const footY=me.y+me.h*.5;ctx.save();ctx.fillStyle='rgba(15,23,42,.16)';ctx.beginPath();ctx.ellipse(me.x,GROUND+3,30*(me.onGround?1:.72),7*(me.onGround?1:.72),0,0,Math.PI*2);ctx.fill();
 if(img&&img.complete&&img.naturalWidth){const h=me.state==='SLIDE'?104:126,w=h*(img.naturalWidth/img.naturalHeight);ctx.translate(me.x,footY);if(me.state==='SLIDE')ctx.rotate(me.face*.32);ctx.scale(me.face>=0?1:-1,1);ctx.drawImage(img,-w/2,-h,w,h);if(me.attack>0){ctx.fillStyle='rgba(250,204,21,.25)';ctx.beginPath();ctx.arc(34,-70,19,0,Math.PI*2);ctx.fill()}}
 else{ctx.fillStyle=color;ctx.fillRect(me.x-24,footY-92,48,92);ctx.fillStyle='#fff';ctx.font='900 20px system-ui';ctx.textAlign='center';ctx.fillText(number,me.x,footY-45)}ctx.restore();
 if(DEBUG){const c=colliderFor(me);ctx.strokeStyle=me.side===0?'#16a34a':'#2563eb';ctx.lineWidth=2;ctx.beginPath();ctx.ellipse(c.cx,c.cy,c.rx,c.ry,0,0,Math.PI*2);ctx.stroke()}
}
function drawNet(){
 const x=NETX-NETW/2,h=GROUND-NETTOP;
 ctx.fillStyle='#1a466577';ctx.fillRect(x,NETTOP,NETW,h);
 ctx.fillStyle='#25445d';
 for(let i=0;i<=NETW;i+=9)ctx.fillRect(x+i-1,NETTOP,2,h);
 for(let y=NETTOP;y<GROUND;y+=10)ctx.fillRect(x,y,NETW,2);
 ctx.fillStyle='#fffdf1';ctx.fillRect(x-2,NETTOP,NETW+4,7);
 ctx.fillStyle='#ed6850';ctx.fillRect(x-1,NETTOP+7,NETW+2,3);
}
function drawBall(){
 const strike=p[ball.lastTouch]?.contact;
 const hot=strike&&!strike.dive&&strike.age<.46&&!lowMotion.matches;
 const height=clamp((GROUND-ball.y)/300,0,1);ctx.fillStyle='rgba(15,23,42,'+(0.08+.12*(1-height))+')';ctx.beginPath();ctx.ellipse(ball.x,GROUND+2,22*(1-height*.45),6*(1-height*.45),0,0,7);ctx.fill();for(let i=0;i<ball.trail.length;i++){const t=ball.trail[(ball.trailHead+i)%ball.trail.length];if(t.a<=0)continue;ctx.globalAlpha=t.a*(hot ? .36 : .11);ctx.fillStyle=hot?'#ff7628':'#fff';ctx.beginPath();ctx.arc(t.x,t.y,ball.r*(.34+t.a*.35),0,7);ctx.fill()}ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r,0,7);ctx.fill();ctx.strokeStyle='#f59e0b';ctx.lineWidth=4;ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r*.58,-.5,2.5);ctx.stroke();ctx.beginPath();ctx.arc(ball.x,ball.y,ball.r*.58,2.6,5.7);ctx.stroke()}
function drawDebug(){if(!DEBUG)return;const pred=predictBallLanding();ctx.save();ctx.setLineDash([6,6]);ctx.strokeStyle='rgba(220,38,38,.8)';ctx.beginPath();ctx.moveTo(pred.x,GROUND-34);ctx.lineTo(pred.x,GROUND);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle='#111827';ctx.font='700 12px system-ui';ctx.fillText('예상 '+Math.round(pred.x)+' / '+pred.t.toFixed(2)+'s',pred.x-42,GROUND-40);ctx.restore()}
function draw(){if(playing)syncCourt();ctx.drawImage(bg,0,0);ctx.save();if(shake&&!lowMotion.matches)ctx.translate(Math.sin(simTime*56)*shake,Math.cos(simTime*61)*shake*.5);drawNet();athleteMotion(p[0],'#22c55e','1');athleteMotion(p[1],'#3b82f6','2');drawContact(p[0]);drawContact(p[1]);drawBall();for(const q of particles){ctx.globalAlpha=Math.max(0,q.t/.34);ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(q.x,q.y,3,0,7);ctx.fill()}ctx.globalAlpha=1;drawDebug();ctx.restore()}
function frame(t){requestAnimationFrame(frame);if(!playing||paused){if(renderDirty){draw();renderDirty=false}last=t;return}let delta=Math.min(.033,Math.max(0,(t-last)/1000||0));last=t;acc=Math.min(acc+delta,FIXED*4);let steps=0;while(acc>=FIXED&&steps<4){update(FIXED);acc-=FIXED;steps++}if(steps===4)acc=Math.min(acc,FIXED*.5);draw()}
requestAnimationFrame(frame);

const styleSelect=document.getElementById('cpuStyle');
function refreshStyleHint(){
 document.getElementById('styleHint').textContent=styleSelect.disabled?'':CPU_STYLES[styleSelect.value].description;
}
styleSelect.addEventListener('change',refreshStyleHint);
refreshStyleHint();
document.getElementById('modeGrid').addEventListener('click',e=>{const btn=e.target.closest('[data-mode]');if(!btn)return;document.querySelectorAll('.mode[data-mode]').forEach(x=>x.classList.remove('active'));btn.classList.add('active');styleSelect.disabled=document.getElementById('difficulty').disabled=btn.dataset.mode!=='cpu';refreshStyleHint()});
document.getElementById('startBtn').addEventListener('click',startGame);document.getElementById('helpBtn').addEventListener('click',()=>help.classList.remove('hidden'));document.getElementById('closeHelp').addEventListener('click',()=>help.classList.add('hidden'));
document.getElementById('rematchBtn').addEventListener('click',startGame);document.getElementById('menuBtn').addEventListener('click',()=>{result.classList.add('hidden');menu.classList.remove('hidden');renderDirty=true});
function togglePause(force){if(!playing)return;paused=typeof force==='boolean'?force:!paused;pauseLayer.classList.toggle('hidden',!paused);document.getElementById('pauseBtn').textContent=paused?'▶':'⏸';renderDirty=true;if(!paused){last=performance.now();acc=0;app.focus()}}
document.getElementById('pauseBtn').addEventListener('click',()=>togglePause());document.getElementById('resumeBtn').addEventListener('click',()=>togglePause(false));
addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.code==='KeyP'&&playing&&!e.repeat)togglePause()},{passive:false});addEventListener('keyup',e=>{keys[e.code]=false});
document.querySelectorAll('#touch button[data-key]').forEach(btn=>{const k=btn.dataset.key;const on=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);touch[k]=true;btn.classList.add("held")};const off=e=>{e.preventDefault();touch[k]=false;btn.classList.remove("held")};btn.addEventListener('pointerdown',on);btn.addEventListener('pointerup',off);btn.addEventListener('pointercancel',off);btn.addEventListener('lostpointercapture',off)});
addEventListener('blur',()=>{Object.keys(keys).forEach(k=>keys[k]=false);Object.keys(touch).forEach(k=>touch[k]=false);if(playing&&!paused)togglePause(true)});
addEventListener('storage',e=>{if(kit&&(!e.key||e.key===kit.CODE_KEY))refreshTeams()});
})();