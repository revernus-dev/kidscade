'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const base=path.resolve(__dirname,'../games/matter-playground');
const source=fs.readFileSync(path.join(base,'vendor/aether.js'),'utf8');
function makeGrid(capture){
  const c2d={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillRect(){},createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(image){capture?.(image.data);}};
  const canvas={getContext:()=>c2d,style:{}};
  let seed=41;
  const math=Object.create(Math);
  math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const ctx={window:{},document:{getElementById:id=>['sim','glow'].includes(id)?canvas:null},
    console:{log(){},warn(){}},Math:math,atob,btoa};
  vm.runInNewContext(source,ctx);
  return ctx.window.MatterGrid;
}
function ticks(g,n){while(n>0){g.advance(Math.min(8,n));n-=8;}}
test('catalog entry, first-party app and bundled engine notices exist',()=>{
  const data=require('../data/games.json');
  const games=data.games.filter(g=>g.id==='matter_playground');
  assert.equal(games.length,1);
  const g=games[0];
  assert.equal(g.genre,'sandbox');
  assert.equal(g.subject,'science');
  assert.match(fs.readFileSync(path.resolve(__dirname,'..',g.href),'utf8'),/lang="ko"/);
  for(const file of ['vendor/AETHER-LICENSE.txt','vendor/LIQUIDFUN-LICENSE.txt','vendor/Box2D.wasm']){
    assert.ok(fs.statSync(path.join(base,file)).size>500);
  }
  assert.ok(fs.existsSync(path.resolve(__dirname,'..',g.cover)));
});
test('grain settles, water flows and the hot-and-cold display draws',()=>{
  const g=makeGrid();
  g.seedRect('wall',0,155,288,3);
  g.seedRect('sand',35,35,6,4);
  g.seedRect('water',135,70,40,24);
  ticks(g,145);
  assert.equal(g.count('sand')+g.count('wet'),24);
  assert.ok(Array.from({length:35},(_,i)=>g.read(i+23,153).key).includes('sand'));
  assert.ok(g.count('water')>800);
  for(const v of ['heat','pressure','normal']){g.view(v);g.draw(2500);}
});
test('warming converts water to steam; cooling a separate pool makes ice',()=>{
  const g=makeGrid();
  g.seedRect('water',80,60,16,12);
  for(let i=0;i<9;i++)g.paint('heat',10,87,65);
  ticks(g,8);
  assert.ok(g.count('steam')>0);
  g.clear();g.seedRect('water',80,60,16,12);
  for(let i=0;i<12;i++)g.paint('cool',10,87,65);
  ticks(g,8);
  assert.ok(g.count('ice')>0);
});
test('charge travels down a copper path',()=>{
  const g=makeGrid();
  g.seedRect('copper',60,90,40,1);
  g.seedRect('bulb',100,89,4,3);
  g.paint('spark',3,60,90);
  let reached=false;
  for(let i=0;i<60;i++){
    g.advance();
    if(g.read(92,90).charge>0) reached=true;
  }
  assert.ok(reached);
});
test('soil, water and seed grow into a sapling or tree',()=>{
  const g=makeGrid();
  g.seedRect('wall',0,149,288,3);
  g.seedRect('soil',0,143,288,6);
  g.seedRect('water',80,138,120,5);
  g.seedRect('seed',80,142,120,1);
  ticks(g,115);
  assert.ok(g.count('sapling')+g.count('plant')+g.count('wood')>0);
});
test('an aquatic grazer can be painted in water and the pond stays bounded',()=>{
  const g=makeGrid();
  g.seedRect('wall',0,155,288,3);
  g.seedRect('water',20,85,200,68);
  g.seedRect('algae',85,87,90,3);
  g.paint('krill',10,125,101);
  g.paint('ciliate',5,155,117);
  assert.ok(g.count('krill')>0&&g.count('ciliate')>0);
  ticks(g,180);
  assert.ok(g.count('water')>0);
  assert.ok(g.count('algae')+g.count('krill')+g.count('ciliate')<288*180);
});
test('scene snapshots restore the fields and reject out-of-palette or malformed imports atomically',()=>{
  const g=makeGrid();
  g.seedRect('water',80,60,16,12);g.paint('heat',6,88,66);
  const snapshot=Array.from(g.snapshot());
  const temp=g.read(88,66).temp;
  g.clear();g.restore(snapshot);
  assert.equal(g.read(88,66).temp,temp);
  assert.equal(g.count('water'),192);
  const tampered=[...snapshot];
  const bytes=Buffer.from(tampered[0],'base64');bytes[0]=50;tampered[0]=bytes.toString('base64');
  assert.throws(()=>g.restore(tampered),/value/);
  assert.throws(()=>g.restore(['bad']),/format/);
  assert.equal(g.count('water'),192);
});

test('waterway moves a whole water packet and leaves other liquids untouched',async()=>{
  const {validRoute,tickWaterway}=await import('../games/matter-playground/waterway.mjs');
  const g=makeGrid(),route={intake:{x:50,y:70},outlet:{x:110,y:25},open:true};
  let occupied=0,allow=true;
  const workshop={waterRoom:()=>20-occupied,acceptWater(x,y,n){if(!allow)return false;occupied+=n;return true;}};
  assert.equal(validRoute(route,g.width,g.height),true);
  assert.equal(validRoute({...route,outlet:{x:288,y:79}},g.width,g.height),false);
  g.seedRect('oil',47,67,13,2);
  g.seedRect('water',49,70,3,3);
  allow=false;
  assert.equal(tickWaterway(g,workshop,route),'empty');
  assert.equal(g.count('water'),9);
  allow=true;
  assert.equal(tickWaterway(g,workshop,route),'flow');
  assert.equal(g.count('water')+occupied,9);
  assert.equal(g.count('oil'),26);
  g.seedRect('water',49,70,3,3);
  occupied=13;
  assert.equal(tickWaterway(g,workshop,route),'full');
  assert.equal(g.count('water'),9);
  assert.equal(tickWaterway(g,workshop,{...route,open:false}),'closed');
});

test('deployment audit permits only the known LiquidFun scheme guards and rejects real file URLs',()=>{
  const {hasLocalFileUrl}=require('../scripts/deployment-audit.cjs');
  const vendor='games/matter-playground/vendor/Box2D.js';
  const script=fs.readFileSync(path.join(base,'vendor/Box2D.js'),'utf8');
  assert.equal(hasLocalFileUrl(vendor,script),false);
  assert.equal(hasLocalFileUrl('dist/'+vendor,script),false);
  assert.equal(hasLocalFileUrl('games/other/vendor/Box2D.js',script),true);
  for(const name of [vendor,'dist/'+vendor]){
    assert.equal(hasLocalFileUrl(name,script+'\nfetch("file:///tmp/Box2D.wasm");'),true);
  }
});


test('reverse waterway returns ordinary water without replacing occupied cells',async()=>{
  const {validRoute,tickWaterway,returnCells}=await import('../games/matter-playground/waterway.mjs');
  const g=makeGrid(),route={intake:{x:50,y:70},outlet:{x:110,y:25},open:true,direction:'reverse'};
  let water=9,acceptCalls=0;
  const workshop={moveWater(x,y,n,accept){if(water<n)return false;acceptCalls++;if(!accept())return false;water-=n;return true;}};
  assert.equal(validRoute(route,g.width,g.height),true);
  assert.equal(validRoute({...route,direction:'both'},g.width,g.height),false);
  assert.equal(validRoute({...route,direction:undefined},g.width,g.height),true);
  g.seedRect('wall',46,67,9,1);
  assert.equal(tickWaterway(g,workshop,route),'flow');
  assert.equal(g.count('water')+water,9);
  assert.equal(g.count('wall'),9);
  assert.equal(tickWaterway(g,workshop,route),'empty');
  assert.equal(g.count('water'),9);
  g.clear();g.seedRect('wall',38,67,25,7);water=9;
  assert.equal(tickWaterway(g,workshop,route),'full');
  assert.equal(water,9);assert.equal(acceptCalls,1);
  g.clear();const cells=returnCells(g,0,0,9);
  assert.equal(cells.length,9);assert.equal(new Set(cells.map(String)).size,9);
  assert.ok(cells.every(([x,y])=>x>=0&&y>=0));
  assert.equal(tickWaterway(g,workshop,{...route,open:false}),'closed');
});


