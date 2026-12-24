const test=require('node:test');const assert=require('node:assert/strict');const E=require('../games/zombie-rescue/engine.js');
test('practice roads and building footprints',()=>{const m=E.practice();assert.equal(m.nodes.length,121);assert.equal(m.edges.length,220);assert.equal(m.buildings.length,600);assert.equal(E.near(m,500,500)>=0,true);assert.equal(E.near(m,-100,-100),-1)});
test('budget, duplicate placement, refund and phase restrictions',()=>{const m=E.practice(),s=E.make(m,1,()=>.42);assert(E.place(s,'shelter',s.origin));assert(!E.place(s,'guard',s.origin));assert.equal(s.budget,620);assert(E.remove(s,s.origin));assert.equal(s.budget,800);assert(E.place(s,'shelter',s.origin));s.phase='run';assert(!E.remove(s,s.origin));assert(E.pulse(s,s.origin));assert.equal(s.charges,1);for(let i=0;i<1100&&s.phase==='run';i++)E.tick(s,.1);const c=E.count(s);assert.equal(c.c+c.z+c.safe,480);assert.equal(s.phase,'end');assert(!E.place(s,'guard',m.usable[1]))});
test('disconnected or missing road network fails explicitly',()=>{assert.throws(()=>E.graph([],0,0),/도로/);});

test('road graph joins shared node IDs and ignores smaller disconnected roads', () => {
  const road = (nodes, y) => ({
    type: 'way', nodes, tags: {highway: 'residential'},
    geometry: nodes.map(id => ({lat: y, lon: id * .0001}))
  });
  const map = E.graph([
    road([0, 1, 2, 3], 0), road([3, 4, 5, 6, 7], 0),
    road([4, 3], 0), road([20, 21], .001)
  ], 0, 0);
  assert.equal(map.edges.length, 7);
  assert.equal(map.usable.length, 8);
  assert.deepEqual(map.nodes[3].links, [2, 4]);
});

test('contact spreads infection unless a beacon protects the citizen', () => {
  const map = E.practice();
  for (const protectedByBeacon of [false, true]) {
    const state = E.make(map, 1, () => 0);
    state.agents = state.agents.slice(state.initial - 1, state.initial + 1);
    if (protectedByBeacon) assert(E.place(state, 'beacon', state.origin));
    state.phase = 'run';
    E.tick(state, .1);
    assert.equal(E.count(state).z, protectedByBeacon ? 1 : 2);
  }
});

test('citizens traverse multiple short road segments in one tick', () => {
  const map = E.graph([{
    type: 'way', nodes: Array.from({length: 8}, (_, i) => i),
    geometry: Array.from({length: 8}, (_, i) => ({lat: 0, lon: i * .000018})),
    tags: {highway: 'residential'}
  }], 0, 0);
  const state = E.make(map, 1, () => .99);
  const citizen = state.agents[state.initial];
  citizen.n = citizen.next = 0;
  state.phase = 'run';
  E.tick(state, .1);
  assert(Math.abs(E.pos(state, citizen).x - 504) < 1e-8);
});

test('difficulty changes the initial infected count and infected movement speed', () => {
  const map = E.practice();
  const states = [0, 1, 2].map(difficulty => E.make(map, difficulty, () => .5));
  assert.deepEqual(states.map(state => E.count(state).z), [16, 28, 40]);
  const distances = states.map(state => {
    const agent = state.agents[0];
    const start = E.pos(state, agent);
    state.phase = 'run';
    E.tick(state, .1);
    const after = E.pos(state, agent);
    return Math.hypot(after.x - start.x, after.y - start.y);
  });
  assert(distances[0] < distances[1] && distances[1] < distances[2]);
});


test('two treatment drops cannot clear the initial outbreak on any difficulty', () => {
  for (const difficulty of [0, 1, 2]) {
    const state = E.make(E.practice(), difficulty, () => .5);
    state.phase = 'run';
    assert(E.pulse(state, state.origin));
    assert(E.pulse(state, state.origin));
    assert.equal(state.cured, 14);
    assert.equal(E.count(state).z, state.initial - 14);
    assert(!E.pulse(state, state.origin));
  }
});

