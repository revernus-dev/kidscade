import {armies,stage,weather} from "./frontier.mjs";
import {powers,impact,effects} from "./calamities.mjs";
import {gestures,zoomAt} from "./navigation.mjs";
import {roadCandidates,settlementPlan,villages,tickMonths,city,terrainArt,harbors,shipping} from "./atlas.mjs?v=town-1";
import {maps} from "./scenarios.mjs";
import {disaster,front,monthly,preserveMonths,localMonth,bless,gifts,styleOf,census,activeRoutes,createWorld,advance,ally,palette,MAX_YEAR,nationName,nameAtEvent,eventText} from "./engine.mjs?v=front-1";

import {overview,majorEvent,transferredRegions,focusView,projectInView,outerEdges} from "./event-focus.mjs";
const $=id=>document.getElementById(id);
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const coarsePointer=matchMedia("(pointer: coarse)");
let routes,plans;
let ports,month=0,lastPaint=0;
let map, project, sites, land, rivers, cells, polygons, frameBounds;

function loadScenario(id) {
  map=maps[id];
  const [west,south,east,north]=map.bounds;
  const ratio=id==="mediterranean"?1:Math.cos((north+south)*Math.PI/360);
  const scale=Math.min(1000/((east-west)*ratio),520/(north-south));
  const width=(east-west)*ratio*scale,height=(north-south)*scale;
  const left=(1000-width)/2,top=(520-height)/2;
  frameBounds=[left,top,width,height];
  project=([x,y])=>[left+(x-west)*ratio*scale,top+(north-y)*scale];
  sites=map.nodes.map(({x,y})=>project([x,y]));
  land=new Path2D();
  map.land.forEach(points=>pathLine(land,points,true));
  plans=new Map();
  const surface=$("map").getContext("2d");
  routes=roadCandidates(map,sites,(x,y)=>surface.isPointInPath(land,x,y));
  ports=harbors($("map").getContext("2d"),land,sites,map.nodes,frameBounds);
  rivers=new Path2D();
  map.river.forEach(points=>pathLine(rivers,points));
  polygons=sites.map(cell);
  cells=polygons.map(polygon=>{
    const path=new Path2D();
    polygon.forEach((point,i)=>path[i?"lineTo":"moveTo"](...point));
    path.closePath();
    return path;
  });
  $("region").textContent=map.label;
}
function pathLine(path,coordinates,close=false) {
  coordinates.forEach((point,i)=>path[i?"lineTo":"moveTo"](...project(point)));
  if(close)path.closePath();
}
function cell(site) {
  let polygon=[[0,0],[1000,0],[1000,520],[0,520]];
  for (const other of sites) {
    if(site===other)continue;
    const [dx,dy]=[other[0]-site[0],other[1]-site[1]];
    const mid=(other[0]**2+other[1]**2-site[0]**2-site[1]**2)/2;
    const signed=([x,y])=>x*dx+y*dy-mid;
    polygon=polygon.flatMap((a,i)=>{
      const b=polygon[(i+1)%polygon.length],u=signed(a),v=signed(b);
      if((u<=0)===(v<=0))return u<=0?[a]:[];
      const t=u/(u-v), cross=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
      return u<=0?[a,cross]:[cross];
    });
  }
  return polygon;
}

let forkKind="trade";
let world,reference,history,referenceHistory,chosenYear,forkYear,playing=false,lastTime=0;
let changes=[],referenceChanges=[],selectedEvent=null,scene=null;
const PULSE_MS=880;
function prepareScene(event){
  const regions=transferredRegions(history[event.year-1],history[event.year],event);
  if(!regions.length)return null;
  const fill=new Path2D(),outline=new Path2D();
  regions.forEach(i=>fill.addPath(cells[i]));
  outerEdges(regions,polygons).forEach(([a,b])=>{outline.moveTo(...a);outline.lineTo(...b)});
  return {regions,fill,outline,view:focusView(regions,polygons,frameBounds),expanded:true,started:performance.now()};
}
let camera,minimum,tool="",source=null,selected=null;
function sceneView(){
  if(!scene?.expanded)return camera;
  const k=Math.min(innerWidth/1000,innerHeight/520);
  if(innerWidth<640&&innerHeight>500)
    return {scale:scene.view.scale*k,x:scene.view.x*k,y:innerHeight*.35-260*k+scene.view.y*k};
  return {scale:scene.view.scale*k,x:(innerWidth-1000*k)/2+scene.view.x*k,y:(innerHeight-520*k)/2+scene.view.y*k};
}
function centerMap(){
  const width=innerWidth,height=innerHeight;
  minimum=Math.min((width-16)/frameBounds[2],(height-130)/frameBounds[3]);
  const scale=Math.max(minimum,Math.min((height-54)/520,width/frameBounds[2]*1.45));
  camera={scale,x:width/2-500*scale,y:height/2-260*scale};
  for(const canvas of [$("map"),$("reference")]){
    canvas.width=width;canvas.height=height;
  }
}
const color=id=>id<palette.length?palette[id]:"hsl("+Math.round(id*137.508%360)+" 43% 63%)";