test('waterwheel generator requires a rotating wheel and an actual copper terminal',async()=>{
  const {tickGenerator}=await import('../games/matter-playground/generator.mjs');
  const {validRoute}=await import('../games/matter-playground/waterway.mjs');
  const g=makeGrid(),route={intake:{x:50,y:70},outlet:{x:110,y:25},open:true,power:{x:60,y:90}};
  let speed=0;
  const workshop={wheelSpeed:()=>speed};
  assert.equal(validRoute(route,g.width,g.height),true);
  assert.equal(validRoute({...route,power:{x:288,y:0}},g.width,g.height),false);
  assert.equal(validRoute({...route,power:undefined},g.width,g.height),true);
  g.seedRect('copper',60,90,40,1);
  g.seedRect('wood',60,89,1,1);
  g.seedRect('bulb',100,89,4,3);
  assert.equal(tickGenerator(g,workshop,route),'still');
  assert.equal(g.read(60,90).charge,0);
  speed=.7;
  const temperature=g.read(60,89).temp;
  assert.equal(tickGenerator(g,workshop,route),'power');
  assert.equal(g.read(60,90).charge,6);
  assert.equal(g.read(60,89).temp,temperature);
  let reached=false;
  for(let i=0;i<60;i++){
    if(i%3===0)tickGenerator(g,workshop,route);
    g.advance();
    if(g.read(92,90).charge>0)reached=true;
  }
  assert.ok(reached);
  assert.equal(tickGenerator(g,workshop,{...route,open:false}),'off');
  assert.equal(tickGenerator(g,workshop,{...route,power:{x:60,y:89}}),'wire');
});


test('powered waterway requires closed switch and charged copper, preserving existing manual routes',async()=>{
  const {validRoute,tickWaterway,pumpState}=await import('../games/matter-playground/waterway.mjs');
  const g=makeGrid(),route={intake:{x:50,y:70},outlet:{x:110,y:25},open:true,pump:{x:20,y:15},pumpOn:true};
  let particles=0;
  const workshop={waterRoom:()=>20-particles,acceptWater(x,y,n){particles+=n;return true;},moveWater(x,y,n,accept){if(particles<n||!accept())return false;particles-=n;return true;}};
  g.seedRect('water',49,70,3,3);g.seedRect('copper',20,15,1,1);
  assert.equal(validRoute(route,g.width,g.height),true);
  assert.equal(validRoute({...route,pumpOn:'yes'},g.width,g.height),false);
  assert.equal(validRoute({...route,pump:{x:-1,y:0}},g.width,g.height),false);
  assert.equal(tickWaterway(g,workshop,route),'no-power');
  assert.equal(g.count('water'),9);
  assert.equal(g.energizeCopper(20,15),true);
  assert.equal(pumpState(g,route),'powered');
  assert.equal(tickWaterway(g,workshop,{...route,pumpOn:false}),'switch-off');
  assert.equal(g.count('water'),9);
  assert.equal(tickWaterway(g,workshop,route),'flow');
  assert.equal(g.count('water')+particles,9);
  assert.equal(tickWaterway(g,workshop,{...route,direction:'reverse'}),'flow');
  assert.equal(g.count('water')+particles,9);
  g.seedRect('wood',20,15,1,1);
  assert.equal(tickWaterway(g,workshop,route),'no-wire');
  assert.equal(tickWaterway(g,workshop,{...route,pump:null}),'flow');
  assert.equal(g.count('water')+particles,9);
});


test('joint geometry and saved links are bounded and backward compatible',async()=>{
  const {makeLink,worldPoint,validateLinks}=await import('../games/matter-playground/links.mjs');
  const bodies=[['wall',3,3,.4],['weight',7,5,-.7],['float',10,7,0],['wall',5,5,0]];
  const h=makeLink('hinge',0,1,bodies),s=makeLink('spring',1,2,bodies),r=makeLink('rod',0,2,bodies);
  const a=worldPoint(h.ax,h.ay,bodies[0]),b=worldPoint(h.bx,h.by,bodies[1]);
  assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<1e-10);
  assert.ok(Math.abs(s.length-Math.sqrt(13))<1e-10);
  assert.deepEqual(validateLinks(undefined,bodies),[]);
  assert.equal(validateLinks(JSON.parse(JSON.stringify([h,s,r])),bodies).length,3);
  assert.equal(makeLink('hinge',0,3,bodies),null);
  assert.equal(makeLink('rod',1,1,bodies),null);
  for(const links of [[h,{...h,a:1,b:0}],[{...s,b:5}],[{...s,length:0}],[{...s,angle:Infinity}],Array(101).fill(h)])assert.throws(()=>validateLinks(links,bodies));
});


test('gear ratio, slider axis, and save validation use the bundled joint model',async()=>{
  const {makeLink,validateLinks,worldPoint,wrapAngle}=await import('../games/matter-playground/links.mjs');
  const bodies=[['motor',3,3,0],['gearLarge',5,3,0],['gearSmall',7,3,0],['wall',10,2,.4],['weight',10,4,0]];
  const a=makeLink('gear',0,1,bodies),b=makeLink('gear',1,2,bodies),s=makeLink('slider',3,4,bodies);
  assert.equal(a.ratio,2);assert.equal(b.ratio,.5);
  assert.ok(Math.abs(Math.hypot(s.ux,s.uy)-1)<1e-9);
  const p=worldPoint(s.ax,s.ay,bodies[3]),q=worldPoint(s.bx,s.by,bodies[4]);assert.ok(Math.hypot(p[0]-q[0],p[1]-q[1])<1e-9);
  assert.equal(makeLink('gear',0,4,bodies),null);
  assert.equal(validateLinks(JSON.parse(JSON.stringify([a,b,s])),bodies).length,3);
  assert.throws(()=>validateLinks([a,b,makeLink('gear',2,0,bodies)],bodies),/cycle/);
  assert.throws(()=>validateLinks([{...a,ratio:1}],bodies),/ratio/);
  assert.throws(()=>validateLinks([{...s,ux:0,uy:0}],bodies),/axis/);
  assert.ok(Math.abs(wrapAngle(10000))<=Math.PI);
});

// Run the real bundled WASM without a browser or network in the existing Node CI.
// The Emscripten ESM bundle's Node branch expects CommonJS globals, so supply the
// bytes and temporarily select its platform-neutral initialization branch.
test('LiquidFun real WASM: gears, slider, unlink, restore and water packet',async()=>{
  const {makeWorkshop}=await import('../games/matter-playground/mechanics.mjs');
  const wasmBinary=fs.readFileSync(path.join(base,'vendor/Box2D.wasm'));
  const savedProcess=globalThis.process;
  let w;
  try{globalThis.process=undefined;w=await makeWorkshop({getContext:()=>({})},{wasmBinary});}
  finally{globalThis.process=savedProcess;}
  w.example('gears');w.advance(120);
  let snap=w.snapshot();
  assert.equal(snap.links.length,3);
  assert.ok(snap.bodies[0][8]>.1);
  assert.ok(snap.bodies[1][8]<-.05);
  assert.ok(Math.abs(snap.bodies[0][8]+2*snap.bodies[1][8])<.15);
  assert.ok(Math.abs(snap.bodies[4][1]-12)<.1);
  assert.ok(snap.bodies[4][2]<=5.6);
  w.restore(JSON.parse(JSON.stringify(snap)));w.advance(60);
  assert.equal(w.info().links,3);
  w.action('unlink',4,4);w.action('unlink',6.1,4);assert.equal(w.info().links,2);
  w.action('erase',6.1,4);assert.equal(w.info().links,1);
  w.reset();assert.equal(w.info().links,0);
  assert.equal(w.acceptWater(4,4,9),true);
  assert.equal(w.moveWater(4,4,9,()=>true),true);
  assert.deepEqual(w.snapshot().particles,[]);
  w.advance(1);assert.equal(w.info().particles,0);
  assert.equal(w.acceptWater(4,4,9),true);
  w.action("erase",4,4);
  const erased=w.snapshot();
  assert.deepEqual(erased.particles,[]);
  w.restore(erased);
  assert.equal(w.info().particles,0);
});


