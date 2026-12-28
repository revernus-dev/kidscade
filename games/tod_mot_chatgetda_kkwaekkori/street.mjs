// Coordinates are in street pixels. Each route stays on a pedestrian apron.
export const jobs=['의사','간호사','환자','구급대원','태권도 사범','태권도 수련생','배달원','경찰관'];
const tasks=['진찰을 하고 목에 청진기를 걸었어요','환자를 돌보며 민트색 근무복을 입었어요','진료를 기다리는 줄무늬 환자복 차림이에요','구급차에서 내린 주황색 구조복 차림이에요','검은 띠를 매고 발차기를 가르쳐요','노란 띠를 매고 태권도를 배우고 있어요','갈색 상자를 들고 물건을 전해요','남색 제복을 입고 길을 순찰해요'];
const uniforms=['#fffdf1','#53d7c2','#a6d7f4','#ff792b','#fff9ee','#fff9ee','#ffce42','#385593'];
const looks=['동그란 안경','고양이 귀','빨간 뿔','금빛 왕관','토끼 귀'];
const spots=[
 [0,168,392],[1,328,445],[2,493,378],[0,633,456],[3,92,524],
 [2,238,560],[1,462,544],[3,600,583],[6,750,398],[7,739,551],
 [4,921,384],[5,1080,440],[5,1260,377],[4,1361,499],[5,961,552],
 [6,1153,552],[2,325,838],[7,596,809],[6,872,847],[5,1160,816]
];
export function residents(random=Math.random){
 const used=jobs.map(()=>Math.floor(random()*5));
 return spots.map(([job,x,y],id)=>{
  const look=used[job]++%5;
  return {job,x,y,id,look,hair:Math.floor(random()*16),phase:random()*8,
   clue:tasks[job]+' · '+looks[look]+(look===1||look===4?'를':'을')+' 찾아요'};
 });
}
const route=[[-1,-1],[1,-1],[1,1],[-1,1],[-1,0],[0,-1],[1,0],[0,1],[-1,0]];
export function pose(person,time){
 const tick=(person.phase+time/(2.3+person.id%4*.27))%8;
 const i=Math.floor(tick),u=Math.min(1,(tick-i)*1.32);
 const [x,y]=route[i],[a,b]=route[i+1];
 return {person,x:person.x+42*(x+(a-x)*u),y:person.y+22*(y+(b-y)*u),
  left:a===x?i===3:a<x,step:u===1?0:Math.floor(time*8)%8};
}
const ink='#44343d';
function brush(c){
 const fill=(color,edge=ink,w=4)=>{
  c.fillStyle=color;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 };
 const box=(x,y,w,h,color,r=0,edge=ink,l=4)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);fill(color,edge,l)
 };
 const oval=(x,y,w,h,color,edge=ink,l=4)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(color,edge,l)
 };
 const poly=(points,color,edge=ink,l=4)=>{
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();fill(color,edge,l)
 };
 const label=(txt,x,y,size,color)=>{
  c.font='900 '+size+'px Hangul, "Malgun Gothic", sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(txt,x,y)
 };
 c.lineJoin='round';return {box,oval,poly,label}
}
export function street(c){
 const {box,oval,poly,label}=brush(c);
 box(0,0,1440,900,'#edc796',0,null);
 for(let row=0;row<24;row++)for(let k=-1;k<19;k++)
  box(k*84+row%2*42,row*40,82,38,['#f5dbad','#f8dfb4','#f3d6a4'][(k+row*7+3)%3],3,null);
 box(0,0,1440,234,'#a3cf7c',0,null);
 for(let j=0;j<34;j++)oval(j*46,56+j%4*19,67,75,j%2?'#649b65':'#77b269','#4e7952',3);
 box(0,602,1440,166,'#807d84',0,null);
 for(const y of [600,753]){
  box(0,y,1440,18,'#a19288',0,null);
  for(let x=0;x<1440;x+=72)box(x,y,70,10,'#fff1cb',2,null)
 }
 for(let x=0;x<1440;x+=110)box(x,681,64,6,'#ffd481',2,null);
 for(const x of [310,1020])for(let j=0;j<7;j++)box(x,621+j*19,138,12,'#fff4da',2,null);
 function building(x,y,w,clinic){
  c.save();c.translate(x,y);
  const roof=clinic?'#428c95':'#4c516d',light=clinic?'#89d4d0':'#9897b2',sign=clinic?'#218481':'#b04037';
  poly([0,312,w,312,w+99,267,w+139,297,w+28,353,-13,353],'#88513a36',null);
  poly([w,98,w+66,51,w+66,266,w,314],'#c5967a');
  for(let j=0;j<2;j++)poly([w+12+j*25,148-j*18,w+30+j*25,136-j*18,w+30+j*25,216-j*18,w+12+j*25,228-j*18],'#487482');
  box(0,92,w,222,clinic?'#fff4d8':'#ffe0aa',3);
  box(0,280,w,34,roof);
  box(0,97,w,34,'#88503944',0,null);
  poly([-15,87,60,17,w+82,17,w+10,87],light);
  poly([w+10,87,w+82,17,w+82,43,w+10,111],roof);
  for(let i=0;i<w;i+=25)poly([i,84,i+64,22,i+71,22,i+7,84],roof,null);
  box(-15,85,w+26,26,roof,5);
  box(55,62,w-110,70,'#82483e',10);
  box(55,54,w-110,70,clinic?'#fffdf1':sign,10);
  if(clinic){
   box(100,67,16,42,sign,3,null);box(87,80,42,16,sign,3,null)
  }else{
   oval(105,89,23,23,'#fff9df');
   poly([89,93,105,71,121,93,105,105],'#395580',null)
  }
  label(clinic?'새  봄  병  원':'힘 찬 태 권 도',w/2+23,102,36,clinic?sign:'#fff8d5');
  for(const left of [25,w-174]){
   box(left,155,149,113,'#518090',6);
   box(left+6,162,137,97,'#a9e1de',3,null);
   poly([left+13,249,left+74,162,left+109,162,left+48,249],'#d7f6e9',null);
   if(clinic){
    for(let k=0;k<3;k++){
     box(left+12+k*44,217,36,34,'#3f9696',6);
     box(left+12+k*44,241,36,10,'#8bcac1',3)
    }
   }else{
    for(let k=0;k<2;k++){
     const a=left+42+k*65;
     box(a,163,5,30,ink,0,null);box(a-16,181,34,67,'#cb483c',12);box(a-16,193,34,12,'#ffeab9',2)
    }
   }
   box(left+70,155,9,113,'#fff0cc',1);box(left-5,264,159,12,'#fff2cf',3)
  }
  box(w/2-72,156,144,158,'#396272',5);
  for(let k=0;k<2;k++){
   const a=w/2-65+66*k;
   box(a,162,63,149,'#85beba',1);
   box(a,238,63,15,'#fff6d2',0,null);box(a+(k?6:49),216,8,42,'#f4cc6a',3)
  }
  box(w/2-89,306,178,18,'#b99c88',3);box(w/2-99,319,198,14,'#ffecc6',3);
  box(w/2-89,142,178,25,sign,5);
  for(let k=0;k<7;k++)box(w/2-88+25*k,146,25,22,k%2?'#fff6ca':sign,5);
  c.restore()
 }
 building(50,0,535,true);building(814,5,520,false);
 for(const x of [653,775])for(let y=0;y<300;y+=50)box(x,y,14,48,'#f5edcb',4,'#bc986f',2);
 // Corner planters, sidewalk signs and zebra crossings mark the entrances.
 for(const x of [57,532,823,1274]){
  oval(x+38,338,52,9,'#7a513740',null);
  box(x,306,79,29,'#bb6742',6);
  for(let j=0;j<5;j++){
   oval(x+10+j*15,302-j%2*9,14,14,'#66a653','#3f7251',3);
   oval(x+10+j*15,297-j%2*9,6,6,j%2?'#ff9c9c':'#fff9b4',null)
  }
 }
 for(const x of [280,1004]){
  oval(x,589,29,7,'#42324242',null);
  box(x-5,482,10,109,'#f4e6c6',3);
  box(x-30,450,60,60,'#337b99',10);
  poly([x,455,x-24,500,x+24,500],'#fffbde',null);
  oval(x,476,4,4,ink,null);
  poly([x-1,481,x+7,481,x+12,496,x+6,496,x,489,x-8,496,x-13,496],ink,null)
 }
 for(const x of [451,1216]){
  oval(x,864,78,11,'#5d463952',null);
  for(const a of [-46,46])box(x+a,819,9,44,'#38625e',3);
  for(const y of [786,804,831])box(x-64,y,128,16,'#c47a44',5)
 }
 // Parked ambulance and lane markings.
 c.save();c.translate(39,592);
 oval(115,103,123,20,'#42324255',null);
 box(0,15,165,84,'#fffbea',10);
 poly([165,36,204,36,235,72,235,99,165,99],'#fffbea');
 poly([174,43,199,43,216,67,174,67],'#689faa');
 box(3,68,229,14,'#e75239',1,null);box(135,4,25,11,'#ea473a',5);
 box(16,27,62,33,'#527f88',5);box(108,26,12,35,'#19816f',1,null);box(96,38,36,11,'#19816f',1,null);
 for(const x of [46,194]){oval(x,98,22,22,'#413643');oval(x,98,10,10,'#cec6b6')}
 c.restore();
 for(let j=0;j<4;j++){
  const x=1230+j*52;box(x,696,39,9,'#fff3d4',3);
  poly([x+4,696,x+15,654,x+22,654,x+35,696],'#eb593b');box(x+12,674,14,7,'#fff2d5',0,null)
 }
}
export function tree(c,x,y){
 const {box,oval}=brush(c);
 oval(x+11,y,60,16,'#6b592d44',null);box(x-10,y-88,21,89,'#986040',6);
 for(const [dx,dy,r,color] of [[0,-91,65,'#47865b'],[-32,-104,44,'#74af55'],[32,-109,45,'#74af55'],[0,-147,48,'#99c851']])
  oval(x+dx,y+dy,r,r*.89,color,'#365a40',4);
 for(const dx of [-32,12,34])oval(x+dx,y-139+dx*.5,9,6,'#d3e67c',null);
}
export function dress(c,api,person,step){
 const {job,look,hair}=person;
 const state=api.blank();state[0]=hair;state[3]=[19,20,20,17,19,19,4,21][job];
 state[4]=[12,4,10,12,12,12,2,12][job];state[5]=[1,0,0,23,0,0,12,23][job];
 state[6]=[0,2,9,1,8][look];state[7]=look===0?1:0;
 const p=api.motionPose(step?'walk':'stand',step);
 // Keep the V4 head and feet. A job-specific layer follows the torso.
 p.raise=0;p.swing=0;
 api.render(c,state,p,false);
 c.save();c.translate(344+(p.lean||0)*.6,573+p.breath-p.lift);
 const {box,oval,poly,label}=brush(c),cloth=uniforms[job];
 // Trouser cuffs track the same knee rotation as the V4 shoes.
 const pants=['#414863','#368b88','#8bc6ee','#333952','#fffdf0','#fffdf0','#485c78','#303957'][job];
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  poly([-3,220,91,219,110,320,98,340,8,339,-3,300],pants,ink,7);
  c.translate(52,323);c.rotate(side*(p.stride||0)-Math.abs(p.stride||0)*.42);
  poly([-44,-19,46,-19,40,80,-39,80],pants,ink,6);
  poly([-40,-16,39,-16,36,0,-41,7],'#281e3929',null);
  box(-34,60,69,8,job===3?'#ffed67':'#2e204533',2,null);
  c.restore()
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  poly([64,77,110,80,144,122,155,202,94,211,65,128],cloth,ink,8);
  poly([97,171,151,161,154,184,99,195],job===3?'#fff550':job===7?'#f4bf53':'#37245230',null);
  c.restore()
 }
 poly([-62,60,-96,94,-82,158,-102,245,102,245,82,158,96,94,62,60,0,71],cloth,ink,8);
 poly([-85,150,-48,215,94,208,100,238,-96,238],'#361b4824',null);
 poly([-46,61,0,75,46,61,0,120],'#faf0d8',ink,6);
 if(job===0){
  poly([-21,75,21,75,0,160],'#3378af');
  c.beginPath();c.arc(-6,120,51,0,Math.PI);c.strokeStyle=ink;c.lineWidth=11;c.stroke();
  box(-62,86,11,38,ink,0,null);box(40,86,11,38,ink,0,null);oval(44,156,18,18,'#74c9ce',ink,7);
  box(-66,186,54,34,'#c8e7ee',4)
 }else if(job===1){
  box(-65,138,52,61,'#fffef0',5);box(-45,148,12,36,'#158479',0,null);box(-57,160,36,12,'#158479',0,null);
  box(15,164,55,35,'#329991',4)
 }else if(job===2){
  for(let y=129;y<=223;y+=31)box(-78,y,156,13,'#4779b2',1,null)
 }else if(job===3){
  box(-88,156,176,26,'#fff574',0);box(-7,89,14,150,ink,0,null);label('119',0,222,46,'#fff')
 }else if(job===4||job===5){
  const belt=job===4?'#302238':'#ffcf19';
  poly([-45,62,0,112,45,62,63,74,0,147,-63,74],job===4?ink:'#cec6cf',ink,5);
  box(-96,174,192,32,belt,4);poly([0,183,53,230,29,247,0,207,-26,248,-49,232],belt)
 }else if(job===6){
  box(-99,139,198,120,'#c28249',8,ink,9);box(-20,141,40,114,'#ffdc89',0,null);
  box(35,183,51,37,'#fff5db',3);for(const x of [-107,107])oval(x,210,24,28,'#ffd3ac')
 }else{
  poly([-22,72,20,72,0,161],'#222239');
  poly([28,122,75,122,72,158,52,174,30,158],'#ffd456');
  box(-97,195,194,28,'#232131',4);box(-21,195,42,28,'#ffc152',4)
 }
 c.restore()
}