test('a citizen moves toward a shelter and is counted once on arrival', () => {
  const map = E.practice();
  const state = E.make(map, 1, () => .99);
  const citizen = state.agents[state.initial];
  citizen.n = citizen.next = 60;
  assert(E.place(state, 'shelter', 59));
  state.phase = 'run';
  E.tick(state, .1);
  assert.equal(citizen.next, 59);
  for (let i = 0; i < 25; i++) E.tick(state, .1);
  assert.equal(citizen.kind, 'safe');
  assert.equal(state.rescued, state.units[0].used);
  assert.equal(state.rescued, E.count(state).safe);
});
test('a drawn zone admits civilians and a removable wall blocks a road crossing', () => {
  const map = E.practice();
  const state = E.make(map, 1, () => .5);
  const node = map.nodes[60];
  const p = (x, y) => ({x:node.x + x,y:node.y + y});
  assert(E.placeArea(state, 'zone', [p(-25,-25),p(25,-25),p(25,25),p(-25,25)]));
  const area = state.units[0];
  assert.equal(area.n, 60);
  assert(E.placeArea(state, 'wall', [p(37,-25),p(37,25)]));
  assert(!state.blocked.has('60:61'));
  assert(E.removeArea(state, p(37,-25)));
  assert(!state.blocked.has('60:61'));
  assert.equal(state.budget, 580);
  assert(E.placeArea(state, 'wall', [p(37,-25),p(37,25)]));
  state.phase = 'run';
  E.tick(state, .1);
  assert(!state.blocked.has('60:61'));
  for (let tick = 0; tick < 38; tick++) E.tick(state, .1);
  assert(state.blocked.has('60:61'));
  assert(area.used > 0);
  assert.equal(area.used, E.count(state).safe);
});

test('a moving rescue vehicle returns evacuees while preserving the population', () => {
  for (const type of ['truck','helicopter']) {
    const map = E.practice();
    const state = E.make(map, 1, () => .99);
    const target = 60, base = 59;
    assert(E.place(state, 'shelter', base));
    const citizen = state.agents[state.initial];
    citizen.n = citizen.next = target;
    state.phase = 'run';
    assert(!E.dispatch(state, type, target));
    E.tick(state, .1);
    assert(E.dispatch(state, type, target));
    assert(E.vehiclePosition(state, state.vehicles[0]));
    let boarded = false;
    for (let step = 0; step < 32; step++) {
      E.tick(state, .1);
      boarded ||= citizen.kind === "aboard";
    }
    assert(boarded);
    assert.equal(state.vehicles.length, 0);
    assert.equal(citizen.kind, 'safe');
    const count = E.count(state);
    assert.equal(count.c + count.z + count.safe, state.total);
  }
});

test('the bundled Jeungpyeong road graph includes the river, green areas, bridges and buildings', () => {
  const data = require('../games/zombie-rescue/maps/jeungpyeong.json');
  const map = E.graph(data.elements, ...data.center, data.span);
  assert(map.edges.length > 500);
  assert(map.buildings.length > 100);
  assert(map.terrain.some(feature => feature.name?.includes('보강천')));
  assert(map.terrain.some(feature => feature.kind === 'green'));
  assert(map.bridges.length >= 2);
  assert(data.landmarks.some(point => point.name.includes('증평')));
  assert.equal(data.license, 'ODbL-1.0');
});

test('map-specific scenarios support thousands of people and finish on their evacuation target', () => {
  const map = E.practice();
  map.scenario = {population:[800,1500,2400],infected:[28,75,156],budget:1650,duration:150,target:[100,230,450]};
  const state = E.make(map, 2, () => .99);
  assert.equal(state.total, 2400);
  assert.equal(E.count(state).z, 156);
  assert.equal(state.target, 450);
  state.phase = 'run';
  for (const agent of state.agents) agent.kind = 'c';
  E.tick(state, .1);
  assert.equal(state.phase, 'run');
  for (const agent of state.agents.slice(0,state.target)) agent.kind = 'safe';
  E.tick(state, .1);
  assert.equal(state.phase, 'end');
});