test('science journal: all 21 advertised discoveries are reachable from real engine transitions',async()=>{
  const {RECIPES}=await import('../games/matter-playground/discoveries.mjs');
  const floor=g=>{g.seedRect('wall',0,145,288,3);};
  const heat=(g,x,y,n=60)=>{for(let i=0;i<n;i++)g.paint('heat',15,x,y);};
  const cool=(g,x,y,n=40)=>{for(let i=0;i<n;i++)g.paint('cool',15,x,y);};
  const cases={
  boil:g=>{g.seedRect('water',80,60,16,12);heat(g,87,65,9);ticks(g,8)},
  freeze:g=>{g.seedRect('water',80,60,16,12);cool(g,87,65,12);ticks(g,8)},
  melt:g=>{g.seedRect('ice',80,60,16,12);heat(g,87,65,8);ticks(g,8)},
  condense:g=>{g.seedRect('steam',80,60,16,12);cool(g,87,65,14);ticks(g,8)},
  brine_dissolve:g=>{floor(g);g.seedRect('water',70,120,40,20);g.seedRect('salt',70,140,40,5);ticks(g,100)},
  brine_evap:g=>{floor(g);g.seedRect('brine',80,137,16,8);heat(g,87,141,15);ticks(g,80)},
  sand_glass:g=>{floor(g);g.seedRect('sand',82,140,10,5);heat(g,87,142,65);ticks(g,20)},
  obsidian:g=>{floor(g);g.seedRect('water',70,125,40,20);g.seedRect('lava',72,117,36,8);ticks(g,60)},
  lava_stone:g=>{floor(g);g.seedRect('lava',82,140,10,5);cool(g,87,142,60);ticks(g,30)},
  rust:g=>{floor(g);g.seedRect('metal',70,142,60,3);g.seedRect('water',70,122,60,20);ticks(g,300)},
  bronze:g=>{floor(g);g.seedRect('copper',70,142,40,3);g.seedRect('tin',70,139,40,3);heat(g,87,141,16);ticks(g,90)},
  sandstone:g=>{floor(g);g.seedRect('sand',70,112,60,33);ticks(g,160)},
  bulb_light:g=>{g.seedRect('copper',60,90,40,1);g.seedRect('bulb',100,89,4,3);g.paint('spark',3,60,90);ticks(g,60)},
  germinate:g=>{g.seedRect('wall',0,149,288,3);g.seedRect('soil',0,143,288,6);g.seedRect('water',80,138,120,5);g.seedRect('seed',80,142,120,1);ticks(g,115)},
  plant_grow:g=>{floor(g);g.seedRect('stone',70,140,40,5);g.seedRect('plant',74,135,16,5);g.seedRect('water',90,135,16,5);ticks(g,120)},
  tree:g=>{g.seedRect('wall',0,149,288,3);g.seedRect('soil',0,143,288,6);g.seedRect('water',80,138,120,5);g.seedRect('seed',80,142,120,1);ticks(g,115)},
  vine_grow:g=>{floor(g);g.seedRect('wall',70,90,3,55);g.seedRect('vine',73,123,3,10);ticks(g,70)},
  algae_grow:g=>{floor(g);g.sun(1);g.seedRect('wall',70,105,2,40);g.seedRect('wall',130,105,2,40);g.seedRect('water',72,120,58,25);for(let x=74;x<128;x+=4)g.seedRect('algae',x,119,1,1);ticks(g,200)},
  krill_graze:g=>{floor(g);g.seedRect('water',70,120,60,25);g.seedRect('algae',78,132,20,1);g.seedRect('krill',78,133,20,1);ticks(g,8)},
  ciliate_hunt:g=>{floor(g);g.seedRect('water',70,120,60,25);g.seedRect('krill',78,132,20,1);g.seedRect('ciliate',78,133,20,1);ticks(g,8)},
  decompose:g=>{floor(g);g.seedRect('water',70,120,60,25);g.seedRect('krill',78,140,20,3);heat(g,88,140,2);ticks(g,4);g.seedRect('bacillus',76,138,25,2);ticks(g,80)}
  };
  assert.deepEqual(Object.keys(cases),RECIPES.map(r=>r.id));
  for(const [name,run] of Object.entries(cases)){
    const g=makeGrid();run(g);
    const results=Array.from(g.drainDiscoveries());
    assert.ok(results.includes(name),name+' not observed');
    assert.equal(results.length,new Set(results).size);
    assert.equal(g.drainDiscoveries().length,0);
  }
});

test('journal ignores placement, restored snapshots, foreign IDs and repeated reactions',async()=>{
  const {createJournal}=await import('../games/matter-playground/discoveries.mjs');
  const g=makeGrid();
  g.seedRect('glass',10,10,10,10);g.paint('obsidian',5,30,30);
  assert.equal(g.drainDiscoveries().length,0);
  const saved=Array.from(g.snapshot());
  g.seedRect('water',80,60,16,12);
  for(let i=0;i<9;i++)g.paint('heat',10,87,65);
  ticks(g,8);
  g.restore(saved);assert.equal(g.drainDiscoveries().length,0);
  let owner=true,available=false,known=['freeze'];const emitted=[];
  const journal=createJournal({read:()=>known,report:id=>{if(!available)return false;emitted.push(id);return true;},current:()=>owner});
  journal.sync();
  assert.deepEqual(journal.receive(['freeze','sand_glass','sand_glass','unknown']).map(r=>r.id),['sand_glass']);
  assert.deepEqual(emitted,[]);
  available=true;journal.sync();journal.sync();journal.receive(['sand_glass']);
  assert.deepEqual(emitted,['sand_glass']);
  known.push('sand_glass');journal.sync();
  assert.equal(journal.discovered().length,2);
  owner=false;journal.receive(['boil']);
  assert.equal(journal.active(),false);
  assert.equal(journal.discovered().length,0);
  owner=true;journal.receive(['melt']);
  assert.deepEqual(emitted,['sand_glass']);
});

test('matter discoveries unlock only named milestones, preserve account isolation and merge synced unlocks',async()=>{
  const {RECIPES,discoveryId}=await import('../games/matter-playground/discoveries.mjs');
  const {targets}=await import('../worker/student-goals.mjs');
  const storage=new Map();
  const window={KidscadeCatalog:require('../data/games.json'),KidscadeAccount:{account:{role:'student',classCode:'test',loginId:'a'}},
    localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)}};
  const context=vm.createContext({window,document:{readyState:'loading',addEventListener(){},dispatchEvent(){}},
    CustomEvent:class {},localStorage:window.localStorage,setInterval:()=>0,clearInterval(){}});
  for(const path of ['achievement-state.js','app/features/achievements/game-outcome-profiles.js','achievement-catalog.js'])
    vm.runInContext(fs.readFileSync(require('node:path').resolve(__dirname,'..',path),'utf8'),context);
  window.KidscadeAchievementCatalog.register();
  const api=window.KidscadeAchievements,gameId='matter_playground';
  const unlocked=id=>api.getGameProgress(gameId).items.some(i=>i.id===gameId+'.'+id&&i.unlocked);
  const emit=(id,extra={})=>api.handleGameEvent({event:'milestone',gameId,name:'reaction_discovered',uniqueKey:id,...extra});
  assert.equal(api.getGameProgress(gameId).total,25);
  for(const r of RECIPES){
    const d=api.getDefinition(discoveryId(r.id));assert.ok(d.enabled);
    assert.equal(d.title,r.title);assert.equal(d.rule.value,r.id);assert.equal(targets[d.id],1);
  }
  assert.equal(targets[gameId+'.discoveries_all'],RECIPES.length);
  assert.equal(emit('not_a_recipe'),false);
  assert.equal(emit('boil',{name:'creation_saved'}),false);
  assert.equal(api.handleGameEvent({event:'achievement',gameId,achievementId:discoveryId('boil')}),false);
  assert.equal(api.getGameProgress(gameId).unlocked,0);
  emit('boil');emit('boil');
  assert.equal(unlocked('discovery_boil'),true);assert.equal(unlocked('first_milestone'),true);
  assert.equal(api.getGameStats(gameId).milestonesReached,1);
  assert.equal(api.getGameProgress(gameId).items.find(i=>i.id===gameId+'.milestones_5').progress,1);
  // Model an account sync that restored individual goal unlocks but no local gameStats.
  const state=api.defaultAchievementState();
  for(const r of RECIPES.slice(0,4))state.unlocked[discoveryId(r.id)]={unlockedAt:1};
  api.saveAchievementState(state);
  assert.equal(api.getGameProgress(gameId).items.find(i=>i.id===gameId+'.milestones_5').progress,4);
  emit(RECIPES[4].id);
  assert.ok(unlocked('milestones_5'));
  for(const r of RECIPES.slice(5,10))emit(r.id);
  assert.ok(unlocked('discoveries_10'));assert.ok(!unlocked('discoveries_all'));
  for(const r of RECIPES.slice(10))emit(r.id);
  assert.equal(api.getGameProgress(gameId).unlocked,25);
  // Cloud merge alone can cross the final threshold without a new local event.
  const restored=api.defaultAchievementState();
  for(const [i,r] of RECIPES.entries())restored.unlocked[discoveryId(r.id)]={unlockedAt:i+1};
  api.saveAchievementState(restored);
  assert.equal(api.getGameProgress(gameId).unlocked,25);
  assert.equal(api.loadAchievementState().unlocked[gameId+'.discoveries_all'].unlockedAt,21);
  window.KidscadeAccount.account={role:'student',classCode:'test',loginId:'b'};
  assert.equal(api.getGameProgress(gameId).unlocked,0);
  emit('freeze');assert.equal(api.getGameProgress(gameId).unlocked,2);
  window.KidscadeAccount.account={role:'student',classCode:'test',loginId:'a'};
  assert.equal(api.getGameProgress(gameId).unlocked,25);
});


