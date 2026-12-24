"use strict";

const E = ZombieRescue;
const audio = window.KidscadeAudio;
const $ = id => document.getElementById(id);
const canvas = $("map");
const ctx = canvas.getContext("2d");
const background = document.createElement("canvas");
background.width = background.height = 1400;
const bg = background.getContext("2d");
const groundTexture = document.createElement("canvas");
groundTexture.width = groundTexture.height = 1400;
const groundContext = groundTexture.getContext("2d");
const cityCanvas = $("city-layer");
let cityRenderer = null, yaw = 0, pitch = 0;
let buildingBounds=[],risk=null,riskTime=-Infinity,riskState=null,riskPhase="",riskCharges=-1;
const tools = [...document.querySelectorAll("[data-tool]")];
const number = n => n.toLocaleString("ko-KR");

const prompts = {
  shelter: "도로를 눌러 대피소를 놓으세요. 최대 85명을 수용합니다.",
  zone: "도로를 포함하도록 지도를 둘러 그리세요. 구역 안으로 들어온 시민이 대피합니다.",
  wall: "준비 중 도로를 가로질러 선을 그리세요. 시민과 감염자 모두 해당 구간을 돌아갑니다.",
  guard: "교차로나 방어벽 가까이에 방어대를 배치하세요. 주변 감염자를 치료합니다.",
  checkpoint: "대피 구역 입구에 설치하세요. 주변의 시민을 보호하고 감염자를 검사·치료합니다.",
  beacon: "도로를 눌러 주변 감염을 차단하는 보호 장치를 설치하세요.",
  truck: "작전 중 구조 지점을 누르세요. 차량이 빈 대피소에서 출발해 도로를 따라 왕복합니다.",
  helicopter: "작전 중 구조 지점을 누르세요. 헬기가 방어벽과 하천을 가로질러 시민을 이송합니다.",
  pulse: "작전 중 도로를 눌러 가까운 감염자 최대 7명을 치료합니다.",
  remove: "준비 중에 시설이나 그린 구역을 누르면 예산을 돌려받습니다.",
  pan: "한 손가락으로 이동하고 두 손가락으로 확대·축소하세요. +, − 버튼도 사용할 수 있습니다."
};
const colors = {
  water: "#205c76", river: "#2f7790", stream: "#2a6378", green: "#2b5142", rail: "#8b7b81"
};
const colorsByTool = {
  shelter: "#91f5d8", zone: "#65dcff", wall: "#e8b278", guard: "#6bb9ef",
  checkpoint: "#c8b6f6", beacon: "#ebd388", truck: "#f8d691", helicopter: "#b7e9fb"
};
const unitIcons = Object.fromEntries(Object.keys(colorsByTool).map(kind => [
  kind, new Path2D(document.querySelector("#icon-" + kind + " path").getAttribute("d"))
]));
const drawTools = new Set(["zone", "wall"]);
const runTools = new Set(["truck", "helicopter", "pulse"]);
const preset = new Map([...$("city").options].map(option => [option.value, option.textContent]));
const localAliases = new Map([
  ["증평","jeungpyeong"], ["증평읍","jeungpyeong"], ["증평읍내","jeungpyeong"],
  ["증평읍읍내","jeungpyeong"], ["보강천","jeungpyeong"], ["증평역","jeungpyeong"],
  ["청주","36.635,127.491"], ["서울","37.5665,126.978"]
]);

function practiceMap() {
  const next = E.practice();
  next.scenario = {
    title: "연습 구조 작전",
    population: [80, 480, 900],
    infected: [16, 28, 65],
    target: [0, 0, 0],
    budget: 800,
    duration: 100
  };
  return next;
}

let map = practiceMap();
let state;
let title = "연습 맵";
let selected = "shelter";
let paused = false;
let loading = null;
let builtIn = null;
let places = null;
let zoom = 1, panX = 0, panY = 0;
let drag = null;
const touchPoints = new Map();
let pinch = null;
let pinchConsumed = false;
let statusTimer;
let hoverNode = -1;
let infectionClusters = [];
let nextThreatScan = 0;
let nextGrowl = 0;
let reports,dispatchChat,reportFocus=null;
const reportLog = $("reports");
const unitNames = {shelter:"대피소",zone:"대피 구역",wall:"방어벽",guard:"방어대",checkpoint:"검역소",beacon:"보호 장치"};

function postReport(official, text, options={}) {
  const item = document.createElement("li");
  if (official) item.className = "official";
  if(options.urgent)item.classList.add("urgent-report");
  const name = document.createElement("strong");
  name.textContent = official ? "정부 상황실" : (options.speaker||"시민");
  const time = document.createElement("time");
  const seconds = Math.floor(state.time + 1e-6);
  time.textContent = Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  const message = document.createElement("div");
  message.textContent = text;
  if(options.replyTo){const target=reports.requestNames.get(options.replyTo);if(target){const reply=document.createElement("small");reply.className="report-reply";reply.textContent=target+" 님에게 답장";message.prepend(reply);}}
  if(options.requestId)reports.requestNames.set(options.requestId,options.speaker);
  item.append(name, time, message);
  if(options.point){const button=document.createElement("button");button.type="button";button.className="report-locate";button.textContent="제보 위치 보기";button.onclick=()=>focusReport(options.point);item.append(button);}
  const atBottom = reportLog.scrollHeight - reportLog.scrollTop - reportLog.clientHeight < 24;
  reportLog.append(item);
  if (reportLog.childElementCount > 60) reportLog.firstElementChild.remove();
  if (atBottom) reportLog.scrollTop = reportLog.scrollHeight;
  $("report-count").textContent = ++reports.messages + "건";
}