test('a checkpoint filters nearby infected before they can infect a civilian', () => {
  const state = E.make(E.practice(), 1, () => 0);
  state.agents = state.agents.slice(state.initial - 1, state.initial + 1);
  assert(E.place(state, 'checkpoint', state.origin));
  state.phase = 'run';
  E.tick(state, .1);
  assert.equal(state.cured, 1);
  assert.deepEqual(E.count(state), {c:2,z:0,safe:0});
});

test('coverage grows only during a mission, with slower deployment on harder settings', () => {
  const states = [0, 1, 2].map(difficulty => E.make(E.practice(), difficulty, () => .5));
  for (const state of states) {
    assert(E.place(state, 'guard', state.map.usable[0]));
    E.tick(state, 1);
    assert.equal(state.units[0].progress, 0);
    state.phase = 'run';
    for (let i = 0; i < 10; i++) E.tick(state, .1);
  }
  const progress = states.map(state => state.units[0].progress);
  assert(progress[0] > progress[1] && progress[1] > progress[2] && progress[2] > 0);
  assert.deepEqual(E.coverageSeconds, [4, 7, 11]);
  for (const state of states) {
    for (let i = 0; i < 120 && state.units[0].progress < 1; i++) E.tick(state, .1);
    assert.equal(state.units[0].progress, 1);
  }
});

test('evacuation missions use the rescue quota, while practice requires no remaining infected', () => {
  const state = E.make(E.practice());
  assert(!E.won(state, {c:0,z:1,safe:479}));
  assert(E.won(state, {c:480,z:0,safe:0}));
  state.target = 240;
  assert(!E.won(state, {c:241,z:0,safe:239}));
  assert(E.won(state, {c:40,z:200,safe:240}));
});


test('a truck reroutes when a growing barrier closes its next road', () => {
  const map = E.practice();
  const state = E.make(map, 1, () => .99);
  assert(E.place(state, 'shelter', 59));
  const p = map.nodes[60];
  assert(E.placeArea(state, 'wall', [{x:p.x + 38,y:p.y - 3},{x:p.x + 38,y:p.y + 45}]));
  state.phase = 'run';
  E.tick(state, .1);
  assert(E.dispatch(state, 'truck', 61));
  const truck = state.vehicles[0];
  assert.deepEqual(truck.path, [59,60,61]);
  for (let i = 0; i < 12; i++) E.tick(state, .1);
  assert(state.blocked.has('60:61'));
  assert.equal(truck.path[0], 60);
  assert.notEqual(truck.path[1], 61);
  assert.equal(truck.path.at(-1), 61);
});

const CityCamera=require('../games/zombie-rescue/city-camera.js');
test('rotated/tilted camera maps touch coordinates back to the original roads',()=>{
 for(const [w,h] of [[1366,768],[412,915]]) for(const yaw of [0,.52,-1.4]) for(const pitch of [0,.85,1.05]) for(const zoom of [.5,1,3]){
  const v=CityCamera.view(w,h,zoom,12,-25,yaw,pitch),p={x:231.5,y:773.8},q=CityCamera.unproject(v,CityCamera.project(v,p));
  assert(Math.hypot(q.x-p.x,q.y-p.y)<1e-8);
  const at={x:w*.4,y:h*.7},anchor=CityCamera.unproject(v,at),base=CityCamera.view(w,h,zoom*1.2,0,0,yaw,pitch),pan=CityCamera.anchorPan(base,anchor,at),next=CityCamera.view(w,h,zoom*1.2,pan.x,pan.y,yaw,pitch);
  const screen=CityCamera.project(next,anchor);assert(Math.hypot(screen.x-at.x,screen.y-at.y)<1e-8);
 }
});
test('building height preserves explicit heights and high-rise differences',()=>{
 assert(CityCamera.height({'building:levels':25},1)>CityCamera.height({'building:levels':2},1)*5);
 assert(Math.abs(CityCamera.height({height:'40'},1)-21.2)<1e-9);
 assert(CityCamera.height({building:'apartments'},1)>CityCamera.height({building:'house'},1));
});