function draw(canvas,state,journal,highlight,view=overview,activeScene=null,now=performance.now()) {
  const ctx=canvas.getContext("2d");
  const w=canvas.width,h=canvas.height;
  const detailed=$("layer").value==="world";
  const water=ctx.createLinearGradient(0,0,0,h);
  water.addColorStop(0,"#103748");water.addColorStop(.55,"#1b5964");water.addColorStop(1,"#0f3947");
  ctx.fillStyle=water;ctx.fillRect(0,0,w,h);
  ctx.strokeStyle="#91d7c524";ctx.lineWidth=.7;
  ctx.beginPath();
  for(let x=view.x%84;x<w;x+=84){ctx.moveTo(x,0);ctx.lineTo(x,h)}
  for(let y=view.y%84;y<h;y+=84){ctx.moveTo(0,y);ctx.lineTo(w,y)}
  ctx.stroke();
  for(let i=1;i<110;i++){
    const x=i*197%w,y=i*i*31%h;
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+6,y-2);ctx.lineTo(x+11,y);ctx.lineTo(x+17,y-2);ctx.stroke();
  }
  ctx.save();
  ctx.translate(view.x,view.y);
  ctx.scale(view.scale,view.scale);
  ctx.save();
  ctx.beginPath();ctx.rect(...frameBounds);ctx.clip();
  ctx.save();
  ctx.strokeStyle="#459c9b50";ctx.lineWidth=12/view.scale;ctx.stroke(land);
  ctx.strokeStyle="#78c4ad88";ctx.lineWidth=5/view.scale;ctx.stroke(land);
  ctx.clip(land);
  ctx.fillStyle="#d9bb86";
  ctx.fill(land);
  state.owner.forEach((id,i)=>{
    ctx.fillStyle=color(id);
    ctx.strokeStyle=color(id);
    ctx.lineWidth=1.2;
    ctx.fill(cells[i]);
    ctx.stroke(cells[i]);
  });
  const phase=reducedMotion.matches?0:month;
  let network;
  if(detailed&&!activeScene&&view.scale>=1.25){
    const capitals=state.capitals.map((c,id)=>state.owner[c]===id?c:state.owner.indexOf(id)).filter(c=>c>=0);
    const key=state.owner.join(",")+"|"+capitals.join(",");
    if(!plans.has(key)){
      if(plans.size>=4)plans.delete(plans.keys().next().value);
      const roads=settlementPlan(routes,state.owner,capitals);
      plans.set(key,{roads,towns:new Set([...capitals,...roads.map(r=>r[1])])});
    }
    network=plans.get(key);
  }
  state.owner.forEach((_,i)=>{
    const [x,center]=sites[i];
    const y=center+(network?.towns.has(i)?11:0);
    const terrain=map.nodes[i].terrain;
    if(!detailed)return;
    if(view.scale>.71&&!map.nodes[i].name)terrainArt(ctx,x,y,terrain,i);
    if(terrain==="평야"&&(i%4===1||network?.towns.has(i)&&i%3===0)){
      const season=localMonth(monthIndex(),map.nodes[i].y);
      ctx.fillStyle="#59432960";
      ctx.fillRect(x-7,y-4,14,8);
      ctx.fillStyle=season===11||season<2?"#cbd8b8":season<5?"#a5c65c":season<8?"#558647":"#ffcd55";
      for(let j=0;j<4;j++)ctx.fillRect(x-6+j*3.3,y-3,2.4,6);
    }
  });
  if(network) villages(ctx,network.roads,sites,state,phase,view.scale,map.nodes);
  const danger=effects(state,state.year*12+monthIndex());
  if(!activeScene){
    for(const [i,d] of danger){
      ctx.fillStyle=d.crop<1?"#85281288":"#78cc9370";ctx.fill(cells[i]);
    }
    if(preview&&canvas.id==="map"){
      for(const i of preview.tiles){
        ctx.fillStyle="#ffd56788";ctx.fill(cells[i]);
        ctx.strokeStyle="#fff4b2";ctx.lineWidth=2/view.scale;ctx.stroke(cells[i]);
      }
    }
  }
  const changed=comparisonView&&canvas.id==="map";
  state.owner.forEach((id,i)=>{
    if(changed&&id!==comparisonView.owner[i]){
      ctx.fillStyle="#ffcb4a99";ctx.fill(cells[i]);
      ctx.strokeStyle="#fff0a3";ctx.lineWidth=2/view.scale;ctx.stroke(cells[i]);
    }
    if(id===selected){ctx.fillStyle="#fff4b047";ctx.fill(cells[i])}
  });
  ctx.strokeStyle="#2f6978";
  ctx.lineWidth=1.5;
  ctx.stroke(rivers);
  if(activeScene){
    const progress=reducedMotion.matches?1:Math.min(1,(now-activeScene.started)/PULSE_MS);
    const flash=Math.max(0,1-progress);
    ctx.fillStyle="rgba(7,25,31,.52)";
    ctx.fill(land);
    ctx.fillStyle="rgba(255,198,74,"+(.80+flash*.13)+")";
    ctx.fill(activeScene.fill);
    ctx.lineWidth=3.5/view.scale;
    ctx.strokeStyle="#fff0b3";
    ctx.stroke(activeScene.outline);
  }
  ctx.restore();
  ctx.strokeStyle="#eee2b4";
  ctx.lineWidth=1.3;
  ctx.stroke(land);
  ctx.restore();
  ctx.restore();
  if(detailed&&!activeScene&&view.scale>.68)shipping(ctx,ports.map(p=>({...p,u:view.x+p.u*view.scale,v:view.y+p.v*view.scale,dx:p.dx*view.scale,dy:p.dy*view.scale})),reducedMotion.matches?0:month);
  const counts=territories(state);
  const population=census(state);
  const seat=id=>state.owner[state.capitals[id]]===id?state.capitals[id]:state.owner.indexOf(id);
  if(!activeScene){
    ctx.save();
    for(const [a,b] of activeRoutes(state)){
      const [x,y]=projectInView(sites[seat(a)],view);
      const [u,v]=projectInView(sites[seat(b)],view);
      ctx.strokeStyle="#ffe79a";ctx.lineWidth=3;ctx.setLineDash([6,5]);
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);ctx.stroke();
      const t=reducedMotion.matches ? 0.5 : Math.abs((state.year+month/12)%4-2)/2;
      ctx.fillStyle="#fff4b7";ctx.strokeStyle="#593726";ctx.setLineDash([]);
      ctx.beginPath();ctx.arc(x+(u-x)*t,y+(v-y)*t,5,0,Math.PI*2);ctx.stroke();ctx.fill();
    }
    ctx.restore();
  }
  if(detailed&&!activeScene&&view.scale>.8){
    ctx.save();ctx.translate(view.x,view.y);ctx.scale(view.scale,view.scale);
    const seen=new Set();
    for(const [a,b,sea] of map.edges){
      const id=state.owner[a],rival=state.owner[b];
      if(sea||id===rival||seen.has(id)||state.treaties[[Math.min(id,rival),Math.max(id,rival)].join(":")]>state.year)continue;
      const gift=state.blessing;
      if(gift?.kind==="peace"&&gift.end>state.year&&[id,rival].includes(gift.id))continue;
      const [x,y]=sites[a],[u,v]=sites[b];
      if(Math.hypot(u-x,v-y)<32||state.capitals[id]===a)continue;
      seen.add(id);
      const t=reducedMotion.matches?0.3:0.28+0.15*Math.sin(month*Math.PI/6+id);
      ctx.save();ctx.translate(Math.round(x+(u-x)*t),Math.round(y+(v-y)*t));
      for(const dx of [-3,3]){
        ctx.fillStyle="#282d34";ctx.fillRect(dx-2,-5,5,10);
        ctx.fillStyle="#ffe7b3";ctx.fillRect(dx-1,-4,3,3);
        ctx.fillStyle=color(id);ctx.fillRect(dx-1,0,3,3);
      }
      ctx.restore();
      if(seen.size>=5)break;
    }
    ctx.restore();
  }
  const labels=[];
  ctx.font="bold "+(w<650?12:15)+"px system-ui";
  ctx.textAlign="center";
  counts.forEach(([id])=>{
    const point=seat(id);
    const [x,y]=projectInView(sites[point],view);
    if(x<6||x>w-6||y<3||y>h-3)return;
    ctx.globalAlpha=activeScene ? .62 : 1;
    if(detailed&&view.scale>.64)city(ctx,x,y,population[id],view.scale,phase);
    else{ctx.fillStyle="#fff3bf";ctx.fillRect(x-2,y-2,5,5)}
    if(activeScene&&id===highlight?.nation)return;
    const name=nationName(state,id,journal);
    const labelWidth=ctx.measureText(name).width+10;
    const label=[Math.max(labelWidth/2,Math.min(canvas.width-labelWidth/2,x)),Math.max(16,Math.min(h-10,y-(detailed&&view.scale>1.25?(view.scale>=2.4?34:24):15))),labelWidth];
    if(labels.some(([a,b,c])=>Math.abs(a-label[0])<(labelWidth+c)/2&&Math.abs(b-label[1])<18))return;
    labels.push(label);
    ctx.lineWidth=3.4;ctx.strokeStyle="#262e28";
    ctx.strokeText(name,label[0],label[1]);
    ctx.fillStyle="#fff0d1";
    ctx.fillText(name,label[0],label[1]);
  });
  ctx.globalAlpha=1;
  if(!activeScene){
    const clash=front(map,state);
    if(clash)armies(ctx,clash,{[clash.a]:projectInView(sites[clash.a],view),[clash.b]:projectInView(sites[clash.b],view)},state.year,reducedMotion.matches?0:month,color);
    for(const [i,d] of danger)weather(ctx,d.kind,...projectInView(sites[i],view),phase,d.center,view.scale);
  }
  if(activeScene&&highlight){
    const [x,y]=projectInView(sites[highlight.to],view);
    ctx.fillStyle="#fff4c5";ctx.strokeStyle="#26312c";ctx.lineWidth=2.5;
    ctx.beginPath();ctx.arc(x,y,6,0,Math.PI*2);ctx.fill();ctx.stroke();
    const progress=reducedMotion.matches?1:Math.min(1,(now-activeScene.started)/PULSE_MS);
    if(progress<1){
      ctx.globalAlpha=1-progress;
      ctx.lineWidth=3;ctx.strokeStyle="#ffe183";
      ctx.beginPath();ctx.arc(x,y,12+progress*32,0,Math.PI*2);ctx.stroke();
      ctx.globalAlpha=1;
    }
  }else if(highlight){
    const a=sites[highlight.from]&&projectInView(sites[highlight.from],view),b=projectInView(sites[highlight.to],view);
    ctx.strokeStyle="#fff1ab";ctx.lineWidth=3;
    if(a){
      ctx.setLineDash([5,4]);
      ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
      ctx.setLineDash([]);
      if(["border","annexation"].includes(highlight.kind)){
        const t=reducedMotion.matches?1:Math.min(1,(state.year-highlight.year+month/12+0.1)/1.1);
        ctx.save();ctx.translate(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
        ctx.lineWidth=2;ctx.strokeStyle="#302632";ctx.fillStyle=color(highlight.nation);
        ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(0,-29);ctx.lineTo(19,-23);ctx.lineTo(0,-17);ctx.fill();ctx.stroke();
        for(const x of [-9,0,9]){
          ctx.fillStyle="#fff0c5";ctx.beginPath();ctx.arc(x,-10,3.6,0,Math.PI*2);ctx.fill();ctx.stroke();
          ctx.fillStyle=color(highlight.nation);ctx.fillRect(x-3,-6,6,8);ctx.strokeRect(x-3,-6,6,8);
        }
        ctx.restore();
      }
    }
    ctx.beginPath();ctx.arc(...b,9,0,Math.PI*2);ctx.stroke();
  }
}