test('hot lava vitrifies contacting sand, while cooled lava cannot',()=>{
  const scene=()=>{
    const g=makeGrid();
    g.seedRect('wall',0,145,288,3);
    g.seedRect('sand',80,138,34,7);
    g.seedRect('lava',80,133,34,5);
    return g;
  };
  const hot=scene();ticks(hot,60);
  assert.ok(hot.count('glass')>0);
  assert.ok(hot.drainDiscoveries().includes('sand_glass'));
  const cold=scene();
  for(let i=0;i<70;i++)cold.paint('cool',15,88,136,105,136);
  ticks(cold,60);
  assert.equal(cold.count('glass'),0);
  assert.ok(!cold.drainDiscoveries().includes('sand_glass'));
});


test('mounted journal shows real events and synced unlocks and does not report under a new account',async()=>{
  const {mountDiscoveries,discoveryId}=await import('../games/matter-playground/discoveries.mjs');
  class Element {
    constructor(){this.children=[];this.events={};this.open=false;this.textContent='';}
    append(...nodes){this.children.push(...nodes);}
    replaceChildren(){this.children=[];}
    addEventListener(name,fn){this.events[name]=fn;}
    removeEventListener(name){delete this.events[name];}
    showModal(){this.open=true;}
  }
  const elements=Object.fromEntries(['discoveries','discovery-dialog','discovery-list','discovery-count','discovery-meter','discovery-status','discovery-note'].map(id=>[id,new Element()]));
  const doc={getElementById:id=>elements[id],createElement:()=>new Element()};
  const parentDoc=new Element(),messages=[],unlocked=['freeze'];
  const origin='https://example.test';
  const parent={location:{origin},document:parentDoc,KidscadeAccount:{account:{role:'student',classCode:'test',loginId:'A'}},
    KidscadeAchievements:{getDefinition:()=>({enabled:true}),getGameProgress:()=>({items:unlocked.map(id=>({id:discoveryId(id),unlocked:true}))})}};
  const win={parent,location:{origin},addEventListener(){},KidscadeGame:{milestone:(name,detail)=>{messages.push({name,...detail});return true;}}};
  const g=makeGrid(),mounted=mountDiscoveries({grid:g,win,doc});
  assert.equal(elements['discovery-count'].textContent,'1 / 21');
  elements.discoveries.events.click();
  assert.equal(elements['discovery-list'].children.length,4);
  g.seedRect('water',80,60,16,12);for(let i=0;i<9;i++)g.paint('heat',10,87,65);ticks(g,8);
  mounted.poll(2000);
  assert.ok(messages.some(d=>d.name==='reaction_discovered'&&d.uniqueKey==='boil'&&d.sourceAccount==='["test","A"]'));
  assert.ok(elements['discovery-status'].textContent.includes('물의 끓음'));
  const before=messages.length;
  parent.KidscadeAccount.account={role:'student',classCode:'test',loginId:'B'};
  parentDoc.events['kidscade:account-changed']();
  mounted.poll(4000);
  assert.equal(messages.length,before);
  assert.equal(elements['discovery-count'].textContent,'0 / 21');
  assert.match(elements['discovery-note'].textContent,/계정이 바뀌었어요/);
  const bridge=fs.readFileSync(path.resolve(__dirname,'../index_base.html'),'utf8');
  assert.match(bridge,/activeGameId !== 'matter_playground' \|\| detail\.sourceAccount !== owner\) return/);
});

function hotChamber(key,x,y,width,height,open=false){
  const g=makeGrid();
  g.seedRect('wall',x-1,y-1,width+2,height+2);
  g.seedRect(key,x,y,width,height);
  if(open)g.seedRect('eraser',x,0,width,y);
  const s=Array.from(g.snapshot());
  const temp=Buffer.from(s[5],'base64');
  for(let i=0;i<temp.length;i+=4)temp.writeFloatLE(180,i);
  s[5]=temp.toString('base64');
  g.restore(s);
  return g;
}
test('sealed hot steam outlasts its former lifetime and open steam escapes',()=>{
  const closed=hotChamber('steam',80,90,1,1);
  for(let i=0;i<40;i++){closed.paint('heat',2,80,90);ticks(closed,8);}
  assert.equal(closed.count('steam'),1);
  const open=hotChamber('steam',80,0,1,1,true);
  ticks(open,120);
  assert.equal(open.count('steam')+open.count('water'),0);
});
test('boiling brine needs room for its steam',()=>{
  const g=hotChamber('brine',80,90,1,1);
  for(let i=0;i<160;i++){g.paint('heat',2,80,90);ticks(g,1);}
  assert.equal(g.count('brine'),1);
  assert.ok(!g.drainDiscoveries().includes('brine_evap'));
  g.seedRect('eraser',80,89,1,1);
  for(let i=0;i<160&&!g.count('salt');i++){g.paint('heat',2,80,90);ticks(g,1);}
  assert.ok(g.drainDiscoveries().includes('brine_evap'));
  assert.equal(g.count('salt'),1);
  assert.equal(g.count('steam')+g.count('water'),1);
});
test('natural clouds hold one drop per cell, painted clouds retain their rain supply',()=>{
  const g=hotChamber('steam',50,20,12,10);
  ticks(g,15);
  assert.ok(g.count('cloud')>0);
  assert.equal(g.count('steam')+g.count('cloud')+g.count('water'),120);
  const painted=makeGrid();
  painted.seedRect('cloud',50,20,1,1);
  const cloud=painted.validateAndRead(painted.snapshot())[0][20*g.width+50];
  const [cells,,life]=g.validateAndRead(g.snapshot());
  cells.forEach((m,i)=>{if(m===cloud)assert.equal(life[i],1);});
  assert.ok(painted.validateAndRead(painted.snapshot())[2][20*g.width+50]>=6);
});

test('probe follows iron from solid to melt and back without exposing a molten brush',()=>{
  const g=makeGrid();
  g.seedRect('wall',70,70,15,15);
  g.seedRect('metal',71,71,13,13);
  assert.equal(g.read(77,77).meltPoint,1538);
  for(let i=0;i<60;i++)g.paint('heat',12,77,77);
  assert.equal(g.read(77,77).temp,1800);
  for(let i=0;i<160&&!g.read(77,77).molten;i++){
    g.paint('heat',12,77,77);
    ticks(g,1);
  }
  const melt=g.read(77,77);
  assert.equal(melt.molten,true);
  assert.equal(melt.metalKey,'metal');
  assert.equal(melt.phase,'액체');
  assert.equal(melt.key,undefined);
  for(let i=0;i<40;i++)g.paint('cool',10,77,77);
  ticks(g,1);
  assert.equal(g.read(77,77).key,'metal');
});

test('thermometer samples a cell without painting or marking the scene dirty',()=>{
  const grid=makeGrid(),probe={value:''},dirty={matter:false};
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const ctx={grid,dirty,tool:['inspect'],settings:{view:'normal'},label:()=> '철',$:()=>probe};
  const observe=app.slice(app.indexOf('function observe('),app.indexOf('function mark('));
  const mix=app.slice(app.indexOf('function mix('),app.indexOf('const meters='));
  vm.runInNewContext(observe+'\nconst mark=observe;\n'+mix,ctx);
  grid.seedRect('metal',50,50,1,1);
  const before=grid.snapshot();
  ctx.mix({x:50,y:50});
  assert.match(probe.value,/철 · 고체 · .*녹는점 1538°C/);
  assert.deepEqual(grid.snapshot(),before);
  assert.equal(dirty.matter,false);
});

