(()=>{'use strict';
const LEVELS=
[[3, [6, 4, 8, 7, 5, 2]], [3, [0, 4, 2, 1, 5, 7]], [3, [0, 3, 7, 5, 2, 1, 4]], [3, [3, 7, 6, 4, 0, 1, 5, 8]], [4, [4, 0, 5, 2, 1, 6, 7, 11]], [4, [1, 4, 8, 13, 10, 9, 14, 11]], [3, [0, 4, 2, 1, 3, 7, 8]], [3, [6, 4, 0, 1, 5, 7, 3]], [4, [1, 4, 0, 5, 8, 13, 10, 15, 14, 11]], [4, [8, 13, 12, 9, 4, 0, 5, 2, 3, 7, 6, 10]], [5, [8, 7, 1, 0, 5, 11, 10, 6, 2, 3, 9]], [5, [11, 15, 20, 16, 22, 18, 13, 7, 8, 14, 19]], [5, [0, 1, 5, 6, 10, 11, 15]], [5, [6, 12, 7, 13, 8, 14, 9]], [5, [1, 7, 6, 12, 18, 17, 23]], [5, [3, 8, 12, 13, 18, 22, 23]], [5, [15, 10, 16, 12, 7, 13, 9]], [5, [2, 6, 7, 11, 12, 16, 17, 21, 20, 15, 10, 5, 0, 1]]];
const SAVE_KEY='pattern_lock_v5';
const $=id=>document.getElementById(id);
function loadSave(){try{const v=window.KidscadeStorage?.getJson?.(SAVE_KEY,null);if(v&&typeof v==='object')return normalizeSave(v)}catch(_){}try{const v=JSON.parse(localStorage.getItem(SAVE_KEY)||'null');if(v)return normalizeSave(v)}catch(_){}return{unlocked:1,stars:{},tutorialSeen:false,guideV6:false}}
function normalizeSave(v){return{unlocked:Math.max(1,Math.min(LEVELS.length,Number(v.unlocked)||1)),stars:v.stars&&typeof v.stars==='object'?v.stars:{},tutorialSeen:!!v.tutorialSeen,guideV6:!!v.guideV6}}
function persist(){try{if(window.KidscadeStorage?.setJson){window.KidscadeStorage.setJson(SAVE_KEY,save);return}}catch(_){}try{localStorage.setItem(SAVE_KEY,JSON.stringify(save))}catch(_){}}
function sound(name){try{window.KidscadeGame?.sound?.(name)}catch(_){}}
function sdkStart(){try{window.KidscadeGame?.start?.({mode:'pattern-deduction',levels:LEVELS.length})}catch(_){}}
function sdkScore(){try{window.KidscadeGame?.score?.(totalStars(),{unit:'별',higherIsBetter:true})}catch(_){}}
function sdkStageClear(stage,mode='campaign'){try{window.KidscadeGame?.result?.({scope:'stage',status:'completed',outcome:'clear',score:totalStars(),scoreOptions:{unit:'별',higherIsBetter:true},completed:true,completedCount:completedCount(),stage,mode})}catch(_){}}
function totalStars(){return Object.values(save.stars||{}).reduce((a,b)=>a+(Number(b)||0),0)}
function completedCount(){return Object.keys(save.stars||{}).filter(k=>(save.stars[k]||0)>0).length}
function dirSymbol(dr,dc){if(dr<0&&dc<0)return'↖';if(dr<0&&dc===0)return'↑';if(dr<0&&dc>0)return'↗';if(dr===0&&dc<0)return'←';if(dr===0&&dc>0)return'→';if(dr>0&&dc<0)return'↙';if(dr>0&&dc===0)return'↓';if(dr>0&&dc>0)return'↘';return'•'}
const vaults=['장난감 상자','학교 사물함','해적 보물함','고대 유적','우주 정거장','전설의 금고'];
const gems=['구슬 사탕','유리 팽이','별사탕','분필 수정','빛나는 지우개','반장 배지','바다의 눈물','선장의 루비','검은 진주','태양석','달의 파편','왕의 인장','혜성 결정','성운의 핵','은하의 별','용의 비늘','시간의 보석','무지개 왕관'];
const tones=['#74f1d4','#95ceff','#ffa580','#ffdc78','#d2acff','#ff94cd'];
const shapes=['50,4 89,26 94,64 65,94 28,91 6,55 14,23','49,3 95,49 50,97 5,49','50,2 65,34 99,39 74,63 80,96 50,80 20,96 26,63 1,39 35,34','50,3 80,24 80,76 50,97 19,76 19,24','20,14 80,14 98,42 50,95 2,42','50,4 92,26 92,74 50,96 8,74 8,26'];
function jewel(i){
 const pts=(i===17?'4,24 29,46 50,8 71,46 96,24 82,86 18,86':shapes[i%6]).split(' ');
 return '<svg viewBox="0 0 100 100" aria-hidden="true"><g fill="hsl('+((i*67+157)%360)+' 84% 62%)"><polygon points="'+pts.join(' ')+'"/>'+
 pts.map((v,j)=>'<polygon points="'+v+' '+pts[(j+1)%pts.length]+' 45,41" fill="'+(j%2?'#fff':'#071129')+'" opacity="'+(.12+.11*(j%4))+'"/>').join('')+
 '<path fill="white" d="M32 23l3 9 9 3-9 3-3 9-3-9-9-3 9-3Z"/></g></svg>';
}
const save=loadSave(),wrap=$('boardWrap'),dialog=$('popup');
let index=save.unlocked-1,mode='menu',n,answer=[],path=[],nodes=[],cursor=null,drag=null;
let checkpoint=0,limit=0;
let cost=0,preview=false,opening=false,timer,session=false,masked=new Set(),nextAction;
function menu(){
 clearTimeout(timer);mode='menu';drag=null;opening=preview=false;
 dialog.close();wrap.classList.remove('opening');
 $('menuScreen').hidden=false;$('gameScreen').hidden=true;
 $('progressText').textContent='보물 '+completedCount()+' / 18';
 $('starText').textContent='★ '+totalStars()+' / 54';
 $('levelGrid').replaceChildren();
 vaults.forEach((name,v)=>{
  const row=document.createElement('div');row.className='row';row.style.setProperty('--a',tones[v]);
  row.innerHTML='<span>'+name+'</span>';
  for(let i=v*3;i<v*3+3;i++){
   const b=document.createElement('button'),stars=save.stars[i+1]||0;
   b.disabled=i>=save.unlocked;b.classList.toggle('current',i===index);
   b.innerHTML=stars?jewel(i)+'<small>'+'★'.repeat(stars)+'</small>':(i+1)+'<small>'+(b.disabled?'잠김':['방향','기억','추리'][i%3])+'</small>';
   b.setAttribute('aria-label',(i+1)+'단계 '+(stars?gems[i]+' 별 '+stars+'개':name));
   b.onclick=()=>stars?pop(gems[i],name+' · '+(i+1)+'단계  '+ '★'.repeat(stars),'다시 도전',()=>start(i),jewel(i)):start(i);row.append(b);
  }
  $('levelGrid').append(row);
 });
 $('continueBtn').textContent=(completedCount()===18?'다시 도전':index?'이어하기':'첫 금고 열기')+' · '+(index+1)+'단계';
}
function pop(title,detail,label,action,art=''){
 $('resultTitle').textContent=title;$('detail').textContent=detail;$('nextBtn').textContent=label;
 $('prize').innerHTML=art;nextAction=action;dialog.showModal();
}
function start(i,kind='campaign',custom=[]){
 clearTimeout(timer);stateHint=null;checkpoint=0;mode=kind;preview=opening=false;drag=null;cursor=null;path=[];cost=0;masked=new Set();
 if(kind==='campaign'){index=i;[n,answer]=LEVELS[i]}else{n=4;answer=custom}
 limit=answer.length;
 if(!session){sdkStart();session=true}
 $('menuScreen').hidden=true;$('gameScreen').hidden=false;wrap.classList.remove('opening');
 $('gameScreen').style.setProperty('--a',tones[Math.floor(i/3)]);
 $('levelTitle').textContent=kind==='campaign'?vaults[Math.floor(i/3)]+' · '+(i+1)+'/18':'친구의 비밀 금고';
 $('clueBtn').hidden=kind==='create';
 nodes=[];$('board').replaceChildren();wrap.style.setProperty('--size',(49/n)+'%');
 for(let j=0;j<n*n;j++){
  const el=document.createElement('div'),x=(j%n+.5)*1000/n,y=(Math.floor(j/n)+.5)*1000/n;
  el.className='node';el.style.left=x/10+'%';el.style.top=y/10+'%';el.textContent=j+1;
  $('board').append(el);nodes.push({el,x,y});
 }
 if(kind==='create'){
  $('badge').textContent='문제 만들기';$('mission').textContent='친구 몰래 4개 이상 이어 봐';
 }else if(memory()){
  $('badge').textContent='기억 금고';$('mission').textContent='빛나는 순서를 기억해!';
 }else{
  if(i%3===2||kind==='friend')masked=chooseGaps();
  $('badge').textContent=masked.size?'빈칸 추리':'방향 읽기';
  $('mission').textContent=(answer[0]+1)+'번에서 '+(masked.size?(answer.at(-1)+1)+'번까지 빈칸을 풀어 봐':'시작해 화살표대로 이어 봐');
 }
 if(mirror()){
  $('badge').textContent='거울 금고';
  $('mission').textContent=(answer[0]+1)+'번에서 화살표의 좌우를 바꿔 봐';
 }
 $('feedback').textContent=mirror()?'위아래는 그대로! ↗는 ↖로, →는 ←로 가.':masked.size?'? 하나는 한 칸이야. 같은 점은 두 번 못 지나.':'점을 하나씩 누르거나 손가락으로 이어 봐.';
 render();if(memory())replay();
 wrap.focus({preventScroll:true});window.scrollTo(0,0);
}
function mirror(){return mode==='campaign'&&[6,12,15].includes(index)}
function memory(){return mode==='campaign'&&index%3===1}
function delta(a,b){return [Math.floor(b/n)-Math.floor(a/n),b%n-a%n]}
function arrows(){return answer.slice(1).map((v,i)=>delta(answer[i],v))}
// Count legal completions from the two visible endpoints. Stop at the second.
function unique(gaps){
 const steps=arrows(),used=new Set([answer[0]]);let count=0;
 function walk(at,k){
  if(count>1)return;
  if(k===steps.length){if(at===answer.at(-1))count++;return}
  for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
   if(!gaps.has(k)&&(steps[k][0]!==dy||steps[k][1]!==dx))continue;
   const x=at%n+dx,y=Math.floor(at/n)+dy,j=y*n+x;
   if(x<0||x>=n||y<0||y>=n||used.has(j))continue;
   used.add(j);walk(j,k+1);used.delete(j);
  }
 }
 walk(answer[0],0);return count===1;
}
function chooseGaps(){
 const gaps=new Set(),limit=mode==='friend'?2:Math.min(4,1+Math.floor(index/5));
 for(let i=0;i<answer.length-1&&gaps.size<limit;i++){
  const k=(Math.floor(answer.length/2)+i)%(answer.length-1);
  gaps.add(k);if(!unique(gaps))gaps.delete(k);
 }
 return gaps;
}
function replay(){
 clearTimeout(timer);preview=true;drag=null;cursor=null;path=[];
 limit=answer.length>7&&!checkpoint?Math.ceil(answer.length/2):answer.length;
 path=answer.slice(0,checkpoint);
 let j=checkpoint;
 $('feedback').textContent='다시 보기는 무료야. 순서가 끝나면 따라 그려 봐.';
 function frame(){
  if(j<limit){path.push(answer[j++]);render();sound('click');timer=setTimeout(frame,j===limit?1050:420)}
  else{preview=false;path=answer.slice(0,checkpoint);$('feedback').textContent=checkpoint?'남은 선을 이어 봐!':'이제 네 차례야!';render()}
 }
 frame();
}
function rating(){return Math.max(1,3-cost)}
function render(){
 $('stars').textContent=mode==='campaign'?'★'.repeat(rating())+'☆'.repeat(3-rating()):'';
 $('trace').setAttribute('points',path.map(i=>nodes[i].x+','+nodes[i].y).join(' '));
 $('tail').style.display='none';
 nodes.forEach(({el},i)=>{
  el.className='node';
  if(i===answer[0])el.classList.add('start');
  if(masked.size&&i===answer.at(-1))el.classList.add('end');
  if(path.includes(i))el.classList.add('visited');
  if(i===cursor||preview&&i===path.at(-1))el.classList.add('cursor');
 });
 $('clues').innerHTML=mode==='create'||memory()?'<b>'+path.length+' / '+(mode==='create'?'16':limit)+'</b>':arrows().map(([y,x],k)=>
  '<b class="'+(k<path.length-1?'done':k===path.length-1?'next':'')+'">'+(masked.has(k)?'?':dirSymbol(y,mirror()?-x:x))+'</b>').join('');
 $('submitBtn').disabled=preview||opening||(mode==='create'?path.length<4:path.length!==limit);
 $('submitBtn').textContent=mode==='create'?'친구에게 넘기기':preview?'잘 봐!':(limit<answer.length?'앞부분 확인':'금고 열기')+' · '+path.length+' / '+limit;
 $('clueBtn').textContent=memory()?'다시 보기':'힌트';
 for(const id of ['undoBtn','resetBtn','clueBtn'])$(id).disabled=preview||opening;
}
function append(j){
 if(preview||opening||dialog.open||!nodes[j]||path.includes(j))return;
 const last=path.at(-1);
 if(last!=null){
  const [y,x]=delta(last,j);
  if(x&&y&&Math.abs(x)!==Math.abs(y))return;
  const gap=Math.max(Math.abs(x),Math.abs(y)),step=Math.sign(y)*n+Math.sign(x);
  const chain=Array.from({length:gap},(_,k)=>last+step*(k+1));
  if(chain.some(v=>path.includes(v))||mode!=='create'&&path.length+gap>limit)return;
  path.push(...chain);
 }else path.push(j);
 cursor=j;render();sound('click');
}
function submit(){
 if(dialog.open||preview||opening||$('submitBtn').disabled)return;
 if(mode==='create'){
  const secret=[...path];path=[];render();
  pop('친구 차례!','화면을 넘겨주면 비밀 패턴을 추리할 수 있어.','추리 시작',()=>start(0,'friend',secret));return;
 }
 const bad=path.findIndex((v,i)=>answer[i]!==v);
 if(bad>=0){
  cost++;sound('wrong');const wrong=path[bad];path.length=bad;cursor=path.at(-1);render();nodes[wrong].el.classList.add('error');
  $('feedback').textContent=(bad+1)+'번째 점부터 다시! '+(bad?'맞은 선은 남겨 뒀어.':'금색 점에서 시작해.');return;
 }
 if(memory()&&limit<answer.length){checkpoint=limit;replay();return}
 opening=true;render();sound('correct');wrap.classList.add('opening');
 if(mode==='campaign'){
  const id=index+1;save.stars[id]=Math.max(save.stars[id]||0,rating());save.unlocked=Math.max(save.unlocked,Math.min(18,id+1));
  persist();sdkScore();sdkStageClear(id,'campaign');
 }else sdkStageClear('friend','friend');
 timer=setTimeout(()=>{
  if(mode==='friend'){pop('비밀 패턴 발견!','이제 역할을 바꿔 볼까?','새 패턴 내기',()=>start(0,'create'));return}
  const won=index;index=Math.min(17,won+1);
  pop(gems[won]+' 획득!', '★'.repeat(rating())+'☆'.repeat(3-rating())+'\n모은 보물 '+completedCount()+' / 18',won===17?'수집실로':'다음 금고',won===17?menu:()=>start(index),jewel(won));
 },480);
}
function point(e){
 const b=wrap.getBoundingClientRect(),x=1000*(e.clientX-b.left)/b.width,y=1000*(e.clientY-b.top)/b.height;
 return {x,y,j:nodes.findIndex(v=>Math.hypot(v.x-x,v.y-y)<380/n)};
}
wrap.onpointerdown=e=>{
 if(drag!==null||preview||opening||point(e).j<0)return;
 drag=e.pointerId;wrap.setPointerCapture(drag);append(point(e).j);
};
wrap.onpointermove=e=>{
 if(drag!==e.pointerId||!path.length)return;
 const {x,y,j}=point(e);if(j>=0)append(j);
 const a=nodes[path.at(-1)],tail=$('tail');tail.style.display='';
 for(const [k,v] of Object.entries({x1:a.x,y1:a.y,x2:x,y2:y}))tail.setAttribute(k,v);
};
wrap.onpointerup=wrap.onpointercancel=wrap.onlostpointercapture=e=>{
 if(e.pointerId===drag){drag=null;$('tail').style.display='none'}
};
$('continueBtn').onclick=()=>start(index);
$('freeBtn').onclick=()=>start(0,'create');
$('nextBtn').onclick=()=>{dialog.close();nextAction()};
$('resultMenuBtn').onclick=menu;dialog.oncancel=menu;
$('backBtn').onclick=()=>{if(!opening)menu()};
$('submitBtn').onclick=submit;
$('undoBtn').onclick=()=>{if(path.length>checkpoint)path.pop();cursor=path.at(-1);render()};
$('resetBtn').onclick=()=>{path.length=checkpoint;cursor=null;render()};
$('clueBtn').onclick=()=>{
 if(memory()){replay();return}
 let i=0;while(i<path.length&&path[i]===answer[i])i++;
 if(i===answer.length){$('feedback').textContent='금고를 열어 봐!';return}
 if(stateHint!==i)cost++;
 stateHint=i;path.length=i;cursor=answer[i];render();
 $('feedback').textContent=(i+1)+'번째는 '+(cursor+1)+'번 점이야.';
};
let stateHint=null;
$('helpBtn').onclick=()=>pop('금고 여는 법','금색 점부터 화살표 한 개에 한 칸씩 이어 봐. 점은 한 번만 지나갈 수 있어.\n\n기억 금고는 다시 봐도 괜찮아. 추리 금고는 마지막 점까지 가도록 ?를 채워 봐.\n\n힌트나 오답마다 별 하나가 줄어들어. 다시 도전하면 최고 기록이 남아.\n\n키보드로는 방향키로 옮기고 스페이스로 선택해. 엔터로 금고를 열어 봐.','도전하기',()=>start(index));
window.addEventListener('keydown',e=>{
 if(mode==='menu'||dialog.open||e.target instanceof HTMLButtonElement)return;
 if(preview||opening)return;
 const d={ArrowLeft:[0,-1],ArrowRight:[0,1],ArrowUp:[-1,0],ArrowDown:[1,0]}[e.key];
 if(d){
  const j=cursor??answer[0]??0,x=j%n+d[1],y=Math.floor(j/n)+d[0];
  if(cursor==null)cursor=j;
  else if(x>=0&&x<n&&y>=0&&y<n)cursor=y*n+x;
  render();
 }else if(e.key===' ')append(cursor??answer[0]??0);
 else if(e.key==='Enter')submit();
 else if(e.key==='Backspace')$('undoBtn').click();
 else return;
 e.preventDefault();
});
menu();
})();