function focusReport(point){
  if(loading||drag||touchPoints.size||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return;
  zoom=Math.min(5,Math.max(zoom,1.8));
  const base=CityCamera.view(canvas.width,canvas.height,zoom,0,0,yaw,pitch);
  const pan=CityCamera.anchorPan(base,point,{x:canvas.width/2,y:canvas.height/2});
  panX=pan.x;panY=pan.y;clampCamera();reportFocus={point:{x:point.x,y:point.y},until:performance.now()+4500};
}
function refreshUrgent(){
  const urgent=dispatchChat.active();const box=$("urgent-reports");
  const signature=urgent.map(m=>m.id).join(",");if(signature===reports.urgentSignature)return;
  reports.urgentSignature=signature;box.replaceChildren();box.hidden=!urgent.length;
  for(const m of urgent){const button=document.createElement("button");button.type="button";button.className="urgent-location";button.textContent="구조 요청 · "+m.speaker;button.onclick=()=>{const live=dispatchChat.active().find(x=>x.id===m.id);if(live)focusReport(live.point);};box.append(button);}
}
function areaName(point) {
  const labels = [...(map.labels || [])];
  for (const feature of map.terrain) {
    if (!feature.name || !["green","water","river"].includes(feature.kind)) continue;
    const place = feature.path[Math.floor(feature.path.length / 2)];
    if (place) labels.push({...place,name:feature.name});
  }
  let result = "", distance = 145;
  for (const label of labels) {
    const d = Math.hypot(point.x - label.x, point.y - label.y);
    if (d < distance) { result = label.name; distance = d; }
  }
  return result ? result + " 인근" : (point.y < 470 ? "북쪽" : point.y > 530 ? "남쪽" : "중앙")
    + (point.x < 390 ? " 서편" : point.x > 610 ? " 동편" : "") + " 구역";
}

function unitArea(unit) {
  return areaName(map.nodes[unit.n] || unit.path[0]);
}

function startReports() {
  reports = {messages:0,lastRescued:0,transportStops:0,goal:false,active:new Set(),events:0,requestNames:new Map(),urgentSignature:null};
  dispatchChat=DispatchChat.create(state,E.pos,areaName,state.seed);reportFocus=null;refreshUrgent();
  reportLog.replaceChildren();
  postReport(true, state.target
    ? "대피 목표는 " + number(state.target) + "명입니다. 준비 단계에서 대피 시설을 지정하세요."
    : "감염자를 모두 치료하면 승리합니다. 작전 시작 전에 시민을 보호할 시설을 준비하세요.");
  if(map.scenario?.randomOps)postReport(true,"작전 번호 "+state.seed+" · "+(state.events.length?"추가 상황 발생 가능. 상황 채팅을 확인하세요.":"초기 감염을 중심으로 구조 작전을 진행하세요."));
  if(state.origins.length>1)postReport(true,"초기 감염 지점 "+state.origins.length+"곳이 지도에 표시됩니다. 구조 거점과 방어 시설을 분산 배치하세요.");
}

function updateReports() {
  const t = state.time;
  for(;reports.events<state.eventLog.length;reports.events++){
    const event=state.eventLog[reports.events],area=areaName(map.nodes[event.n]);
    if(event.kind==="warning"){
      const text={outbreak:area+" 주변 추가 감염 의심. 보호 시설을 점검하세요.",support:"긴급 지원 예산이 곧 도착합니다.",shelter:"대피 시설 증원 지원을 준비 중입니다.",request:"시민 밀집 지역 구조 요청을 확인 중입니다."}[event.type];
      postReport(true,text,event.type==="outbreak"?{point:map.nodes[event.n],urgent:true}:{});continue;
    }
    const text={outbreak:event.value?area+"에서 추가 감염 "+number(event.value)+"명 발생.":area+"에서 추가 감염을 확인하지 못했습니다.",support:"긴급 예산 "+number(event.value)+" 지급.",shelter:area+" 대피 시설 수용량 "+number(event.value)+"명 확대.",request:event.value?area+" 시민 "+number(event.value)+"명 밀집. 구조 지원을 검토하세요.":"현재 추가 구조 요청이 없습니다."}[event.type];
    postReport(true,text,["outbreak","request","shelter"].includes(event.type)&&event.value?{point:map.nodes[event.n],urgent:event.type==="outbreak"||event.type==="request"}:{});notify(text);
  }
  for(const m of dispatchChat.step())postReport(false,m.text,m);
  refreshUrgent();
  for (const unit of state.units) {
    if (unit.progress < 1 || reports.active.has(unit)) continue;
    reports.active.add(unit);
    const area = unitArea(unit);
    if (unit.capacity) {
      postReport(true, area + "에 " + unitNames[unit.type] + "를 열었습니다. 시민들은 이쪽으로 대피하십시오.",{point:map.nodes[unit.n]});
    } else if (unit.type === "wall") {
      postReport(true, area + " 방어벽이 완성됐습니다. 차단된 도로는 우회하십시오.");
    } else {
      postReport(true, area + "의 " + unitNames[unit.type] + "가 최대 범위에서 작동 중입니다.");
    }
  }
  if (state.transportStops > reports.transportStops) {
    reports.transportStops = state.transportStops;
    postReport(true, areaName(state.lastTransportStop) + " 구조차가 차단 도로 때문에 멈췄습니다. 헬기 출동을 검토하십시오.",{point:state.lastTransportStop,urgent:true});
  }
  if (state.rescued - reports.lastRescued >= Math.max(5, Math.floor(state.total / 35))) {
    postReport(true, "현재까지 " + number(state.rescued) + "명이 대피를 완료했습니다.");
    reports.lastRescued = state.rescued;
  }
  if (!reports.goal && state.target && state.rescued >= state.target) {
    reports.goal = true;
    postReport(true, "대피 목표를 달성했습니다. 작전 종료까지 남은 시민을 구조하십시오.");
  }
}

function scanThreat(now) {
  if (now < nextThreatScan) return;
  nextThreatScan = now + 300;
  const groups = new Map();
  for (const agent of state.agents) {
    if (agent.kind !== "z") continue;
    const {x,y} = E.pos(state, agent);
    if (x < 0 || x > 1000 || y < 0 || y > 1000) continue;
    const key = Math.floor(x / 46) * 32 + Math.floor(y / 46);
    const group = groups.get(key) || {x:0,y:0,count:0};
    group.x += x;
    group.y += y;
    group.count++;
    groups.set(key, group);
  }
  infectionClusters = [...groups.values()].filter(group => group.count >= 4)
    .sort((a,b) => b.count - a.count).slice(0,8)
    .map(group => ({x:group.x / group.count,y:group.y / group.count,count:group.count}));
  if (now < nextGrowl) return;
  const viewBox = view();
  const visible = infectionClusters.find(({x,y}) => {
    const {x:px,y:py} = CityCamera.project(viewBox,{x,y});
    return px >= 0 && px <= canvas.width && py >= 0 && py <= canvas.height;
  });
  if (visible) {
    nextGrowl = now + 8500 + Math.random() * 5500;
    audio?.play("zombie.growl", {volume:Math.min(.44, .24 + visible.count / 300)}).catch(() => {});
  }
}

function drawThreat() {
  const wave = .5 + .5 * Math.sin(state.time * 3);
  for (const group of infectionClusters) {
    const radius = Math.min(55, 19 + Math.sqrt(group.count) * 2.4);
    const gradient = ctx.createRadialGradient(group.x, group.y, 1, group.x, group.y, radius);
    gradient.addColorStop(0, "rgba(171,27,60,.36)");
    gradient.addColorStop(1, "rgba(171,27,60,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(group.x - radius, group.y - radius, radius * 2, radius * 2);
    ctx.beginPath();
    circle(ctx, group, radius * (.70 + wave * .16));
    ctx.strokeStyle = "rgba(255,104,132," + (.18 + wave * .17) + ")";
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }
}

function drawPlacementPreview() {
  if (hoverNode < 0 || drag || loading || state.phase === "end"
    || selected === "pan" || drawTools.has(selected)) return;
  const point = map.nodes[hoverNode];
  const color = colorsByTool[selected] || "#e7edf0";
  const radii = {...E.coverageRadii,pulse:85,truck:34,helicopter:55};
  ctx.save();
  ctx.setLineDash([5,4]);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  circle(ctx, point, radii[selected] || 12);
  ctx.stroke();
  ctx.restore();
}

function notify(message, persistent = false) {
  clearTimeout(statusTimer);
  $("status").textContent = message;
  if (!persistent) statusTimer = setTimeout(() => { $("status").textContent = ""; }, 3200);
}

function showSettings(open) {
  $("settings").hidden = !open;
  $("settings-toggle").setAttribute("aria-expanded", String(open));
  if (open) $("settings-close").focus();
  else if ($("settings").contains(document.activeElement)) $("settings-toggle").focus();
}

function scenarioFor(cityMap, name, local) {
  const density = Math.max(600, Math.min(2200, Math.round((cityMap.usable.length * .72 + cityMap.buildings.length * .5) / 100) * 100));
  const population = local ? [900, 1500, 2400] : [Math.round(density * .65), density, Math.min(3000, Math.round(density * 1.45))];
  return {
    crowdAI:true,randomOps:true,
    title: local ? "보강천 양안 대피 작전" : name + " 도심 대피 작전",
    hint: local ? "교량 주변을 지키고 양쪽 도로에 대피 거점을 마련하세요." : "도로 연결망과 주요 교차로를 활용해 대피 거점을 확보하세요.",
    population,
    infected: population.map((n, i) => Math.round(n * [.035, .05, .065][i])),
    target: population.map((n, i) => Math.round(n * [.13, .16, .19][i] / 10) * 10),
    budget: local ? 1650 : density > 1400 ? 1500 : 1300,
    duration: local ? 150 : 125
  };
}

const sounds = {
  place: ["ui.click", .26, 100],
  start: ["ui.confirm", .38, 0],
  dispatch: ["ui.open", .38, 160],
  rescue: ["ui.tick", .23, 1300],
  blocked: ["ui.error", .21, 480],
  success: ["success.victory_fanfare", .38, 0],
  failure: ["failure.fail_sting", .28, 0]
};

function playSound(event) {
  const [key, volume, cooldownMs] = sounds[event];
  audio?.play(key, {volume, cooldownMs}).catch(() => {});
}

function syncSound() {
  const button = $("sound");
  const muted = audio?.getSettings().muted ?? true;
  button.disabled = !audio;
  button.setAttribute("aria-pressed", String(!muted));
  button.title = muted ? "효과음 켜기" : "효과음 끄기";
  button.querySelector("use").setAttribute("href", muted ? "#icon-muted" : "#icon-sound");
}

function startMission() {
  if (loading || state.phase !== "plan") return;
  state.phase = "run";
  paused = false;
  nextGrowl = performance.now() + 1400;
  nextThreatScan = 0;
  playSound("start");
  update();
}

function reset(newSeed=false) {
  audio?.stop("zombie.growl");
  infectionClusters = [];
  hoverNode = -1;
  const input=$("mission-seed");
  if(newSeed||input.value===""||!Number.isInteger(Number(input.value))||Number(input.value)<0||Number(input.value)>4294967295)input.value=String(Math.floor(Math.random()*4294967296));
  const seed=Number(input.value);
  state = E.make(map, Number($("difficulty").value), E.seededRandom(seed), $("crowd-size").value);
  state.seed=seed;
  paused = false;
  drag = null;
  $("result").hidden = true;
  startReports();
  setTool(selected);
  update();
}

function update() {
  const count = E.count(state);
  for (const key of ["c", "z", "safe"]) $(key).textContent = number(count[key]);
  $("budget").textContent = number(state.budget);
  $("time").textContent = Math.max(0, Math.ceil(state.duration - state.time)) + "초";
  $("phase").textContent = loading ? "지도 불러오는 중" : state.phase === "plan" ? "준비 단계" : state.phase === "end" ? "작전 종료" : paused ? "일시 정지" : "구조 작전 중";
  const pauseLabel = paused ? "계속하기" : "일시 정지";
  $("pause").setAttribute("aria-label", pauseLabel);
  $("pause").title = pauseLabel;
  $("pause").querySelector("use").setAttribute("href", paused ? "#icon-start" : "#icon-pause");
  $("start").hidden = state.phase !== "plan";
  $("pause").hidden = state.phase !== "run";
  $("replay").hidden = state.phase !== "end";
  $("pause").disabled = Boolean(loading) || state.phase !== "run";
  $("start").disabled = Boolean(loading) || state.phase !== "plan";
  $("load").disabled = $("load-coordinates").disabled = Boolean(loading);
  $("difficulty").disabled = Boolean(loading) || state.phase === "run";
  $("mission-seed").disabled=Boolean(loading)||state.phase==="run";
  $("new-mission").disabled=Boolean(loading)||state.phase==="run";
  $("seed-note").textContent="작전 번호 "+state.seed+" · 같은 지도·난이도·군중 규모에서 재현 가능";
  $("crowd-size").disabled = Boolean(loading) || state.phase === "run" || !map.scenario?.crowdAI;
  const crowdNote=map.scenario?.crowdAI?"현재 모의 인구 "+number(state.total)+"명 · 대규모 모드는 기기 성능에 따라 느려질 수 있습니다.":"연습 맵은 기존 인구 규모를 사용합니다.";
  if($("crowd-note").textContent!==crowdNote)$("crowd-note").textContent=crowdNote;
  $("charges").textContent = state.charges + "회";
  $("target").textContent = "대피";
  if (state.target) {
    const remaining = Math.max(0, state.target - count.safe);
    const capacity=state.units.reduce((sum,u)=>sum+u.capacity,0);
    if(state.phase==="plan") {
      $("objective").textContent="대피 목표 "+number(state.target)+"명 · 수용 "+number(capacity)+"명"+(capacity<state.target?" (시설 추가 필요)":" (충분)");
    } else $("objective").textContent = remaining
      ? "승리 목표 " + number(state.target) + "명 대피 · " + number(remaining) + "명 남음"
      : "대피 목표 달성 · " + number(count.safe) + "명 대피";
  } else {
    $("objective").textContent = count.z ? "승리 목표 · 감염자 " + number(count.z) + "명 진압" : "감염 진압 완료";
  }
  $("mission-title").textContent = map.scenario?.title || "연습 구조 작전";
  $("mission-detail").textContent = state.target
    ? state.duration + "초 안에 " + number(state.target) + "명을 대피시키면 승리합니다. 시설 전개 " + state.deploySeconds + "초. " + map.scenario.hint
    : state.duration + "초 안에 감염자를 모두 치료하면 승리합니다. 대피소로 시민을 보호하세요.";
  for (const button of tools) {
    const tool = button.dataset.tool;
    button.disabled = tool !== "pan" && (state.phase === "end" || Boolean(loading)
      || (runTools.has(tool) && state.phase !== "run") || (["remove", "wall"].includes(tool) && state.phase !== "plan"));
  }
  if (tools.find(button => button.dataset.tool === selected)?.disabled && !loading) {
    setTool(state.phase === "end" ? "pan" : "shelter");
  }
  if (state.phase === "end") {
    $("result").hidden = false;
    const result = E.won(state, count) ? "작전 성공" : "작전 실패";
    $("result").textContent = result + " · 대피 " + number(count.safe) + "명 / 생존 " + number(count.c + count.safe) + "명 / 감염 " + number(count.z) + "명";
  }
}

function trace(context, points, close = false, x = 0, y = 0) {
  if (!points.length) return;
  context.beginPath();
  context.moveTo(points[0].x + x, points[0].y + y);
  for (let i = 1; i < points.length; i++) context.lineTo(points[i].x + x, points[i].y + y);
  if (close) context.closePath();
}

function backdrop() {
  buildingBounds=CityEffects.build(map);risk=null;riskTime=-Infinity;riskState=null;
  bg.setTransform(1.4, 0, 0, 1.4, 0, 0);
  bg.fillStyle = "#272f30";
  bg.fillRect(0, 0, 1000, 1000);
  bg.lineCap = bg.lineJoin = "round";
  for (const kind of ["green", "water", "river", "stream", "rail"]) {
    for (const feature of map.terrain.filter(item => item.kind === kind)) {
      trace(bg, feature.path, feature.closed);
      if (feature.closed) {
        bg.fillStyle = colors[kind];
        bg.fill();
      } else {
        bg.lineWidth = kind === "river" ? 14 : kind === "stream" ? 4 : 2;
        bg.strokeStyle = colors[kind];
        bg.stroke();
      }
    }
  }

  bg.beginPath();
  for (const [a, b] of map.edges) {
    const p = map.nodes[a], q = map.nodes[b];
    bg.moveTo(p.x, p.y);
    bg.lineTo(q.x, q.y);
  }
  bg.strokeStyle = "#182126";
  bg.lineWidth = 6;
  bg.stroke();
  bg.strokeStyle = "#596568";
  bg.lineWidth = 2.1;
  bg.stroke();

  for (const bridge of map.bridges) {
    trace(bg, bridge.path);
    bg.strokeStyle = "#112f3c";
    bg.lineWidth = 10;
    bg.stroke();
    bg.strokeStyle = "#e1b87e";
    bg.lineWidth = 4;
    bg.stroke();
  }

  for (let i = 0; i < map.buildings.length; i++) {
    const polygon = map.buildings[i], h = map.heights[i] || 5;
    trace(bg, polygon, true, h * .9, h * .65);
    bg.fillStyle = "#102126a0";
    bg.fill();
  }
  // Snapshot the ground and building shadows before the old flat roof render.
  groundContext.setTransform(1,0,0,1,0,0);
  groundContext.clearRect(0,0,1400,1400);
  groundContext.drawImage(background,0,0);
  for (let i = 0; i < map.buildings.length; i++) {
    const polygon = map.buildings[i], h = map.heights[i] || 5;
    const dx = -Math.min(h,20) * .48, dy = -Math.min(h,20) * .7;
    for (let j = 0; j < polygon.length; j++) {
      const a = polygon[j], b = polygon[(j + 1) % polygon.length];
      trace(bg, [a, b, {x:b.x + dx,y:b.y + dy}, {x:a.x + dx,y:a.y + dy}], true);
      bg.fillStyle = j % 2 ? "#465e60" : "#566c70";
      bg.fill();
    }
    trace(bg, polygon, true, dx, dy);
    bg.fillStyle = i % 7 === 0 ? "#aeab93" : "#899b95";
    bg.fill();
    bg.strokeStyle = "#bad0bb55";
    bg.lineWidth = .7;
    bg.stroke();
  }

  const named = new Set();
  const labels = [...(map.labels || [])];
  for (const item of [...map.bridges, ...map.terrain]) {
    const p = item.path[Math.floor(item.path.length / 2)];
    if (item.name && p) labels.push({...p, name:item.name});
  }
  bg.font = "bold 15px system-ui";
  bg.textAlign = "center";
  bg.textBaseline = "bottom";
  const labelBoxes = [];
  for (const label of labels) {
    if (label.x < 65 || label.x > 935 || label.y < 45 || label.y > 950 || named.has(label.name)) continue;
    const half = bg.measureText(label.name).width / 2 + 5;
    const box = {left:label.x - half,right:label.x + half,top:label.y - 17,bottom:label.y + 3};
    if (labelBoxes.some(other => box.left < other.right && box.right > other.left
      && box.top < other.bottom && box.bottom > other.top)) continue;
    labelBoxes.push(box);
    named.add(label.name);
    bg.lineWidth = 3;
    bg.strokeStyle = "#132d35";
    bg.strokeText(label.name, label.x, label.y);
    bg.fillStyle = "#ecf0df";
    bg.fillText(label.name, label.x, label.y);
    groundContext.setTransform(1.4,0,0,1.4,0,0);
    groundContext.font = bg.font; groundContext.textAlign = bg.textAlign; groundContext.textBaseline = bg.textBaseline;
    groundContext.lineWidth = bg.lineWidth; groundContext.strokeStyle = bg.strokeStyle; groundContext.fillStyle = bg.fillStyle;
    groundContext.strokeText(label.name,label.x,label.y); groundContext.fillText(label.name,label.x,label.y);
  }
  if(cityRenderer) { try { cityRenderer.load(map,groundTexture); } catch(error) { fallbackCity(); } }
}

function setMap(next, name) {
  map = next;
  title = name;
  $("map-title").textContent = title;
  zoom = 1;
  panX = panY = 0;
  backdrop();
  reset();
  showSettings(false);
}

function view() {
  return CityCamera.view(canvas.width,canvas.height,zoom,panX,panY,yaw,pitch);
}

function minZoom() {
  return Math.min(canvas.width, canvas.height) / Math.max(canvas.width, canvas.height);
}

function clampCamera() {
  const {x,y} = CityCamera.limits(view());
  panX = Math.max(-x, Math.min(x, panX));
  panY = Math.max(-y, Math.min(y, panY));
}

function circle(context, p, radius) {
  context.arc(p.x, p.y, radius, 0, Math.PI * 2);
}

function unitMarker(kind, p, text = "") {
  ctx.beginPath();
  circle(ctx, p, 10);
  ctx.fillStyle = "#12272d";
  ctx.fill();
  ctx.save();
  ctx.translate(p.x - 7, p.y - 7);
  ctx.scale(7 / 12, 7 / 12);
  ctx.strokeStyle = colorsByTool[kind];
  ctx.lineWidth = 2.3;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.stroke(unitIcons[kind]);
  ctx.restore();
  ctx.textAlign = "center";
  ctx.fillStyle = "#e9fbf8";
  if (text) {
    ctx.font = "11px system-ui";
    ctx.fillText(text, p.x, p.y - 13);
  }
}

function updateRisk(){
  if(state!==riskState){riskState=state;risk=null;riskTime=-Infinity;riskPhase="";riskCharges=-1;}
  if(state.phase==="plan")return;
  if(state.time-riskTime<.8&&risk&&state.phase===riskPhase&&state.charges===riskCharges)return;
  const infected=[];for(const a of state.agents)if(a.kind==="z")infected.push(E.pos(state,a));
  risk=CityEffects.assess(buildingBounds,infected);riskTime=state.time;riskPhase=state.phase;riskCharges=state.charges;
}
function draw() {
  updateRisk();
  let v = view();
  if(cityRenderer){
    try { cityRenderer.render(v,CityCamera.unproject(v,{x:canvas.width/2,y:canvas.height/2}),state,risk); }
    catch(error){ fallbackCity(); v=view(); }
  }
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0,0,canvas.width,canvas.height);
  if(!cityRenderer){ctx.fillStyle = "#0e1d22";ctx.fillRect(0,0,canvas.width,canvas.height);}
  ctx.setTransform(v.a,v.b,v.c,v.d,v.x,v.y);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, 1000, 1000);
  ctx.clip();
  if(!cityRenderer){
    ctx.drawImage(background,0,0,1000,1000);
    if(risk)for(let i=0;i<risk.levels.length;i++){const level=risk.levels[i];if(!level)continue;const h=Math.min(map.heights[i]||5,20);
      trace(ctx,map.buildings[i],true,-h*.48,-h*.7);ctx.fillStyle=["","#cc9a71b0","#d66d62c0","#e64b50dd"][level];ctx.fill();
    }
  }
  if (state.phase === "run") {
    drawThreat();
    for(const event of state.events){if(!event.warned||event.done||event.type!=="outbreak")continue;const p=map.nodes[event.n];ctx.save();ctx.setLineDash([5,4]);ctx.strokeStyle="#ffb86b";ctx.lineWidth=2;ctx.beginPath();circle(ctx,p,30);ctx.stroke();ctx.setLineDash([]);ctx.fillStyle="#ffe3b6";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText("추가 감염 의심",p.x,p.y-36);ctx.restore();}
  }
  if (state.phase === "plan") for(const [index,id] of state.origins.entries()) {
    const origin=map.nodes[id];
    ctx.beginPath();
    circle(ctx, origin, 28);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#ffa5b5";
    ctx.stroke();
    ctx.fillStyle = "#ffe0e4";
    ctx.font = "bold 13px system-ui";
    ctx.textAlign = "center";
    ctx.fillText(state.origins.length>1?"감염 지점 "+(index+1):"최초 감염", origin.x, origin.y - 34);
  }
  for (const unit of state.units) {
    const p = map.nodes[unit.n];
    const color = colorsByTool[unit.type];
    const radius = E.coverageRadii[unit.type];
    if (unit.progress < 1) {
      ctx.setLineDash([5,5]);
      ctx.strokeStyle = color + "9b";
      ctx.lineWidth = 1.4;
      if (unit.path) trace(ctx, unit.path, unit.type === "zone");
      else { ctx.beginPath(); circle(ctx, p, radius); }
      ctx.stroke();
      ctx.setLineDash([]);
    }
    if (unit.progress > 0) {
      if (unit.path) trace(ctx, E.coveragePath(state, unit), unit.type === "zone");
      else { ctx.beginPath(); circle(ctx, p, radius * unit.progress); }
      ctx.strokeStyle = color;
      ctx.lineWidth = unit.type === "wall" ? 6 : 1.8;
      if (unit.type !== "wall") {
        ctx.fillStyle = color + (unit.type === "zone" ? "42" : "28");
        ctx.fill();
        if(unit.type === "zone" || unit.type === "shelter"){
          ctx.save();ctx.strokeStyle=color+"45";ctx.lineWidth=8;ctx.stroke();
          ctx.strokeStyle=color+"a0";ctx.lineWidth=4;ctx.stroke();ctx.restore();
        }
      }
      ctx.stroke();
    }
    if (unit.type === "wall") continue;
    unitMarker(unit.type, p, unit.progress < 1 ? Math.floor(unit.progress * 100) + "%" : unit.capacity ? unit.used + "/" + unit.capacity : "");
  }
  drawPlacementPreview();
  if (drag?.path?.length > 1) {
    trace(ctx, drag.path, selected === "zone" && drag.path.length > 2);
    ctx.lineWidth = 3;
    ctx.strokeStyle = colorsByTool[selected];
    ctx.stroke();
  }

  // 2D fallback keeps the same crowd; WebGL uses depth-tested GPU points.
  if(!cityRenderer) for (const [kind, color] of [["c", "#fff9e9"], ["z", "#9cff80"]]) {
    const points=[];
    for (const agent of state.agents) {
      if(agent.kind!==kind)continue;
      const p=E.pos(state,agent),x=p.x+agent.offset,y=p.y-agent.offset;
      const sx=v.a*x+v.c*y+v.x,sy=v.b*x+v.d*y+v.y;
      if(sx>=-10&&sy>=-10&&sx<=canvas.width+10&&sy<=canvas.height+10)points.push({x,y});
    }
    for(const glow of [true,false]){
      if(glow&&kind!=="z")continue;
      const r=glow?3.4:kind==="z"?1.75:1.35;
      ctx.fillStyle=glow?"#5dff7750":color;ctx.beginPath();
      const overview=state.total>=5000&&zoom<2;
      for(const p of points){if(overview)ctx.rect(p.x-r,p.y-r,r*2,r*2);else{ctx.moveTo(p.x+r,p.y);circle(ctx,p,r)}}ctx.fill();
    }
  }
  for (const vehicle of state.vehicles) {
    if(!cityRenderer)unitMarker(vehicle.type,E.vehiclePosition(state,vehicle),vehicle.cargo.length?String(vehicle.cargo.length):"");
    else if(vehicle.cargo.length){const pose=CityEffects.vehiclePose(state,vehicle),screen=CityCamera.project(v,pose);ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle="#fff";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText(String(vehicle.cargo.length),screen.x,screen.y-v.k*Math.sin(v.pitch)*pose.elevation-10);ctx.restore();}
  }
  if(reportFocus&&performance.now()<reportFocus.until){const p=reportFocus.point;ctx.save();ctx.strokeStyle="#ffe1a1";ctx.lineWidth=3;ctx.beginPath();circle(ctx,p,18+4*Math.sin(performance.now()/170));ctx.stroke();ctx.fillStyle="#ffe1a1";ctx.font="bold 12px system-ui";ctx.textAlign="center";ctx.fillText("제보 위치",p.x,p.y-24);ctx.restore();}
  ctx.restore();
}

