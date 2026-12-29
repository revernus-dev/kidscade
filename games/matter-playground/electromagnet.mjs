// All electrical values are relative classroom units. The lamp or coil has
// unit resistance; the sample is in series. No mains or calibrated voltages.
export function circuit(sample,on,source,reverse=false){
  const r=sample.resistance;
  const current=on&&source&&Number.isFinite(r)?(reverse?-1:1)/(1+r):0;
  const power=current*current;
  return {current,brightness:power,heat:current?power*r:0};
}
export function field(x,y,poles){
  let bx=0,by=0;
  for(const [px,py,strength] of poles){
    const dx=x-px,dy=y-py;
    const weight=strength/Math.pow(dx*dx+dy*dy+100,1.5);
    bx+=dx*weight;by+=dy*weight;
  }
  return [bx,by];
}
export function attraction(target,magnetic,flip,drive){
  if(target==='magnet')return (flip?-1:1)*drive;
  return magnetic?Math.abs(drive):0;
}
export function advance(s,dt,drive,pull){
  // Damped motion on a rail, with end stops. A motor coasts on switch-off.
  const force=900*pull*Math.pow(140/(s.x-220),2);
  s.v=(s.v-force*dt)*Math.exp(-4*dt);
  s.x+=s.v*dt;
  if(s.x<=320||s.x>=524){s.x=Math.max(320,Math.min(524,s.x));s.v=0;}
  s.omega+=(drive*8-s.omega)*(1-Math.exp(-3*dt));
  s.angle=(s.angle+s.omega*dt)%(2*Math.PI);
}
const red='#fc705f',blue='#539dfb',mint='#6aebc6',gold='#ffcf72',ink='#dcebf4';
function polesAt(x,sign){return [[x-58,144,sign],[x+58,144,-sign]];}
export function drawBench(c,s){
  const {mode,drive,target,flip,x,flow,angle}=s;
  const line=(x1,y1,x2,y2,color,width=3)=>{
    c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.strokeStyle=color;c.lineWidth=width;c.stroke();
  };
  const box=(x,y,w,h,color,r=6)=>{
    c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill();
  };
  const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();};
  const text=(t,x,y,color=ink,size=21)=>{
    c.font='bold '+size+'px system-ui,"Noto Sans CJK KR","Malgun Gothic",sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y);
  };
  function magnet(cx,sign,coil=false){
    box(cx-76,121,152,50,'#071322');
    box(cx-74,119,76,46,sign?(sign>0?red:blue):'#546e81',4);
    box(cx,119,74,46,sign?(sign>0?blue:red):'#546e81',4);
    text(sign?(sign>0?'N':'S'):'–',cx-54,143,'white',24);
    text(sign?(sign>0?'S':'N'):'–',cx+54,143,'white',24);
    if(coil)for(let i=-30;i<=30;i+=10){
      line(cx+i-4,116,cx+i+4,168,'#834524',9);
      line(cx+i-5,115,cx+i+3,167,'#ffb064',5);
    }
  }
  c.fillStyle='#0c1d2c';c.fillRect(0,0,640,288);
  for(let i=10;i<640;i+=20)for(let j=14;j<288;j+=20)dot(i,j,1,'#264456');
  c.lineCap='round';
  if(mode==='circuit'||mode==='motor'){
    const wire=drive?mint:'#577185';
    const segments=[[78,44,190,44],[260,44,550,44],[550,44,550,95],[550,191,550,235],[550,235,78,235],[78,235,78,156],[78,130,78,44]];
    for(const seg of segments)line(...seg,wire,5);
    for(const px of [190,260])dot(px,44,8,gold);
    line(190,44,260,s.on?44:14,gold,6);
    if(s.wheel){dot(78,143,29,'#244766');text('G',78,143,mint,26);}
    else{
      for(const sign of [-1,1]){
        const y=143+13*sign,positive=(sign===1)===s.reverse,w=positive?28:13;
        line(78-w,y,78+w,y,positive?red:blue,7);
        text(positive?'+':'−',35,y,positive?red:blue);
      }
    }
    box(194,211,230,48,'#283e53');
    box(197,214,224,42,'#162737');
    text(s.material,309,236,gold);
    if(drive){
      for(let n=0;n<8;n++)dot(273+(n*34+flow)%272,44,3,'#fff');
    }
    if(mode==='circuit'){
      const light=drive*drive;
      c.shadowColor='#ffbc43';c.shadowBlur=light*95;
      dot(550,138,47,'rgb('+[49+206*light,70+161*light,81+44*light].map(Math.round).join(',')+')');
      c.shadowBlur=0;
      box(528,175,44,21,'#93aabd');
      line(539,167,530,129,ink);line(530,129,570,129,ink);line(570,129,561,167,ink);
      text('전구 밝기',298,100,ink,19);text(Math.round(100*light)+'%',298,145,gold,38);
    }else{
      dot(550,144,55,'#223c55');c.save();c.translate(550,144);c.rotate(angle);
      for(let i=0;i<3;i++){box(-9,-47,18,43,mint,9);c.rotate(2*Math.PI/3);}
      c.restore();dot(550,144,10,gold);
      text('직류 전동기',300,103);text(Math.abs(s.omega)<.05?'정지':s.omega>0?'시계 방향':'반시계 방향',300,148,mint,25);
    }
    return;
  }
  const active=mode==='magnet'?1:drive;
  const poles=polesAt(170,active);
  if(target==='magnet')poles.push(...polesAt(x,flip?-1:1));
  if(s.filings){
    for(let a=12;a<640;a+=14)for(let b=12;b<288;b+=13){
      const [fx,fy]=field(a,b,poles),strength=Math.hypot(fx,fy);
      if(strength<1e-6)continue;
      const dx=4.8*fx/strength,dy=4.8*fy/strength;
      c.globalAlpha=Math.min(.9,strength*6400);
      line(a-dx,b-dy,a+dx,b+dy,'#9dded4',1.8);
    }
    c.globalAlpha=1;
  }
  line(245,184,612,184,'#66869c',4);
  magnet(170,active,mode==='coil');
  if(target==='magnet')magnet(x,flip?-1:1);
  else{box(x-52,120,104,46,'#b5c8d6');text(s.targetName,x,144,'#122838');}
  for(const [cx,label] of [[170,mode==='magnet'?'막대자석':'전자석'],[x,'이동 레일']]){
    box(cx-65,202,130,32,'#0c1d2c');text(label,cx,218,ink,18);
  }
  box(188,19,264,42,'#162f43');
  text(s.pull>0?'→   끌어당김   ←':s.pull<0?'←   밀어냄   →':'움직임 없음',320,41,gold,23);
}