function territories(state) {
  const counts=state.names.map(()=>0);
  state.owner.forEach(id=>counts[id]++);
  return counts.map((n,id)=>[id,n]).filter(([,n])=>n).sort((a,b)=>b[1]-a[1]);
}

function remember(state,archive) {
  archive[state.year]=structuredClone(state);
}

const monthIndex=()=>Math.min(11,Math.floor(month+1e-9));
let currentView,comparisonView;
function paintCurrent(now){
  const state=currentView;
  const latest=state.events[0];
  draw($("map"),state,changes,selectedEvent??(latest&&state.year-latest.year<=6?latest:null),sceneView(),scene,now);
}
function renderScene(state){
  $("event-card").hidden=!selectedEvent;
  $("current-map").classList.toggle("event-open",Boolean(selectedEvent));
  $("event-swatch").hidden=!scene;
  $("event-view").hidden=!scene;
  $("map-event-name").hidden=!scene;
  if(!selectedEvent){
    $("map").setAttribute("aria-label","가상 국가 지도");
    return;
  }
  const label=selectedEvent.kind==="independence"?"독립":selectedEvent.kind==="annexation"?"병합":"건국";
  const name=nationName(state,selectedEvent.nation,changes);
  const other=nationName(state,selectedEvent.other,changes);
  const action=selectedEvent.kind==="independence"?other+"에서 분리":
    selectedEvent.kind==="annexation"?other+"의 마지막 영토를 합침":"이 해에 새로운 나라가 생겼어요.";
  const context=action+(scene?" · "+scene.regions.length+"개 지역":"");
  $("event-kind").textContent=selectedEvent.year+"년 · "+label;
  $("event-name").textContent=name;
  $("event-context").textContent=context;
  $("map").setAttribute("aria-label",selectedEvent.year+"년 "+name+" "+label+" 지도. "+context);
  if(scene){
    const [x,y]=projectInView(sites[selectedEvent.to],sceneView());
    const marker=$("map-event-name");
    marker.textContent=name;marker.title=name;
    marker.style.setProperty("--marker-x",100*x/innerWidth+"%");
    marker.style.setProperty("--marker-y",100*y/innerHeight+"%");
    marker.classList.toggle("marker-below",y<110);
    marker.style.setProperty("--marker-shift",x<300?"0%":x>700?"-100%":"-50%");
    $("event-view").textContent=scene.expanded?"전체 지도 보기":"바뀐 영토 확대";
  }
}

