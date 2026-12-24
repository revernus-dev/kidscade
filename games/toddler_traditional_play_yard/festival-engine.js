(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.FestivalEngine=api})(globalThis,function(){
'use strict';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),core=['tuho','jegi','hop'],bonus=['ddakji','yut'],W=480,H=320;
const spots=[{id:'tuho',x:105,y:160,name:'투호',npc:'나무 아저씨'},{id:'jegi',x:375,y:160,name:'제기차기',npc:'소리 누나'},{id:'hop',x:240,y:263,name:'사방치기',npc:'달이'},{id:'ddakji',x:100,y:259,name:'딱지치기',npc:'도윤이'},{id:'yut',x:380,y:259,name:'윷놀이',npc:'할머니'}];
const decor=[{id:'flowers',name:'꽃 화단',price:3},{id:'lanterns',name:'청사초롱',price:4},{id:'pavilion',name:'잔치 쉼터',price:5}];
const walls=[{x:16,y:18,w:142,h:92},{x:169,y:16,w:142,h:96},{x:322,y:18,w:142,h:92},{x:11,y:221,w:62,h:58},{x:406,y:221,w:62,h:58}];
function cleanSave(raw){raw=raw&&typeof raw==='object'?raw:{};return{stamps:[...new Set((Array.isArray(raw.stamps)?raw.stamps:[]).filter(x=>core.includes(x)))],coins:Math.max(0,Math.floor(Number(raw.coins)||0)),soundOn:raw.soundOn!==false,musicOn:raw.musicOn===true,tutorials:raw.tutorials||{},decor:decor.map(d=>d.id).filter(id=>Array.isArray(raw.decor)&&raw.decor.includes(id)),hopBest:clamp(Math.floor(Number(raw.hopBest)||0),0,22),bonusStamps:bonus.filter(id=>Array.isArray(raw.bonusStamps)&&raw.bonusStamps.includes(id)),cupBest:clamp(Math.floor(Number(raw.cupBest)||0),0,15)}}
function buyDecor(save,id){const item=decor.find(d=>d.id===id);if(!item||save.decor.includes(id)||save.coins<item.price)return false;save.coins-=item.price;save.decor.push(id);return true}
function resident(spot,t,index=0){const phase=t*.72+index*2;return{x:spot.x+Math.sin(phase)*11,y:spot.y+Math.sin(phase*.6)*3,dir:Math.cos(phase)>=0?1:-1,walking:true}}
function visitor(index,t){const phase=t*(.24+index*.04)+index*2.1;return{x:240+Math.sin(phase)*(index===0?80:108),y:218+Math.cos(phase)*15,dir:Math.cos(phase)>=0?1:-1,walking:true}}
function award(save,id){if(bonus.includes(id)){const first=!save.bonusStamps.includes(id);if(first)save.bonusStamps.push(id);save.coins+=first?3:1;return{first,mastery:false}}if(!core.includes(id))return null;const first=!save.stamps.includes(id);if(first)save.stamps.push(id);save.coins+=first?3:1;return{first,mastery:first&&core.every(x=>save.stamps.includes(x))}}
function free(x,y){return x>=15&&x<=465&&y>=119&&y<=306&&!walls.some(r=>x>r.x-7&&x<r.x+r.w+7&&y>r.y-5&&y<r.y+r.h+5)}
function move(p,dx,dy,dt){const length=Math.hypot(dx,dy);if(length<.001)return false;const speed=92*Math.min(dt,.05)/Math.max(1,length);const nx=clamp(p.x+dx*speed,15,465),ny=clamp(p.y+dy*speed,119,306);const ox=p.x,oy=p.y;if(free(nx,p.y))p.x=nx;if(free(p.x,ny))p.y=ny;if(Math.abs(dx)>.05)p.dir=dx<0?-1:1;return Math.hypot(p.x-ox,p.y-oy)>.001}
function nearest(p,range=35){return spots.map(s=>({s,d:Math.hypot(s.x-p.x,s.y-p.y)})).filter(x=>x.d<=range).sort((a,b)=>a.d-b.d)[0]?.s||null}
function tuho(){return{aim:0,power:.5,jar:0,hits:0,tries:0,misses:0,shot:null,done:false,landing:null}}
function tolerance(s){return Math.min(30,(s.hits===0?22:19)+Math.max(0,s.misses-1)*3)}
function predict(s){const v=55+100*s.power,a=s.aim*Math.PI/180,vz=85+35*s.power,t=(vz+Math.sqrt(vz*vz-500))/125;return{x:Math.sin(a)*v*t,y:Math.cos(a)*v*t}}
function pullAim(dx,dy){return{aim:clamp(-dx*.55,-35,35),power:clamp(dy/76,.1,1)}}
function launch(s){if(s.shot||s.done)return false;s.tries++;const v=55+100*s.power,angle=s.aim*Math.PI/180;s.shot={x:0,y:0,z:18,vx:Math.sin(angle)*v,vy:Math.cos(angle)*v,vz:85+35*s.power};return true}
function stepThrow(s,dt){const p=s.shot;if(!p)return null;const prev={...p};p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt-62.5*dt*dt;p.vz-=125*dt;if(p.vz<0&&prev.z>=20&&p.z<=20){const k=clamp((prev.z-20)/(prev.z-p.z),0,1),x=prev.x+(p.x-prev.x)*k,y=prev.y+(p.y-prev.y)*k;const hit=Math.hypot(x-s.jar,y-174)<=tolerance(s);s.landing={x,y,hit};s.shot=null;if(hit){s.hits++;s.misses=0}else s.misses++;s.done=s.hits>=2;if(!s.done)s.jar=[0,-16,16][s.hits];return hit?'hit':'miss'}if(p.z<0||p.y>320){s.landing={x:p.x,y:p.y,hit:false};s.misses++;s.shot=null;return'miss'}return null}
function jegi(){return{x:240,dir:1,jx:240,z:105,vx:11,vz:0,score:0,best:0,done:false,cool:0,misses:0}}
function kickWindow(s){return{low:s.misses>=2?7:12,high:s.misses>=2?73:66,range:s.misses>=2?48:40}}
function readyKick(s){const w=kickWindow(s);return !s.done&&s.cool<=0&&s.vz<0&&s.z>=w.low&&s.z<=w.high&&Math.abs(s.jx-s.x)<=w.range}
function kick(s,foot){if(s.done||s.cool>0)return false;const ready=readyKick(s);s.cool=.14;if(!ready)return false;s.score++;s.best=Math.max(s.best,s.score);s.z=Math.max(25,s.z);s.vz=112;s.vx=foot==='L'?22:-22;s.dir=foot==='L'?1:-1;s.done=s.score>=5;return true}
function stepJegi(s,dt,dx){if(s.done)return null;s.x=clamp(s.x+dx*145*dt,26,454);if(Math.abs(dx)>.1)s.dir=dx<0?-1:1;s.cool=Math.max(0,s.cool-dt);s.jx+=s.vx*dt;s.z+=s.vz*dt-65*dt*dt;s.vz-=130*dt;if(s.jx<22||s.jx>458){s.jx=clamp(s.jx,22,458);s.vx=-s.vx}if(s.z<=0){s.misses++;s.score=0;s.z=105;s.vz=0;s.jx=s.x;s.vx=s.vx>=0?-11:11;return'drop'}return null}
const cells=[null,{x:240,y:253},{x:204,y:205},{x:276,y:205},{x:240,y:157},{x:204,y:109},{x:276,y:109}];
function hop(){return{target:1,stone:0,route:[],index:0,at:0,jump:null,throwing:null,done:false,beat:0,perfect:0,total:0,lastGrade:'',glow:0}}
// Cross each row once per direction. In paired rows either safe square is legal.
function rowsFor(n){return [[1],[2,3],[4],[5,6],[4],[2,3],[1],[0]].map(row=>row.filter(x=>x!==n)).filter(row=>row.length)}
function routeFor(n){return rowsFor(n).map(row=>row[0])}
function nextHop(s){return s.stone&&!s.done?(rowsFor(s.stone)[s.index]||[]):[]}
function hopBeat(s){return 1-Math.abs((s.beat%1.6)/.8-1)}
function hopGrade(s){return hopBeat(s)>=.58?'perfect':'good'}
function recordHop(save,s){if(!s.done)return false;const best=clamp(s.perfect,0,22);if(best<=(save.hopBest||0))return false;save.hopBest=best;return true}
function throwStone(s,n){if(s.stone||s.throwing||s.done||n<1||n>6)return false;s.throwing={n,t:0};return true}
function hopJump(s,n){if(!s.stone||s.jump||s.done||!nextHop(s).includes(n))return false;const grade=hopGrade(s);s.jump={from:s.at,to:n,t:0,grade};return true}
function stepHop(s,dt){s.glow=Math.max(0,s.glow-dt);if(s.stone&&!s.jump&&!s.done)s.beat+=dt;if(s.throwing){s.throwing.t+=dt;if(s.throwing.t>=.45){const n=s.throwing.n;s.throwing=null;if(n!==s.target)return'miss';s.stone=n;s.route=routeFor(n);s.index=0;s.beat=0;return'stone'}}if(s.jump){s.jump.t+=dt;if(s.jump.t>=.30){s.at=s.jump.to;s.lastGrade=s.jump.grade;s.total++;if(s.lastGrade==='perfect')s.perfect++;s.glow=.5;s.jump=null;s.beat=0;s.index++;if(s.index===s.route.length){if(s.target===3){s.done=true;return'win'}s.target++;s.stone=0;s.route=[];s.index=0;s.at=0;return'round'}return'land'}}return null}
// Ddakji: aim at the edge of the paper, then time the strength of the hit.
function ddakji(){return{aim:0,clock:0,player:0,npc:0,round:0,turn:'player',flight:null,done:false,won:false,last:'',flip:0,faceUp:false,impact:null}}
function ddakjiPower(s){return 1-Math.abs((s.clock%1.8)/.9-1)}
function ddakjiImpact(aim,power){const offset=Math.abs(aim-18),impulse=power*(1-Math.min(1,offset/50));return{flip:impulse>=.52&&power<=.94,impulse,offset}}
function slamDdakji(s){if(s.done||s.turn!=='player'||s.flight)return false;s.round++;s.flight={t:0,aim:s.aim,power:ddakjiPower(s),side:'player'};return true}
function stepDdakji(s,dt){s.flip=Math.max(0,s.flip-dt);if(s.done)return null;if(!s.flight){if(s.turn==='player'){s.clock+=dt;return null}s.clock+=dt;if(s.clock>=.75){const skill=[.42,.77,.64,.96,.81,.39,.75,.6][(s.round-1)%8];s.flight={t:0,aim:14+(s.round%3)*5,power:skill,side:'npc'}}return null}
 const f=s.flight;f.t+=dt;if(f.t<.42)return null;s.flight=null;const impact=ddakjiImpact(f.aim,f.power),hit=impact.flip;s.impact={aim:f.aim,power:f.power,hit,side:f.side};s.flip=.65;if(hit){s[f.side]++;s.faceUp=!s.faceUp}s.last=hit?'flip':'miss';s.clock=0;
 if(s.player>=3||s.npc>=3||s.round>=8&&f.side==='npc'){s.done=true;s.won=s.player>s.npc;return s.won?'win':'lose'}s.turn=f.side==='player'?'npc':'player';return f.side+'-'+s.last}
const YUT_LABEL=['','도','개','걸','윷','모'];
function yut(){return{pieces:{player:[{node:'start'},{node:'start'}],npc:[{node:'start'},{node:'start'}]},turn:'player',phase:'roll',roll:0,faces:[],clock:0,done:false,won:false,last:'',moved:null}}
function yutRoll(s,random=Math.random){if(s.done||s.phase!=='roll')return false;s.faces=Array.from({length:4},()=>random()<.5?1:0);s.roll=s.faces.reduce((a,b)=>a+b,0)||5;s.phase='moving';s.last=YUT_LABEL[s.roll];s.clock=0;return true}
// Simplified yut board: a shortcut is taken when starting a move on either corner.
function yutTrail(node,steps){let current=node,path=[node];for(let i=0;i<steps;i++){if(current==='finish')break;if(current==='start')current='o1';else if(current==='o5'&&i===0)current='a1';else if(current==='o10'&&i===0)current='b1';else if(current==='a1')current='a2';else if(current==='a2')current='centerA';else if(current==='b1')current='b2';else if(current==='b2')current='centerB';else if(current==='centerA')current='a4';else if(current==='a4')current='a5';else if(current==='a5')current='o15';else if(current==='centerB')current='b4';else if(current==='b4')current='b5';else if(current==='b5')current='o20';else if(current==='o20')current='finish';else current='o'+(Number(current.slice(1))+1);path.push(current)}return path}
function yutPath(node,steps){return yutTrail(node,steps).at(-1)}
function physicalNode(n){return n==='centerA'||n==='centerB'?'center':n}
function yutMove(s,index){if(s.done||s.phase!=='choose'||!Number.isInteger(index)||index<0||index>1)return false;const side=s.turn,other=side==='player'?'npc':'player',p=s.pieces[side][index];if(p.node==='finish')return false;const from=p.node,to=yutPath(from,s.roll);p.node=to;let captures=0;if(to!=='finish'&&to!=='start'){for(const enemy of s.pieces[other])if(physicalNode(enemy.node)===physicalNode(to)){enemy.node='start';captures++}}
 s.moved={side,index,from,to,captures,path:yutTrail(from,s.roll),age:0};if(s.pieces[side].every(p=>p.node==='finish')){s.done=true;s.won=side==='player';s.phase='done';return true}
 const extra=s.roll>=4||captures>0;if(!extra)s.turn=other;s.phase='roll';s.clock=0;return true}
function yutAI(s){const rank=n=>n==='finish'?100:n==='start'?0:n.startsWith('o')?Number(n.slice(1)):n.startsWith('a')||n==='centerA'?12:n.startsWith('b')||n==='centerB'?17:0;return s.pieces.npc.map((p,i)=>{const dest=yutPath(p.node,s.roll),capture=s.pieces.player.some(x=>x.node!=='start'&&x.node!=='finish'&&physicalNode(x.node)===physicalNode(dest));return{i,value:p.node==='finish'?-1000:rank(dest)+(capture?35:0)}}).sort((a,b)=>b.value-a.value)[0].i}
function stepYut(s,dt,random=Math.random){if(s.moved)s.moved.age+=dt;if(s.done)return null;s.clock+=dt;if(s.phase==='moving'&&s.clock>=.65){s.phase='choose';s.clock=0;return'roll'}if(s.turn==='npc'&&s.phase==='roll'&&s.clock>=.65){yutRoll(s,random);return'npc-roll'}if(s.turn==='npc'&&s.phase==='choose'&&s.clock>=.7){yutMove(s,yutAI(s));return s.done?'lose':'npc-move'}return null}
// A fresh local festival run uses three skill tiers per event; no global rank or SP.
function cup(){return{index:0,results:[],done:false,total:0}}
function cupScore(id,s){if(!s.done)return 0;if(id==='ddakji'||id==='yut'){if(!s.won)return 1;return id==='ddakji'&&s.npc===0||id==='yut'&&s.pieces.npc.every(p=>p.node!=='finish')?3:2}if(id==='tuho')return s.tries<=3?3:s.tries<=6?2:1;if(id==='jegi')return s.misses===0?3:s.misses<=2?2:1;if(id==='hop')return s.perfect>=16?3:s.perfect>=8?2:1;return 0}
function cupRecord(c,id,s){const order=[...core,...bonus];if(c.done||order[c.index]!==id)return false;const score=cupScore(id,s);if(!score)return false;c.results.push({id,score});c.total+=score;c.index++;c.done=c.index===order.length;return true}
return{W,H,core,bonus,spots,walls,decor,ddakji,ddakjiPower,ddakjiImpact,slamDdakji,stepDdakji,yut,yutRoll,yutPath,yutTrail,yutMove,yutAI,stepYut,cup,cupScore,cupRecord,clamp,cleanSave,award,buyDecor,resident,visitor,free,move,nearest,tuho,tolerance,predict,pullAim,launch,stepThrow,jegi,kickWindow,readyKick,kick,stepJegi,cells,hop,rowsFor,routeFor,nextHop,hopBeat,hopGrade,recordHop,throwStone,hopJump,stepHop}
});
