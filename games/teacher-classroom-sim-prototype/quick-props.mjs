// Coordinates are logical pixels; text and controls stay native for touch and keyboard.
export function swapPlaces(room,a,b){
 const marker=document.createTextNode('');
 room.insertBefore(marker,a);
 room.insertBefore(a,b);
 room.replaceChild(b,marker);
}

export function seatPair(order,student){
 const index=order.indexOf(student);
 const seat=(index+5)%order.length;
 const neighbor=seat%5===4?seat-1:seat+1;
 return [order[seat],order[neighbor]];
}

// A tap selects the same source as a drag. No HTML5 drag API needed on tablets.
export function carry(source,destination,complete,hint){
 let pointer=null,selected=false,ghost;
 const cancel=()=>{
  ghost?.remove();ghost=null;pointer=null;
 };
 source.classList.add('pickup');
 destination.classList.add('drop');
 source.disabled=destination.disabled=false;
 source.onclick=()=>{selected=true;source.classList.add('picked');hint()};
 destination.onclick=()=>{if(selected)complete();else hint()};
 source.onpointerdown=e=>{
  if(pointer!==null||e.button!==0)return;
  pointer=e.pointerId;source.setPointerCapture(pointer);
  selected=true;source.classList.add('picked');
 };
 source.onpointermove=e=>{
  if(pointer!==e.pointerId)return;
  if(!ghost){
   const art=source.querySelector('img,canvas');
   ghost=document.createElement('img');ghost.className='carried';ghost.alt='';
   ghost.src=art.tagName==='CANVAS'?art.toDataURL():art.src;
   document.body.append(ghost);
  }
  ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
 };
 source.onpointerup=e=>{
  if(pointer!==e.pointerId)return;
  const hit=destination.contains(document.elementFromPoint(e.clientX,e.clientY));
  cancel();if(hit)complete();else hint();
 };
 source.onpointercancel=source.onlostpointercapture=cancel;
 return ()=>{
  cancel();
  source.onpointerdown=source.onpointermove=source.onpointerup=source.onpointercancel=source.onlostpointercapture=null;
  source.onclick=destination.onclick=null;
  source.classList.remove('pickup','picked');destination.classList.remove('drop');
 };
}

export function milkCarton(){
 const b=document.createElement('button'),canvas=document.createElement('canvas');
 canvas.width=18;canvas.height=22;
 const c=canvas.getContext('2d');
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 const edge='#243d58',blue='#328dd4';
 r(4,0,10,4,edge);r(5,1,8,2,'#e7fbff');
 for(let j=0;j<4;j++){
  r(4-j,3+j,10+2*j,1,edge);
  r(5-j,3+j,8+2*j,1,blue);
 }
 r(1,7,16,15,edge);r(2,8,14,13,'#f8ffff');r(13,8,3,13,'#b5d9f2');
 r(2,17,11,4,blue);r(13,17,3,4,'#2467ab');
 r(5,12,5,4,blue);r(6,10,3,2,blue);r(7,9,1,1,blue);
 b.append(canvas,'우유 집기');return b;
}

export const foods=['밥','반찬','국'];
export function scoop(amounts,i,delta){
 return amounts.map((n,k)=>i===k?Math.min(3,Math.max(0,n+delta)):n);
}
export function tray(stage,goal,complete){
 let amounts=[0,0,0];
 const picture=document.createElement('canvas');
 picture.width=144;picture.height=62;
 const c=picture.getContext('2d');
 const r=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h)};
 function paint(){
  r(0,0,144,62,'#b67648');
  for(let y=0;y<62;y+=13)r(0,y,144,1,'#965a3a');
  r(3,4,138,55,'#465369');r(5,6,134,50,'#b5cbd7');r(6,6,132,2,'#edf6f9');
  amounts.forEach((n,i)=>{
   const x=10+i*43;
   r(x,12,38,39,'#667f91');r(x+2,15,34,34,'#91adbd');
   for(let k=0;k<n;k++){
    const y=39-10*k;
    r(x+2,y,34,10,['#fffce3','#d84d31','#ebad42'][i]);
    r(x+2,y,34,2,['#fff','#f37848','#ffda80'][i]);
    if(i===0){
     for(let j=0;j<6;j++){
      r(x+4+j*5,y+2+(j+k)%4,3,2,'#dfd1ae');
      if(k===n-1)r(x+3+j*5,y-1-j%3,6,4,'#fffce3');
     }
    }else if(i===1){
     for(let j=0;j<3;j++){
      const a=x+4+j*10,b=y+1+(j+k)%3;
      r(a,b,8,6,'#ff883e');r(a+1,b,6,2,'#fff09c');r(a+3,b+3,3,2,'#c63d22');
     }
    }else{
     r(x+6+k*4,y+2,6,5,'#fff6c6');r(x+23-k*2,y+3,5,3,'#548958');r(x+29,y+5,3,2,'#fff4a3');
    }
   }
  });
  picture.setAttribute('aria-label',foods.map((f,i)=>f+' '+amounts[i]+'번').join(', '));
 }
 stage.replaceChildren(picture);
 const controls=document.createElement('div');controls.className='serving';stage.append(controls);
 const readouts=[];
 function refresh(){
  paint();
  readouts.forEach((b,i)=>{
   b.textContent=foods[i]+' '+amounts[i]+'/'+goal[i];
   b.classList.toggle('full',amounts[i]===goal[i]);
  });
  if(goal.every((v,i)=>amounts[i]===v))complete();
 }
 foods.forEach((f,i)=>{
  const group=document.createElement('div');
  const count=document.createElement('strong');readouts.push(count);group.append(count);
  for(const delta of [-1,1]){
   const b=document.createElement('button');
   b.setAttribute('aria-label',f+(delta>0?' 담기':' 덜기'));
   b.textContent=delta>0?'+':'−';
   b.onclick=()=>{amounts=scoop(amounts,i,delta);refresh()};
   group.append(b);
  }
  controls.append(group);
 });
 refresh();
}