let comparedHistory=false;
function render() {
  const state=currentView=monthly(map,history[chosenYear],monthIndex());
  const other=referenceHistory?.[chosenYear];
  const baseline=comparisonView=other?monthly(map,other,monthIndex()):null;
  paintCurrent();
  renderScene(state);
  $("reference-panel").hidden=!baseline;
  $("compare").hidden=!baseline;
  if(!baseline)restoreMap();
  $("news").hidden=!baseline;
  if(baseline)draw($("reference"),baseline,referenceChanges,null,sceneView());
  if(baseline && forkKind==="trade" && chosenYear-forkYear>=10 && !comparedHistory){
    try{if(window.KidscadeGame?.milestone?.('history_compare',{years:chosenYear-forkYear}))comparedHistory=true;}catch(_){}
  }
  calendar();
  $("timeline").max=world.year;
  $("timeline").value=chosenYear;
  $("play").textContent=playing?"Ⅱ 정지":"▶ 재생";
  $("play").disabled=world.year===MAX_YEAR&&chosenYear===world.year;
  $("step").disabled=world.year===MAX_YEAR&&chosenYear===world.year;
  $("next-event").disabled=chosenYear===MAX_YEAR;
  $("event-jump-status").textContent="";

  const rankings=territories(state);
  const population=census(state);
  const total=population.reduce((a,b)=>a+b,0);
  $("census").textContent=rankings.length+"개국 · "+total.toLocaleString("ko-KR")+"명 · 식량 "+state.food.toLocaleString("ko-KR");
  const routes=activeRoutes(state).length;
  $("news").textContent=routes?"금빛 교역로 "+routes+"개 · 식량 공급 증가":"두 나라를 골라 교역로를 열어 보세요";
  $("ranking").replaceChildren(...rankings.slice(0,6).map(([id,n])=>{
    const item=document.createElement("li");
    item.textContent=nationName(state,id,changes)+" · "+n+"곳 · "+(population[id]/10000).toFixed(1)+"만";
    return item;
  }));
  for(const id of ["first","second"]){
    const list=$(id), previous=list.value;
    const ids=rankings.map(([nation])=>String(nation));
    const labels=ids.map(n=>nationName(state,Number(n),changes));
    if(list.options.length===ids.length&&Array.from(list.options).every((o,i)=>o.value===ids[i]&&o.text===labels[i]))continue;
    list.replaceChildren(...ids.map((n,i)=>new Option(labels[i],n)));
    list.value=ids.includes(previous)?previous:ids[id==="first"?0:1]??"";
  }
  describeTarget();
  const gift=state.blessing;
  const waiting=state.ready-chosenYear;
  $("charge").textContent=waiting>0?nationName(state,gift.id,changes)+" · "+gifts[gift.kind]+" · "+waiting+"년 후 재충전":"권능 하나를 골라 40년간 사용해요.";
  document.querySelectorAll("[data-gift]").forEach(b=>b.disabled=waiting>0||chosenYear===MAX_YEAR);
  const clash=front(map,state);
  $("battle").hidden=!clash;
  if(clash)$("battle").textContent="⚔ "+stage(clash,chosenYear,month)+" · "+nationName(state,clash.attacker,changes)+" → "+nationName(state,clash.defender,changes);
  $("battle").title="전투 지역으로 이동";
  $("storm").disabled=chosenYear===MAX_YEAR;
  const latest=state.events[0];
  $("dispatch").textContent=latest.kind==="gift"||latest.kind==="disaster"?eventText(state,latest,changes):latest.year?latest.year+"년 · "+eventText(state,latest,changes):chosenYear||monthIndex()?$("census").textContent:"나라를 누르거나 재생으로 역사를 시작하세요";
  $("fork").disabled=rankings.length<2||chosenYear>=MAX_YEAR;
  document.querySelector('[data-tool="trade"]').disabled=$("fork").disabled;
  $("status").textContent=baseline?forkYear+"년 협정에서 갈라진 두 역사입니다.":chosenYear<world.year?"과거를 보는 중입니다.":"";
  if(baseline){
    const delta=total-baseline.residents.reduce((a,b)=>a+b,0);
    const changed=state.owner.filter((id,i)=>baseline.owner[i]!==id).length;
    $("status").textContent=forkYear+"년 "+(powers[forkKind]?.[0]||gifts[forkKind]||"협정")+" · "+(chosenYear-forkYear)+"년 경과";
    $("news").textContent="개입 전 흐름 대비 인구 "+(delta>0?"+":"")+delta.toLocaleString("ko-KR")+"명 · 영토가 다른 곳 "+changed+"개";
  }
  const milestones=$("event-filter").value==="milestones";
  const events=milestones?state.milestones:state.events.slice(0,20);
  const log=events.map(event=>{
    const item=document.createElement("li"),button=document.createElement("button");
    button.textContent=event.year+"년 · "+eventText(state,event,changes);
    const canName=["founding","independence","annexation"].includes(event.kind);
    if(canName)button.textContent+=" · 이름 정하기";
    button.onclick=()=>openEvent(event,canName);
    item.append(button);
    return item;
  });
  if(!log.length){
    const item=document.createElement("li");
    item.textContent="시간을 진행하면 주요 사건이 여기에 기록됩니다.";
    log.push(item);
  }
  $("events").replaceChildren(...log);
}