function mapStatus(next) {
  return "도로 " + number(next.edges.length) + "구간 · 건물 " + number(next.buildings.length) + "개 · 교량 " + number(next.bridges.length) + "구간";
}

async function switchMap(load, name) {
  loading?.abort();
  const controller = new AbortController();
  loading = controller;
  update();
  notify(name + " 지도를 불러오는 중입니다.", true);
  const timer = setTimeout(() => controller.abort(), 36000);
  try {
    const next = await load(controller.signal);
    if (loading !== controller) return;
    setMap(next, name);
    notify(mapStatus(next));
  } catch {
    if (loading !== controller) return;
    notify(name + " 지도를 불러오지 못했습니다.", true);
  } finally {
    clearTimeout(timer);
    if (loading === controller) {
      loading = null;
      update();
    }
  }
}

async function localMap(signal) {
  if (!builtIn) {
    const response = await fetch("maps/jeungpyeong.json", {signal});
    if (!response.ok) throw Error("증평 지도");
    builtIn = await response.json();
  }
  const next = E.graph(builtIn.elements, ...builtIn.center, builtIn.span);
  next.labels = builtIn.landmarks.map(point => ({...next.project(point), name:point.name}));
  next.scenario = scenarioFor(next, "증평읍 읍내", true);
  const north = next.usable.filter(n => next.nodes[n].y < 520 && next.nodes[n].x > 330 && next.nodes[n].x < 730);
  next.spawnNodes = north;
  return next;
}