test('periodic table links twenty-three brushes, preserves unavailable entries and finds elements',async()=>{
  const {elements,tools:elementTools,describe}=await import('../games/matter-playground/elements.mjs');
  assert.equal(elements.length,118);
  for(const field of [0,1])assert.equal(new Set(elements.map(row=>row[field])).size,118);
  assert.equal(new Set(elements.map(row=>row.slice(2,4).join(','))).size,118);
  assert.deepEqual(elementTools,{Na:'sodium',Mg:'magnesium',Al:'aluminum',Cl:'chlorine',Hg:'mercury',U:'uranium',Pu:'plutonium',Zn:'zinc',Co:'cobalt',N:'nitrogen',Ne:'neon',Ar:'argon',Si:'silicon',He:'helium',C:'graphite',Ni:'nickel',Pt:'platinum',O:'oxygen',Fe:'metal',Cu:'copper',Sn:'tin',Ag:'silver',Au:'gold'});
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const el=()=>({style:{},children:[],append(...kids){this.children.push(...kids);},
    setAttribute(){},showModal(){},close(){},focus(){},click(){this.onclick();}});
  const nodes={},$=id=>nodes[id]??=el(),noop=()=>{};
  const selected={matter:'sand'},group={},g=makeGrid();
  const ctx={elements,elementTools,describe,$,document:{createElement:el},selected,group,
    mode:'matter',stage:el(),end:noop,syncTools:noop,syncRoute:noop,status:noop,label:k=>k};
  vm.runInNewContext(app.slice(app.indexOf('const data='),app.indexOf('const parts='))+
    app.slice(app.indexOf('const table=')),ctx);
  $('periodic').click();
  assert.equal($('element-shortcuts').children.length,23);
  const find=q=>{$('element-search').value=q;$('element-search').oninput();};
  for(const q of ['철','fe','Fe','26']){
    find(q);assert.equal($('element-title').textContent,'26번 · Fe 철');
    assert.match($('element-values').textContent,/1538°C/);
  }
  for(const [symbol,key] of Object.entries(elementTools)){
    find(symbol);assert.equal($('element-use').disabled,false);
    $('element-use').click();assert.equal(selected.matter,key);
    assert.equal(group.matter,['sodium','magnesium','aluminum','chlorine','mercury'].includes(key)?'원소·화합물':['uranium','plutonium'].includes(key)?'방사능':['neon','argon','nitrogen','oxygen','helium'].includes(key)?'액체·기체':'도구·전기');
    g.clear();g.paint(key,5,50,50);assert.ok(g.count(key)>0);
    if(!['sodium','magnesium','chlorine','mercury','uranium','plutonium','neon','argon','nitrogen','oxygen','helium','graphite'].includes(key))assert.equal(g.read(50,50).meltPoint,elements.find(row=>row[0]===symbol)[4]);
  }
  const previousTool=selected.matter;
  for(const q of ['Li','Xe','119']){
    find(q);assert.equal($('element-use').disabled,true);
    $('element-use').onclick();assert.equal(selected.matter,previousTool);
  }
});

test('helium stays under a ceiling beyond its former lifetime and vents through open sky',()=>{
  const g=makeGrid();
  g.seedRect('wall',70,10,5,30);
  g.seedRect('eraser',71,11,3,28);
  g.seedRect('helium',72,35,1,1);
  ticks(g,470);
  assert.equal(g.count('helium'),1);
  assert.ok([71,72,73].some(x=>g.read(x,11).key==='helium'));
  g.seedRect('eraser',70,10,5,1);
  ticks(g,160);
  assert.equal(g.count('helium'),0);
});

test('graphite needs both heat and oxygen, with one product per participating pair',()=>{
  const g=makeGrid();
  g.seedRect('wall',40,40,4,3);
  g.seedRect('graphite',41,41,1,1);
  g.seedRect('oxygen',42,41,1,1);
  ticks(g,5);
  assert.equal(g.count('co2'),0);
  g.seedRect('wall',42,41,1,1);
  for(let i=0;i<35;i++)g.paint('heat',6,41,41);
  ticks(g,1);
  assert.equal(g.count('graphite'),1);
  g.seedRect('oxygen',42,41,1,1);
  ticks(g,1);
  assert.equal(g.count('co2'),1);
  assert.equal(g.count('graphite')+g.count('oxygen'),0);
});

for(const metal of ['nickel','platinum','silicon','zinc','cobalt'])test(metal+' retains its identity through melting, save, load and cooling',()=>{
  const g=makeGrid();
  g.seedRect('wall',60,60,21,21);
  g.seedRect(metal,61,61,19,19);
  for(let i=0;i<60;i++)g.paint('heat',15,70,70);
  ticks(g,1);
  const molten=[];
  for(let x=64;x<77;x++)for(let y=64;y<77;y++)if(g.read(x,y).molten)molten.push([x,y]);
  assert.ok(molten.length>0);
  const saved=g.snapshot();g.clear();g.restore(saved);
  for(const [x,y] of molten)assert.equal(g.read(x,y).metalKey,metal);
  for(let i=0;i<80;i++)for(const x of [65,75])for(const y of [65,75])g.paint('cool',15,x,y);
  ticks(g,1);
  assert.equal(g.count(metal),361);
});

test('element examples place three separate metal blocks and retain only covered helium',()=>{
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const seed=vm.runInNewContext('('+app.slice(app.indexOf('function seedElements('),app.indexOf('const exampleSets='))+')');
  const g=makeGrid();
  seed('metals',g.seedRect);
  for(const key of ['nickel','metal','platinum'])assert.equal(g.count(key),28*28);
  g.clear();
  seed('helium-lids',g.seedRect);
  assert.equal(g.count('helium'),1680);
  ticks(g,500);
  assert.equal(g.count('helium'),840);
});

test('three discharge tubes light independently, render distinct colors, reload and fade',()=>{
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const seed=vm.runInNewContext('('+app.slice(app.indexOf('function seedElements('),app.indexOf('const exampleSets='))+')');
  const images=[],g=makeGrid(data=>images.push(data));
  seed('gas-lights',g.seedRect);
  const gases=['neon','nitrogen','argon'];
  for(let i=0;i<3;i++){
    const y=38+i*52;
    assert.equal(g.read(60,y).glowing,false);
    g.paint('spark',3,60,y);
    assert.equal(g.read(240,y).glowing,true);
    assert.equal(g.read(240,y).charge,0);
  }
  g.draw(100);
  const pixel=y=>Array.from(images[0].slice((y*g.width+200)*4,(y*g.width+200)*4+4));
  // Check the final lit pixels, including the engine's bloom pass.
  const [orange,pink,violet]=[38,90,142].map(pixel);
  for(const color of [orange,pink,violet])assert.equal(color[3],255);
  assert.ok(orange[0]>orange[1]+80&&orange[1]>orange[2]+30);
  assert.ok(pink[0]>pink[1]+60&&pink[2]>pink[1]+50);
  assert.ok(violet[2]>violet[0]+50&&violet[0]>violet[1]+30);
  const snapshot=g.snapshot();g.clear();g.restore(snapshot);
  assert.ok(g.read(60,38).glowing);
  ticks(g,100);
  gases.forEach((key,i)=>{
    assert.equal(g.count(key),4080);
    assert.equal(g.read(60,38+i*52).glowing,false);
  });
});

test('discharge stops at walls and boundaries between gases',()=>{
  const g=makeGrid();
  g.seedRect('neon',20,60,40,10);
  g.seedRect('wall',40,60,1,10);
  g.seedRect('argon',20,70,40,10);
  g.paint('spark',2,24,62);
  assert.ok(g.read(39,68).glowing);
  assert.ok(!g.read(41,68).glowing);
  assert.ok(!g.read(24,70).glowing);
});

test('neon rises and argon sinks in separate chambers',()=>{
  const g=makeGrid();
  for(const [key,x] of [['neon',50],['argon',75]]){
    g.seedRect('wall',x,30,14,70);
    g.seedRect('eraser',x+1,31,12,68);
    g.seedRect(key,x+2,62,10,4);
  }
  ticks(g,90);
  const cells=g.validateAndRead(g.snapshot())[0];
  for(const [x,top] of [[50,true],[75,false]]){
    let sum=0,n=0;
    for(let y=31;y<99;y++)for(let j=x+1;j<x+13;j++)if(cells[y*g.width+j]){sum+=y;n++;}
    assert.equal(n,40);
    assert.ok(top?sum/n<45:sum/n>85);
  }
});