function seek(year) {
  month=0;
  selectedEvent=null;scene=null;
  playing=false;
  chosenYear=year;
  render();
}

function openEvent(event,canName=true) {
  dismiss();
  playing=false;
  month=0;chosenYear=event.year;
  selectedEvent=canName?event:null;
  scene=canName?prepareScene(event):null;
  if(canName){
    $("name-input").value=nationName(history[event.year],event.nation,changes);
    $("name-status").textContent="";
  }
  render();
  if(canName){
    const stage=$("current-map"), bounds=stage.getBoundingClientRect();
    if(bounds.top<0||bounds.top>innerHeight*.42)stage.scrollIntoView({block:"start"});
    if(coarsePointer.matches)$("name-input").blur();
    else {$("name-input").focus({preventScroll:true});$("name-input").select();}
  }
}

function extendHistory() {
  advance(map,world,world.year+1);
  remember(world,history);
  if(reference){
    advance(map,reference,world.year);
    remember(reference,referenceHistory);
  }
}

function forward(amount) {
  selectedEvent=null;scene=null;
  const end=Math.min(MAX_YEAR,chosenYear+amount);
  while(world.year<end)extendHistory();
  chosenYear=end;
  if(end===MAX_YEAR){playing=false;month=0;}
  render();
}

function nextEvent() {
  for(let year=chosenYear+1;year<=MAX_YEAR;year++){
    if(year>world.year)extendHistory();
    const event=history[year].milestones[0];
    if(event?.year===year&&(event.kind==="independence"||event.kind==="annexation")){
      openEvent(event);
      return;
    }
  }
  seek(MAX_YEAR);
  $("event-jump-status").textContent="1,000년까지 남은 독립·병합 사건이 없어요. 다른 지도나 세계 번호로 새 역사를 시작해 보세요.";
}