async function liveMap(lat, lon, name, signal) {
  const d = .006, dl = d / Math.cos(lat * Math.PI / 180);
  const box = [lat-d, lon-dl, lat+d, lon+dl].join(",");
  const filters = [
    '["highway"]["highway"!~"^(construction|proposed|motorway|motorway_link|steps)$"]',
    '["building"]','["natural"="water"]','["waterway"~"^(river|stream|riverbank)$"]',
    '["leisure"="park"]','["landuse"~"^(grass|forest|recreation_ground)$"]','["railway"="rail"]'
  ];
  const query = "[out:json][timeout:20];(" + filters.map(filter => "way" + filter + "(" + box + ");").join("") + ");out geom;";
  const endpoints = [
    "https://overpass-api.de/api/interpreter",
    "https://maps.mail.ru/osm/tools/overpass/api/interpreter"
  ];
  for (const endpoint of endpoints) {
    try {
      const request = AbortSignal.any([signal, AbortSignal.timeout(16000)]);
      const response = await fetch(endpoint + "?data=" + encodeURIComponent(query), {signal:request});
      if (!response.ok) throw Error("지도 서버 " + response.status);
      const data = await response.json();
      const next = E.graph(data.elements, lat, lon);
      next.scenario = scenarioFor(next, name, false);
      return next;
    } catch (error) {
      if (signal.aborted || endpoint === endpoints.at(-1)) throw error;
    }
  }
}