function crowdMap(){const map=E.practice();map.scenario={crowdAI:true,population:[900,1500,2400],infected:[32,75,156],target:[120,240,460],budget:1650,duration:150};return map}
test('crowd settings create real agents and scale evacuation budgets without changing standard',()=>{
 const map=crowdMap();for(const [mode,total] of [['standard',1500],['large',5000],['massive',10000]]){const s=E.make(map,1,()=>.42,mode);assert.equal(s.total,total);assert.equal(s.agents.length,total);assert.equal(E.count(s).c+E.count(s).z,total);if(mode==='standard'){assert.equal(s.target,240);assert.equal(s.budget,1650)}else{assert(s.target>240);assert(s.budget>1650)}}
 assert.equal(E.make(crowdMap(),2,()=>.42,'massive').total,16000);assert.equal(E.make(E.practice(),1,()=>.42,'massive').total,480);
});
test('infected pursue civilians and nearby civilians choose a safer connected road',()=>{
 const map=crowdMap(),s=E.make(map,1,()=>.99);s.agents=[{n:60,next:60,t:0,kind:'z'},{n:61,next:61,t:0,kind:'c'},{n:62,next:62,t:0,kind:'c'}];s.phase='run';E.tick(s,.1);assert.equal(s.agents[0].next,61);
 // A civilian senses an infected 40 units away on an incoming edge, then flees along a safer road.
 const state=E.make(map,1,()=>.99);state.agents=[{n:59,next:60,t:.6,kind:'z'},{n:60,next:60,t:0,kind:'c'}];state.phase='run';E.tick(state,.1);assert.notEqual(state.agents[1].next,59);assert(map.nodes[60].links.includes(state.agents[1].next));
 const blocked=E.make(map,1,()=>.99);blocked.agents=[{n:60,next:60,t:0,kind:'z'},{n:61,next:61,t:0,kind:'c'}];blocked.blocked.add('60:61');blocked.phase='run';E.tick(blocked,.1);assert.notEqual(blocked.agents[0].next,61);
});
test('spatial contact index matches exact all-pairs contact including cell boundaries',()=>{
 const map=E.practice(),s=E.make(map,1,()=>.42);s.agents=[];let seed=1234;const rng=()=>((seed=Math.imul(1664525,seed)+1013904223|0)>>>0)/4294967296;
 for(let i=0;i<400;i++){const n=Math.floor(rng()*map.nodes.length),next=map.nodes[n].links[0];s.agents.push({n,next,t:rng(),kind:'z'})}
 const has=E.infectionIndex(s,s.agents),points=s.agents.map(a=>E.pos(s,a));for(let i=0;i<700;i++){const p=i<350?{x:rng()*1000,y:rng()*1000}:{x:points[i-350].x+20*rng()-10,y:points[i-350].y+20*rng()-10};assert.equal(has(p),points.some(z=>(z.x-p.x)**2+(z.y-p.y)**2<100))}
});

test('16,000 agents on the bundled real map preserve the population and start moving',()=>{
 const data=require('../games/zombie-rescue/maps/jeungpyeong.json'),map=E.graph(data.elements,...data.center,data.span);
 map.scenario={crowdAI:true,population:[900,1500,2400],infected:[32,75,156],target:[120,240,460],budget:1650,duration:150};
 let seed=42;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const s=E.make(map,2,random,'massive');assert.equal(s.total,16000);assert(E.place(s,'shelter',map.usable[0]));
 const first=E.pos(s,s.agents[0]);s.phase='run';for(let i=0;i<10;i++)E.tick(s,.1);
 const count=E.count(s);assert.equal(count.c+count.z+count.safe,s.total);assert.equal(count.safe,s.rescued);
 assert(s.agents.some(a=>a.next!==a.n&&a.t>0));assert.notEqual(JSON.stringify(first),JSON.stringify(E.pos(s,s.agents[0])));
});