function reset(){
  dismiss();
  loadScenario($("scenario").value);
  centerMap();
  changes=[];
  referenceChanges=[];
  const seed=Math.max(1,Math.min(4294967295,Math.trunc(Number($("seed").value)||1482)));
  $("seed").value=seed;
  world=createWorld(map,seed);
  reference=null;
  referenceHistory=null;
  history=[];
  remember(world,history);
  seek(0);
}

$("scenario").replaceChildren(...Object.entries(maps).map(([id,data])=>new Option(data.label,id)));
$("scenario").value="east-asia";
$("scenario").onchange=reset;
$("layer").onchange=closeAll;
$("event-filter").onchange=render;
$("name-form").onsubmit=event=>{
  event.preventDefault();
  const state=history[chosenYear];
  const result=nameAtEvent(state,selectedEvent,changes,$("name-input").value);
  if(result.error){$("name-status").textContent=result.error;return;}
  changes=result.journal;
  $("name-status").textContent="이 해부터 새 이름을 사용합니다.";
  render();
};
$("reset").onclick=reset;
$("timeline").oninput=()=>seek(Number($("timeline").value));
$("step").onclick=()=>forward(10);
$("next-event").onclick=nextEvent;
$("play").onclick=()=>{playing=!playing;lastTime=performance.now();if(playing){selectedEvent=null;scene=null;}render();};
$("event-view").onclick=()=>{
  if(!scene)return;
  scene.expanded=!scene.expanded;
  render();
};
const traits={정복:"공격에 유리",수비:"영토 방어에 유리",농업:"식량 생산 증가",상업:"교역 효과 증가",해양:"해상 공격에 유리"};
function describeTarget(){
  const state=history[chosenYear],id=Number($("first").value);
  const trait=styleOf(state,id);
  const location=state.owner.indexOf(id);
  const m=localMonth(monthIndex(),map.nodes[location].y);
  const season=["겨울","봄","여름","가을"][Math.floor(((m+1)%12)/3)];
  $("season").textContent=season+" · "+(m===8||m===9?"수확기":m===2||m===3?"파종기":"월간 생산");
  $("nation").textContent=nationName(state,id,changes);
  $("numbers").textContent=census(currentView)[id].toLocaleString("ko-KR")+"명 · 영토 "+state.owner.filter(n=>n===id).length+"곳";
   $("profile").textContent=trait+"형 · "+traits[trait];
}
$("first").onchange=describeTarget;
function intervene(kind,site){
  const a=Number($("first").value),b=Number($("second").value);
  if(kind==="trade"&&a===b){$("status").textContent="서로 다른 두 나라를 골라 주세요.";return;}
  playing=false;
  selectedEvent=null;scene=null;
  forkKind=kind;
  forkYear=chosenYear;
  comparedHistory=false;
  changes=changes.filter(change=>change.year<=chosenYear);
  referenceChanges=changes.slice();
  world=structuredClone(history[chosenYear]);
  reference=structuredClone(world);
  referenceHistory=[];
  remember(reference,referenceHistory);
  history.length=chosenYear+1;
  const locations=[a,b].map(id=>world.owner.indexOf(id));
  preserveMonths(world,monthIndex());
  if(kind==="trade")ally(world,a,b,...locations);
  else if(powers[kind])disaster(map,world,kind,site,monthIndex());
  else bless(world,a,kind);
  remember(world,history);
  render();
};

function calendar(){
  const m=Math.min(12,1+Math.floor(month+1e-9));
  const value=chosenYear===MAX_YEAR?"1000년 · 끝":chosenYear+"년 "+m+"월";
  if($("year").value!==value)$("year").value=value;
}
function frame(time){
  if(playing){
    const tick=tickMonths(month,Math.max(0,Math.min(1000,time-lastTime)),Number($("speed").value));
    const before=monthIndex();
    month=tick.offset;
    if(tick.years)forward(tick.years);
    else if(before!==monthIndex())render();
    else{
      calendar();
      if(!reducedMotion.matches&&time-lastPaint>=80){
        lastPaint=time;
        paintCurrent(time);
        const baseline=comparisonView;
        if(baseline)draw($("reference"),baseline,referenceChanges,null,sceneView());
      }
    }
  }else if(scene&&!reducedMotion.matches&&time<scene.started+PULSE_MS+35){
    paintCurrent(time);
  }
  lastTime=time;
  requestAnimationFrame(frame);
}

