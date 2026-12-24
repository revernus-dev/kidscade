const ZombieRescue = (function engine(){
 const buildingHeight=typeof CityCamera!=="undefined"?CityCamera.height:require("./city-camera.js").height;
 const costs={shelter:180,guard:120,beacon:90,zone:220,wall:80,checkpoint:110,truck:95,helicopter:160};
 const coverageRadii=Object.freeze({shelter:15,guard:65,checkpoint:42,beacon:90});
 const coverageSeconds=[4,7,11];
 const zombieSpeed=[21,28,36];
 const roadKey=(a,b)=>Math.min(a,b)+":"+Math.max(a,b);
 const inZone=(point,polygon)=>{
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
   const a=polygon[i],b=polygon[j];
   if((a.y>point.y)!==(b.y>point.y)&&point.x<(b.x-a.x)*(point.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
 };
 function crosses(a,b,c,d){
  const cross=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
  if(Math.max(a.x,b.x)<Math.min(c.x,d.x)||Math.max(c.x,d.x)<Math.min(a.x,b.x)||
     Math.max(a.y,b.y)<Math.min(c.y,d.y)||Math.max(c.y,d.y)<Math.min(a.y,b.y))return false;
  return cross(a,b,c)*cross(a,b,d)<=0&&cross(c,d,a)*cross(c,d,b)<=0;
 }
 function graph(elements,lat,lon,span=.012){
  const nodes=[],edges=[],buildings=[],heights=[],terrain=[],bridges=[],ids=new Map(),pairs=new Set(),ratio=Math.cos(lat*Math.PI/180);
  const project=p=>({x:500+(p.lon-lon)*1000*ratio/span,y:500-(p.lat-lat)*1000/span});
  function node(id,p){if(!ids.has(id)){ids.set(id,nodes.length);nodes.push({...project(p),links:[]})}return ids.get(id)}
  for(const w of elements){if(w.type!=="way"||!Array.isArray(w.geometry))continue;
   const tags=w.tags||{};
   if(tags.building){
    if(w.geometry.length>=3){
     buildings.push(w.geometry.map(project));
     heights.push(buildingHeight(tags,w.id));
    }
    continue;
   }
   const path=w.geometry.map(project);
   const closed=w.geometry.length>3&&w.geometry[0].lat===w.geometry.at(-1).lat&&w.geometry[0].lon===w.geometry.at(-1).lon;
   if(tags.natural==="water"||tags.waterway==="riverbank")terrain.push({kind:"water",path,closed,name:tags.name});
   else if(["river","stream"].includes(tags.waterway))terrain.push({kind:tags.waterway,path,closed:false,name:tags.name});
   else if(tags.leisure||["grass","forest","recreation_ground"].includes(tags.landuse))terrain.push({kind:"green",path,closed,name:tags.name});
   else if(tags.railway==="rail")terrain.push({kind:"rail",path,closed:false});
   if(tags.bridge&&tags.bridge!=="no"&&tags.highway)bridges.push({path,name:tags.name});
   if(!w.tags?.highway||!w.nodes)continue;
   for(let i=1;i<w.geometry.length;i++){const a=node(w.nodes[i-1],w.geometry[i-1]),b=node(w.nodes[i],w.geometry[i]);if(a===b)continue;const k=roadKey(a,b);if(pairs.has(k))continue;pairs.add(k);nodes[a].links.push(b);nodes[b].links.push(a);edges.push([a,b]);}
  }
  // Use the largest connected road component, with at least one on-screen road node.
  const seen=new Set();let largest=[];for(let i=0;i<nodes.length;i++){if(seen.has(i))continue;let q=[i];seen.add(i);for(let j=0;j<q.length;j++)for(const n of nodes[q[j]].links)if(!seen.has(n)){seen.add(n);q.push(n)}if(q.length>largest.length)largest=q}
  if(largest.length<8)throw Error("연결된 도로가 부족합니다.");
  const set=new Set(largest),usable=largest.filter(i=>nodes[i].x>=35&&nodes[i].x<=965&&nodes[i].y>=35&&nodes[i].y<=965);
  if(usable.length<5)throw Error("지도 내부의 도로가 부족합니다.");
  return {nodes,edges:edges.filter(([a,b])=>set.has(a)&&set.has(b)),buildings,heights,terrain,bridges,usable,project};
 }
 function practice(){let elements=[],id=0;for(let y=0;y<11;y++)for(let x=0;x<11;x++){let n=y*11+x;const p=(x,y)=>({lat:(5-y)*.001,lon:(x-5)*.001});if(x<10)elements.push({type:"way",nodes:[n,n+1],geometry:[p(x,y),p(x+1,y)],tags:{highway:"residential"}});if(y<10)elements.push({type:"way",nodes:[n,n+11],geometry:[p(x,y),p(x,y+1)],tags:{highway:"residential"}});if(x<10&&y<10)for(let j=0;j<3;j++)for(let k=0;k<2;k++){let a=x+.13+j*.25,b=y+.17+k*.34;elements.push({type:"way",id:++id,geometry:[p(a,b),p(a+.18,b),p(a+.18,b+.22),p(a,b+.22),p(a,b)],tags:{building:"yes"}})}}return graph(elements,0,0)}
 // Real-city scenarios begin at several separated outbreak sites. Practice retains one.
 function seededRandom(seed){
  let n=seed>>>0;return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296};
 }
 function outbreakSites(map,origin,difficulty,initial,random=null){
  const range=[[1,3],[3,5],[4,8]][difficulty];
  const sites=[origin],target=Math.min(initial,random?range[0]+Math.floor(random()*(range[1]-range[0]+1)):[3,4,5][difficulty]);
  const center=map.nodes[origin],radius=random?[200,300,420][difficulty]:[145,190,235][difficulty],minGap=85;
  for(let k=1;k<target;k++){
   let best=-1,score=-Infinity;
   for(const n of map.usable){
    const p=map.nodes[n],d=Math.hypot(p.x-center.x,p.y-center.y);
    if(d>radius||d<minGap)continue;
    const gap=Math.min(...sites.map(i=>Math.hypot(p.x-map.nodes[i].x,p.y-map.nodes[i].y)));
    if(gap<minGap)continue;
    const rank=gap*(random?.()*.35+.825||1);
    if(rank>score){score=rank;best=n}
   }
   if(best<0)break;sites.push(best);
  }
  return sites;
 }
 function make(map,difficulty=1,random=Math.random,crowd="standard"){const pick=a=>a[Math.floor(random()*a.length)],agents=[];const scenario=map.scenario;
  const base=scenario?.population[difficulty]??480;
  const factor=scenario?.crowdAI?({large:10/3,massive:20/3}[crowd]||1):1;
  const total=factor===1?base:Math.min(20000,Math.round(base*factor/100)*100);
  const scale=total/base;
  const varied=!!scenario?.randomOps;
  const initial=Math.min(total,Math.max(1,Math.round((scenario?.infected[difficulty]??16+12*difficulty)*scale*(varied?1+(random()-.5)*[.26,.32,.4][difficulty]:1))));
  const origin=pick(map.spawnNodes?.length?map.spawnNodes:map.usable),origins=scenario?.crowdAI?outbreakSites(map,origin,difficulty,initial,varied?random:null):[origin];
  const hotspots=varied&&difficulty>0?Array.from({length:difficulty+2},()=>{const n=pick(map.usable),p=map.nodes[n];return map.usable.filter(k=>{const q=map.nodes[k];return (q.x-p.x)**2+(q.y-p.y)**2<95**2})}):[];
  for(let i=0;i<total;i++){
   const n=i<initial?origins[i%origins.length]:hotspots.length&&random()<[0,.22,.38][difficulty]?pick(pick(hotspots)):pick(map.usable);
   agents.push({n,next:n,t:0,kind:i<initial?"z":"c",offset:random()*6-3,speed:varied&&difficulty>0?1+(random()-.5)*[0,.30,.45][difficulty]:1});
  }
  const duration=scenario?.duration??100,events=varied?makeEvents(map,difficulty,duration,random,total):[];
  const deploySeconds=varied?Math.round(coverageSeconds[difficulty]*(1+(difficulty?random()-.5:0)*[0,.16,.26][difficulty])*10)/10:coverageSeconds[difficulty];
  const target=scenario?.target[difficulty]??0;
  return {map,agents,units:[],budget:Math.round((scenario?.budget??800)*Math.sqrt(scale)),duration,target:scale===1?target:Math.round(target*Math.sqrt(scale)/10)*10,difficulty,time:0,phase:"plan",total,initial,random,origin,origins,charges:2,rescued:0,cured:0,infections:0,lastInfection:null,transportStops:0,lastTransportStop:null,vehicles:[],blocked:new Set(),routing:null,crowdAI:!!scenario?.crowdAI,crowdFields:null,crowdRefresh:0,events,eventLog:[],deploySeconds};
 }
 function makeEvents(map,difficulty,duration,random,total){
  const amount=difficulty===0?0:difficulty===1?Math.floor(random()*3):2+Math.floor(random()*4),events=[];
  const types=["outbreak","support","shelter","request"];
  for(let i=0;i<amount;i++){
   const type=difficulty===2&&i===0?"outbreak":types[Math.floor(random()*types.length)];
   const at=Math.round(duration*(.18+.52*(i+random()*.65)/Math.max(1,amount)));
   const n=map.usable[Math.floor(random()*map.usable.length)];
   events.push({type,at,n,lead:difficulty===1?8:5,limit:Math.max(3,Math.min(80,Math.round(total*(difficulty===1?.006:.009)))),warned:false,done:false});
  }
  return events;
 }
 function protectedAt(s,p){
  return s.units.some(u=>u.progress>0&&["shelter","zone","guard","beacon","checkpoint"].includes(u.type)&&
   (u.type==="zone"?inZone(p,coveragePath(s,u)):(p.x-s.map.nodes[u.n].x)**2+(p.y-s.map.nodes[u.n].y)**2<(coverageRadii[u.type]*u.progress)**2));
 }
 function updateEvents(s){
  for(const event of s.events){
   if(event.done)continue;
   if(!event.warned&&s.time>=event.at-event.lead-1e-8){event.warned=true;s.eventLog.push({kind:"warning",type:event.type,n:event.n,at:event.at,time:s.time})}
   if(s.time<event.at-1e-8)continue;
   event.done=true;
   let value=0;const p=s.map.nodes[event.n];
   if(event.type==="support"){
    value=s.difficulty===2?180:220;s.budget+=value;
   }else if(event.type==="shelter"){
    const unit=s.units.filter(u=>u.capacity>0).sort((a,b)=>a.capacity-a.used-(b.capacity-b.used))[0];
    if(unit){value=35;unit.capacity+=value;s.routing=null;event.n=unit.n}
    else{value=180;s.budget+=value;event.type="support"}
   }else if(event.type==="outbreak"){
    // Convert nearby unprotected citizens only; never spawn or infect evacuees.
    for(const a of s.agents){if(value>=event.limit)break;if(a.kind!=="c")continue;const q=pos(s,a);
     if((q.x-p.x)**2+(q.y-p.y)**2>120**2||protectedAt(s,q))continue;
     a.kind="z";s.infections++;s.lastInfection=q;value++;
    }
    if(value)s.crowdFields=null;
   }else if(event.type==="request"){
    // Report an actual cluster, not a fabricated rescue request.
    const groups=new Map();
    for(const a of s.agents)if(a.kind==="c"){const q=pos(s,a),key=Math.floor(q.x/60)+","+Math.floor(q.y/60);const group=groups.get(key)||{n:a.n,count:0};group.count++;groups.set(key,group)}
    const best=[...groups.values()].sort((a,b)=>b.count-a.count)[0];if(best){event.n=best.n;value=best.count}
   }
   s.eventLog.push({kind:"resolved",type:event.type,n:event.n,value,time:s.time});
  }
 }
 function near(map,x,y){let best=-1,d=Infinity;for(const i of map.usable){const n=map.nodes[i],v=(x-n.x)**2+(y-n.y)**2;if(v<d){d=v;best=i}}return d<=55**2?best:-1}
 function place(s,type,n){if(!["plan","run"].includes(s.phase)||!["shelter","guard","beacon","checkpoint"].includes(type)||!s.map.usable.includes(n)||s.budget<costs[type]||s.units.some(u=>u.n===n))return false;s.budget-=costs[type];s.units.push({type,n,capacity:type==="shelter"?85:0,used:0,progress:0});s.routing=null;return true}
 function remove(s,n){if(s.phase!=="plan")return false;const i=s.units.findIndex(u=>u.n===n);if(i<0)return false;s.budget+=costs[s.units[i].type];s.units.splice(i,1);s.routing=null;return true}
 function pos(s,a){const p=s.map.nodes[a.n],q=s.map.nodes[a.next];return {x:p.x+(q.x-p.x)*a.t,y:p.y+(q.y-p.y)*a.t}}
 function count(s){let c=0,z=0,safe=0;for(const a of s.agents){if(a.kind==="c")c++;else if(a.kind==="z")z++;else if(a.kind==="aboard")c++;else safe++}return {c,z,safe}}
 function assessArea(s,type,points){
  if(!["zone","wall"].includes(type)||!["plan","run"].includes(s.phase)||s.budget<costs[type]||points.length<2||(type==="wall"&&s.phase!=="plan"))return null;
  const path=points.map(({x,y})=>({x,y}));
  if(path.some(({x,y})=>!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>1000||y<0||y>1000))return null;
  const length=path.slice(1).reduce((sum,p,i)=>sum+Math.hypot(p.x-path[i].x,p.y-path[i].y),0);
  if(length<30||length>(type==="wall"?320:650))return null;
  if(type==="zone"){
   if(path.length<3)return null;
   const nodes=s.map.usable.filter(n=>inZone(s.map.nodes[n],path)&&!s.units.some(u=>u.n===n));
   if(!nodes.length)return null;
   const center=path.reduce((sum,p)=>({x:sum.x+p.x/path.length,y:sum.y+p.y/path.length}),{x:0,y:0});
   const n=nodes.reduce((a,b)=>{
    const p=s.map.nodes[a],q=s.map.nodes[b];
    return Math.hypot(p.x-center.x,p.y-center.y)<Math.hypot(q.x-center.x,q.y-center.y)?a:b;
   },nodes[0]);
   return {type,n,path,capacity:Math.min(240,Math.max(95,nodes.length*5)),used:0,progress:0};
  }
  let travelled=0;
  const segments=path.slice(1).map((end,i)=>{
   const start=path[i],size=Math.hypot(end.x-start.x,end.y-start.y);
   const segment={start,end,size,travelled};
   travelled+=size;
   return segment;
  });
  const edges=[];
  const reserved=new Set(s.units.flatMap(unit=>unit.type==="wall"?unit.edges.map(edge=>edge.key):[]));
  for(const [a,b] of s.map.edges){
   const key=roadKey(a,b);
   if(reserved.has(key))continue;
   const p=s.map.nodes[a],q=s.map.nodes[b];
   const segment=segments.find(part=>crosses(p,q,part.start,part.end));
   if(!segment)continue;
   const {start,end,size,travelled:offset}=segment;
   const cross=(x,y,u,v)=>x*v-y*u;
   const denominator=cross(end.x-start.x,end.y-start.y,q.x-p.x,q.y-p.y);
   const ratio=denominator===0?0:cross(p.x-start.x,p.y-start.y,q.x-p.x,q.y-p.y)/denominator;
   edges.push({key,at:Math.min(1,Math.max(0,(offset+size*ratio)/length))});
  }
  edges.sort((a,b)=>a.at-b.at);
  return edges.length?{type,n:-1,path,edges,length,activeEdges:0,capacity:0,used:0,progress:0}:null;
 }
 function placeArea(s,type,points){
  const area=assessArea(s,type,points);
  if(!area)return false;
  s.budget-=costs[type];
  s.units.push(area);
  s.routing=null;
  return true;
 }
 function removeArea(s,point){
  if(s.phase!=="plan")return false;
  const index=s.units.findLastIndex(u=>u.path&&(u.type==="zone"?inZone(point,u.path):u.path.some(p=>Math.hypot(p.x-point.x,p.y-point.y)<22)));
  if(index<0)return false;
  const [area]=s.units.splice(index,1);
  s.budget+=costs[area.type];
  s.routing=null;
  return true;
 }
 function openShelter(unit){
  return (unit.type==="shelter"||unit.type==="zone")&&unit.progress>0&&unit.used<unit.capacity;
 }
 function coveragePath(s,unit){
  if(unit.type==="zone"){
   const center=s.map.nodes[unit.n];
   return unit.path.map(p=>({x:center.x+(p.x-center.x)*unit.progress,y:center.y+(p.y-center.y)*unit.progress}));
  }
  let remaining=unit.length*unit.progress;
  const path=[unit.path[0]];
  for(let i=1;i<unit.path.length&&remaining>0;i++){
   const a=unit.path[i-1],b=unit.path[i],length=Math.hypot(b.x-a.x,b.y-a.y);
   if(remaining>=length){path.push(b);remaining-=length}
   else{
    path.push({x:a.x+(b.x-a.x)*remaining/length,y:a.y+(b.y-a.y)*remaining/length});
    break;
   }
  }
  return path;
 }
 function growCoverage(s,dt){
  for(const unit of s.units){
   if(unit.progress===1)continue;
   if(unit.progress===0&&unit.capacity)s.routing=null;
   unit.progress=Math.min(1,unit.progress+dt/s.deploySeconds+1e-12);
   if(unit.type!=="wall")continue;
   while(unit.activeEdges<unit.edges.length&&unit.edges[unit.activeEdges].at<=unit.progress){
    s.blocked.add(unit.edges[unit.activeEdges++].key);
    s.routing=null;
   }
  }
 }
 function field(s){
  if(s.routing)return s.routing;
  const dist=new Map(),queue=[];
  for(const unit of s.units)if(openShelter(unit)){dist.set(unit.n,0);queue.push(unit.n)}
  for(let k=0;k<queue.length;k++){
   const n=queue[k];
   for(const v of s.map.nodes[n].links)if(!dist.has(v)&&!s.blocked.has(roadKey(n,v))){
    dist.set(v,dist.get(n)+1);
    queue.push(v);
   }
  }
  s.routing=dist;
  return dist;
 }
 function route(s,start,goal){
  const parents=new Map([[start,-1]]),queue=[start];
  for(let i=0;i<queue.length;i++){
   const n=queue[i];
   if(n===goal){
    const path=[];
    for(let step=n;step!==-1;step=parents.get(step))path.push(step);
    return path.reverse();
   }
   for(const next of s.map.nodes[n].links)if(!parents.has(next)&&!s.blocked.has(roadKey(n,next))){
    parents.set(next,n);queue.push(next);
   }
  }
  return null;
 }
 function dispatch(s,type,target){
  if(s.phase!=="run"||!["truck","helicopter"].includes(type)||!s.map.usable.includes(target)||s.budget<costs[type]||s.vehicles.length>=4)return false;
  const shelters=s.units.filter(openShelter).sort((a,b)=>{
   const p=s.map.nodes[target],q=s.map.nodes[a.n],r=s.map.nodes[b.n];
   return Math.hypot(q.x-p.x,q.y-p.y)-Math.hypot(r.x-p.x,r.y-p.y);
  });
  for(const shelter of shelters){
   const path=type==="truck"?route(s,shelter.n,target):[shelter.n,target];
   if(!path)continue;
   s.budget-=costs[type];
   s.vehicles.push({type,path,index:0,t:0,outbound:true,shelter,target,cargo:[]});
   return true;
  }
  return false;
 }
 function vehiclePosition(s,vehicle){
  const a=s.map.nodes[vehicle.path[vehicle.index]],b=s.map.nodes[vehicle.path[vehicle.index+1]]||a;
  return {x:a.x+(b.x-a.x)*vehicle.t,y:a.y+(b.y-a.y)*vehicle.t};
 }
 function rescue(s,agent,unit){
  agent.kind="safe";
  unit.used++;
  s.rescued++;
  if(unit.used===unit.capacity)s.routing=null;
 }
 function release(s,agent,n){
  agent.kind="c";
  agent.n=agent.next=n;
  agent.t=0;
 }
 function moveVehicles(s,dt){
  for(let i=s.vehicles.length-1;i>=0;i--){
   const v=s.vehicles[i];
   let distance=dt*(v.type==="truck"?115:175);
   while(distance>0&&v.index+1<v.path.length){
    const node=v.path[v.index],next=v.path[v.index+1];
    if(v.type==="truck"&&v.t===0&&s.blocked.has(roadKey(node,next))){
     const path=route(s,node,v.outbound?v.target:v.shelter.n);
     if(path){v.path=path;v.index=0;continue}
     for(const agent of v.cargo)release(s,agent,node);
     s.transportStops++;
     s.lastTransportStop=s.map.nodes[node];
     v.cancelled=true;
     break;
    }
    const a=s.map.nodes[node],b=s.map.nodes[next];
    const length=Math.max(1,Math.hypot(b.x-a.x,b.y-a.y));
    const remaining=(1-v.t)*length;
    if(distance<remaining){v.t+=distance/length;break}
    distance-=remaining;v.index++;v.t=0;
   }
   if(v.cancelled){s.vehicles.splice(i,1);continue}
   if(v.index<v.path.length-1)continue;
   if(v.outbound){
    const center=s.map.nodes[v.target],limit=v.type==="truck"?18:30,radius=v.type==="truck"?34:55;
    for(const agent of s.agents){
     if(v.cargo.length>=limit)break;
     if(agent.kind!=="c")continue;
     const p=pos(s,agent);
     if(Math.hypot(center.x-p.x,center.y-p.y)<=radius){agent.kind="aboard";v.cargo.push(agent)}
    }
    v.outbound=false;v.path=v.path.slice().reverse();v.index=0;
   }else{
    for(const agent of v.cargo){
     if(openShelter(v.shelter))rescue(s,agent,v.shelter);
     else release(s,agent,v.shelter.n);
    }
    s.vehicles.splice(i,1);
   }
  }
 }
 function pulse(s,n){
  if(s.phase!=="run"||s.charges<=0||!s.map.usable.includes(n))return false;
  s.charges--;
  const p=s.map.nodes[n],targets=[];
  for(const agent of s.agents){
   if(agent.kind!=="z")continue;
   const q=pos(s,agent),distance=Math.hypot(q.x-p.x,q.y-p.y);
   if(distance<85)targets.push({agent,distance});
  }
  targets.sort((a,b)=>a.distance-b.distance);
  for(const {agent} of targets.slice(0,7)){
   agent.kind="c";
   s.cured++;
  }
  return true;
 }
 // Refresh two bounded multi-source weighted road fields, rather than searching for every person.
 function crowdField(s,kind){
  const nodes=s.map.nodes, dist=new Float64Array(nodes.length),density=new Uint32Array(nodes.length), heap=[];dist.fill(Infinity);
  function push(n,d){if(d>=dist[n]||d>160)return;dist[n]=d;let i=heap.length;heap.push([n,d]);while(i){const p=(i-1)>>1;if(heap[p][1]<=d)break;heap[i]=heap[p];i=p}heap[i]=[n,d]}
  function pop(){const top=heap[0],last=heap.pop();if(heap.length){let i=0;while(i*2+1<heap.length){let j=i*2+1;if(j+1<heap.length&&heap[j+1][1]<heap[j][1])j++;if(last[1]<=heap[j][1])break;heap[i]=heap[j];i=j}heap[i]=last}return top}
  for(const a of s.agents){if(a.kind!==kind)continue;const p=nodes[a.n],q=nodes[a.next],len=Math.hypot(q.x-p.x,q.y-p.y);density[a.t<.5?a.n:a.next]++;push(a.n,len*a.t);if(a.next!==a.n)push(a.next,len*(1-a.t));}
  while(heap.length){const [n,d]=pop();if(d!==dist[n])continue;const p=nodes[n];for(const k of p.links){if(s.blocked.size&&s.blocked.has(roadKey(n,k)))continue;const q=nodes[k];push(k,d+Math.hypot(q.x-p.x,q.y-p.y))}}
  return {dist,density};
 }
 function refreshCrowd(s){
  if(!s.crowdAI)return;
  if(s.crowdFields&&s.time<s.crowdRefresh&&s.crowdFields.walls===s.blocked.size)return;
  s.crowdFields={c:crowdField(s,"c"),z:crowdField(s,"z"),walls:s.blocked.size};s.crowdRefresh=s.time+.5;
 }
 function chooseCrowd(s,a,links){
  const field=s.crowdFields?.[a.kind==="c"?"z":"c"];
  if(!field)return null;
  const current=field.dist[a.n];
  if(a.kind==="c"&&current<60){
   const safer=links.filter(n=>Math.min(160,field.dist[n])>current+2);
   if(safer.length){const best=Math.max(...safer.map(n=>Math.min(160,field.dist[n])));return safer.filter(n=>Math.min(160,field.dist[n])>=best-3)}
  }
  if(a.kind==="z"&&current<160){
   const closer=links.filter(n=>field.dist[n]+.5<current);
   if(closer.length){const best=Math.min(...closer.map(n=>field.dist[n]));return closer.filter(n=>field.dist[n]<=best+3)}
   const crowded=links.filter(n=>field.density[n]>field.density[a.n]&&field.density[n]>0);
   if(crowded.length)return crowded;
  }
  return null;
 }
 // Exact infection contacts; buckets reject empty/far areas without scanning the whole crowd.
 function infectionIndex(s,active){
  const columns=new Map(),cached=new Map(),size=10;
  let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
  for(const a of active){if(a.kind!=="z")continue;const p=pos(s,a),x=Math.floor(p.x/size),y=Math.floor(p.y/size);
   minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minY=Math.min(minY,p.y);maxY=Math.max(maxY,p.y);
   let col=columns.get(x);if(!col)columns.set(x,col=new Map());
   let b=col.get(y);if(!b){b={minX:p.x,maxX:p.x,minY:p.y,maxY:p.y,points:[]};col.set(y,b)}else{b.minX=Math.min(b.minX,p.x);b.maxX=Math.max(b.maxX,p.x);b.minY=Math.min(b.minY,p.y);b.maxY=Math.max(b.maxY,p.y)}
   const last=b.points.at(-1);if(!last||last.x!==p.x||last.y!==p.y)b.points.push(p);
  }
  if(!columns.size)return ()=>false;
  return p=>{
   if(p.x<=minX-10||p.x>=maxX+10||p.y<=minY-10||p.y>=maxY+10)return false;
   const x=Math.floor(p.x/size),y=Math.floor(p.y/size);
   let col=cached.get(x);if(!col)cached.set(x,col=new Map());
   let buckets=col.get(y);
   if(!buckets){buckets=[];for(let dx=-1;dx<=1;dx++){const source=columns.get(x+dx);if(!source)continue;for(let dy=-1;dy<=1;dy++){const b=source.get(y+dy);if(b)buckets.push(b)}}col.set(y,buckets)}
   for(const b of buckets){
    const nearX=Math.max(b.minX-p.x,0,p.x-b.maxX),nearY=Math.max(b.minY-p.y,0,p.y-b.maxY);if(nearX*nearX+nearY*nearY>=100)continue;
    const farX=Math.max(Math.abs(b.minX-p.x),Math.abs(b.maxX-p.x)),farY=Math.max(Math.abs(b.minY-p.y),Math.abs(b.maxY-p.y));if(farX*farX+farY*farY<100)return true;
    for(const z of b.points)if((z.x-p.x)**2+(z.y-p.y)**2<100)return true;
   }return false;
  };
 }
 function advance(s,a,distance,distances){
  while(distance>0){
   if(a.next===a.n){
    const links=s.blocked.size?s.map.nodes[a.n].links.filter(n=>!s.blocked.has(roadKey(a.n,n))):s.map.nodes[a.n].links;
    if(!links.length)return;
    let options=chooseCrowd(s,a,links)||links;
    if(options===links&&a.kind==="c"&&distances.has(a.n)){
     const lower=links.filter(v=>(distances.get(v)??Infinity)<distances.get(a.n));
     if(lower.length)options=lower;
    }
    a.next=options[Math.floor(s.random()*options.length)];
   }
   const from=s.map.nodes[a.n],to=s.map.nodes[a.next];
   const dx=to.x-from.x,dy=to.y-from.y,length=Math.max(1,Math.sqrt(dx*dx+dy*dy));
   const remaining=(1-a.t)*length;
   if(distance<remaining){
    a.t+=distance/length;
    return;
   }
   distance-=remaining;
   a.n=a.next;
   a.t=0;
  }
 }
 function tick(s,dt){if(s.phase!=="run")return;s.time=s.time+dt>=s.duration-1e-9?s.duration:s.time+dt;growCoverage(s,dt);updateEvents(s);moveVehicles(s,dt);const distances=field(s),active=s.agents.filter(a=>a.kind==="c"||a.kind==="z");
  refreshCrowd(s);
  const facilities=s.units.filter(u=>u.type!=="wall"&&u.progress>0).map(u=>({u,p:s.map.nodes[u.n],radius2:(coverageRadii[u.type]*u.progress)**2,zone:u.type==="zone"?coveragePath(s,u):null}));
  const hasContact=infectionIndex(s,active);
  for(const a of active){const p=pos(s,a);let protectedBy=false;
   for(const f of facilities){const u=f.u,dx=f.p.x-p.x,dy=f.p.y-p.y,inside=dx*dx+dy*dy<f.radius2;
    if(openShelter(u)&&a.kind==="c"&&(u.type==="zone"?inZone(p,f.zone):inside)){rescue(s,a,u);break}
    if(u.type==="guard"&&inside){protectedBy=true;if(a.kind==="z"&&s.random()<dt*1.15){a.kind="c";s.cured++}}
    if(u.type==="beacon"&&inside)protectedBy=true;
    if(u.type==="checkpoint"&&inside){
     protectedBy=true;
     if(a.kind==="z"&&s.random()<dt*.85){a.kind="c";s.cured++}
    }
   }
   if(a.kind==="safe")continue;
   if(a.kind==="c"&&!protectedBy&&hasContact(p)&&s.random()<dt*(.8+.35*s.difficulty)){a.kind="z";s.infections++;s.lastInfection=p}
   advance(s,a,dt*(a.kind==="z"?zombieSpeed[s.difficulty]*(a.speed??1):40),distances);
  }
  const c=count(s);if((c.z===0&&c.safe>=s.target&&!s.vehicles.length&&!s.events.some(event=>!event.done&&event.type==="outbreak"))||c.c===0||s.time>=s.duration)s.phase="end";
 }
 function won(s, population=count(s)){
  return s.target>0?population.safe>=s.target:population.z===0;
 }
 return {costs,graph,practice,make,near,place,remove,placeArea,removeArea,dispatch,vehiclePosition,pos,count,pulse,tick,won,coverageRadii,coveragePath,coverageSeconds,infectionIndex,seededRandom};
})();
if (typeof module !== 'undefined') module.exports=ZombieRescue;
