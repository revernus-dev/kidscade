(function(){
  'use strict';
  const C=window.AirTrafficCore;
  if(!C)return;
  const $=id=>document.getElementById(id), canvas=$('radar'),g=canvas.getContext('2d');
  const W=C.WIDTH,H=C.HEIGHT;
  let game=null,preview='practice',paused=false,speed=1,lastFrame=0,accumulator=0,uiTime=0;
  let startPointer=null,reported=false,lastDelivered=0,lastWarnings=0,trafficSignature='';
  const safeText=value=>String(value).replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  function sdk(method,...args){try{if(window.KidscadeGame&&typeof window.KidscadeGame[method]==='function')return window.KidscadeGame[method](...args);}catch(e){console.warn('관제 기록 연동',e.message);}}
  function fmt(t){t=Math.max(0,Math.ceil(t));return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');}
  function line(x1,y1,x2,y2,color,width=1,dash=[]){g.beginPath();g.setLineDash(dash);g.strokeStyle=color;g.lineWidth=width;g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);}
  function label(text,x,y,color='#8ac5c6',size=12,align='left'){g.font='600 '+size+'px system-ui, sans-serif';g.textAlign=align;g.fillStyle=color;g.fillText(text,x,y);}
  function polygon(pts,fill){g.beginPath();pts.forEach((p,i)=>i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.closePath();g.fillStyle=fill;g.fill();}
  function drawBackdrop(map){
    g.clearRect(0,0,W,H);g.fillStyle='#071f29';g.fillRect(0,0,W,H);
    if(map.backdrop==='forest'){
      polygon([[0,110],[175,72],[250,131],[204,218],[79,280],[0,243]],'#092c32');
      polygon([[960,260],[834,280],[805,375],[882,500],[960,480]],'#0b3438');
      polygon([[170,640],[217,517],[305,538],[363,640]],'#0b3035');
    }else if(map.backdrop==='coast'){
      polygon([[0,0],[580,0],[538,82],[475,121],[430,173],[366,184],[330,254],[259,285],[253,370],[190,414],[123,480],[0,450]],'#122e36');
      polygon([[620,640],[678,501],[757,448],[873,480],[960,563],[960,640]],'#0c303c');
      for(let i=0;i<6;i++)line(0,86+i*74,960,66+i*74,'#0c3340',1);
    }else{
      polygon([[0,0],[960,0],[960,640],[0,640]],'#0b2b34');
      for(let i=-500;i<1300;i+=68)line(i,0,i+340,640,'#11353c',2);
      for(let i=-180;i<800;i+=91)line(0,i,960,i+145,'#12333d',3);
    }
    const fade=g.createRadialGradient(480,320,30,480,320,590);
    fade.addColorStop(0,'rgba(20,73,82,.15)');fade.addColorStop(1,'rgba(0,4,13,.5)');
    g.fillStyle=fade;g.fillRect(0,0,W,H);
    for(let x=0;x<=W;x+=40)line(x,0,x,H,'rgba(102,186,171,.09)');
    for(let y=0;y<=H;y+=40)line(0,y,W,y,'rgba(102,186,171,.09)');
    for(let r=115;r<590;r+=115){g.beginPath();g.arc(W/2,H/2,r,0,Math.PI*2);g.lineWidth=1;g.strokeStyle='rgba(110,215,190,.115)';g.stroke();}
    line(W/2,0,W/2,H,'rgba(133,226,206,.22)');
    line(0,H/2,W,H/2,'rgba(133,226,206,.22)');
    label('N',480,34,'#74b4ad',14,'center');label('S',480,616,'#74b4ad',14,'center');
  }
  function drawSweep(t){
    const a=(t*.00036)% (Math.PI*2);g.save();g.translate(480,320);g.rotate(a);
    const grd=g.createLinearGradient(0,0,460,0);grd.addColorStop(0,'rgba(50,223,182,0)');grd.addColorStop(1,'rgba(67,226,177,.20)');
    g.beginPath();g.moveTo(0,0);g.arc(0,0,520,-.3,0);g.closePath();g.fillStyle=grd;g.fill();
    line(0,0,520,0,'rgba(111,242,189,.4)',1.5);g.restore();
  }
  function drawGate(gate){
    g.save();g.translate(gate.x,gate.y);
    g.beginPath();g.arc(0,0,12,0,Math.PI*2);g.strokeStyle='#4cbbd1';g.lineWidth=1.7;g.stroke();
    g.beginPath();g.arc(0,0,5,0,Math.PI*2);g.fillStyle='#59b9cb';g.fill();
    g.restore();
    const x=Math.min(W-55,Math.max(55,gate.x)),y=Math.min(H-27,Math.max(28,gate.y+(gate.id==='N'?30:gate.id==='S'?-24:28)));
    tag(marks[gate.id]+' '+gate.name.slice(0,2),x,y,'#b8e7ff',14);
  }
  const inks={HBA:'#66f5bf',BAY:'#66f5bf',ISL:'#ffc376',CTY:'#66f5bf',NTH:'#ffc376',EST:'#e6abff'};
  const marks={HBA:'●',BAY:'●',ISL:'◆',CTY:'●',NTH:'◆',EST:'▲',N:'↑',E:'→',S:'↓',W:'←'};
  const ink=id=>inks[id]||'#a8e4ff';
  const dock=$('flightDock');
  const info=document.createElement('span');
  info.id='dockInfo';
  dock.append(info,document.querySelector('.action-stack'));
  let forecast={tracks:new Map(),risks:[]},lastPrediction=-1;
  const zoom=()=>Math.min(1.85,Math.max(1,720/canvas.clientWidth));
  function tag(text,x,y,color,size=16){
    g.save();
    g.font='bold '+size*zoom()+'px system-ui';
    const w=g.measureText(text).width+14,h=size*zoom()+10;
    x=Math.max(w/2+2,Math.min(W-w/2-2,x));
    y=Math.max(h/2+1,Math.min(H-h/2-1,y));
    g.fillStyle='rgba(4,21,32,.92)';
    g.beginPath();g.roundRect(x-w/2,y-h/2,w,h,7);g.fill();
    g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y);
    g.restore();
  }
  function path(points,color,width,dash=[]){
    if(points.length<2)return;
    g.beginPath();g.moveTo(points[0].x,points[0].y);
    for(const v of points.slice(1))g.lineTo(v.x,v.y);
    g.strokeStyle=color;g.lineWidth=width;g.setLineDash(dash);g.stroke();g.setLineDash([]);
  }
  function terrain(map){
    g.save();g.globalAlpha=.55;
    for(let i=1;i<105;i++){
      const x=i*173%950,y=i*271%630;
      if(map.backdrop==='metro'){
        const h=5+i%15;
        g.fillStyle='#091e2b';g.fillRect(x,y,13,h);
        g.fillStyle='#23505a';g.fillRect(x,y-4,13,5);
        if(i%2)line(x+2,y+6,x+8,y+6,'#a48450',1);
      }else if(x<185||x>790||y>528){
        polygon([[x,y-15],[x-8,y],[x+8,y]],'#15534b');
        polygon([[x,y-15],[x,y],[x+8,y]],'#082427');
      }
    }
    g.restore();
  }
  function drawAirport(a){
    const color=ink(a.id), busy=game && a.busyUntil>game.elapsed;
    const lit=selectedPlane()?.destId===a.id;
    g.save();g.translate(a.x,a.y);g.rotate(a.angle);
    g.fillStyle='#163e49';g.beginPath();g.roundRect(-75,-33,150,76,16);g.fill();
    g.strokeStyle=lit?'#fff':color;g.lineWidth=lit?4:2;g.stroke();
    g.fillStyle='#061a29';g.fillRect(-65,-12,130,24);
    for(let i=-60;i<=60;i+=12){
      line(i,0,i+6,0,'#e7eeed',2);
      for(const y of [-15,15]){
        g.fillStyle=busy?'#ff806b':color;g.fillRect(i,y,4,3);
      }
    }
    g.fillStyle='#09212e';g.fillRect(-33,23,67,16);
    g.fillStyle='#7798a1';g.fillRect(-33,19,67,12);
    for(let i=-28;i<=26;i+=9)line(i,30,i+5,30,'#ffe9a8',3);
    if(game && a.takeoff && game.elapsed-a.takeoff<6){
      const u=(game.elapsed-a.takeoff)/6;
      g.translate(-52+u*u*163,0);
      label('✈',0,8,'#ffc468',23+u*8,'center');
    }else if(game){
      const arrival=game.landed.find(v=>v.id===a.id);
      if(arrival){
        const u=(game.elapsed-arrival.at)/5;
        g.translate(Math.min(43,-52+u*145),Math.max(0,(u-.67)*75));
        g.rotate(Math.max(0,u-.67)*4);
        label('✈',0,7,'#fff',23,'center');
      }
    }
    g.restore();
    tag(marks[a.id]+' '+a.name.replace(' 공항',''),a.x,a.y-46,color,16);
    if(game && !busy && a.departAt-game.elapsed<=7)tag('이륙 '+Math.ceil(a.departAt-game.elapsed)+'초 전',a.x,a.y+57,'#ffcd84',14);
    if(busy)tag('대기 '+Math.ceil(a.busyUntil-game.elapsed)+'초',a.x,a.y+57,'#ffc68a',14);
  }
  function drawZones(zones){
    zones.forEach(z=>{
      const x=z.x-z.w/2,y=z.y-z.h/2;
      g.fillStyle=z.kind==='weather'?'rgba(50,134,162,.18)':'rgba(204,74,88,.14)';
      g.fillRect(x,y,z.w,z.h);
      g.strokeStyle=z.kind==='weather'?'#63aec5':'#f28988';g.lineWidth=2;g.setLineDash([8,6]);g.strokeRect(x,y,z.w,z.h);g.setLineDash([]);
      if(z.kind==='weather'){
        for(let i=0;i<16;i++){
          const rx=x+12+((i*47)%120),ry=y+6+((i*29)%85);
          line(rx,ry,rx-5,ry+9,'#65bee3',2);
        }
      }
      tag(z.kind==='weather'?'비 · 감속':'진입 감점',z.x,z.y,z.kind==='weather'?'#92d9f9':'#ffb5a0',15);
    });
  }
  function drawAirplane(p,selected,danger,t){
    const color=ink(p.destId),z=zoom();
    const altitude=p.altitude>1.5;
    const scale=z*(p.type==='대형기'?1.28:p.type==='경비행기'?.86:1);
    path(p.trail,'#8ed8cf77',2);
    const shape=[[0,-21],[-4,-14],[-4,-5],[-18,5],[-18,9],[-4,5],[-3,13],[-9,17],[-9,20],[0,17],[9,20],[9,17],[3,13],[4,5],[18,9],[18,5],[4,-5],[4,-14]];
    for(const shadow of [true,false]){
      const shift=shadow?(altitude?18:6):0;
      g.save();g.translate(p.x+shift*.5,p.y+shift);g.rotate(p.heading+Math.PI/2);g.scale(scale,scale);
      polygon(shape,shadow?'#01111a99':danger?'#ff796b':'#f4f7ff');
      if(!shadow){
        g.strokeStyle='#062330';g.lineWidth=1;g.stroke();
        line(-3,-11,3,-11,'#1e4357',3);
        line(-3,10,3,10,p.deadline?'#f43f4f':'#2f838b',5);
      }
      g.restore();
    }
    if(selected||danger){
      g.beginPath();g.arc(p.x,p.y,(selected?26:30)*z+Math.sin(t/170)*2,0,Math.PI*2);
      g.lineWidth=3;g.strokeStyle=danger?'#ff7066':'#fff59d';g.stroke();
    }
    const title=marks[p.destId]+' '+(p.deadline?'✚'+Math.max(0,Math.ceil(p.deadline-game.elapsed))+'초 ':'')+
      (z>1.4?p.id:p.callSign)+(p.holding?' ↻':'');
    const x=p.x+(p.x>W-155*z?-1:1)*60*z,y=p.y<55*z?p.y+32*z:p.y-28*z;
    tag(title,x,y,p.deadline?'#ffaca5':color,15);
    tag(altitude?'↑ 높음':'↓ 낮음',x,y+22*z,altitude?'#91d3ff':'#ffda79',13);
  }
  function drawRoutes(){
    if(lastPrediction<0||game.elapsed-lastPrediction>.18){
      forecast=C.forecast(game);lastPrediction=game.elapsed;
    }
    for(const p of game.planes){
      const selected=p.id===game.selectedId;
      const risk=forecast.risks.some(v=>p.id===v.a||p.id===v.b);
      const future=forecast.tracks.get(p.id);
      if(future)path(future,risk?'#ff8077':selected?'#fff2ae':'#d2efeb88',selected||risk?3:2,[7,7]);
      if(selected){
        const dest=C.findDest(game,p);
        if(p.waypoint)path([p,p.waypoint,...p.path],ink(p.destId),3);
        g.beginPath();g.arc(dest.x,dest.y,61,0,Math.PI*2);g.strokeStyle=ink(p.destId);g.lineWidth=3;g.stroke();
      }
    }
    for(const r of forecast.risks){
      g.beginPath();g.arc(r.x,r.y,34,0,Math.PI*2);g.fillStyle='#ff685745';g.fill();
      tag('! '+r.seconds+'초',r.x,r.y,'#ff9990',17);
    }
    if(startPointer?.hit && startPointer.points.length){
      path([startPointer.hit,...startPointer.points],'#77ffcf',5);
    }
  }
  function draw(t){
    const map=game?game.map:C.MAPS[preview];
    drawBackdrop(map);terrain(map);drawSweep(t);
    C.GATES.forEach(drawGate);drawZones(game?game.zones:map.zones);
    (game?game.airports:map.airports).forEach(drawAirport);
    if(game)drawRoutes();
    if(game)game.planes.forEach(p=>drawAirplane(p,p.id===game.selectedId,game.activeAlerts.includes(p.id),t));
    if(!game){label('항공기 흐름을 안전하게 이끄는 관제실',480,555,'#82b9b8',20,'center');}
    if(paused && game && game.phase==='running'){
      g.fillStyle='rgba(4,21,30,.55)';g.fillRect(0,0,W,H);
      label('일시정지',W/2,H/2,'#dbfff2',39,'center');label('아래의 계속하기 버튼을 누르세요',W/2,H/2+36,'#b9d8db',16,'center');
    }
  }
  function selectedPlane(){return game?C.findPlane(game,game.selectedId):null;}
  function updatePanel(){
    if(!game){$('timeValue').textContent='--:--';return;}
    $('sectorName').textContent=game.map.title;
    $('timeValue').textContent=fmt(game.duration-game.elapsed);
    $('safeValue').textContent=game.delivered+' / '+game.map.required;
    $('ordersValue').textContent=game.controlled+' / '+game.map.requiredCommands;
    $('scoreValue').textContent=game.score.toLocaleString('ko-KR');
    $('safetyValue').textContent=('● '.repeat(Math.max(0,3-game.incidents))+'○ '.repeat(game.incidents)).trim();
    $('trafficCount').textContent=game.planes.length;
    $('weatherIndicator').textContent=game.zones.some(z=>z.kind==='weather')?'WEATHER ADVISORY':'WEATHER NORMAL';
    const p=selectedPlane();
    dock.hidden=!p;
    const med=game.planes.find(f=>f.deadline && f.deadline>game.elapsed);
    const risk=forecast.risks[0];
    const urgent=game.planes.find(f=>f.cleared&&!f.isExit&&f.targetAltitude===2&&C.distance(f,C.findDest(game,f))<190);
    const last=game.messages[0];
    const recent=last && game.elapsed-last.at<2.8 && /착륙 완료|항로 통과|안전 거리 부족/.test(last.text);
    const tip=risk?'⚠ '+risk.seconds+'초 안에 접근! 한 대만 높이거나 길을 바꿔요.':
      urgent?urgent.callSign+' · 공항에 착륙하려면 ↓ 낮게':
      med?'✚ '+med.callSign+' · '+med.destName+' · '+Math.ceil(med.deadline-game.elapsed)+'초 안에 착륙하면 +100점':
      recent?last.text:
      p&&!p.cleared?p.callSign+' · '+marks[p.destId]+' '+p.destName+'까지 길을 연결해요.':
      p?.cleared && game.sequence===1?'연결 성공! 점선을 따라 날아가요. 공항에 내릴 때는 ↓ 낮게 유지해요.':
      game.elapsed<16 && !game.delivered?'비행기에서 같은 표시까지 그려요. 두 곳을 차례로 눌러도 돼요.':
      !game.planes.length?'다음 비행기를 기다려요. 점선은 6초 뒤까지의 길이에요.':
      game.planes.some(f=>!f.cleared)?'↻ 표시나 길이 없는 비행기를 목적지에 연결해요.':
      game.zones.length?'비구름 안은 느려져요. 돌아가려면 새 길을 그려요.':'공항에 착륙할 땐 낮게, 화살표는 어느 높이든 지나가요.';
    if($('coach').textContent!==tip)$('coach').textContent=tip;
    $('coach').classList.toggle('alert',!!(risk||urgent||med));
    $('emptySelection').hidden=!!p;$('selection').hidden=!p;
    if(p){
      info.textContent=p.callSign+' · '+marks[p.destId]+' '+p.destName+' · '+p.status;
      $('directBtn').disabled=!p.cleared && !p.waypoint && !p.holding;
      $('directBtn').title='경유점을 바꾸거나 연결한 목적지로 바로 가요';
      $('flightName').textContent=p.callSign;$('flightKind').textContent=p.type;
      $('flightDest').textContent=p.destName;
      $('flightMode').textContent=p.status;
      $('flightSpeed').textContent=Math.round(p.currentSpeed)+' 단위/초';
      $('flightAltitude').textContent=p.altitude>1.5?'↑ 높음':'↓ 낮음';
      $('lowAltBtn').classList.toggle('active',p.targetAltitude===1);
      $('highAltBtn').classList.toggle('active',p.targetAltitude===2);
      $('holdBtn').classList.toggle('active',p.holding);
      $('holdBtn').textContent=p.holding?'재진입':'맴돌기';
    }
    const traffic=$('trafficList');
    const signature=JSON.stringify(game.planes.map(f=>[f.id,f.destId,f.type,f.altitude>1.5,game.activeAlerts.includes(f.id),f.id===game.selectedId]));
    if(signature!==trafficSignature){
      trafficSignature=signature;traffic.replaceChildren();
    if(!game.planes.length){const para=document.createElement('p');para.textContent='현재 관제 중인 항공기가 없어요.';traffic.append(para);}
    for(const f of game.planes){
      const button=document.createElement('button');button.type='button';button.dataset.planeId=String(f.id);
      button.className='flight-row'+(f.id===game.selectedId?' chosen':'')+(game.activeAlerts.includes(f.id)?' danger':'');
      button.innerHTML='<b>'+safeText(f.callSign)+'</b><span>'+marks[f.destId]+' '+safeText(f.destName)+'</span><small>'+safeText(f.type)+'</small><small>고도 '+(f.altitude>1.5?'2':'1')+'</small>';
      traffic.append(button);
    }
    }
    const log=$('logList');
    const logSignature=JSON.stringify(game.messages.slice(0,6).map(m=>m.id));
    if(log.dataset.signature!==logSignature){log.dataset.signature=logSignature;log.replaceChildren();
    for(const m of game.messages.slice(0,6)){
      const item=document.createElement('li');if(m.warn)item.className='warn';
      item.textContent=fmt(m.at)+' · '+m.text;log.append(item);
    }}
    $('footerStatus').textContent=paused?'일시정지':game.phase==='running'?'현재 운항 '+game.planes.length+'대':'근무 종료';
    $('statusLabel').textContent=p?p.type+' · '+p.status:'점선은 예상 경로 · 빨간 원은 접근 위험';
    $('pauseBtn').textContent=paused?'계속하기':'일시정지';
  }
  function pointerPosition(event){
    const bounds=canvas.getBoundingClientRect();
    return {x:(event.clientX-bounds.left)/bounds.width*W,y:(event.clientY-bounds.top)/bounds.height*H};
  }
  function nearestPlane(pos){
    if(!game)return null;const box=canvas.getBoundingClientRect();let best=null,d=Math.max(36,19*W/Math.max(1,box.width));
    for(const p of game.planes){const pd=C.distance(p,pos);if(pd<d){d=pd;best=p;}}
    return best;
  }
  $('trafficList').addEventListener('click',event=>{
    if(!game||game.phase!=='running')return;
    const entry=event.target.closest('[data-plane-id]');
    if(!entry)return;
    const id=Number(entry.dataset.planeId);
    if(C.findPlane(game,id)){game.selectedId=id;updatePanel();}
  });
  canvas.addEventListener('pointerdown',event=>{
    if(!game||game.phase!=='running'||paused||!event.isPrimary||event.button!==0)return;
    const pos=pointerPosition(event);startPointer={id:event.pointerId,pos,hit:nearestPlane(pos),points:[]};
    if(startPointer.hit){game.selectedId=startPointer.hit.id;updatePanel();}
    if(canvas.setPointerCapture)canvas.setPointerCapture(event.pointerId);
    event.preventDefault();
  });
  canvas.addEventListener('pointerup',event=>{
    if(!game||game.phase!=='running'||paused||!startPointer||startPointer.id!==event.pointerId)return;
    const pos=pointerPosition(event),origin=startPointer;startPointer=null;
    if(origin.hit && !C.findPlane(game,origin.hit.id))return;
    if(origin.hit && C.distance(origin.pos,pos)>26){
      game.selectedId=origin.hit.id;
      C.drawRoute(game,origin.hit.id,[...origin.points,pos]);
    }else{
      const hit=nearestPlane(pos);
      const selected=selectedPlane();
      if(selected && !hit && C.distance(pos,C.findDest(game,selected))<=64)C.direct(game,selected.id);
      else if(hit||origin.hit)game.selectedId=(origin.hit||hit).id;
      else if(game.selectedId)C.route(game,game.selectedId,pos.x,pos.y);
    }
    updatePanel();event.preventDefault();
  });
  canvas.addEventListener('pointercancel',()=>{startPointer=null;});
  canvas.addEventListener('pointermove',event=>{
    const pos=pointerPosition(event);
    if(startPointer?.hit && startPointer.id===event.pointerId && startPointer.points.length<95 &&
        C.distance(startPointer.points.at(-1)||startPointer.pos,pos)>20)startPointer.points.push(pos);
    $('coords').textContent=String(Math.round(pos.x)).padStart(3,'0')+' / '+String(Math.round(pos.y)).padStart(3,'0');
  });
  document.querySelectorAll('[data-map]').forEach(btn=>btn.addEventListener('click',()=>{
    preview=btn.dataset.map;
    document.querySelectorAll('[data-map]').forEach(x=>x.classList.toggle('selected',x===btn));
  }));
  document.querySelectorAll('[data-speed]').forEach(btn=>btn.addEventListener('click',()=>{
    speed=Number(btn.dataset.speed);
    document.querySelectorAll('[data-speed]').forEach(x=>x.classList.toggle('active',x===btn));
  }));
  function start(){
    startPointer=null;lastPrediction=-1;forecast={tracks:new Map(),risks:[]};
    game=C.create(preview,Date.now());trafficSignature='';
    game.selectedId=null;paused=false;speed=1;reported=false;lastDelivered=0;lastWarnings=0;accumulator=0;
    document.querySelectorAll('[data-speed]').forEach(b=>b.classList.toggle('active',b.dataset.speed==='1'));
    $('startModal').hidden=true;$('endModal').hidden=true;
    sdk('start',{level:preview});
    updatePanel();
  }
  function pause(force){
    if(!game||game.phase!=='running')return;
    startPointer=null;
    paused=typeof force==='boolean'?force:!paused;
    sdk(paused?'pause':'resume',{reason:'air_traffic'});
    updatePanel();
  }
  function finish(){
    if(!game||reported)return;
    reported=true;paused=true;
    const passed=game.phase==='completed';
    $('endTitle').textContent=passed?'오늘의 근무 완료!':'오늘의 관제 보고서';
    $('endMessage').textContent=game.endReason;
    $('endSafe').textContent=game.delivered+'대';
    $('endOrders').textContent=game.controlled+' / '+game.map.requiredCommands+'대';
    $('endWarnings').textContent=game.warnings+'회';
    $('endScore').textContent=game.score.toLocaleString('ko-KR');
    $('endIncidents').textContent=game.incidents+'회';
    $('review').textContent='응급기 우선 착륙 '+game.priority+'대 · 지연 '+game.late+'대 · 길을 못 이은 채 인계 '+game.missedLinks+'대. '+
      (game.incidents?'다음엔 빨간 원이 나타날 때 한 대만 높여 보세요.':game.missedLinks?'맴도는 비행기부터 목적지와 연결해 보세요.':'다음에는 더 짧은 길로 안내해 보세요.');
    $('endModal').hidden=false;
    sdk('result',{scope:'shift',status:passed?'completed':'failed',outcome:passed?'clear':'fail',score:game.score,level:game.mapKey,flights:game.delivered,warnings:game.warnings,incidents:game.incidents,controlled:game.controlled});
  }
  $('startBtn').addEventListener('click',start);
  $('againBtn').addEventListener('click',start);
  $('chooseBtn').addEventListener('click',()=>{$('endModal').hidden=true;$('startModal').hidden=false;game=null;paused=false;updatePanel();});
  $('newBtn').addEventListener('click',()=>{$('startModal').hidden=false;paused=true;});
  $('pauseBtn').addEventListener('click',()=>pause());
  $('lowAltBtn').addEventListener('click',()=>{if(game)C.altitude(game,game.selectedId,1);updatePanel();});
  $('highAltBtn').addEventListener('click',()=>{if(game)C.altitude(game,game.selectedId,2);updatePanel();});
  $('holdBtn').addEventListener('click',()=>{if(game)C.hold(game,game.selectedId);updatePanel();});
  $('directBtn').addEventListener('click',()=>{if(game)C.direct(game,game.selectedId);updatePanel();});
  window.addEventListener('keydown',event=>{
    if(!$('startModal').hidden||!$('endModal').hidden)return;
    if(event.code==='Space' && event.target.tagName==='BUTTON')return;
    if(['Space','Digit1','Digit2','Digit3','KeyA','KeyS','KeyH','Escape'].includes(event.code))event.preventDefault();
    if(event.code==='Space')pause();
    if(event.code==='Digit1'||event.code==='Digit2'||event.code==='Digit3'){
      const value=event.code==='Digit1'?1:event.code==='Digit2'?1.5:2;
      document.querySelector('[data-speed="'+value+'"]').click();
    }
    if(game&&event.code==='KeyA')C.altitude(game,game.selectedId,1);
    if(game&&event.code==='KeyS')C.altitude(game,game.selectedId,2);
    if(game&&event.code==='KeyH')C.hold(game,game.selectedId);
    if(game&&event.code==='Escape')game.selectedId=null;
    updatePanel();
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game&&game.phase==='running')pause(true);});
  function frame(t){
    const dt=lastFrame?Math.min((t-lastFrame)/1000,.12):0;lastFrame=t;
    if(game&&game.phase==='running'&&!paused&&$('startModal').hidden){
      accumulator+=dt*speed*(startPointer?.hit ? .18 : 1);
      let count=0;
      while(accumulator>=1/30&&count++<12&&game.phase==='running'){
        C.step(game,1/30);accumulator-=1/30;
      }
      if(game.delivered!==lastDelivered){lastDelivered=game.delivered;sdk('sound','correct');}
      if(game.warnings!==lastWarnings){lastWarnings=game.warnings;sdk('sound','wrong');}
      if(game.phase!=='running')finish();
    }
    draw(t);
    if(t-uiTime>180){updatePanel();uiTime=t;}
    requestAnimationFrame(frame);
  }
  sdk('registerPauseHandlers',{pause:()=>{paused=true;updatePanel();},resume:()=>{paused=false;updatePanel();}});
  updatePanel();
  requestAnimationFrame(frame);
})();