const CityEffects=require('../games/zombie-rescue/city-effects.js');
test('building risk reflects nearby infected density and clears when they leave',()=>{
 const map={buildings:[[{x:10,y:10},{x:20,y:20}],[{x:100,y:100},{x:110,y:110}]],heights:[7,8]};
 const b=CityEffects.build(map),at=(n,x,y)=>Array.from({length:n},()=>({x,y}));
 for(const [n,level] of [[0,0],[2,0],[3,1],[9,2],[24,3]]){const r=CityEffects.assess(b,at(n,20,20));assert.equal(r.levels[0],level);assert.equal(r.levels[1],0);assert.equal(r.hot.length,level===3?1:0)}
 assert.equal(CityEffects.assess(b,at(24,45,45)).levels[0],0);
 assert.equal(CityEffects.assess(b,[]).levels[0],0);
});
test('vehicle poses interpolate along roads, face travel direction and distinguish airborne transport',()=>{
 const state={map:{nodes:[{x:0,y:0},{x:20,y:10}]}},v={path:[0,1],index:0,t:.25,type:'truck'};
 const a=CityEffects.vehiclePose(state,v);assert.equal(a.x,5);assert.equal(a.y,2.5);assert(a.heading<0);assert.equal(a.elevation,1);
 v.type='helicopter';assert(CityEffects.vehiclePose(state,v).elevation>80);
 v.path=[1,0];assert(CityEffects.vehiclePose(state,v).heading>0);
 v.index=1;v.t=0;const end=CityEffects.vehiclePose(state,v);assert.equal(end.x,0);assert.equal(end.y,0);assert(Number.isFinite(end.heading));
});

test('real-city outbreaks begin at separated marked sites without changing population',()=>{
 const map=crowdMap();
 for(const difficulty of [0,1,2]){const s=E.make(map,difficulty,()=>.42);assert(s.origins.length>=2);assert.equal(s.origins[0],s.origin);
 assert.equal(new Set(s.agents.filter(a=>a.kind==='z').map(a=>a.n)).size,s.origins.length);
 assert.equal(E.count(s).z,s.initial);
 for(let i=0;i<s.origins.length;i++)for(let j=0;j<i;j++){const p=map.nodes[s.origins[i]],q=map.nodes[s.origins[j]];assert(Math.hypot(p.x-q.x,p.y-q.y)>=85)}}
 assert.equal(E.make(E.practice()).origins.length,1);
});