function loadPoint(lat, lon, name) {
  if (!Number.isFinite(lat) || !Number.isFinite(lon) || Math.abs(lat) > 70 || Math.abs(lon) > 179.9) {
    notify("위도 −70~70, 경도 −179.9~179.9 범위를 입력하세요.", true);
    return;
  }
  if (builtIn) {
    const [south,west,north,east] = builtIn.bounds;
    if (lat >= south && lat <= north && lon >= west && lon <= east) {
      $("city").value = "jeungpyeong";
      return loadPreset("jeungpyeong");
    }
  }
  $("lat").value = lat;
  $("lon").value = lon;
  switchMap(signal => liveMap(lat, lon, name, signal), name);
}

function loadPreset(key) {
  if (key === "jeungpyeong") {
    $("lat").value = 36.7855;
    $("lon").value = 127.582;
    return switchMap(localMap, "증평읍 읍내");
  }
  if (key === "custom") {
    const lat = $("lat").value, lon = $("lon").value;
    loadPoint(lat === "" ? NaN : Number(lat), lon === "" ? NaN : Number(lon), "직접 지정한 지역");
    return;
  }
  return loadPoint(...key.split(",").map(Number), preset.get(key));
}

function normalize(text) {
  return text.toLocaleLowerCase("ko-KR").replace(/[\s,·-]+/g, "");
}