test('at the same initial -8°C, pure water and weaker brine freeze first',()=>{
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const seed=vm.runInNewContext('('+app.slice(app.indexOf('function seedElements('),app.indexOf('const exampleSets='))+')');
  const g=makeGrid();
  seed('salinity',g.seedRect);
  const samples=()=>[52,144,236].map(x=>g.read(x,110));
  assert.deepEqual(samples().map(c=>c.temp),[-8,-8,-8]);
  assert.deepEqual(samples().map(c=>c.freezeAt),[0,-6,-13]);
  assert.deepEqual(samples().map(c=>c.boilAt),[100,102,104]);
  ticks(g,12);
  const frozen=[0,0,0];
  for(let k=0;k<3;k++)for(let x=30;x<70;x++)for(let y=100;y<130;y++){
    const c=g.read(x+92*k,y);
    if(c.phase==='고체')frozen[k]++;
  }
  assert.ok(frozen[0]>800&&frozen[1]>300);
  assert.equal(frozen[2],0);
});

test('one grain dissolves once and the salt balance survives mixing, freezing, reload and thaw',()=>{
  const g=makeGrid();
  g.seedRect('wall',60,60,7,7);
  g.seedRect('water',61,61,5,5);
  g.seedRect('salt',63,63,1,1);
  function check(){
    let salt=0,water=0;
    for(let y=61;y<=65;y++)for(let x=61;x<=65;x++){
      const c=g.read(x,y);
      salt+=c.saltUnits;
      if(c.key==='steam'||c.key==='ice'||c.freezeAt!=null)water++;
    }
    assert.equal(salt,4);
    assert.equal(water,24);
  }
  ticks(g,200);check();
  assert.equal(g.count('salt'),0);
  assert.ok(g.count('brine')>1);
  for(let i=0;i<30;i++){g.paint('cool',10,63,63);ticks(g,1);}
  check();assert.equal(g.count('brine'),0);
  const snapshot=g.snapshot();
  g.clear();g.restore(snapshot);check();
  for(let i=0;i<2;i++)g.paint('heat',15,63,63);
  ticks(g,15);check();assert.equal(g.count('steam'),0);
  assert.ok(g.count('brine')>0);
});

test('evaporation of a dilute cell leaves only its dissolved salt portion',()=>{
  const g=makeGrid();
  g.seedRect('wall',40,40,3,4);
  g.seedRect('brine',41,42,1,1,1,102);
  g.seedRect('eraser',41,41,1,1);
  for(let i=0;i<200&&!g.count('salt');i++){g.paint('heat',2,41,42);ticks(g,1);}
  assert.equal(g.count('salt'),1);
  assert.equal(g.read(41,42).saltUnits,1);
  assert.equal(g.count('steam'),1);
});

test('growing ice excludes salt into the remaining liquid at -8°C',()=>{
  const g=makeGrid();
  g.seedRect('wall',70,70,4,3);
  g.seedRect('brine',71,71,2,1,2,-8);
  for(let i=0;i<25&&!g.count('ice');i++)ticks(g,1);
  assert.equal(g.count('ice'),1);
  assert.equal(g.count('brine'),1);
  const liquid=[g.read(71,71),g.read(72,71)].find(c=>c.key==='brine');
  assert.equal(liquid.saltUnits,4);
  assert.equal(liquid.freezeAt,-13);
});

test('pressure example compares the same three water samples at four absolute pressures',()=>{
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const seed=vm.runInNewContext('('+app.slice(app.indexOf('function seedElements('),app.indexOf('const exampleSets='))+')');
  for(const [pressure,boil,left,middle,right] of [[70,90,'steam','steam','steam'],[101.325,100,'water','steam','steam'],[150,111,'water','water','steam'],[200,120,'water','water','water']]){
    const g=makeGrid();
    seed('air-boil',g.seedRect);
    g.setAtmosphere(pressure);
    assert.equal(g.read(52,120).boilAt,boil);
    assert.equal(g.read(52,120).temp,95);
    assert.equal(g.read(144,120).temp,105);
    assert.equal(g.read(236,120).temp,115);
    ticks(g,1);
    assert.equal(g.read(52,120).key,left);
    assert.equal(g.read(144,120).key,middle);
    assert.equal(g.read(236,120).key,right);
    assert.equal(g.count('water')+g.count('steam'),3*68*43);
  }
});

test('salinity offset and condensation respond to ambient pressure, not local pressure waves',()=>{
  const g=makeGrid();
  g.seedRect('brine',40,40,2,2,3);
  for(const [kPa,expected] of [[70,93],[101.325,103],[150,114],[200,123]]){
    g.setAtmosphere(kPa);
    assert.equal(g.read(40,40).boilAt,expected);
  }
  // Thick walls keep ambient cooling from changing the independent variable.
  g.seedRect('wall',50,50,43,43);
  g.seedRect('steam',71,71,1,1);
  const s=Array.from(g.snapshot());
  const t=Buffer.from(s[5],'base64');
  for(let i=0;i<t.length;i+=4)t.writeFloatLE(105,i);
  s[5]=t.toString('base64');
  g.restore(s);g.setAtmosphere(70);ticks(g,120);
  assert.equal(g.read(71,71).temp,105);
  assert.equal(g.read(71,71).key,'steam');
  g.setAtmosphere(200);ticks(g,120);
  assert.equal(g.read(71,71).temp,105);
  assert.equal(g.read(71,71).key,'water');
});
test('legacy and invalid atmosphere settings restore standard pressure',()=>{
  const grid=makeGrid(),app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const ctx={grid,settings:{},applySettings(){}};
  vm.runInNewContext(app.slice(app.indexOf('function restoreSettings('),app.indexOf('const titleOf=')),ctx);
  for(const value of [70,150,200,undefined,null,0,{},999,'70']){
    ctx.restoreSettings(JSON.parse(JSON.stringify({ambientKPa:value})));
    const expected=[70,150,200].includes(value)?value:101.325;
    assert.equal(ctx.settings.ambientKPa,expected);
    assert.equal(grid.read(10,10).ambientKPa,expected);
  }
});

test('a 92°C sample boils at 70 kPa while concentrated brine stays liquid',()=>{
  const g=makeGrid();
  g.setAtmosphere(70);
  g.seedRect('wall',35,35,70,70);
  g.seedRect('brine',70,70,1,1,4,92);
  g.seedRect('water',65,70,1,1,0,92);
  g.seedRect('eraser',70,69,1,1);
  const s=Array.from(g.snapshot()),t=Buffer.from(s[5],'base64');
  for(let i=0;i<t.length;i+=4)t.writeFloatLE(92,i);
  s[5]=t.toString('base64');g.restore(s);
  ticks(g,10);
  assert.equal(g.count('brine'),1);
  assert.equal(g.count('steam'),1);
  assert.equal(g.count('salt'),0);
});

function thermalExample(key){
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const prepare=vm.runInNewContext('('+app.slice(app.indexOf('function prepareThermalDemo('),app.indexOf('function seedElements('))+')');
  const g=makeGrid(),demo=prepare(key,g);
  const read=()=>Array.from(demo.points,([x,y])=>g.read(x,y).temp);
  return {g,demo,read};
}
test('equal energy applied to equal masses warms dry sand more than water',()=>{
  const {demo,read}=thermalExample('capacity');
  assert.deepEqual(read(),[20,20]);
  demo.pulse();
  const [water,sand]=read();
  assert.ok(water>20&&sand>water);
  assert.ok(Math.abs((water-20)*4.186-(sand-20)*.83)<3);
});
test('heat reaches the same distance sooner in copper than in wood',()=>{
  const {g,read}=thermalExample('conduction');
  assert.deepEqual(read(),[20,20]);
  ticks(g,120);
  const [copper,wood]=read();
  assert.ok(copper>wood+10&&wood>=20&&copper<120);
});
test('an insulated wood and copper interface exchanges equal and opposite heat',()=>{
  const g=makeGrid();
  g.seedRect('copper',0,0,144,180,4,120);
  g.seedRect('wood',144,0,144,180,4,20);
  ticks(g,20);
  const temp=g.validateAndRead(g.snapshot())[5];
  let change=0;
  temp.forEach((t,i)=>{
    assert.ok(t>=20&&t<=120);
    change+=i%288<144?(t-120)*.387:(t-20)*1.7;
  });
  assert.ok(g.read(143,90).temp<120&&g.read(144,90).temp>20);
  assert.ok(Math.abs(change)<.1);
});