function randomOpsMap(){const m=crowdMap();m.scenario.randomOps=true;return m}
test('seeded real-city missions reproduce and vary with bounded difficulty',()=>{
 const map=randomOpsMap(),signature=s=>JSON.stringify({origins:s.origins,initial:s.initial,events:s.events,deploy:s.deploySeconds,agents:s.agents});
 const a=E.make(map,2,E.seededRandom(42)),b=E.make(map,2,E.seededRandom(42)),c=E.make(map,2,E.seededRandom(43));
 assert.equal(signature(a),signature(b));assert.notEqual(signature(a),signature(c));
 for(let d=0;d<3;d++)for(let n=0;n<20;n++){const s=E.make(map,d,E.seededRandom(n));assert(s.origins.length<=[3,5,8][d]);assert(s.events.length<=[0,2,5][d]);assert(s.events.length>=[0,0,2][d]);assert(s.events.every(e=>e.at>e.lead&&e.at<s.duration));assert.equal(E.count(s).c+E.count(s).z,s.total);assert(s.initial>0&&s.initial<s.total);assert(Math.floor(s.budget/E.costs.shelter)*85>=s.target)}
});
test('timed outbreak preserves population, protects shelters and logs warning and outcome once',()=>{
 const map=randomOpsMap(),s=E.make(map,2,E.seededRandom(9));const node=60;
 s.agents=[{kind:'c',n:node,next:node,t:0},{kind:'safe',n:node,next:node,t:0},{kind:'aboard',n:node,next:node,t:0},{kind:'z',n:0,next:0,t:0}];s.total=4;s.target=1;
 s.events=[{type:'outbreak',at:2,n:node,lead:1,limit:3,warned:false,done:false}];s.phase='run';s.time=1.9;
 E.tick(s,.1);assert.equal(s.eventLog.length,2);assert.equal(s.eventLog[1].value,1);assert.equal(s.agents[1].kind,'safe');assert.equal(s.agents[2].kind,'aboard');assert.equal(E.count(s).c+E.count(s).z+E.count(s).safe,4);
 E.tick(s,.1);assert.equal(s.eventLog.length,2);
});
test('emergency aid expands actual capacity or budget and is not repeated',()=>{
 const map=randomOpsMap(),s=E.make(map,1,E.seededRandom(12));assert(E.place(s,'shelter',60));const budget=s.budget;
 s.events=[{type:'shelter',at:.1,n:60,lead:0,limit:0},{type:'support',at:.1,n:60,lead:0,limit:0}];s.phase='run';E.tick(s,.1);assert.equal(s.units[0].capacity,120);assert.equal(s.budget,budget+220);E.tick(s,.1);assert.equal(s.units[0].capacity,120);assert.equal(s.budget,budget+220);
});

test('late outbreak cannot infect protected or evacuated citizens and replay stays deterministic',()=>{
 const map=randomOpsMap(),s=E.make(map,2,E.seededRandom(7));const node=60;
 s.agents=[{kind:'c',n:node,next:node,t:0},{kind:'safe',n:node,next:node,t:0},{kind:'z',n:0,next:0,t:0}];s.total=3;s.target=1;
 assert(E.place(s,'beacon',node));s.units[0].progress=1;
 s.events=[{type:'outbreak',at:.1,n:node,lead:0,limit:10}];s.phase='run';E.tick(s,.1);
 assert.equal(s.eventLog.at(-1).value,0);assert.equal(s.agents[0].kind,'c');assert.equal(s.agents[1].kind,'safe');
 const a=E.make(map,1,E.seededRandom(991)),b=E.make(map,1,E.seededRandom(991));
 for(const x of [a,b]){assert(E.place(x,'shelter',59));x.phase='run';for(let i=0;i<30;i++)E.tick(x,.1)}
 assert.deepEqual(a.agents,b.agents);assert.deepEqual(a.eventLog,b.eventLog);assert.equal(a.time,b.time);
});
test('pending outbreak prevents premature victory but never creates additional population',()=>{
 const map=randomOpsMap(),s=E.make(map,2,E.seededRandom(3));s.agents=[{kind:'c',n:60,next:60,t:0},{kind:'safe',n:0,next:0,t:0}];s.total=2;s.target=1;s.phase='run';
 s.events=[{type:'outbreak',at:.2,n:60,lead:.1,limit:1}];
 E.tick(s,.1);assert.equal(s.phase,'run');assert.equal(s.eventLog[0].kind,'warning');
 E.tick(s,.1);assert(s.events[0].done);assert.equal(E.count(s).c+E.count(s).z+E.count(s).safe,2);
});