let audio,muted=true,noticeTimer;
function feedback(x,y){
  const el=$("burst");
  el.style.left=x+"px";el.style.top=y+"px";
  if(!reducedMotion.matches)el.animate([{transform:"scale(1)",opacity:1},{transform:"scale(6)",opacity:0}],550);
  if(!muted&&audio){
    const osc=audio.createOscillator(),gain=audio.createGain(),t=audio.currentTime;
    osc.frequency.setValueAtTime(760,t);osc.frequency.exponentialRampToValueAtTime(240,t+.16);
    gain.gain.setValueAtTime(.06,t);gain.gain.exponentialRampToValueAtTime(.001,t+.18);
    osc.connect(gain).connect(audio.destination);osc.start();osc.stop(t+.19);
  }
}
$("sound").onclick=()=>{
  if(!window.AudioContext)return;
  audio??=new AudioContext();audio.resume();muted=!muted;
  $("sound").textContent=muted?"효과음 켜기":"효과음 끄기";
};
function hint(message,temporary=false){
  clearTimeout(noticeTimer);
  $("hint").textContent=message;
  if(temporary)noticeTimer=setTimeout(()=>hint(""),2400);
}
let preview=null;
const cooldown=new Map();
function timers(){
  for(const b of $("spells").children){
    const seconds=Math.ceil(((cooldown.get(b.dataset.power)||0)-performance.now())/1000);
    b.disabled=seconds>0;
    b.querySelector("b").textContent=b.disabled?seconds+"초 남음":powers[b.dataset.power][1]+"초";
  }
}
for(const [kind,[name,delay,,duration,description]] of Object.entries(powers)){
  const b=document.createElement("button");
  b.dataset.power=kind;
  b.innerHTML="<b></b>"+name+" · "+duration+"개월<small>"+description+"</small>";
  b.onclick=()=>{
    dismiss();tool=kind;playing=false;
    document.body.classList.add("aim");
    hint(name+" · 땅을 눌러 범위 확인");
    render();
  };
  $("spells").append(b);
}
$("storm").addEventListener("click",timers);
setInterval(()=>{if(!$("disasters").hidden)timers()},500);
$("battle").onclick=()=>{
  const clash=front(map,currentView);
  if(!clash)return;
  dismiss();
  const [x,y]=sites[clash.a],[u,v]=sites[clash.b];
  const scale=Math.min(3.5,innerWidth*.68/(Math.abs(u-x)+1),innerHeight*.55/(Math.abs(v-y)+1));
  const offset=(size,middle,start,span)=>{
    const target=size/2-middle*scale;
    const margin=Math.min(size*.22,Math.max(0,(span*scale-size)/2));
    return Math.max(target-margin,Math.min(target+margin,Math.max(size-(start+span)*scale,Math.min(-start*scale,target))));
  };
  camera={scale,x:offset(innerWidth,(x+u)/2,frameBounds[0],frameBounds[2]),
    y:offset(innerHeight,(y+v)/2,frameBounds[1],frameBounds[3])};
  render();
};
function dismiss(){
  preview=null;
  for(const panel of document.querySelectorAll(".sheet"))panel.hidden=true;
  $("gifts").hidden=true;
  tool="";source=null;selected=null;scene=null;selectedEvent=null;
  document.body.classList.remove("aim");
  for(const button of document.querySelectorAll("[data-tool]"))button.setAttribute("aria-pressed","false");
  hint("");
}
function closeAll(){dismiss();render()}
for(const b of document.querySelectorAll(".close"))b.onclick=closeAll;
for(const b of document.querySelectorAll("[data-panel]"))b.onclick=()=>{
  const panel=$(b.dataset.panel),opening=panel.hidden;
  if(opening)playing=false;
  closeAll();panel.hidden=!opening;
};
for(const id of ["step","play","next-event"])$(id).addEventListener("click",dismiss,true);
function arm(kind,first=null){
  if(kind==="trade"&&$("fork").disabled)return;
  const cancel=kind===tool;
  playing=false;dismiss();
  if(!cancel){
    tool=kind;source=selected=first;
    document.body.classList.add("aim");
    document.querySelector('[data-tool="'+kind+'"]').setAttribute("aria-pressed","true");
    hint(kind==="trade"?(first===null?"교역할 첫 나라를 누르세요":"다른 나라를 눌러 80년 교역 시작"):gifts[kind]+" · 지도에서 적용할 나라를 누르세요");
  }
  render();
}
for(const b of document.querySelectorAll("[data-tool]"))b.onclick=()=>arm(b.dataset.tool);
function apply(kind,x,y){
  const message=kind==="trade"?"80년 교역 시작":nationName(currentView,Number($("first").value),changes)+" · "+gifts[kind]+" 40년";
  dismiss();intervene(kind);feedback(x,y);hint(message,true);
}
$("fork").onclick=()=>{
  if($("first").value===$("second").value){$("status").textContent="다른 두 나라를 선택하세요";return}
  apply("trade",innerWidth/2,innerHeight/2);
};
$("partner").onclick=()=>arm("trade",selected);
$("blessings").onclick=()=>{
  if(currentView.ready>chosenYear){hint($("charge").textContent,true);return}
  $("gifts").hidden=!$("gifts").hidden;
  placeCard();
};
for(const [kind,name] of Object.entries(gifts)){
  const b=document.createElement("button");
  b.textContent=name;b.dataset.gift=kind;
  b.onclick=()=>apply(kind,anchor.x,anchor.y);
  $("gifts").append(b);
}
let anchor;
function placeCard(){
  const card=$("country");
  const left=anchor.x+18+card.offsetWidth<innerWidth?anchor.x+18:anchor.x-card.offsetWidth-18;
  card.style.left=Math.max(6,Math.min(innerWidth-card.offsetWidth-6,left))+"px";
  const preferred=innerWidth<640&&anchor.y>innerHeight/2?anchor.y-card.offsetHeight-24:anchor.y+16;
  card.style.top=Math.max(6,Math.min(innerHeight-card.offsetHeight-98,preferred))+"px";
}
function inspect(id,x,y){
  dismiss();playing=false;selected=id;anchor={x,y};
  if($("second").value===String(id))$("second").value=$("first").value;
  $("first").value=id;
  render();
  $("partner").disabled=$("fork").disabled;
  $("blessings").disabled=chosenYear===MAX_YEAR;
  $("country").hidden=false;placeCard();
}
$("inspect").onclick=()=>inspect(Number($("first").value),innerWidth/2,innerHeight/2);
function pick(x,y){
  if(document.body.classList.contains("original"))return;
  const view=sceneView(),px=(x-view.x)/view.scale,py=(y-view.y)/view.scale;
  const ctx=$("map").getContext("2d");
  const [l,t,w,h]=frameBounds;
  if(px<l||px>l+w||py<t||py>t+h||!ctx.isPointInPath(land,px,py)){closeAll();return}
  const i=cells.findIndex(cell=>ctx.isPointInPath(cell,px,py));
  if(i<0)return;
  const id=currentView.owner[i];
  if(!tool){inspect(id,x,y);return}
  if(powers[tool]){
    const kind=tool,[name,delay]=powers[kind];
    if(preview?.site!==i){
      preview={site:i,tiles:impact(map,i,kind)};
      hint(name+" · "+preview.tiles.length+"곳 · 같은 땅을 다시 누르면 발동");
      paintCurrent();return;
    }
    if((cooldown.get(kind)||0)>performance.now())return;
    cooldown.set(kind,performance.now()+delay*1000);
    dismiss();intervene(kind,i);feedback(x,y);
    hint(name+" 발동 · 재생으로 변화 보기",true);
    return;
  }
  if(tool==="trade"){
    if(source===null){source=selected=id;hint(nationName(currentView,id,changes)+" · 다른 나라를 눌러 교역");render();return}
    if(id===source){hint("다른 나라를 누르세요");return}
    $("first").value=source;$("second").value=id;
  }else $("first").value=id;
  apply(tool,x,y);
}
function refreshCamera(){
  if(!tool)dismiss();
  const [l,t,w,h]=frameBounds,k=camera.scale;
  camera.x=Math.max(innerWidth*.28-(l+w)*k,Math.min(innerWidth*.72-l*k,camera.x));
  camera.y=Math.max(innerHeight*.28-(t+h)*k,Math.min(innerHeight*.72-t*k,camera.y));
  renderScene(currentView);
  paintCurrent();
  if(comparisonView)draw($("reference"),comparisonView,referenceChanges,null,sceneView());
}
function zoom(x,y,factor){
  camera=zoomAt(camera,x,y,factor,minimum,Math.max(4,minimum*4));
  refreshCamera();
}
gestures($("map"),{tap:pick,zoom,pan(dx,dy){camera.x+=dx;camera.y+=dy;refreshCamera()}});
$("plus").onclick=()=>zoom(innerWidth/2,innerHeight/2,1.35);
$("minus").onclick=()=>zoom(innerWidth/2,innerHeight/2,1/1.35);
$("fit").onclick=()=>{centerMap();camera={scale:minimum,x:innerWidth/2-500*minimum,y:innerHeight/2-260*minimum};refreshCamera()};
function restoreMap(){
  document.body.classList.remove("original");
  $("compare").textContent="꾹 눌러 원래 역사";
}
function original(){
  if(!comparisonView)return;
  document.body.classList.add("original");
  $("compare").textContent="개입 전 역사";
}
$("compare").onpointerdown=e=>{$("compare").setPointerCapture(e.pointerId);original()};
$("compare").onlostpointercapture=restoreMap;
$("compare").onkeydown=e=>{if(e.key===" "||e.key==="Enter")original()};
$("compare").onkeyup=$("compare").onblur=window.onblur=restoreMap;
window.addEventListener("keydown",e=>{if(e.key==="Escape")closeAll()});
window.addEventListener("resize",()=>{centerMap();if(!$("country").hidden)placeCard();render()});
reset();
requestAnimationFrame(frame);
