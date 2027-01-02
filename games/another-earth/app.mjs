import {tickMonths,city,terrainArt,harbors,shipping} from "./atlas.mjs";
import {maps} from "./scenarios.mjs";
import {monthly,preserveMonths,localMonth,bless,gifts,styleOf,census,activeRoutes,createWorld,advance,ally,palette,MAX_YEAR,nationName,nameAtEvent,eventText} from "./engine.mjs?v=seasons-1";

import {overview,majorEvent,transferredRegions,focusView,projectInView,outerEdges} from "./event-focus.mjs";
const $=id=>document.getElementById(id);
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
const coarsePointer=matchMedia("(pointer: coarse)");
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
  $("region").textContent=map.label+" · 가상 역사";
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
function sceneView(){return scene?.expanded?scene.view:overview}
const color=id=>id<palette.length?palette[id]:"hsl("+Math.round(id*137.508%360)+" 43% 63%)";

function draw(canvas,state,journal,highlight,view=overview,activeScene=null,now=performance.now()) {
  const ctx=canvas.getContext("2d");
  ctx.fillStyle="#194953";
  ctx.fillRect(0,0,1000,520);
  ctx.strokeStyle="#3b6770";
  ctx.lineWidth=0.5;
  for(let i=40;i<1000;i+=80){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,520);ctx.stroke();}
  for(let i=20;i<520;i+=80){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(1000,i);ctx.stroke();}
  if(activeScene||view!==overview){
    const [left,top,width,height]=frameBounds;
    const [x,y]=projectInView([left,top],view);
    const outside=new Path2D();
    outside.rect(0,0,1000,520);outside.rect(x,y,width*view.scale,height*view.scale);
    ctx.save();ctx.clip(outside,"evenodd");
    ctx.fillStyle="#142c33";ctx.fillRect(0,0,1000,520);
    ctx.strokeStyle="#27424a";ctx.lineWidth=1;ctx.beginPath();
    for(let i=-520;i<1000;i+=18){ctx.moveTo(i,520);ctx.lineTo(i+520,0);}
    ctx.stroke();ctx.restore();
  }
  ctx.save();
  ctx.translate(view.x,view.y);
  ctx.scale(view.scale,view.scale);
  ctx.save();
  ctx.beginPath();ctx.rect(...frameBounds);ctx.clip();
  ctx.save();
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
  state.owner.forEach((_,i)=>{
    const [x,y]=sites[i];
    const terrain=map.nodes[i].terrain;
    terrainArt(ctx,x,y,terrain,i);
    if(terrain==="평야"&&i%4===1){
      const season=localMonth(monthIndex(),map.nodes[i].y);
      ctx.fillStyle=season===11||season<2?"#d3e3df":season<5?"#a5c65c":season<8?"#558647":"#ffcd55";
      for(let j=0;j<3;j++)ctx.fillRect(x-6+j*4,y-4,3,8);
    }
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
  if(!activeScene&&view===overview)shipping(ctx,ports,reducedMotion.matches?0:month);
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
  if(!activeScene&&view===overview){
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
  }
  const labels=[];
  ctx.font="bold 16px system-ui";
  ctx.textAlign="center";
  counts.forEach(([id])=>{
    const point=seat(id);
    const [x,y]=projectInView(sites[point],view);
    if(x<6||x>994||y<3||y>517)return;
    ctx.globalAlpha=activeScene ? .62 : 1;
    city(ctx,x,y,population[id]);
    if(activeScene&&id===highlight?.nation)return;
    const name=nationName(state,id,journal);
    const w=ctx.measureText(name).width+10;
    const label=[Math.max(w/2,Math.min(1000-w/2,x)),Math.max(16,Math.min(510,y-15)),w];
    if(labels.some(([a,b,c])=>Math.abs(a-label[0])<(w+c)/2&&Math.abs(b-label[1])<18))return;
    labels.push(label);
    ctx.lineWidth=3.4;ctx.strokeStyle="#262e28";
    ctx.strokeText(name,label[0],label[1]);
    ctx.fillStyle="#fff0d1";
    ctx.fillText(name,label[0],label[1]);
  });
  ctx.globalAlpha=1;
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
    marker.style.setProperty("--marker-x",100*x/1000+"%");
    marker.style.setProperty("--marker-y",100*y/520+"%");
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
  $("current-title").textContent=baseline?"개입한 역사":scene?.expanded?"바뀐 영토 · 확대 지도":"관찰 지도";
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
  const latest=state.events[0];
  $("dispatch").textContent=latest.kind==="gift"?eventText(state,latest,changes):latest.year?latest.year+"년 · "+eventText(state,latest,changes):"첫 국가들이 건국됐어요. 재생을 눌러 보세요.";
  $("fork").disabled=rankings.length<2||chosenYear>=MAX_YEAR;
  $("status").textContent=baseline?forkYear+"년 협정에서 갈라진 두 역사입니다.":chosenYear<world.year?"과거를 보는 중입니다.":"";
  if(baseline){
    const delta=total-baseline.residents.reduce((a,b)=>a+b,0);
    const changed=state.owner.filter((id,i)=>baseline.owner[i]!==id).length;
    $("status").textContent=forkYear+"년 "+(gifts[forkKind]||"협정")+" · "+(chosenYear-forkYear)+"년 경과";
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
  loadScenario($("scenario").value);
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
  $("profile").textContent=nationName(state,id,changes)+" · "+trait+"형 · "+traits[trait];
}
$("first").onchange=describeTarget;
$("map").onclick=e=>{
  const rect=e.currentTarget.getBoundingClientRect(),view=sceneView();
  const x=((e.clientX-rect.left)*1000/rect.width-view.x)/view.scale;
  const y=((e.clientY-rect.top)*520/rect.height-view.y)/view.scale;
  const ctx=e.currentTarget.getContext("2d");
  if(!ctx.isPointInPath(land,x,y))return;
  const i=cells.findIndex(cell=>ctx.isPointInPath(cell,x,y));
  if(i<0)return;
  playing=false;
  const id=String(history[chosenYear].owner[i]);
  if($("second").value===id)$("second").value=$("first").value;
  $("first").value=id;
  render();
};
$("fork").onclick=()=>intervene("trade");
document.querySelectorAll("[data-gift]").forEach(button=>button.onclick=()=>intervene(button.dataset.gift));
function intervene(kind){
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
        if(baseline)draw($("reference"),baseline,referenceChanges,null,overview);
      }
    }
  }else if(scene&&!reducedMotion.matches&&time<scene.started+PULSE_MS+35){
    paintCurrent(time);
  }
  lastTime=time;
  requestAnimationFrame(frame);
}
reset();
requestAnimationFrame(frame);