async function searchPlaces(event) {
  event.preventDefault();
  const query = normalize($("query").value);
  if (query.length < 2) return;
  const results = $("search-results");
  results.replaceChildren();
  const found = [];
  for (const [key, label] of preset) {
    if (key !== "custom" && normalize(label).includes(query)) found.push({label,key});
  }
  const alias = localAliases.get(query);
  if (alias && !found.some(result => result.key === alias)) found.unshift({label:preset.get(alias),key:alias});
  $("search-button").disabled = true;
  try {
    if (!places) {
      const response = await fetch("maps/places-ko.json");
      if (!response.ok) throw Error("동네 목록");
      places = await response.json();
    }
    const candidates = places.filter(([name, , , , alternate]) => normalize(name).includes(query) || alternate?.some(n => normalize(n).includes(query)));
    candidates.sort((a,b) => Number(normalize(b[0]) === query) - Number(normalize(a[0]) === query));
    for (const [name, lat, lon, region] of candidates.slice(0, 8)) {
      if (found.some(result => result.label === name)) continue;
      const place = region || (candidates.filter(candidate => candidate[0] === name).length > 1 ? lat.toFixed(3) + ", " + lon.toFixed(3) : "");
      found.push({label:place ? name + " · " + place : name, name, lat, lon});
    }
  } catch {
    notify("동네 목록을 불러오지 못했습니다.");
  } finally {
    $("search-button").disabled = false;
  }
  for (const item of found.slice(0, 8)) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = item.label;
    button.onclick = () => {
      $("city").value = item.key || "custom";
      if (item.key) loadPreset(item.key);
      else loadPoint(item.lat, item.lon, item.name);
    };
    results.append(button);
  }
  if (!found.length) results.textContent = "일치하는 동네가 없습니다. 읍·면·동 이름의 일부 또는 좌표로 찾아보세요.";
}

function screenPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {x:(event.clientX - rect.left) * canvas.width / rect.width, y:(event.clientY - rect.top) * canvas.height / rect.height};
}

function mapPoint(p) {
  return CityCamera.unproject(view(),p);
}

function pinchGeometry() {
  const [a,b] = touchPoints.values();
  return {center:{x:(a.x + b.x) / 2,y:(a.y + b.y) / 2},span:Math.hypot(a.x - b.x,a.y - b.y)};
}

function updatePinch() {
  if (!pinch || touchPoints.size !== 2) return;
  const {center,span} = pinchGeometry();
  zoom = Math.max(minZoom(), Math.min(5, pinch.zoom * span / pinch.span));
  const base=CityCamera.view(canvas.width,canvas.height,zoom,0,0,yaw,pitch);
  const pan=CityCamera.anchorPan(base,pinch.anchor,center);
  panX=pan.x;panY=pan.y;
  clampCamera();
}

function endTouch(event) {
  if (!touchPoints.delete(event.pointerId)) return false;
  const consumed = pinchConsumed;
  if (touchPoints.size < 2) pinch = null;
  if (touchPoints.size === 0) pinchConsumed = false;
  return consumed;
}

function setTool(next) {
  selected = next;
  const button = tools.find(item => item.dataset.tool === selected);
  $("tool-name").textContent = button.getAttribute("aria-label");
  $("tool-cost").textContent = E.costs[selected] ? "예산 " + E.costs[selected]
    + (unitNames[selected] ? " · 전개 " + state.deploySeconds + "초" : "") : "";
  $("tool-help").textContent = prompts[selected];
  canvas.setAttribute("aria-describedby", "tool-help");
  for (const button of tools) button.setAttribute("aria-pressed", String(button.dataset.tool === selected));
}

function pointAction(point) {
  if (point.x < 0 || point.x > 1000 || point.y < 0 || point.y > 1000) return false;
  if (selected === "remove" && E.removeArea(state, point)) return true;
  const n = E.near(map, point.x, point.y);
  if (n < 0) return false;
  if (selected === "remove") return E.remove(state, n);
  if (selected === "pulse") return E.pulse(state, n);
  if (selected === "truck" || selected === "helicopter") return E.dispatch(state, selected, n);
  return E.place(state, selected, n);
}

