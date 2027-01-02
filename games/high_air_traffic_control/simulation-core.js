/* Independent gameplay implementation inspired by the design of AIROBICS.
 * No source code, audio, artwork or shaders from the referenced game are included.
 * Pure simulation module: also runs under Node for deterministic checks.
 */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.AirTrafficCore = api;
})(typeof window !== 'undefined' ? window : null, function() {
  'use strict';
  const WIDTH = 960, HEIGHT = 640, TAU = Math.PI * 2;
  const MAPS = {
    practice: {
      title: '하늘빛 공항', duration: 180, interval: 14, required: 4, requiredCommands: 2,
      airports: [{id:'HBA',name:'하늘빛',x:488,y:320,angle:-0.32}],
      zones: [], backdrop:'forest'
    },
    coast: {
      title: '해안 관제구역', duration: 175, interval: 10, required: 6, requiredCommands: 3,
      airports: [{id:'BAY',name:'바다 공항',x:312,y:270,angle:.4},{id:'ISL',name:'섬 공항',x:697,y:413,angle:-.7}],
      zones: [{id:'W1',kind:'weather',x:570,y:170,w:144,h:109}], backdrop:'coast'
    },
    metro: {
      title: '도시 관제구역', duration: 195, interval: 8, required: 8, requiredCommands: 4,
      airports: [{id:'CTY',name:'중앙 공항',x:466,y:314,angle:.26},{id:'NTH',name:'북부 공항',x:266,y:183,angle:1.1},{id:'EST',name:'동부 공항',x:765,y:426,angle:-.55}],
      zones: [{id:'W2',kind:'weather',x:647,y:150,w:152,h:109},{id:'R1',kind:'restricted',x:330,y:490,w:132,h:103}],
      backdrop:'metro'
    }
  };
  const GATES = [
    {id:'N',name:'북쪽 항로',x:480,y:18,heading:Math.PI/2},
    {id:'E',name:'동쪽 항로',x:942,y:315,heading:Math.PI},
    {id:'S',name:'남쪽 항로',x:500,y:622,heading:-Math.PI/2},
    {id:'W',name:'서쪽 항로',x:18,y:335,heading:0}
  ];
  const TYPES = [
    {name:'여객기',prefix:'SKY',speed:39,turn:1.25},
    {name:'대형기',prefix:'JET',speed:36,turn:.82},
    {name:'경비행기',prefix:'AIR',speed:28,turn:1.65},
    {name:'응급기',prefix:'MED',speed:48,turn:1.3}
  ];
  const clamp = (v,min,max) => Math.max(min,Math.min(max,v));
  const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
  const signedAngle = (v) => Math.atan2(Math.sin(v), Math.cos(v));
  function random(s) {
    s.seed = (Math.imul(s.seed,1664525) + 1013904223) >>> 0;
    return s.seed / 4294967296;
  }
  function choose(s, array) { return array[Math.floor(random(s)*array.length)]; }
  function notice(s, text, warn) {
    const time = Math.floor(s.elapsed);
    s.messages.unshift({id:++s.messageId,at:time,text:String(text),warn:Boolean(warn)});
    s.messages.length = Math.min(s.messages.length,12);
  }
  function create(mapKey, seed) {
    const m = MAPS[mapKey] || MAPS.practice;
    const s = {
      mapKey:MAPS[mapKey] ? mapKey : 'practice', map:m, seed:(Number(seed)>>>0)||20261025,
      elapsed:0,duration:m.duration,phase:'running', endReason:'',
      nextSpawn:mapKey==='practice'?16:9, sequence:0, planes:[], airports:m.airports.map((a,i)=>({...a,busyUntil:0,departAt:(mapKey==='practice'?58:24)+i*15})),
      zones:m.zones.map(z=>({...z})), warnings:0, incidents:0, delivered:0, missed:0,
      score:0, totalDelay:0, warningPairs:{}, messages:[],messageId:0, managedIds:[], controlled:0, issuedInstructions:0,
      priority:0, late:0, landed:[], missedLinks:0, activeAlerts:[], selectedId:null
    };
    notice(s,'관제 업무를 시작했어요. 항공기를 선택해 경로를 바꾸세요.');
    spawn(s);
    return s;
  }
  function spawn(s) {
    if(s.phase!=='running') return null;
    let gate=choose(s,GATES);
    for(let n=0;n<8;n++) {
      if(!s.planes.some(p=>distance(p,gate)<125)) break;
      gate=choose(s,GATES);
    }
    const beginner=s.mapKey==='practice';
    // Two intersecting through flights. The second joins later so both reach
    // the intersection together unless the controller separates them.
    const slot=beginner?s.sequence:s.sequence%(s.mapKey==='metro'?7:10);
    const cross=slot===1||slot===2;
    const emergency=beginner ? s.sequence===7 : slot===5;
    const roll=random(s);
    const type=emergency?TYPES[3]:cross?TYPES[0]:beginner && s.sequence<3?TYPES[0]:TYPES[roll<.5?0:roll<.74?1:2];
    if(beginner && s.sequence<4)gate=GATES[[3,0,1,2][s.sequence]];
    if(cross)gate=GATES[slot===1?3:0];
    const toGate=cross||(!emergency && !beginner && random(s)<.18);
    const destination=cross?GATES[slot===1?1:2]:
      toGate?choose(s,GATES.filter(g=>g.id!==gate.id)):choose(s,s.airports);
    const isExit=toGate;
    const jitter=(random(s)-.5)*140;
    let x=gate.x, y=gate.y;
    if(gate.id==='N'||gate.id==='S') x=clamp(gate.x+jitter,45,915);
    else y=clamp(gate.y+jitter,45,595);
    if(beginner && s.sequence<3){
      if(gate.id==='N')x=488;
      else y=320;
    }
    if(cross){
      if(slot===1)y=315;
      else x=500;
    }
    const high=!cross && (beginner?s.sequence>=3 && s.sequence%3===0:s.sequence%3===2);
    const plane={
      turn:type.turn, path:[], cleared:false, deadline:emergency?s.elapsed+28:0,
      id:++s.sequence, callSign:type.prefix+'-'+String(100+s.sequence),
      type:type.name, from:gate.id, destId:destination.id,destName:destination.name,
      isExit,x,y,previousX:x,previousY:y,
      heading:gate.heading, speed:type.speed, currentSpeed:type.speed, altitude:high?2:1,
      targetAltitude:high?2:1, waypoint:null, holding:false, automaticHold:false,
      timeIn:s.elapsed, expectedTravel:distance({x,y},destination)/type.speed,
      warnedZone:{}, safeFrom:s.elapsed+2.5, status:'길 연결 필요', trail:[]
    };
    s.planes.push(plane);
    if(emergency)notice(s,'응급기 도착! 28초 안에 먼저 착륙시켜요.',true);
    notice(s,plane.callSign+' 출현 · 목적지 '+destination.name);
    return plane;
  }
  function findPlane(s,id) { return s&&s.planes.find(p=>p.id===Number(id))||null; }
  function findDest(s,p) {return p.isExit?GATES.find(g=>g.id===p.destId):s.airports.find(a=>a.id===p.destId);}
  function registerCommand(s,p) {
    s.issuedInstructions++;
    if (!s.managedIds.includes(p.id)) { s.managedIds.push(p.id); s.controlled++; }
  }
  function route(s,id,x,y) {
    return drawRoute(s,id,[{x,y}]);
  }
  function drawRoute(s,id,points) {
    const p=findPlane(s,id);
    if(!p||s.phase!=='running'||!Array.isArray(points)||!points.length||points.length>96||
        points.some(v=>!v||!Number.isFinite(v.x)||!Number.isFinite(v.y)))return false;
    const dest=findDest(s,p);
    const path=[];
    for(const v of points){
      const next={x:clamp(v.x,34,WIDTH-34),y:clamp(v.y,34,HEIGHT-34)};
      if(distance(path.at(-1)||p,next)>=40 || v===points.at(-1))path.push(next);
    }
    p.cleared=distance(points.at(-1),dest)<=64;
    if(p.cleared){
      // A dense pointer trace must not bypass approach checks on the final leg.
      while(path.length && distance(path.at(-1),dest)<60)path.pop();
      path.push({x:dest.x,y:dest.y});
    }
    if(p.cleared||path.some(v=>distance(p,v)>=40))registerCommand(s,p);
    p.waypoint=path.shift();p.path=path;
    p.holding=false;p.automaticHold=false;
    p.status=p.cleared?'연결 완료':'경유 후 연결 필요';
    notice(s,p.callSign+' · '+p.status);
    return true;
  }
  function direct(s,id) {
    const p=findPlane(s,id);
    if(!p||s.phase!=='running')return false;
    const dest=findDest(s,p);
    route(s,id,dest.x,dest.y);
    p.waypoint=null;
    return true;
  }
  function altitude(s,id,level) {
    const p=findPlane(s,id);
    if(!p||s.phase!=='running'||(level!==1&&level!==2))return false;
    if (p.targetAltitude!==level) s.issuedInstructions++;
    p.targetAltitude=level;
    notice(s,p.callSign+' · 고도 '+level+'단계 지시');
    return true;
  }
  function hold(s,id) {
    const p=findPlane(s,id);
    if(!p||s.phase!=='running')return false;
    if (!p.holding) registerCommand(s,p);
    p.holding=!p.holding;
    p.automaticHold=false;p.waypoint=null;p.path=[];
    p.status=p.holding?'대기 선회':p.cleared?'목적지 이동':'길 연결 필요';
    notice(s,p.callSign+(p.holding?' 대기 선회':' 목적지 재진입'));
    return true;
  }
  function inZone(p,z) {
    return Math.abs(p.x-z.x)<z.w/2 && Math.abs(p.y-z.y)<z.h/2;
  }
  function removeFlight(s,p,successful) {
    const dest=findDest(s,p);
    if(successful) {
      const delay=Math.max(0,s.elapsed-p.timeIn-p.expectedTravel-15);
      const timely=p.deadline && s.elapsed<=p.deadline;
      if(timely)s.priority++;
      else if(p.deadline)s.late++;
      const gained=Math.max(35,Math.round(140-delay*2))+(timely?100:0);
      if(!p.isExit)s.landed.push({at:s.elapsed,id:dest.id});
      if(p.deadline)notice(s,timely?'응급기 우선 착륙 +100점':'응급기 지연 · 다음에는 먼저 보내요.',!timely);
      s.score+=gained;s.delivered++;s.totalDelay+=Math.round(delay);
      if(!p.isExit)dest.busyUntil=s.elapsed+5;
      notice(s,p.callSign+(p.isExit?' 항로 통과':' 착륙 완료')+' · +'+gained+'점');
    } else {
      if(!p.cleared)s.missedLinks++;
      if(p.deadline)s.late++;
      s.missed++;s.score=Math.max(0,s.score-60);
      notice(s,p.callSign+' · 다른 구역에 인계했어요.',true);
    }
    s.planes=s.planes.filter(other=>other.id!==p.id);
    if(s.selectedId===p.id)s.selectedId=null;
  }
  function updatePlane(s,p,dt) {
    const dest=findDest(s,p);
    if(!dest){removeFlight(s,p,false);return;}
    if(s.elapsed-p.timeIn>52){removeFlight(s,p,false);return;}
    const distToDest=distance(p,dest);
    const busy=!p.isExit && dest.busyUntil>s.elapsed;
    const high=!p.isExit && p.altitude>1.22;
    if(p.automaticHold && (high||busy))p.status=high?'낮게 내려요':'활주로 대기';
    if(p.automaticHold && !busy && !high){
      p.holding=p.automaticHold=false;p.status='착륙 접근';
    }
    while(p.waypoint && distance(p,p.waypoint)<24){
      p.waypoint=p.path.shift()||null;
      if(!p.waypoint)p.status=p.cleared?'목적지 이동':'길 연결 필요';
    }
    const finalLeg=!p.waypoint||(!p.path.length && p.cleared);
    if(!p.holding && finalLeg && distToDest<115 && (!p.cleared||busy||high)){
      p.holding=true;p.automaticHold=p.cleared;
      p.status=!p.cleared?'길 연결 필요':high?'낮게 내려요':'활주로 대기';
      notice(s,p.callSign+' · '+p.status,true);
    }
    let goal=p.waypoint||dest;
    if(p.holding){
      const center=p.isExit?{x:clamp(dest.x,175,785),y:clamp(dest.y,175,465)}:dest;
      const a=Math.atan2(p.y-center.y,p.x-center.x)+.7;
      const radius=p.cleared?96:135;
      goal={x:clamp(center.x+radius*Math.cos(a),48,WIDTH-48),y:clamp(center.y+radius*Math.sin(a),48,HEIGHT-48)};
    }
    const wanted=Math.atan2(goal.y-p.y,goal.x-p.x);
    const difference=signedAngle(wanted-p.heading);
    // Reduce airspeed through tight turns so short drawn segments remain reachable.
    const maxTurn=p.turn*dt;
    p.heading=signedAngle(p.heading+clamp(difference,-maxTurn,maxTurn));
    p.altitude+=(p.targetAltitude-p.altitude)*Math.min(1,dt*.8);
    p.currentSpeed=p.speed*(Math.abs(difference)>1.1?.43:1);
    for(const z of s.zones) {
      if(!inZone(p,z))continue;
      if(z.kind==='weather') {
        p.currentSpeed*=.62;
        if(!p.warnedZone[z.id]){notice(s,p.callSign+' · 기상 구역 진입, 감속 중',true);p.warnedZone[z.id]=true;}
      } else if(!p.warnedZone[z.id]) {
        notice(s,p.callSign+' · 비행제한구역 통과, 감점',true);
        p.warnedZone[z.id]=true;s.score=Math.max(0,s.score-35);
      }
    }
    p.previousX=p.x;p.previousY=p.y;
    p.x+=Math.cos(p.heading)*p.currentSpeed*dt;
    p.y+=Math.sin(p.heading)*p.currentSpeed*dt;
    if(!p.lastTrail || s.elapsed-p.lastTrail>=.32) {
      p.lastTrail=s.elapsed;
      p.trail.push({x:p.x,y:p.y});
      if(p.trail.length>14)p.trail.shift();
    }
    if(p.cleared && finalLeg && !p.holding && distance(p,dest)<27){
      removeFlight(s,p,true);
      return;
    }
    if(s.planes.includes(p)&&(p.x<0||p.x>WIDTH||p.y<0||p.y>HEIGHT))removeFlight(s,p,false);
  }
  // Forecast on copies. Use the real turn, delay and landing rules.
  function forecast(s){
    const shadow={...s,airports:s.airports.map(a=>({...a})),messages:[],landed:[],
      planes:s.planes.map(p=>({...p,path:p.path.slice(),warnedZone:{...p.warnedZone},trail:[]}))};
    const tracks=new Map(shadow.planes.map(p=>[p.id,[{x:p.x,y:p.y}]]));
    const risks=[];
    for(let n=1;n<=60;n++){
      shadow.elapsed+=.1;
      for(const p of shadow.planes.slice())updatePlane(shadow,p,.1);
      const planes=shadow.planes;
      for(let i=0;i<planes.length;i++){
        const a=planes[i];
        if(n%3===0)tracks.get(a.id).push({x:a.x,y:a.y});
        for(const b of planes.slice(i+1)){
          if(Math.abs(a.altitude-b.altitude)>.64 || distance(a,b)>65)continue;
          if(!risks.some(r=>r.a===a.id&&r.b===b.id))risks.push({a:a.id,b:b.id,x:(a.x+b.x)/2,y:(a.y+b.y)/2,seconds:Math.ceil(n/10)});
        }
      }
    }
    return {tracks,risks};
  }
  function checkSeparation(s) {
    const flights=s.planes;
    s.activeAlerts=[];
    const removed=new Set();
    for(let i=0;i<flights.length;i++)for(let j=i+1;j<flights.length;j++) {
      const a=flights[i],b=flights[j];
      if(removed.has(a.id)||removed.has(b.id)||s.elapsed<a.safeFrom||s.elapsed<b.safeFrom)continue;
      if(Math.abs(a.altitude-b.altitude)>.64)continue;
      const d=distance(a,b);
      const key=a.id+'-'+b.id;
      if(d<74) {
        s.activeAlerts.push(a.id,b.id);
        if(!s.warningPairs[key]) {
          s.warningPairs[key]=true;s.warnings++;s.score=Math.max(0,s.score-10);
          notice(s,a.callSign+' / '+b.callSign+' 접근 경고! 고도와 경로를 바꿔 주세요.',true);
        }
      }
      if(d<24) {
        removed.add(a.id);removed.add(b.id);s.incidents++;s.score=Math.max(0,s.score-110);
        notice(s,'안전 거리 부족 · 자동 관제가 두 항공기를 분리했어요.',true);
      }
    }
    if(removed.size) {
      s.planes=s.planes.filter(p=>!removed.has(p.id));
      if(removed.has(s.selectedId))s.selectedId=null;
    }
    if(s.incidents>=3){s.phase='failed';s.endReason='안전 개입이 세 번 발생해 근무가 종료되었어요.';}
  }
  function step(s,dt) {
    if(!s||s.phase!=='running'||!Number.isFinite(dt)||dt<=0)return s;
    dt=Math.min(dt,.1);s.elapsed+=dt;
    if(s.elapsed>=s.duration) {
      s.elapsed=s.duration;
      const passed=s.incidents<3 && s.delivered>=s.map.required && s.controlled>=s.map.requiredCommands;
      s.phase=passed?'completed':'failed';
      s.endReason=passed?'오늘의 관제 업무를 안전하게 마쳤어요.':s.controlled<s.map.requiredCommands?'직접 안내가 부족해요. 비행기에서 같은 표시까지 길을 그려요.':'도착 목표가 남았어요. 목적지에 연결한 뒤 착륙할 때 고도를 낮춰요.';
      notice(s,s.endReason,!passed);
      return s;
    }
    // A short, announced departure shares the strip with arriving aircraft.
    for(const a of s.airports){
      if(s.elapsed<a.departAt || s.elapsed<a.busyUntil)continue;
      a.takeoff=s.elapsed;
      a.busyUntil=s.elapsed+6;
      a.departAt=s.elapsed+48;
      notice(s,a.name+' · 이륙 중, 착륙은 6초 뒤에 가능해요.');
    }
    s.landed=s.landed.filter(v=>s.elapsed-v.at<5);
    if(s.mapKey==='practice' && s.elapsed>=75 && !s.zones.length){
      s.zones.push({id:'rain',kind:'weather',x:308,y:247,w:148,h:100,origin:308});
      notice(s,'비구름을 지나면 느려져요. 돌아갈 길을 그려 보세요.');
    }
    const limit=s.mapKey==='practice'?Math.min(5,2+Math.floor(s.delivered/2)):s.mapKey==='coast'?6:8;
    if(s.elapsed>=s.nextSpawn && s.planes.length<limit && s.duration-s.elapsed>12) {
      spawn(s);
      // Additional traffic appears gradually; avoid an immediate crowd at start.
      const difficulty=.97-Math.min(.2,s.elapsed/s.duration*.2);
      const flow=s.mapKey==='practice'?1:Math.max(.72,1-s.delivered*.018);
      s.nextSpawn=s.elapsed+s.map.interval*difficulty*flow;
      const first=s.mapKey==='practice'?s.sequence===2:s.sequence%(s.mapKey==='metro'?7:10)===2;
      if(first)s.nextSpawn=s.elapsed+4.45;
    }
    for(const z of s.zones)if(z.kind==='weather')z.x=clamp((s.map.zones.find(o=>o.id===z.id)||{x:z.origin}).x+Math.sin(s.elapsed*.09)*73,100,860);
    for(const p of s.planes.slice())if(s.planes.includes(p))updatePlane(s,p,dt);
    checkSeparation(s);
    return s;
  }
  return {WIDTH,HEIGHT,MAPS,GATES,create,spawn,step,forecast,route,drawRoute,direct,altitude,hold,findPlane,findDest,distance};
});