const DispatchChat=require('../games/zombie-rescue/dispatch-chat.js');
function chatFixture(){
 const agents=Array.from({length:8},(_,i)=>({kind:'c',x:300+i,y:300})).concat(Array.from({length:6},(_,i)=>({kind:'z',x:320+i,y:300})));
 const s={phase:'run',time:1,total:agents.length,initial:6,agents};const chat=DispatchChat.create(s,(_,a)=>({x:a.x,y:a.y}),()=> '중앙 구역',52);return {s,chat};
}
test('chat requests reference actual civilians and replies preserve identity and live location',()=>{
 const {s,chat}=chatFixture();const [first]=chat.step();assert(first.urgent);assert(first.requestId);const person=chat.roster.find(p=>p.name===first.speaker);assert.equal(person.agent.kind,'c');
 assert.equal(chat.active()[0].speaker,first.speaker);person.agent.x=410;assert.equal(chat.active()[0].point.x,410);
 s.time=9;const [reply]=chat.step();assert.notEqual(reply.speaker,first.speaker);assert.equal(reply.replyTo,first.requestId);
 person.agent.kind='aboard';s.time=9.1;const aboard=chat.step().find(m=>m.speaker===first.speaker);assert(aboard);assert.equal(aboard.replyTo,first.requestId);assert.equal(chat.active().length,0);
 person.agent.kind='safe';s.time=9.2;assert(chat.step().some(m=>m.speaker===first.speaker));assert.equal(chat.active().length,0);
 assert(!chat.step().length);
});
test('infected speakers stop reporting and recover only after actual treatment',()=>{
 const {s,chat}=chatFixture();const [first]=chat.step();const person=chat.roster.find(p=>p.name===first.speaker);
 person.agent.kind='z';s.time=1.1;assert(!chat.step().length);assert.equal(chat.active().length,0);
 for(let i=2;i<80;i++){s.time=i;assert(!chat.step().some(m=>m.speaker===first.speaker))}
 person.agent.kind='c';s.time=80.1;assert(!chat.step().some(m=>m.speaker===first.speaker&&m.text.includes('회복')));s.time=85.2;assert(chat.step().some(m=>m.speaker===first.speaker));
});
test('calm citizens never file fictitious nearby infection requests; no reports during planning',()=>{
 const {s,chat}=chatFixture();for(const a of s.agents)if(a.kind==='z')a.x=900;
 s.phase='plan';assert(!chat.step().length);s.phase='run';
 for(let i=1;i<=60;i++){s.time=i;for(const m of chat.step())assert(!m.urgent);assert(!chat.active().length)}
});
test('chat RNG is independent and same seed generates same dialogue',()=>{
 const a=chatFixture(),b=chatFixture();const aa=[],bb=[];
 for(let i=1;i<=75;i++){a.s.time=b.s.time=i;aa.push(...a.chat.step());bb.push(...b.chat.step())}
 assert.deepEqual(aa,bb);assert(a.chat.active().length<=3);
 const map=randomOpsMap(),x=E.make(map,1,E.seededRandom(83)),y=E.make(map,1,E.seededRandom(83));x.phase=y.phase='run';
 const live=DispatchChat.create(x,E.pos,()=> '중앙 구역',83);
 for(let i=0;i<40;i++){E.tick(x,.1);live.step();E.tick(y,.1)}
 assert.deepEqual(x.agents,y.agents);assert.deepEqual(x.eventLog,y.eventLog);
});

test('rapid infection-treatment cycling does not spam recovery reports',()=>{
 const {s,chat}=chatFixture();const [first]=chat.step();const person=chat.roster.find(p=>p.name===first.speaker);
 let recoveries=0;for(let i=0;i<20;i++){person.agent.kind=i%2?'c':'z';s.time=1.1+i*.2;recoveries+=chat.step().filter(m=>m.speaker===first.speaker&&/치료|회복|다시 이동/.test(m.text)).length}
 assert.equal(recoveries,0);person.agent.kind='c';s.time=11;assert(chat.step().some(m=>m.speaker===first.speaker&&/치료|회복|다시 이동/.test(m.text)));
 person.agent.kind='z';s.time=12;chat.step();person.agent.kind='c';s.time=13;chat.step();s.time=19;assert(!chat.step().some(m=>m.speaker===first.speaker&&/치료|회복|다시 이동/.test(m.text)));
});