export const trees=[[20,403],[676,330],[1414,343],[91,880],[1350,883],[723,801]];
export function pick(entries,x,y){
 for(let i=entries.length-1;i>=0;i--){
  const a=entries[i];
  if(a.person&&Math.abs(x-a.x)<=46&&y>=a.y-136&&y<=a.y+4)return a.person;
 }
}
export function deal(list,random=Math.random){
 const deck=[];
 for(const group of [[0,1,2,3],[4,5],[6,7],[0,1,2,3],[4,5,6,7]]){
  const pool=list.filter(p=>group.includes(p.job)&&!deck.some(q=>q.job===p.job));
  deck.push(pool[Math.floor(random()*pool.length)])
 }
 return deck
}
export function compose(c,people,time,sprite){
 const entries=[...people.map(p=>pose(p,time)),...trees.map(([x,y])=>({x,y}))].sort((a,b)=>a.y-b.y);
 for(const {x,y,person,left,step} of entries){
  if(!person){tree(c,x,y);continue}
  c.save();c.translate(x,y);c.scale(left?1:-1,1);
  c.fillStyle='#39202e44';c.beginPath();c.ellipse(0,0,39,9,0,0,7);c.fill();
  c.drawImage(sprite(person,step),-52,-160,104,164);c.restore()
 }
 return entries
}
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas
}
async function avatar(){
 if(!window.KidscadeAvatarV4)await new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='../../app/features/avatar/avatar-v4-runtime.js';
  script.onload=resolve;script.onerror=reject;document.head.append(script)
 });
 const api=window.KidscadeAvatarV4;await api.init();return api
}
export function mount(root,open){
 const find=id=>root.querySelector('#'+id);
 const canvas=find('streetView'),c=canvas.getContext('2d');
 const note=find('streetNote'),title=find('streetClue'),hint=find('streetHint');
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 let people,deck,round,api,base,scratch,frame,token=0,ready=false,clock,last,entries=[],waiting=0;
 const sprites=new Map(),pointers=new Map();
 let zoom=1,scale=1,dx=0,dy=0,drag=false,start;
 function sprite(person,step){
  const key=person.id*8+step;
  if(!sprites.has(key)){
   dress(scratch,api,person,step);
   const tile=surface(136,214);
   tile.getContext('2d').drawImage(scratch.canvas,0,0,136,214);sprites.set(key,tile)
  }
  return sprites.get(key)
 }
 function fit(){
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
  canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  zoom=1;dx=0;dy=0;camera()
 }
 function camera(){
  const w=canvas.width,h=canvas.height;
  scale=Math.min(w/1440,h/900)*zoom;
  const mx=Math.max(0,(1440*scale-w)/2),my=Math.max(0,(900*scale-h)/2);
  dx=clamp(dx,-mx,mx);dy=clamp(dy,-my,my)
 }
 function magnify(f,x=0,y=0){
  const old=zoom;zoom=clamp(old*f,1,5);
  dx=x+(dx-x)*zoom/old;dy=y+(dy-y)*zoom/old;camera()
 }
 function mission(){
  waiting=0;note.textContent='장소와 옷차림을 살펴보세요. 두 손가락으로 확대할 수 있어요.';
  title.textContent=(round+1)+' / 5　'+deck[round].clue;
  hint.textContent='힌트';hint.disabled=false
 }
 function reset(){
  people=residents();deck=deal(people);round=0;clock=0;last=performance.now();sprites.clear();mission();fit()
 }
 function draw(now){
  if(!ready)return;
  frame=requestAnimationFrame(draw);
  if(now-last<32)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!waiting)clock+=dt;
  else if(now>=waiting){
   round++;
   if(round===deck.length){
    title.textContent='다섯 명을 모두 찾았어요!';
    note.textContent='새로운 단서로 다시 도전해 보세요.';
    hint.textContent='한 판 더';hint.disabled=false;waiting=Infinity
   }else mission()
  }
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#344956';c.fillRect(0,0,canvas.width,canvas.height);
  c.translate(canvas.width/2+dx,canvas.height/2+dy);c.scale(scale,scale);c.translate(-720,-450);
  c.drawImage(base,0,0);
  entries=compose(c,people,clock,sprite);
  if(waiting&&deck[round]){
   const a=entries.find(e=>e.person===deck[round]);
   c.beginPath();c.ellipse(a.x,a.y-67,58,85,0,0,7);c.strokeStyle='#fff935';c.lineWidth=8;c.stroke()
  }
 }
 function select(x,y){
  if(waiting||!ready)return;
  const person=pick(entries,720+(x-dx)/scale,450+(y-dy)/scale);
  if(!person)return;
  const target=deck[round];
  if(person===target){
   waiting=performance.now()+1100;hint.disabled=true;
   note.textContent='정답! '+jobs[person.job]+' 친구를 찾았어요.'
  }else note.textContent=person.job===target.job?'옷은 맞아요! 안경이나 머리 장식을 확인해요.':'이 친구는 '+jobs[person.job]+'예요. 단서를 다시 살펴봐요.'
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*canvas.width/r.width-canvas.width/2,(e.clientY-r.top)*canvas.height/r.height-canvas.height/2]
 }
 const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.onpointerdown=e=>{
  if(!ready)return;
  canvas.setPointerCapture(e.pointerId);start=point(e);pointers.set(e.pointerId,start);drag=pointers.size>1
 };
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const [x,y]=point(e);
  if(pointers.size===2){
   const before=distance();pointers.set(e.pointerId,[x,y]);
   const [a,b]=pointers.values();if(before>1)magnify(distance()/before,(a[0]+b[0])/2,(a[1]+b[1])/2)
  }else{
   if(Math.hypot(x-start[0],y-start[1])>8)drag=true;
   if(drag){dx+=x-prev[0];dy+=y-prev[1];camera()}
   pointers.set(e.pointerId,[x,y])
  }
 };
 canvas.onpointerup=e=>{if(pointers.delete(e.pointerId)&&!drag)select(...point(e))};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.2:1/1.2,...point(e))};
 find('streetIn').onclick=()=>magnify(1.35);
 find('streetOut').onclick=()=>magnify(1/1.35);
 find('streetHome').onclick=fit;
 hint.onclick=()=>{
  if(!ready)return;
  if(round===deck.length){reset();return}
  const target=deck[round],area=target.y>755?'길 건너편':target.x<660?'병원 앞':target.x>810?'태권도장 앞':'두 건물 사이';
  note.textContent=area+'에서 '+looks[target.look]+' 장식을 찾아보세요.'
 };
 find('streetExit').onclick=()=>root.close();
 const resize=new ResizeObserver(()=>{if(ready)fit()});
 root.onclose=()=>{
  token++;ready=false;cancelAnimationFrame(frame);resize.disconnect();pointers.clear();sprites.clear();
  entries=[];base=null;scratch=null;canvas.width=1;canvas.height=1
 };
 open.onclick=async()=>{
  const ticket=++token;root.showModal();hint.disabled=true;title.textContent='직업 거리';note.textContent='주민을 불러오는 중…';
  try{
   api=await avatar();if(ticket!==token||!root.open)return;
   base=surface(1440,900);street(base.getContext('2d'));scratch=surface(688,1080).getContext('2d');
   reset();ready=true;resize.observe(canvas);frame=requestAnimationFrame(draw)
  }catch{note.textContent='거리를 불러오지 못했어요. 마을로 돌아가 다시 시도해 주세요.'}
 }
}
if(typeof document!=='undefined'&&document.getElementById){
 const root=document.getElementById('jobStreet');
 if(root)mount(root,document.getElementById('streetStart'))
}