test('candle comparison: smaller cup goes out first, larger cup follows, open flame stays lit',()=>{
  const {g,demo}=thermalExample('candles');
  const states=()=>Array.from(demo.points,([x,y])=>g.read(x,y));
  assert.ok(states().every(v=>v.candleLit&&v.airPercent===21));
  ticks(g,120);
  assert.ok(states().every(v=>v.candleLit));
  const snapshot=g.snapshot();
  assert.ok(JSON.stringify(snapshot).length<1500000);
  g.clear();g.restore(snapshot);
  assert.ok(states()[1].airPercent<states()[2].airPercent);
  ticks(g,120);
  assert.equal(states()[0].airPercent,21);
  assert.deepEqual(states().map(v=>v.candleLit),[true,false,true]);
  assert.ok(states()[1].airPercent>0&&states()[1].airPercent<=16);
  ticks(g,200);
  assert.deepEqual(states().map(v=>v.candleLit),[true,false,false]);
  demo.uncover();ticks(g,24);
  assert.equal(states()[1].airPercent,21);
  assert.equal(states()[1].candleLit,false);
});
test('opening the small cup while burning averts extinction',()=>{
  const {g,demo}=thermalExample('candles');
  ticks(g,80);
  assert.ok(g.read(128,106).airPercent<21);
  demo.uncover();ticks(g,360);
  assert.equal(g.read(128,106).candleLit,true);
  assert.equal(g.read(128,106).airPercent,21);
  assert.equal(g.read(228,106).candleLit,false);
});
test('legacy saves have ambient air and invalid oxygen fields fail before restore',()=>{
  const g=makeGrid(),s=Array.from(g.snapshot());
  g.restore(s.slice(0,8));
  assert.equal(g.read(20,20).airPercent,21);
  const bytes=Buffer.from(s[8],'base64');bytes[1]=255;s[8]=bytes.toString('base64');
  assert.throws(()=>g.restore(s),/oxygen/);
});
test('ordinary fire uses chamber oxygen and does not treat nitrogen as air',()=>{
  const g=makeGrid();
  g.seedRect('wall',70,70,18,18);
  g.seedRect('eraser',71,71,16,16);
  g.seedRect('fire',73,75,12,10);
  ticks(g,10);
  assert.equal(g.count('fire'),0);
  assert.ok(g.read(75,77).airPercent<=16);
  g.clear();
  g.seedRect('wall',70,70,18,18);
  g.seedRect('nitrogen',71,71,16,16);
  g.seedRect('fire',78,78,2,2);
  ticks(g,1);
  assert.equal(g.count('fire'),0);
  g.clear();
  g.seedRect('fire',73,75,12,10);
  ticks(g,10);
  assert.ok(g.count('fire')>0);
});

test('contact reactions produce a discoverable, serializable material',()=>{
  const g=makeGrid();
  for(const [a,b,out,id] of [
    ['lava','sand','glass','lava_glass'],['lava','soil','brick','brick'],
    ['lava','rainbow','prism','prism'],['lava','metal','molten','lava_iron'],
    ['lava','ice','stone','lava_ice'],['water','soil','mud','mud'],
    ['water','sand','wet','wet'],['water','flour','dough','dough'],
    ['water','sugar','syrup','syrup'],['water','rainbow','magic','magic'],
    ['magic','seed','bloom','bloom']
  ]){
    g.clear();g.seedRect(b,50,175,30,5);g.seedRect(a,50,171,30,4);g.advance();
    const product=()=>out==='molten'?Array.from({length:30},(_,x)=>g.read(50+x,175)).some(c=>c.molten):g.count(out)>0;
    assert.ok(product(),out);
    assert.ok(g.drainDiscoveries()?.includes(id),id);
    assert.equal(g.drainDiscoveries().length,0);
    g.draw(100);const saved=g.snapshot();g.clear();g.restore(saved);
    assert.ok(product(),out);
  }
});
test('heat dries soil and sand and cooks ingredients',()=>{
  const g=makeGrid();
  for(const [a,b] of [['mud','soil'],['wet','sand'],['corn','pop'],['sugar','caramel'],['dough','bread'],['bread','ash'],['syrup','sugar']]){
    g.clear();g.seedRect(a,50,170,10,10);
    for(let i=0;i<24;i++)g.paint('heat',10,55,175);
    g.advance();assert.ok(g.count(b)>0,b);
  }
});
test('every notebook entry has a unique engine event and a usable brush',async()=>{
  const {chapters}=await import('../games/matter-playground/book.mjs');
  const ids=new Set(),g=makeGrid();
  for(const [id,,,brush] of Object.values(chapters).flat()){
    assert.ok(!ids.has(id)&&new RegExp("['\"]"+id+"['\"]").test(source),id);ids.add(id);
    if(brush){g.seedRect(brush,1,1,1,1);assert.equal(g.read(1,1).key,brush);}
  }
});

test('kitchen, ceramics and magic consume ingredients and unlock their products',()=>{
  const g=makeGrid();
  for(const [a,b,out,id,heat] of [
    ['berry','water','juice','juice'],['flour','egg','batter','batter'],
    ['flour','milk','dough','milk_dough'],['bread','jam','toast','toast'],
    ['sugar','berry','jam','jam',3],['clay','water','softclay','wet_clay'],
    ['pottery','rainbow','glaze','glaze',20]
  ]){
    g.clear();g.seedRect(a,50,179,11,1);g.seedRect(b,50,178,11,1);
    for(let n=0;n<heat;n++)g.paint('heat',10,55,179);
    g.advance();assert.ok(g.count(out)>0,out);assert.ok(g.drainDiscoveries()?.includes(id),id);
  }
});
test('temperature thresholds and cloud precipitation',()=>{
  const g=makeGrid();
  for(const [key,times,out,event] of [
    ['juice',-3,'icepop','icepop'],['icepop',2,'juice','juice_thaw'],
    ['milk',-3,'creamice','milk_ice'],['creamice',2,'milk','milk_thaw'],
    ['egg',3,'cooked','egg_cook'],['batter',6,'cake','cake'],
    ['magic',-3,'starice','star_freeze'],['starice',3,'magic','star_thaw'],
    ['magic',4,'starmist','star_mist'],['berry',4,'juice','berry_heat'],
    ['softclay',4,'clay','dry_clay'],['clay',25,'pottery','fire_clay'],
    ['cloud',-5,'snow','snowfall'],['starmist',0,'magic','star_rain']
  ]){
    g.clear();g.seedRect(key,40,40,25,6);
    for(let n=0;n<Math.abs(times);n++)g.paint(times<0?'cool':'heat',15,52,43);
    ticks(g,key==='cloud'||key==='starmist'?35:1);
    assert.ok(g.count(out)>0,out);assert.ok(g.drainDiscoveries()?.includes(event),event);
  }
});
test('melting records the source rock',()=>{
  const g=makeGrid();
  for(const key of ['glass','stone','slate','sandstone','obsidian']){
    g.clear();g.seedRect(key,40,40,25,25);
    for(let n=0;n<90;n++)g.paint('heat',15,52,52);
    ticks(g,4);assert.ok(g.drainDiscoveries()?.includes(key+'_lava'),key);
  }
});

