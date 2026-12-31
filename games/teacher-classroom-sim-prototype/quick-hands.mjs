// Pointer mini-games share the main clock. No independent timers or animation loops.
export function penMark(points){
 if(points.length<2)return null;
 const xs=points.map(p=>p.x),ys=points.map(p=>p.y);
 const w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys);
 const a=points[0],b=points.at(-1),dx=b.x-a.x,dy=b.y-a.y;
 if(Math.min(w,h)<18)return null;
 const length=points.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-xs[i],p.y-ys[i]),0);
 const area=Math.abs(points.reduce((sum,p,i)=>sum+p.x*ys[(i+1)%ys.length]-p.y*xs[(i+1)%xs.length],0))/2;
 if(Math.hypot(dx,dy)<Math.max(w,h)*.55&&area>w*h*.4)return 'circle';
 if(Math.abs(dx)>=18&&Math.abs(dy)>=18&&length<Math.hypot(dx,dy)*1.3)return 'slash';
 return null;
}

function strokes(canvas,paint,end){
 let id=null,points=[];
 function move(e){
  if(e.pointerId!==id)return;
  const r=canvas.getBoundingClientRect();
  const p={x:(e.clientX-r.left)*canvas.width/r.width,y:(e.clientY-r.top)*canvas.height/r.height};
  const prev=points.at(-1)||p;
  points.push(p);paint(prev,p);
 }
 canvas.onpointerdown=e=>{
  if(id!==null||e.button!==0)return;
  id=e.pointerId;canvas.setPointerCapture(id);points=[];move(e);
 };
 canvas.onpointermove=move;
 canvas.onpointerup=e=>{
  if(id!==e.pointerId)return;
  move(e);id=null;end(points);
 };
 canvas.onpointercancel=()=>{id=null};
}

function sheet(stage,label){
 stage.replaceChildren();
 const canvas=document.createElement('canvas');
 canvas.width=420;canvas.height=220;canvas.setAttribute('aria-label',label);
 stage.append(canvas);
 return canvas;
}
function line(c,a,b,width,color){
 c.beginPath();c.strokeStyle=color;c.lineWidth=width;c.lineCap='round';
 c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.stroke();
}

export function paper(stage,equation,submit,retry){
 const canvas=sheet(stage,'빨간펜 채점. 동그라미나 빗금을 그리거나 버튼으로 채점하세요.');
 const c=canvas.getContext('2d');
 function draw(){
  c.fillStyle='#fffcf1';c.fillRect(0,0,420,220);
  c.fillStyle='#c6dee0';for(let y=22;y<220;y+=28)c.fillRect(0,y,420,1);
  c.fillStyle='#eb998d';c.fillRect(29,0,2,220);
  c.fillStyle='#1d4344';c.font='bold 38px sans-serif';c.textAlign='center';
  c.fillText(equation,210,122);
 }
 draw();
 strokes(canvas,(a,b)=>line(c,a,b,6,'#da3630'),points=>{
  const mark=penMark(points);
  if(mark)submit(mark==='circle');else{draw();retry()}
 });
}

export function cleanBoard(stage,progress,complete){
 const canvas=sheet(stage,'하얀 낙서를 문질러 지워요');
 const c=canvas.getContext('2d');
 const chalk=[[76,60],[210,63],[344,60],[76,157],[210,159],[344,158]];
 const left=new Set(chalk);
 c.fillStyle='#194f46';c.fillRect(0,0,420,220);
 c.strokeStyle='#f5f3d3';c.lineWidth=4;
 for(const [x,y] of chalk){
  c.beginPath();c.arc(x,y,31,0,2*Math.PI);c.stroke();
  c.fillStyle='#f5f3d3';c.fillRect(x-13,y-11,5,6);c.fillRect(x+8,y-11,5,6);
  c.beginPath();c.arc(x,y,15,.2,Math.PI-.2);c.stroke();
 }
 function wipe(a,b){
  const steps=Math.ceil(Math.hypot(b.x-a.x,b.y-a.y)/12)||1;
  for(let j=0;j<=steps;j++){
   const x=a.x+(b.x-a.x)*j/steps,y=a.y+(b.y-a.y)*j/steps;
   for(const item of left){
    if(Math.hypot(item[0]-x,item[1]-y)>47)continue;
    left.delete(item);c.fillStyle='#194f46';c.fillRect(item[0]-36,item[1]-36,72,72);
    progress(left.size);
    if(!left.size)complete();
   }
  }
 }
 strokes(canvas,wipe,()=>{});
 canvas.tabIndex=0;
 canvas.onkeydown=e=>{
  if(![' ','Enter'].includes(e.key)||e.repeat||!left.size)return;
  e.preventDefault();
  const [x,y]=left.values().next().value;wipe({x,y},{x,y});
 };
}

export function fly(room,catchIt){
 const b=document.createElement('button');
 b.className='plane';b.setAttribute('aria-label','종이비행기 잡기');
 const canvas=document.createElement('canvas');canvas.width=24;canvas.height=18;
 const c=canvas.getContext('2d');
 for(let x=1;x<=22;x++){
  const y=1+Math.floor((22-x)*.32);
  c.fillStyle='#244157';c.fillRect(x,y,1,Math.ceil(x*.63)+1);
  c.fillStyle='#fffdf1';c.fillRect(x,y+1,1,Math.floor(x*.55));
  c.fillStyle='#7ab2d1';c.fillRect(x,y+Math.floor(x*.34),1,Math.ceil(x*.17));
 }
 c.fillStyle='#26445b';c.fillRect(13,11,2,5);
 b.append(canvas);room.append(b);b.onclick=catchIt;
 const phase=Math.random()*6;
 const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 return t=>{
  const time=still?0:t;
  b.style.left=(50+37*Math.sin(time*1.9+phase))+'%';
  b.style.top=(47+30*Math.sin(time*2.8))+'%';
  b.style.transform='translate(-50%,-50%) scaleX('+(Math.cos(time*1.9+phase)>0?-1:1)+')';
 };
}
