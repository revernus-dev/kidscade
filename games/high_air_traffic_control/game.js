(function(){
  'use strict';
  const C=window.AirTrafficCore;
  if(!C)return;
  const $=id=>document.getElementById(id), canvas=$('radar');
  let g=canvas.getContext('2d');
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
  const inks={MTN:'#66f5bf',VOL:'#ffc376',ICE:'#99dcff',SEA:'#66f5bf',HUB:'#66f5bf',JET:'#ffc376',CLF:'#ffc376',HBA:'#66f5bf',BAY:'#66f5bf',ISL:'#ffc376',CTY:'#66f5bf',NTH:'#ffc376',EST:'#e6abff'};
  const marks={MTN:'●',VOL:'●',ICE:'●',SEA:'●',HUB:'●',JET:'◆',CLF:'●',HBA:'●',BAY:'●',ISL:'◆',CTY:'●',NTH:'◆',EST:'▲',N:'↑',E:'→',S:'↓',W:'←'};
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
  function landscape(m){
    const land=m.backdrop;
    if(['VOL','SEA','CLF','coast'].includes(land)){
      for(let i=0;i<84;i++){
        const x=i*137%960,y=i*91%640;
        line(x,y,x+11+i%27,y-2,'#43899544',1.7);
      }
      if(land==='CLF'){
        polygon([[611,0],[673,105],[598,224],[562,345],[625,514],[612,640],[960,640],[960,0]],'#195455');
        polygon([[647,0],[702,104],[639,220],[595,343],[665,508],[649,640],[960,640],[960,0]],'#304c40');
      }
      if(land==='SEA'){
        polygon([[0,0],[365,0],[232,183],[397,416],[231,640],[0,640]],'#194e49');
        polygon([[960,0],[685,0],[775,287],[708,436],[818,640],[960,640]],'#194e49');
        for(let i=0;i<2;i++)line(287,400+i*7,753,330+i*7,'#548886',3);
      }
      if(land==='VOL'||land==='coast'){
        for(const a of m.airports){
          g.beginPath();g.ellipse(a.x,a.y,145,92,a.angle,0,Math.PI*2);g.fillStyle='#20554e';g.fill();
        }
        if(land==='VOL')peak(275,351,115,true);
      }
    }
    if(land==='ICE'){
      g.fillStyle='#9ad4ed30';g.fillRect(0,0,W,H);
      for(let i=0;i<86;i++){
        const x=i*173%960,y=i*281%640;
        g.fillStyle='#defcff66';g.fillRect(x,y,3,3);
      }
      for(let i=0;i<7;i++)peak(i*157,590,80+i%3*22,false);
    }
    if(land==='HUB'){
      for(let i=0;i<16;i++){
        g.fillStyle='#203d4d';g.fillRect(170+i%8*86,120+Math.floor(i/8)*350,66,37);
        line(170+i%8*86,120+Math.floor(i/8)*350,235+i%8*86,120+Math.floor(i/8)*350,'#597d84',3);
      }
    }
    for(const [x,y,r] of m.terrain){
      g.fillStyle='#91452c55';g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
      g.strokeStyle='#ef945f';g.lineWidth=2;g.setLineDash([6,6]);g.stroke();g.setLineDash([]);
      if(land==='metro'){
        for(let i=0;i<4;i++){
          const h=32+i*11,b=x+i*19-35;
          g.fillStyle='#162c40';g.fillRect(b,y+28-h,17,h);
          line(b,y+28-h,b+16,y+28-h,'#faaa82',3);
          for(let j=0;j<h-8;j+=9)line(b+3,y+24-j,b+12,y+24-j,'#ad986b',2);
        }
      }else peak(x,y,r*.8,false);
      tag('↑ 높게',x,y+r*.48,'#ffcd8f',13);
    }
  }
  function peak(x,y,r,lava){
    polygon([[x-r,y+r*.45],[x,y-r],[x+r,y+r*.45]],lava?'#8f473e':'#547479');
    polygon([[x,y-r],[x+r,y+r*.45],[x+r*.1,y+r*.5]],'#253e4e');
    polygon([[x-r*.38,y-r*.44],[x,y-r],[x+r*.38,y-r*.44],[x+r*.14,y-r*.51],[x,y-r*.28],[x-r*.12,y-r*.49]],lava?'#ff9453':'#c6e3ef');
  }
  function drawApproach(a){
    if(!game||game.map.level<3)return;
    const q=C.entry(game,a),lit=selectedPlane()?.destId===a.id;
    g.save();g.translate(a.x,a.y);g.rotate(q.angle);
    polygon([[-38,-6],[-190,-51],[-190,51],[-38,6]],lit?'#63ffa746':'#54f2b423');
    for(let i=0;i<3;i++){
      const x=-122+i*26;
      line(x,-9,x+10,0,'#78ffba',3);line(x,9,x+10,0,'#78ffba',3);
    }
    g.restore();
    g.beginPath();g.arc(q.x,q.y,34,0,Math.PI*2);g.lineWidth=lit?5:2;g.strokeStyle='#75ffaf';g.stroke();
    tag(marks[a.id]+' 진입',q.x,q.y,'#92ffc4',14);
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
    const hub=game?.mapKey==='hub';
    tag(marks[a.id]+' '+a.name.replace(' 공항',''),a.x,a.y+(a.id==='JET'?92:-46),color,16);
    if(hub && a.id==='JET')return;
    if(game && !busy && a.departAt-game.elapsed<=7)tag('이륙 '+Math.ceil(a.departAt-game.elapsed)+'초 전',a.x-(hub?106:0),a.y+57,'#ffcd84',14);
    if(busy)tag('대기 '+Math.ceil(a.busyUntil-game.elapsed)+'초',a.x-(hub?106:0),a.y+57,'#ffc68a',14);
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
      tag(z.kind==='weather'?'비 · 감속':z.kind==='ash'?'화산재 · 우회':'진입 감점',z.x,z.y,z.kind==='weather'?'#92d9f9':'#ffb5a0',15);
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
    drawBackdrop(map);terrain(map);landscape(map);drawSweep(t);
    C.GATES.forEach(drawGate);drawZones(game?game.zones:map.zones);
    if(game)game.airports.forEach(drawApproach);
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
    $('wind').textContent=windText(game);
    const obstacle=game.planes.find(v=>v.blocked);
    const retry=game.planes.find(v=>v.status.startsWith('복행'));
    const last=game.messages[0];
    const recent=last && game.elapsed-last.at<2.8 && /착륙 완료|항로 통과|안전 거리 부족/.test(last.text);
    const tip=risk?'⚠ '+risk.seconds+'초 안에 접근! 한 대만 높이거나 길을 바꿔요.':
      obstacle?obstacle.callSign+' · '+obstacle.status:
      retry?retry.callSign+' · 방향이 달라요. 초록 진입 원을 다시 눌러요.':
      urgent?urgent.callSign+' · 공항에 착륙하려면 ↓ 낮게':
      med?'✚ '+med.callSign+' · '+med.destName+' · '+Math.ceil(med.deadline-game.elapsed)+'초 안에 착륙하면 +100점':
      recent?last.text:
      game.map.level>=3 && p&&!p.isExit&&!p.cleared?p.callSign+' · '+marks[p.destId]+' 초록 진입 원까지 이으면 활주로에 맞춰요.':
      game.map.level>=3 && !p?game.map.tip+' · 착륙은 초록 원에서 시작해요.':
      p&&!p.cleared?p.callSign+' · '+marks[p.destId]+' '+p.destName+'까지 길을 연결해요.':
      p?.cleared && game.map.level>=3 && !p.isExit?'진입 경로를 살펴요. 착륙 전에 ↓ 낮게 내려요.':
      p?.cleared && game.sequence===1&&!p.isExit?'연결 성공! 점선을 따라 날아가요. 공항에 내릴 때는 ↓ 낮게 유지해요.':
      game.elapsed<16 && !game.delivered && !p?.cleared?'비행기에서 같은 표시까지 그려요. 두 곳을 차례로 눌러도 돼요.':
      !game.planes.length?'다음 비행기를 기다려요. 점선은 6초 뒤까지의 길이에요.':
      game.planes.some(f=>!f.cleared)?'↻ 표시나 길이 없는 비행기를 목적지에 연결해요.':
      game.map.level>=3?game.map.tip:
      game.zones.length?'비구름 안은 느려져요. 돌아가려면 새 길을 그려요.':'공항에 착륙할 땐 낮게, 화살표는 어느 높이든 지나가요.';
    if($('coach').textContent!==tip)$('coach').textContent=tip;
    $('coach').classList.toggle('alert',!!(risk||urgent||med));
    $('emptySelection').hidden=!!p;$('selection').hidden=!p;
    if(p){
      info.textContent=p.callSign+' · '+marks[p.destId]+' '+p.destName+' · '+p.status;
      const needsEntry=!p.isExit && game.map.level>=3;
      $('directBtn').textContent=needsEntry?'진입 원':'직행';
      $('directBtn').disabled=!needsEntry&&!p.cleared&&!p.waypoint&&!p.holding;
      document.querySelector('.helper').textContent=needsEntry?'초록 원을 거쳐 낮게 착륙해요. 잘못 들어가면 돌아서 다시 접근해요.':'비행기와 같은 표시까지 이어요. 경유점을 찍었다면 직행으로 연결해요.';
      $('directBtn').title=needsEntry?'현재 활주로 진입 원으로':'연결한 목적지로 바로 가요';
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
  const atlas=document.querySelector('.sector-choices');
  const names=['들판','섬','도심','산악','화산섬','설원','해협','허브','절벽'];
  const keys=Object.keys(C.MAPS);
  function scoreKey(key){
    return window.KidscadeGame.storageKey('high_air_traffic_control','airport-'+key);
  }
  function record(key){
    try{return JSON.parse(localStorage.getItem(scoreKey(key)))||{};}catch{return {};}
  }
  function award(){
    const result=C.report(game),prev=record(game.mapKey);
    const best={score:Math.max(prev.score||0,game.score),stars:Math.max(prev.stars||0,result.stars)};
    let saved=true;
    try{localStorage.setItem(scoreKey(game.mapKey),JSON.stringify(best));}catch{saved=false;}
    $('stars').textContent=rating(result.stars)+' · '+(result.mission?'특수 임무 성공':'다음 임무 · '+game.map.mission)+
      ' · 복행 '+game.goArounds+'회'+(saved?'':' · 저장 공간을 확인해 주세요');
    chooseSector(game.mapKey);
  }
  function rating(n=0){return '★'.repeat(n)+'☆'.repeat(3-n);}
  function chooseSector(key){
    preview=key;
    const m=C.MAPS[key],best=record(key);
    for(const b of atlas.children){
      b.classList.toggle('selected',b.dataset.map===key);
      b.setAttribute('aria-pressed',String(b.dataset.map===key));
      b.lastChild.textContent=rating(record(b.dataset.map).stars);
    }
    $('mapTitle').textContent=m.title;
    $('difficulty').textContent='난이도 '+m.level+' / 5　·　'+fmt(m.duration);
    $('mapTip').textContent=m.tip+'　'+windText({map:m,mapKey:key,elapsed:0});
    $('goal').textContent='도착 '+m.required+'대 · 직접 관제 '+m.requiredCommands+'대';
    $('challenge').textContent='특수 임무　'+m.mission;
    $('personal').title='근무 완료, 안전 개입 없음, 특수 임무 달성으로 별을 하나씩 받아요.';
    $('personal').textContent=rating(best.stars)+'　최고 '+(best.score||0).toLocaleString('ko-KR')+'점';
    $('lesson').textContent=m.level>=3?'비행기에서 초록 진입 원까지 그려요. 착륙할 때는 ↓ 낮게, 주황 산과 건물 위에서는 ↑ 높게!':
      '비행기와 같은 표시를 차례로 누르거나 길을 그려요. 겹치면 한 대만 높이고, 착륙은 낮게!';
    const c=$('mini').getContext('2d');
    c.fillStyle='#071f29';c.fillRect(0,0,480,240);
    c.save();c.scale(.5,.375);
    // Reuse the map rendering primitives on a separate preview surface.
    const main=g;
    try{
      g=c;drawBackdrop(m);terrain(m);landscape(m);drawZones(m.zones);
      for(const a of m.airports){
        g.save();g.translate(a.x,a.y);g.rotate(a.angle);g.fillStyle=ink(a.id);g.fillRect(-78,-14,156,28);g.restore();
        const e=C.entry({map:m,mapKey:key,elapsed:0},a);
        if(m.level>=3)line(e.x,e.y,a.x,a.y,'#82ffae',7,[12,6]);
      }
    }finally{g=main;c.restore();}
  }
  function windText(s){
    const v=C.wind(s);
    if(!v.x&&!v.y)return '무풍';
    const arrow='→↘↓↙←↖↑↗'[(Math.round(Math.atan2(v.y,v.x)*4/Math.PI)+8)%8];
    return '바람 '+arrow+' '+(Math.hypot(v.x,v.y)>8?'강함':'약함')+(s.mapKey==='strait'?' · 전환 '+Math.ceil(45-s.elapsed%45)+'초':'');
  }
  keys.forEach((key,i)=>{
    const m=C.MAPS[key],btn=document.createElement('button');
    btn.type='button';btn.className='sector';btn.dataset.map=key;
    btn.style.setProperty('--x',m.mx+'%');btn.style.setProperty('--y',m.my+'%');
    btn.innerHTML='<strong>'+String(i+1).padStart(2,'0')+' '+names[i]+'</strong><small></small>';
    btn.addEventListener('click',()=>chooseSector(key));
    atlas.append(btn);
  });
  chooseSector(preview);

  // Opt-in local synth. Different tonal centres, registers and pulse per region.
  let audio=null,music=false,nextBeat=0,beat=0;
  function toggleMusic(){
    if(!window.AudioContext){$('soundToggle').textContent='음악 미지원';return;}
    if(!audio)audio=new AudioContext();
    music=!music;
    if(music)audio.resume();else audio.suspend();
    for(const id of ['soundToggle','soundPlay'])$(id).setAttribute('aria-pressed',String(music));
    $('soundToggle').textContent=music?'음악 끄기':'음악 켜기';
    $('soundPlay').textContent=music?'♫ 켬':'♫ 끔';
  }
  $('soundToggle').onclick=$('soundPlay').onclick=toggleMusic;
  function pulse(){
    if(!music||!game||paused||game.phase!=='running'||!$('startModal').hidden||audio.currentTime<nextBeat)return;
    const i=keys.indexOf(game.mapKey),t=audio.currentTime;
    nextBeat=t+.65-i*.028;
    const steps=[0,7,14,4,9,16,12,7,2,9,16,7,12,4,14,9];
    const n=beat++%16;
    const osc=audio.createOscillator(),gain=audio.createGain();
    osc.type=i%3===2?'triangle':'sine';
    osc.frequency.value=110*2**(([2,5,7,4,0,9,11,3,6][i]+steps[(n*(i%2?3:1)+i)%16]+(n%4?12:0))/12);
    gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.032,t+.06);
    gain.gain.exponentialRampToValueAtTime(.0001,t+1.1);
    osc.connect(gain).connect(audio.destination);osc.start(t);osc.stop(t+1.2);
  }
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
    reported=true;paused=true;award();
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
  $('directBtn').addEventListener('click',()=>{const p=selectedPlane();
    if(!p)return;
    if(!p.isExit&&game.map.level>=3){
      const q=C.entry(game,C.findDest(game,p));C.route(game,p.id,q.x,q.y);
    }else C.direct(game,p.id);
    updatePanel();});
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
    pulse();draw(t);
    if(t-uiTime>180){updatePanel();uiTime=t;}
    requestAnimationFrame(frame);
  }
  sdk('registerPauseHandlers',{pause:()=>{paused=true;updatePanel();},resume:()=>{paused=false;updatePanel();}});
  updatePanel();
  requestAnimationFrame(frame);
})();