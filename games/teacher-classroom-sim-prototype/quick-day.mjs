import {classroomMusic,sceneFor} from './classroom-music.mjs';
import {desk,walls} from './quick-classroom.mjs';
import {seatPair,swapPlaces,carry,milkCarton,tray} from './quick-props.mjs';
import {paper,cleanBoard,fly} from './quick-hands.mjs';
import {kids,preferenceFor} from './class-list.mjs';

export const plan=[
 ['업무','출석 확인'],['순발력','종이비행기'],['선택','첫 수업'],['업무','숙제 채점'],
 ['관찰','시험 감독'],['순발력','졸음 퇴치'],['업무','짝꿍 정하기'],['선택','쉬는 시간'],
 ['꾸미기','교실 한쪽'],['업무','급식 배식'],['순발력','우유 배달'],['선택','점심시간'],
 ['관찰','분실물 찾기'],['업무','발표 기회'],['순발력','칠판 지우기'],['업무','수학 채점'],
 ['선택','마지막 교시'],['순발력','하교 준비'],['업무','알림장 검사'],['꾸미기','종례 선물']
];
export const seconds={업무:14,순발력:6,선택:14,관찰:16,꾸미기:12};
// Each odd frame pairs the repeat student with a different classmate.
export function examLook(ids,turn){
 return turn%2 ? [ids[0],ids[(turn+1)/2]] : [];
}
export function deskCount(step){
 return [0,18].includes(step)?3:[5,12,17].includes(step)?2:1;
}
const decisions=[
 ['체육 한 번 더 하면 안 돼요?', ['운동장으로!',[-2,9,3,-4]],['수학 퍼즐부터',[9,-2,1,-1]]],
 ['둘이 창가 자리에 앉겠대요.', ['번갈아 쓰기',[0,3,8,-4]],['가위바위보',[2,6,-2,3]]],
 ['점심 먹고 뭘 할까요?', ['책 읽어 주기',[8,4,0,-5]],['자유 시간',[-2,5,0,8]]],
 ['발표를 못 한 친구들이 있어요.', ['작은 발표회',[5,2,8,-6]],['내일로 미루기',[0,-2,2,9]]]
];
const names=['학업','행복','화목','체력'];
const furniture=[['📚 학급문고','🌱 화분'],['🎨 작품판','⚽ 공 바구니']];
const key='teacher_quick_room_v1';
export function dayResult(done){
 return {scope:'shift',status:'completed',outcome:done>=18?'clear':'fail',
  activities:plan.length,successful:done,score:done,scoreOptions:{unit:'개'}};
}
export function reward(i,pick=0){
 const type=plan[i][0];
 if(type==='선택')return decisions[[2,7,11,16].indexOf(i)][pick+1][1];
 if(type==='꾸미기')return [[6,0,0,0],[0,3,3,0],[0,0,6,0],[0,6,0,0]][(i===8?0:2)+pick];
 if(i===6)return [0,3,7,-1];
 if(i===3||i===15)return [4,1,0,-2];
 if(type==='관찰')return [3,1,5,-2];
 if(type==='순발력')return [1,2,1,-2];
 return [2,1,1,-2];
}
export function adjust(stats,delta){
 return stats.map((v,i)=>Math.max(0,Math.min(100,v+delta[i])));
}
export function ending([study,joy,team,energy]){
 if(energy<25)return '오늘은 푹 쉬어요';
 if(Math.min(study,joy,team)>=72&&Math.max(study,joy,team)-Math.min(study,joy,team)<=9)return '전설의 담임';
 if(Math.max(study,joy,team)<50)return '내일은 한 걸음 더';
 return study>=Math.max(joy,team)?'배움이 넘치는 교실':joy>=team?'웃음 가득한 교실':'서로 돕는 교실';
}
if(typeof document!=='undefined')start();
function start(){
 const $=id=>document.getElementById(id),v=window.KidscadeAvatarV4;
 const music=classroomMusic();
 const buttons=kids.map((k,i)=>{
  const b=document.createElement('button');
  b.className='seat';b.disabled=true;
  b.innerHTML='<img alt=""><canvas class="desk" aria-hidden="true"></canvas><span class="pencil" aria-hidden="true"></span><b>'+k.name+'</b><i hidden></i>';
  desk(b.querySelector('.desk'),i);$('room').append(b);return b;
 });
 let release=null;
 let saved=true,room=[],stats,step,remaining,total,done,observe,goals,locked=true,subject,links,earned,elapsed;
 try{const stored=JSON.parse(localStorage.getItem(key));if(Array.isArray(stored))room=stored.filter(x=>furniture.flat().includes(x))}catch{}
 const shuffle=arr=>{const a=[...arr];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
 const change=d=>names.map((n,i)=>d[i]?n+' '+(d[i]>0?'+':'')+d[i]:'').filter(Boolean).join(' · ');
 function face(i,mode='stand'){
  const img=i<0?$('teacher'):buttons[i].querySelector('img');
  if(!v?.ready){img.alt=i<0?'담임':'학생';return}
  const parts=v.blank();
  Object.assign(parts,i<0?[2,1,0,3]:[i%8,(i*3)%8,i%4,(i*5+Math.floor(i/8))%8,i%6]);
  let code=v.encode(parts);
  if(i<0)try{const mine=localStorage.getItem(v.CODE_KEY);if(v.encode(v.decode(mine)))code=mine}catch{}
  img.src=v.frame(code,mode,.3);
 }
 function hud(){
  walls(room);
  const bars=['#4576a9','#dc8344','#30947b','#b85b74'];
  $('stats').innerHTML=stats.map((n,i)=>`<span>${names[i]} <meter aria-label="${names[i]}" value="${n}" min="0" max="100" style="--bar:${bars[i]}"></meter>${n}</span>`).join('');
  $('decor').textContent=room.length?(saved?'우리 반  ':'이번 판만 · ')+room.join('　'):'오늘 꾸민 교실은 다음 판에도 남아요';
 }
 function choice(title,fn,sub='',primary=false){
  const b=document.createElement('button');b.textContent=title;
  if(sub){const small=document.createElement('small');small.textContent=sub;b.append(small)}
  if(primary)b.className='go';
  b.onclick=fn;$('choices').append(b);
 }
 function mark(i,text){
  const tag=buttons[i].querySelector('i');tag.textContent=text;tag.hidden=!text;
 }
 function clear(){
  $('stage').hidden=true;$('stage').replaceChildren();
  $('room').hidden=false;$('room').querySelector('.plane')?.remove();
  $('choices').replaceChildren();
  buttons.forEach((b,i)=>{b.disabled=true;b.onclick=null;b.classList.remove('done','talk','nap');b.classList.add('writing');mark(i,'');face(i)});
  $('time').value=1;
 }
 function newDay(){
  window.KidscadeGame?.start?.();
  $('room').append(...buttons);
  stats=[50,50,50,65];links=new Set();step=-1;done=0;earned=0;elapsed=0;subject='체육';hud();next();
 }
 function finish(ok,delta,message){
  if(locked)return;
  locked=true;
  release?.();release=null;
  $('stage').inert=true;
  const plane=$('room').querySelector('.plane');if(plane)plane.disabled=true;
  elapsed+=total-remaining;
  music.feedback(ok);
  if(ok)done++;
  stats=adjust(stats,delta);hud();
  buttons.forEach(b=>b.disabled=true);
  $('choices').replaceChildren();
  $('task').textContent=message;
  $('note').textContent=change(delta)||'다음 기회에 다시 도전해요';
  face(-1,ok?'smile':'surprise');
  const n=step;
  setTimeout(()=>{if(step===n&&locked)next()},1100);
 }
 function miss(){finish(false,[0,-2,-2,-2],'시간이 다 됐어요!')}
 function result(){
  music.scene('end');
  locked=true;clear();face(-1,'victory');
  $('label').textContent='종례 · '+Math.ceil(elapsed)+'초 활동';
  $('task').textContent=ending(stats);
  $('note').textContent='성공 '+done+'/20 · 새 짝꿍 '+links.size+'쌍 · 꾸민 곳 '+earned+'개';
  window.KidscadeGame?.result?.(dayResult(done));
  choice('다시 등교',newDay,'',true);
 }
 function next(){
  if($('rest').open||document.hidden){setTimeout(next,300);return}
  if(++step===plan.length){result();return}
  clear();$('stage').inert=false;face(-1);locked=false;observe=null;
  const [kind,title]=plan[step],ids=shuffle(kids.map((_,i)=>i));
  music.scene(sceneFor[title]);
  total=remaining=seconds[kind];
  $('label').textContent=(step+1)+'/20 · '+title+' · '+total+'초';
  $('task').textContent=title;$('note').textContent='';
  if(kind==='선택'){
   const [prompt,...opts]=decisions[[2,7,11,16].indexOf(step)];
   $('task').textContent=prompt;$('note').textContent='어떻게 할까요?';
   opts.forEach(([label,delta],i)=>choice(label,()=>{
    if(step===2)subject=i?'수학':'체육';
    finish(true,delta,label)
   },change(delta)));
   return;
  }
  if(kind==='꾸미기'){
   const slot=step===8?0:1;
   $('task').textContent='교실에 뭘 놓을까요?';
   $('note').textContent='고른 물건은 다음 날에도 남아요';
   furniture[slot].forEach((item,i)=>{
    const d=reward(step,i);
    choice(item,()=>{
     room=room.filter(x=>!furniture[slot].includes(x));room.push(item);earned++;
     try{localStorage.setItem(key,JSON.stringify(room));saved=true}catch{saved=false}
     finish(true,d,item+' 설치 완료')
    },change(d))
   });return;
  }
  if(step===1){
   $('task').textContent='종이비행기를 잡아요!';
   $('note').textContent='교실을 가로지르는 비행기를 눌러요';
   const move=fly($('room'),()=>finish(true,reward(step),'비행기 착륙 성공!'));
   observe=()=>move(total-remaining);observe();return;
  }
  if([3,14,15].includes(step)){
   $('room').hidden=true;$('stage').hidden=false;
  }
  if(step===14){
   $('task').textContent='낙서 여섯 개를 문질러 지워요';
   $('note').textContent='손가락이나 마우스로 쓱쓱! 키보드는 Tab 후 Space';
   cleanBoard($('stage'),n=>$('note').textContent='남은 낙서 '+n+'개',
    ()=>finish(true,reward(step),'칠판이 반짝반짝!'));
   return;
  }
  if(step===3||step===15){
   let count=0;
   function grade(){
    const a=2+Math.floor(Math.random()*8),b=2+Math.floor(Math.random()*8);
    const answer=step===3?a+b:a*b,correct=Math.random()<.5;
    const written=correct?answer:answer+(Math.random()<.5?1:-1);
    $('task').textContent=a+(step===3?' + ':' × ')+b+' = '+written;
    $('note').textContent=kids[ids[count]].name+'의 답 · '+(count+1)+'/3';
    $('choices').replaceChildren();
    const submit=yes=>{
     if(locked)return;
     if(yes!==correct){finish(false,[-2,0,0,-1],'정답은 '+answer+'!');return}
     face(ids[count],'smile');mark(ids[count],'✓');
     if(++count===3)finish(true,reward(step),'채점 끝!');else grade();
    };
    $('note').textContent+=' · 정답은 ○, 오답은 / 를 그려요';
    paper($('stage'),$('task').textContent,submit,()=>{$('note').textContent='조금 더 크게 그리거나 버튼을 눌러요'});
    for(const yes of [true,false])choice(yes?'○ 맞아요':'/ 다시 풀기',()=>submit(yes))
   }
   grade();return;
  }

  if(step===6){
   const order=[...$('room').children].map(b=>buttons.indexOf(b));
   const i=ids[0],[to,friend]=seatPair(order,i);
   const prompt=kids[i].name+' → '+kids[friend].name+' 옆 파란 자리';
   $('task').textContent=prompt;
   $('note').textContent='노란 학생을 파란 자리로 끌거나 차례로 눌러요';
   mark(i,'이동');mark(to,'여기');mark(friend,'짝');
   release=carry(buttons[i],buttons[to],()=>{
    swapPlaces($('room'),buttons[i],buttons[to]);
    links.add([i,friend].sort().join('-'));
    for(const id of [i,friend]){mark(id,'짝');face(id,'smile')}
    mark(to,'');
    finish(true,reward(step),kids[i].name+' · '+kids[friend].name+' 짝꿍 성공!');
   },()=>{$('note').textContent='노란 학생을 먼저 집고 파란 자리에 놓아요'});
   return;
  }
  if(step===9){
   const portions=shuffle([1,2,3]);
   $('room').hidden=true;$('stage').hidden=false;
   $('task').textContent=kids[ids[0]].name+'의 식판을 채워요';
   $('note').textContent='목표 숫자만큼 + 로 담고, 넘치면 − 로 덜어요';
   tray($('stage'),portions,()=>finish(true,reward(step),'딱 맞게 배식했어요!'));
   return;
  }
  if(step===10){
   const i=ids[0],carton=milkCarton();
   $('choices').append(carton);mark(i,'우유');
   $('task').textContent=kids[i].name+' 책상에 우유 배달!';
   $('note').textContent='우유를 끌거나 우유와 책상을 차례로 눌러요';
   release=carry(carton,buttons[i],()=>{
    mark(i,'고마워');face(i,'smile');
    finish(true,reward(step),'우유 배달 완료!');
   },()=>{$('note').textContent='우유를 집고 파란 책상을 눌러요'});
   return;
  }
  const sets={
   0:['손 든 세 명의 출석을 확인해요','✋','📖'],
   4:['반복해서 옆을 보는 학생을 찾아요','👀→','✍️'],
   5:['차례로 조는 두 명을 깨워요','💤','📖'],
   12:['연필 두 자루를 찾아요','✏️','🖊️'],
   13:[subject+' 발표자를 골라요',subject==='체육'?'⚽':'🔢',''],
   17:['가방을 안 챙긴 두 명을 도와요','📕','🎒'],
   18:['빈 알림장 세 권을 확인해요','📄','📝']
  };
  const [prompt,target,other]=sets[step];
  const count=deskCount(step);
  if(step===13)ids.sort((a,b)=>Number(preferenceFor(kids[b].id,subject)==='like')-Number(preferenceFor(kids[a].id,subject)==='like'));
  goals=new Set(ids.slice(0,count));
  $('task').textContent=prompt;
  $('note').textContent=target+' 표시를 눌러요 · 남은 수 '+goals.size;
  if(kind==='관찰'){
   let frame=-1;
   $('note').textContent=step===4?'👀→ 두 번 나온 자리를 눌러요. 한 번은 괜찮아요.':'책상을 차례로 살펴봐요. 연필 ✏️이 보인 자리를 눌러요.';
   observe=()=>{
    const turn=Math.floor((total-remaining)/.85);
    if(turn===frame)return;
    frame=turn;
    const looking=step===4?examLook(ids,turn):[];
    buttons.forEach((_,i)=>{
     if(buttons[i].disabled)return;
     if(step===4)buttons[i].classList.toggle('talk',looking.includes(i));
     if(step===4)mark(i,looking.includes(i)?'👀→':(i+turn)%4?'✍️':'👀↑');
     else mark(i,i%3===turn%3?(goals.has(i)?target:['🖊️','🖍️','🖌️','📏'][i%4]):'📕');
    });
   };
  }
  buttons.forEach((b,i)=>{
   const distractor=step===13&&ids.slice(1,5).includes(i)?(subject==='체육'?'🔢':'⚽'):other;
   const visible=goals.has(i)&&(step!==5||i===ids[0]);
   if(step===5&&visible)b.classList.add('nap');
   mark(i,visible?target:distractor);
   b.disabled=false;
   b.onclick=()=>{
    if(locked||b.disabled)return;
    if(step===4&&Math.floor((total-remaining)/.85)<3){$('note').textContent='한 번 더 지켜보세요!';return}
    if(!goals.has(i)||(step===5&&goals.size===2&&i!==ids[0])){finish(false,[0,-1,-2,0],'앗! 한 번 더 살펴봐요');return}
    goals.delete(i);b.disabled=true;b.classList.remove('nap','talk');b.classList.add('done');face(i,'smile');mark(i,'✓');
    if(step===5&&goals.size){
     buttons[ids[1]].classList.add('nap');mark(ids[1],target);
    }
    if(goals.size){$('note').textContent=target+' 남은 수 '+goals.size;return}
    finish(true,reward(step),title+' 성공!');
   }
  });
  observe?.();
 }
 let last=performance.now();
 function tick(now){
  const dt=(now-last)/1000;last=now;
  if(!locked&&!$('rest').open&&!document.hidden){
   remaining=Math.max(0,remaining-dt);
   observe?.();
   $('time').value=remaining/total;
   if(!remaining)miss();
  }
  requestAnimationFrame(tick)
 }
 function pause(){if(!$('rest').open)$('rest').showModal();music.sync()}
 function resume(){$('rest').close();music.sync();last=performance.now()}
 $('pause').onclick=pause;$('resume').onclick=resume;
 window.KidscadeGame?.registerPauseHandlers?.({pause,resume});
 document.addEventListener('visibilitychange',()=>{last=performance.now();if(document.hidden&&!locked)pause()});
 stats=[50,50,50,65];hud();
 $('label').textContent='우리 반 · 15명과 보내는 하루';
 $('task').textContent='오늘은 내가 담임 선생님!';
 $('note').textContent='활동 시간은 최대 4분. 20개 중 18개를 성공하면 줄무늬 티를 받아요.';
 $('pause').disabled=true;
 function ready(){
  clear();face(-1,'wave');$('pause').disabled=false;
  choice('등교하기',newDay,'',true);requestAnimationFrame(tick)
 }
 if(v)v.init().then(ready,ready);else ready()
}