export function mountBench(doc,grid,getPower,getSelection){
  const $=id=>doc.getElementById('em-'+id),dialog=$('dialog');
  const ctx=$('canvas').getContext('2d');
  ctx.scale(2,2);
  const s={mode:'circuit',on:false,reverse:false,flip:false,angle:0,omega:0,flow:0,x:442,v:0};
  let frame=0,last=0,temperature=20,drag=null,previousPicture='';
  const sample=()=>grid.electrical($('sample').value,+$('salt').value);
  const resetRail=()=>{s.x=442;s.v=0;$('distance').value=442;};
  function sync(){
    const magnetic=s.mode==='magnet',rail=magnetic||s.mode==='coil';
    for(const button of dialog.querySelectorAll('[data-lab]'))button.setAttribute('aria-pressed',String(button.dataset.lab===s.mode));
    $('canvas').style.touchAction=rail?'none':'pan-y';
    $('supply').hidden=magnetic;$('rail').hidden=!rail;
    $('flip').hidden=$('target').value!=='magnet';
    $('salinity').hidden=$('sample').value!=='brine';
    $('switch').textContent=s.on?'스위치 켜짐':'스위치 꺼짐';
    $('switch').setAttribute('aria-pressed',String(s.on));
    $('reverse').textContent=s.reverse?'극성 − / +':'극성 + / −';
    $('reverse').setAttribute('aria-pressed',String(s.reverse));
    $('reverse').hidden=s.mode==='circuit';
    $('hint').textContent=({
      circuit:'스위치를 켜고 연결 재료를 바꿔 보세요. 전구 밝기와 재료의 발열을 비교해요.',
      magnet:'오른쪽 물체를 끌어 놓으세요. 자석을 뒤집으면 마주 보는 극이 바뀌어요.',
      coil:'전류가 흐를 때만 코일이 자석이 돼요. 극성을 바꾸고 N극과 S극을 확인하세요.',
      motor:'스위치를 켜고 극성을 바꾸면 회전 방향이 달라져요. 끄면 서서히 멈춰요.'
    })[s.mode];
  }
  function animate(now){
    if(!dialog.open)return;
    if(now-last<30){frame=requestAnimationFrame(animate);return;}
    const dt=Math.max(0,Math.min(.05,(now-last)/1000));last=now;
    const spec=sample(),rail=s.mode==='magnet',fromWheel=$('source').value==='wheel';
    const powered=!fromWheel||getPower();
    const result=circuit(spec,s.on, powered,s.reverse);
    const target=$('target').value;
    s.target=target;s.targetName=$('target').selectedOptions[0].textContent;
    s.material=$('sample').selectedOptions[0].textContent;
    s.filings=$('filings').checked;s.wheel=fromWheel;
    s.drive=rail?0:result.current;
    s.flow=(s.flow+dt*s.drive*120+272)%272;
    s.pull=attraction(target,grid.electrical(target,0)?.magnetic,s.flip,rail?1:s.drive);
    advance(s,dt,s.mode==='motor'?s.drive:0,drag===null?s.pull:0);
    if(drag===null)$('distance').value=Math.round(s.x);
    temperature+=dt*((rail?0:result.heat)*32-(temperature-20)*.22);
    const direction=s.pull>0?'끌어당김':s.pull<0?'밀어냄':'움직임 없음';
    const meter=rail?direction:!powered?'발전 대기 · 물길을 열고 발전 단자와 물레방아를 확인하세요.':
      '전류 '+Math.round(100*Math.abs(s.drive))+'% · 재료 '+Math.round(temperature)+'°C · '+
      (s.mode==='coil'?direction:s.mode==='motor'?Math.round(Math.abs(s.omega)*12.5)+'% 속도':Math.round(result.brightness*100)+'% 밝기');
    if($('meter').textContent!==meter)$('meter').textContent=meter;
    // Keep a stationary field cheap while the underlying waterwheel runs.
    const picture=[s.mode,s.drive,s.target,s.flip,s.x.toFixed(1),s.filings,s.material,
      s.wheel,s.reverse,s.on,s.drive&&!rail&&s.mode!=='coil'?Math.floor(s.flow):0,
      s.mode==='motor'?s.angle.toFixed(3):0].join('|');
    if(picture!==previousPicture){drawBench(ctx,s);previousPicture=picture;}
    frame=requestAnimationFrame(animate);
  }
  for(const b of dialog.querySelectorAll('[data-lab]'))b.onclick=()=>{s.mode=b.dataset.lab;resetRail();sync();};
  $('switch').onclick=()=>{s.on=!s.on;sync();};
  $('reverse').onclick=()=>{s.reverse=!s.reverse;sync();};
  $('flip').onclick=()=>{s.flip=!s.flip;resetRail();};
  $('target').onchange=()=>{resetRail();sync();};
  $('sample').onchange=$('salt').oninput=()=>{temperature=20;sync();};
  const canvas=$('canvas');
  function moveTarget(e){
    if(drag!==e.pointerId)return;
    const rect=canvas.getBoundingClientRect();
    s.x=Math.max(320,Math.min(524,(e.clientX-rect.left)*640/rect.width));
    s.v=0;$('distance').value=Math.round(s.x);
  }
  canvas.onpointerdown=e=>{
    if(drag!==null||!['magnet','coil'].includes(s.mode))return;
    const rect=canvas.getBoundingClientRect();
    if((e.clientX-rect.left)/rect.width<.45)return;
    drag=e.pointerId;canvas.setPointerCapture(drag);moveTarget(e);
  };
  canvas.onpointermove=moveTarget;
  canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{
    if(e.pointerId===drag)drag=null;
  };
  $('distance').oninput=()=>{s.x=Number($('distance').value);s.v=0;};
  $('reset').onclick=resetRail;
  $('open').onclick=()=>{
    const selection=getSelection();
    if(Array.from($('sample').options).some(o=>o.value===selection))$('sample').value=selection;
    temperature=20;previousPicture='';resetRail();sync();dialog.showModal();
    last=performance.now();frame=requestAnimationFrame(animate);
  };
  dialog.addEventListener('close',()=>{cancelAnimationFrame(frame);drag=null;s.on=false;s.omega=0;});
}