canvas.addEventListener("pointerdown", event => {
  if (event.button !== 0) return;
  const point = screenPoint(event);
  if (event.pointerType === "touch") {
    if (touchPoints.size >= 2) return;
    touchPoints.set(event.pointerId, point);
    canvas.setPointerCapture(event.pointerId);
    if (touchPoints.size === 2) {
      const {center,span} = pinchGeometry();
      pinch = {zoom,anchor:mapPoint(center),span:Math.max(1, span)};
      pinchConsumed = true;
      drag = null;
      return;
    }
  }
  if (drag || pinchConsumed || (selected !== "pan" && (loading || state.phase === "end"))) return;
  drag = {id:event.pointerId, start:point, last:point, moved:false, path:drawTools.has(selected) ? [mapPoint(point)] : null};
  if (event.pointerType !== "touch") canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener("pointermove", event => {
  if (touchPoints.has(event.pointerId)) {
    touchPoints.set(event.pointerId, screenPoint(event));
    if (pinchConsumed) {
      updatePinch();
      return;
    }
  }
  if (!drag && event.pointerType === "mouse") {
    const p = mapPoint(screenPoint(event));
    hoverNode = p.x >= 0 && p.x <= 1000 && p.y >= 0 && p.y <= 1000 ? E.near(map, p.x, p.y) : -1;
    return;
  }
  if (drag?.id !== event.pointerId) return;
  const p = screenPoint(event);
  if (Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 8) drag.moved = true;
  if (selected === "pan" || (!drag.path && drag.moved)) {
    panX += p.x - drag.last.x;
    panY += p.y - drag.last.y;
    clampCamera();
    drag.last = p;
  } else if (drag.path && drag.path.length < 120) {
    const point = mapPoint(p), last = drag.path.at(-1);
    if (Math.hypot(point.x - last.x, point.y - last.y) >= 5) drag.path.push(point);
  }
});
function clearDrag(event) {
  endTouch(event);
  if (drag?.id === event.pointerId) drag = null;
}
canvas.addEventListener("pointerleave", () => { hoverNode = -1; });
canvas.addEventListener("pointercancel", clearDrag);
canvas.addEventListener("lostpointercapture", clearDrag);
canvas.addEventListener("pointerup", event => {
  if (endTouch(event)) return;
  if (drag?.id !== event.pointerId) return;
  const prev = drag;
  drag = null;
  if (selected === "pan") return;
  const point = mapPoint(screenPoint(event));
  if (!prev.path && prev.moved) return;
  const ok = prev.path ? E.placeArea(state, selected, [...prev.path, point]) : pointAction(point);
  if (ok) playSound(runTools.has(selected) ? "dispatch" : "place");
  else playSound("blocked");
  if (ok) {
    const confirmations = {zone:"대피 구역 지정",wall:"교차 도로 차단",remove:"시설 철거 · 예산 반환",truck:"구조차 출동",helicopter:"헬기 출동",pulse:"치료 지원 투입"};
    notify(confirmations[selected] || $("tool-name").textContent + " 배치");
    const unit = state.units.at(-1);
    if (unitNames[selected] && unit?.type === selected) {
      postReport(true, unitArea(unit) + "에 " + unitNames[selected] + " 배치. " + state.deploySeconds + "초에 걸쳐 전개됩니다.");
    } else if (selected === "truck" || selected === "helicopter") {
      postReport(true, areaName(map.nodes[state.vehicles.at(-1).target]) + "에 " + (selected === "truck" ? "구조차" : "헬기") + "를 보냈습니다.",{point:map.nodes[state.vehicles.at(-1).target]});
    } else if (selected === "remove") postReport(true, "시설 한 곳의 배치를 취소했습니다.");
    else if (selected === "pulse") postReport(true, "치료 지원팀을 투입했습니다.");
  } else if (E.costs[selected] > state.budget) notify("남은 예산이 부족합니다.");
  else if (drawTools.has(selected)) notify(prompts[selected]);
  else if (selected === "truck" || selected === "helicopter") notify("작동 중인 대피 시설과 출동 경로를 확인하세요.");
  else notify("도로 위치와 시설 중복을 확인하세요.");
  update();
});

$("settings-toggle").onclick = () => showSettings($("settings").hidden);
$("settings-close").onclick = () => showSettings(false);
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && !$("settings").hidden) showSettings(false);
});
for (const button of tools) button.onclick = () => setTool(button.dataset.tool);
$("load").onclick = () => loadPreset($("city").value);
$("load-coordinates").onclick = () => { $("city").value = "custom"; loadPreset("custom"); };
$("city").onchange = () => {
  if ($("city").value === "custom") $("search").open = true;
  else if ($("city").value !== "jeungpyeong") [$("lat").value,$("lon").value] = $("city").value.split(",");
};
$("place-search").onsubmit = searchPlaces;
$("practice").onclick = () => {
  loading?.abort();
  loading = null;
  setMap(practiceMap(), "연습 맵");
  notify("가상 연습 지도입니다.");
};
$("difficulty").onchange = () => { if (!loading && state.phase !== "run") reset(); };
$("crowd-size").onchange = () => { if (!loading && state.phase !== "run") reset(); };
$("reset").onclick = () => { if (!loading) { reset(); showSettings(false); } };
$("replay").onclick = () => reset();
$("new-mission").onclick=()=>{if(!loading&&state.phase!=="run"){reset(true);showSettings(false);}};
$("mission-seed").onchange=()=>{if(!loading&&state.phase!=="run")reset();};
$("start").onclick = startMission;
$("sound").onclick = () => {
  if (!audio) return;
  audio.setMuted(!audio.getSettings().muted);
  if (!audio.getSettings().muted) playSound("place");
};
audio?.subscribe(event => { if (event.type === "settings") syncSound(); });
syncSound();
$("pause").onclick = () => {
  paused = !paused;
  if (paused) audio?.stop("zombie.growl");
  update();
};
$("plus").onclick = () => { zoom = Math.min(5, zoom * 1.25); clampCamera(); };
$("minus").onclick = () => {
  zoom = Math.max(minZoom(), zoom / 1.25);
  clampCamera();
};
$("center").onclick = () => { zoom = 1; panX = panY = 0; };
function setCamera(nextYaw,nextPitch){
  if(!cityRenderer||drag||touchPoints.size)return;
  const screen={x:canvas.width/2,y:canvas.height/2}, anchor=mapPoint(screen);
  yaw=nextYaw%(Math.PI*2);pitch=nextPitch;
  const p=CityCamera.anchorPan(CityCamera.view(canvas.width,canvas.height,zoom,0,0,yaw,pitch),anchor,screen);
  panX=p.x;panY=p.y;clampCamera();
  $("tilt").textContent=pitch===0?"2D":pitch<1?"45°":"60°";
  $("tilt").setAttribute("aria-pressed",String(pitch>0));
}
$("turn").onclick=()=>setCamera(yaw+Math.PI/4,pitch);
$("tilt").onclick=()=>setCamera(yaw,pitch===0?.82:pitch<1?1.05:0);
function fallbackCity(){
  const old=cityRenderer;cityRenderer=null;cityCanvas.hidden=true;
  yaw=pitch=0;panX=panY=0;clampCamera();
  $("turn").disabled=$("tilt").disabled=true;
  $("tilt").textContent="2D";$("tilt").setAttribute("aria-pressed","false");
  try{old?.dispose()}catch(error){}
}
async function initCity(){
  try{
    const module=await import("./city-view.js");
    cityRenderer=module.createCityRenderer(cityCanvas,fallbackCity,E.pos,CityEffects.vehiclePose);
    cityRenderer.load(map,groundTexture);
    cityCanvas.hidden=false;$("turn").disabled=$("tilt").disabled=false;
    setCamera(-Math.PI/9,.82);
  }catch(error){fallbackCity()}
}

let last = performance.now(), accumulator = 0, lastStatus = 0;
function frame(now) {
  const dt = Math.min(.15, (now - last) / 1000);
  last = now;
  if (state.phase === "run" && !paused && !loading) {
    const rescuedBefore = state.rescued;
    // Bound catch-up work on slower tablets. Keep simulated time honest instead of skipping ticks.
    accumulator = Math.min(.4,accumulator + dt * Number($("speed").value));
    const workStart=performance.now();let steps=0;
    while (accumulator >= .1 && state.phase === "run" && steps<4) {
      E.tick(state, .1);
      accumulator -= .1;steps++;
      if(performance.now()-workStart>=12)break;
    }
    updateReports();
    if (state.phase === "end") {
      postReport(true, E.won(state) ? "작전 성공. 현장 구조를 마칩니다." : "대피 또는 진압 목표를 채우지 못했습니다. 작전을 종료합니다.");
      audio?.stop("zombie.growl");
      playSound(E.won(state) ? "success" : "failure");if(E.won(state)){try{window.KidscadeGame?.milestone?.('wardrobe_goal',{completed:true});}catch(_){}}
    } else {
      scanThreat(now);
      if (state.rescued > rescuedBefore) playSound("rescue");
    }
    if (state.phase === "end" || now - lastStatus > 180) {
      update();
      lastStatus = now;
    }
  } else accumulator = 0;
  draw();
  requestAnimationFrame(frame);
}

new ResizeObserver(([entry]) => {
  const {width,height} = entry.contentRect;
  if (!width || !height) return;
    const density = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * density);
    canvas.height = Math.round(height * density);
    zoom = Math.max(zoom, minZoom());
    clampCamera();
}).observe(canvas);
backdrop();
reset();
setTool(selected);
requestAnimationFrame(frame);
loadPreset("jeungpyeong");
initCity();