test('series circuit compares conductors, insulation, salinity and heat at fixed voltage',async()=>{
  const {circuit}=await import('../games/matter-playground/electromagnet.mjs');
  const g=makeGrid(),run=(key,n)=>circuit(g.electrical(key,n),true,true);
  const values=['silver','copper','gold','metal','steel','graphite','water'].map(k=>run(k).current);
  assert.ok(values.every((v,i)=>v>0&&(!i||v<values[i-1])));
  assert.ok(run('metal').heat>run('copper').heat);
  for(const key of ['glass','wood','rubber']){
    assert.deepEqual(run(key),{current:0,heat:0,brightness:0});
  }
  for(let salt=1;salt<=4;salt++)assert.ok(run('brine',salt).brightness>run('brine',salt-1).brightness);
  for(const [on,source] of [[false,true],[true,false]]){
    assert.equal(circuit(g.electrical('copper'),on,source).current,0);
  }
});
test('free-board spark preserves insulation and responds to material resistance',()=>{
  const g=makeGrid();
  function probe(key){
    g.clear();g.seedRect(key,40,80,16,1);g.seedRect('bulb',56,80,1,1);
    g.paint('spark',2,40,80);
    let peak=0,t=0;
    for(let i=0;i<24;i++){
      g.advance();peak=Math.max(peak,g.read(56,80).brightness);t=Math.max(t,g.read(45,80).temp);
    }
    return {peak,t};
  }
  const copper=probe('copper'),iron=probe('metal');
  assert.ok(copper.peak>iron.peak&&iron.peak>0);
  assert.ok(iron.t>copper.t);
  assert.equal(probe('glass').peak,0);
  assert.equal(probe('wood').peak,0);
});
test('magnetic poles, iron filings and material responses agree under reversal',async()=>{
  const {attraction,field}=await import('../games/matter-playground/electromagnet.mjs');
  const g=makeGrid();
  assert.equal(attraction('magnet',false,false,1),1);
  assert.equal(attraction('magnet',false,true,1),-1);
  assert.equal(attraction('magnet',false,false,-1),-1);
  for(const k of ['metal','nickel','steel','gold','silver','copper']){
    const magnetic=g.electrical(k).magnetic;
    assert.equal(attraction(k,magnetic,false,-1),['metal','nickel','steel'].includes(k)?1:0);
    assert.equal(attraction(k,magnetic,false,0),0);
  }
  const f=field(0,0,[[-50,0,1],[50,0,-1]]);
  assert.ok(f[0]>0&&f[1]===0);
  assert.equal(field(0,0,[[-50,0,-1],[50,0,1]])[0],-f[0]);
});
test('wheel output drives coil and motor, which reverses and coasts to a halt',async()=>{
  const {advance,circuit,attraction}=await import('../games/matter-playground/electromagnet.mjs');
  const {tickGenerator}=await import('../games/matter-playground/generator.mjs');
  const g=makeGrid(),route={open:true,power:{x:50,y:10}};
  g.seedRect('copper',50,10,5,1);
  const drive=(speed,reverse)=>circuit(g.electrical('copper'),true,
    tickGenerator(g,{wheelSpeed:()=>speed},route)==='power',reverse).current;
  const s={x:442,v:0,angle:0,omega:0};
  function run(current){
    for(let i=0;i<100;i++)advance(s,.02,current,attraction('magnet',false,false,current));
  }
  run(drive(0));assert.equal(s.x,442);assert.equal(s.omega,0);
  run(drive(1));assert.ok(s.x<442&&s.omega>0);
  run(drive(1,true));assert.ok(s.x>442&&s.omega<0);
  route.open=false;run(drive(1));assert.ok(Math.abs(s.omega)<.05);
});
test('bench controls follow the selected material, source, switch and pointer, then stop on close',async t=>{
  const {mountBench}=await import('../games/matter-playground/electromagnet.mjs');
  const html=fs.readFileSync(path.join(base,'index.html'),'utf8');
  const controls=new Map(),tabs=['circuit','magnet','coil','motor'].map(lab=>({dataset:{lab},setAttribute(){}}));
  for(const [,id] of html.matchAll(/id="em-([^"]+)"/g)){
    controls.set(id,{style:{},setAttribute(){},addEventListener(type,fn){this[type]=fn;},
      showModal(){this.open=true;},querySelectorAll(){return tabs;},getContext(){return new Proxy({},{get:()=>()=>{}});},
      setPointerCapture(){},getBoundingClientRect(){return {width:320,left:0};}});
  }
  const $=id=>controls.get(id);
  Object.assign($('sample'),{options:[{value:'copper'}],selectedOptions:[{textContent:'구리'}]});
  Object.assign($('target'),{value:'magnet',selectedOptions:[{textContent:'막대자석'}]});
  let render,power=false;
  const old=[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame];
  t.after(()=>{[globalThis.requestAnimationFrame,globalThis.cancelAnimationFrame]=old;});
  globalThis.requestAnimationFrame=fn=>{render=fn;return 1;};
  globalThis.cancelAnimationFrame=()=>{render=null;};
  mountBench({getElementById:id=>$(id.slice(3))},makeGrid(),()=>power,()=> 'copper');
  $('open').onclick();
  const start=performance.now();
  $('switch').onclick();render(start+60);
  assert.match($('meter').textContent,/94%/);
  $('source').value='wheel';render(start+120);
  assert.match($('meter').textContent,/발전 대기/);
  power=true;tabs[2].onclick();render(start+180);
  assert.match($('meter').textContent,/끌어당김/);
  $('reverse').onclick();render(start+240);
  assert.match($('meter').textContent,/밀어냄/);
  $('canvas').onpointerdown({clientX:210,pointerId:1});
  assert.equal($('distance').value,420);
  $('canvas').onpointerup({pointerId:1});
  tabs[3].onclick();render(start+300);
  assert.match($('meter').textContent,/속도/);
  $('dialog').close();assert.equal(render,null);
});

test('displacement example conserves portions, deposits copper and leaves silver unchanged',()=>{
  const app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const seed=vm.runInNewContext('('+app.slice(app.indexOf('function seedElements('),app.indexOf('const exampleSets='))+')');
  const g=makeGrid();
  seed('displacement',g.seedRect);
  assert.equal(g.count('cuso4'),220);
  ticks(g,100);
  const ids=g.drainDiscoveries();
  for(const [solid,solution,id] of [['zinc','znso4','zinc_copper'],['metal','feso4','iron_copper'],['cobalt','coso4','cobalt_copper']]){
    assert.ok(ids.includes(id),id);
    assert.equal(g.count(solution),55);
    assert.equal(g.count(solid),55*23);
  }
  assert.equal(g.count('silver'),55*24);
  assert.equal(g.count('cuso4')+g.count('copper'),220);
  const saved=g.snapshot();g.clear();g.restore(saved);ticks(g,20);
  assert.equal(g.count('copper'),165);
  for(const k of ['znso4','coso4','feso4'])assert.equal(g.count(k),55);
  assert.equal(g.electrical('cobalt').magnetic,true);
  assert.equal(g.electrical('zinc').magnetic,false);
  g.draw(100);
});

test('copper sulfate stays blue against silver, gold and copper',()=>{
  const g=makeGrid();
  for(const k of ['silver','gold','copper']){
    g.clear();g.seedRect(k,0,179,288,1);g.seedRect('cuso4',80,178,12,1);
    ticks(g,50);assert.equal(g.count('cuso4'),12);
    assert.equal(g.drainDiscoveries().length,0);
  }
});

test('radiation brushes round-trip with the expanded palette',()=>{
  const g=makeGrid(),keys=['uranium','plutonium','neutron','fallout','controlRod'];
  keys.forEach((k,n)=>g.paint(k,3,20+n*32,30));
  const saved=g.snapshot();
  assert.ok(JSON.stringify(saved).length<1500000);
  g.clear();g.restore(saved);
  keys.forEach((k,n)=>assert.equal(g.read(20+n*32,30).key,k));
  g.draw(100);ticks(g,10);
});

test('exposure survives reloading, defaults to zero in old works and rejects invalid data',()=>{
  const g=makeGrid();
  g.seedRect('krill',20,20,1,1);
  const s=Array.from(g.snapshot()),d=Buffer.from(s[9],'base64');
  const set=v=>{d[20*g.width+20]=v;s[9]=d.toString('base64');};
  set(12);g.restore(s);assert.equal(g.read(20,20).exposure,12);
  const saved=g.snapshot();g.clear();g.restore(saved);assert.equal(g.read(20,20).exposure,12);
  set(255);assert.throws(()=>g.restore(s),/exposure/);assert.equal(g.read(20,20).exposure,12);
  for(const n of [8,9]){g.restore(s.slice(0,n));assert.equal(g.read(20,20).exposure,0);}
});

test('krill exposure follows the organism and does not transfer to a replacement',()=>{
  const g=makeGrid();
  g.seedRect('wall',20,20,5,5);
  g.seedRect('krill',22,22,1,1);
  g.seedRect('fallout',22,23,1,1);
  ticks(g,14);
  assert.ok(g.read(22,22).exposure>0);
  g.seedRect('krill',22,22,1,1);
  assert.equal(g.read(22,22).exposure,0);
});

test('expanded palette materials can be painted, restored and advanced',()=>{
  const g=makeGrid(),app=fs.readFileSync(path.join(base,'app.mjs'),'utf8');
  const ctx={};
  vm.runInNewContext(app.slice(app.indexOf('const data='),app.indexOf('const parts='))+';this.palette=data',ctx);
  const rows=['생태계 확장', '원소·화합물', '불꽃', '상상 실험'].flatMap(k=>ctx.palette[k]);
  assert.equal(rows.length,27);
  for(const [key,name] of rows){
    if(key==='firework')continue;
    g.clear();g.paint(key,3,30,30);assert.ok(g.count(key)>0,name);
    const saved=g.snapshot();g.clear();g.restore(saved);
    assert.equal(g.read(30,30).key,key);
    ticks(g,12);g.draw(100);
  }
});
test('fireworks launch repeatedly after cooldown and immediately after clearing',()=>{
  const g=makeGrid(),launch=()=>{g.paint('firework',2,60,120);return g.drainDiscoveries().includes('rocket_show');};
  assert.ok(launch());assert.ok(!launch());ticks(g,8);assert.ok(launch());
  g.clear();assert.ok(launch());ticks(g,90);g.draw(100);
});
