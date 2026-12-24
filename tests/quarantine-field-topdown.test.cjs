const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const ROOT=path.resolve(__dirname,'..');
const gameDir=path.join(ROOT,'games','high_quarantine_17');

test('격리구역 17 v41 prioritizes 2D inspection and preserves emergency response',()=>{
  const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
  const outbreak=fs.readFileSync(path.join(gameDir,'outbreak-v3.js'),'utf8');
  const field=fs.readFileSync(path.join(gameDir,'field-topdown-v18.js'),'utf8');
  const surveillance=fs.readFileSync(path.join(gameDir,'surveillance-v11.js'),'utf8');
  const facility=fs.readFileSync(path.join(gameDir,'facility-3d-v20.js'),'utf8');
  const field3d=fs.readFileSync(path.join(gameDir,'field-3d-v21.js'),'utf8');
  const main3d=fs.readFileSync(path.join(gameDir,'quarantine-3d-v22.js'),'utf8');
  const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
  const catalog=JSON.parse(fs.readFileSync(path.join(ROOT,'data','games.json'),'utf8'));
  const entry=(catalog.games||catalog).find(g=>g.id==='high_quarantine_17');

  assert.match(html,/surveillance-v11\.js\?v=15/);
  assert.match(html,/field-topdown-v18\.js\?v=13/);
  assert.doesNotMatch(html,/<script[^>]+(?:quarantine-3d-v22|facility-3d-v20|field-3d-v21|three-r160)/);
  assert.match(html,/inspection-desk\.css\?v=10/);
  assert.match(html,/id="docCompare"/);
  assert.equal(entry.href,'games/high_quarantine_17/격리구역 17.html?v=41');

  assert.match(field,/api\.respondCamp=function/);
  assert.match(field,/api\.respondGlobal=function/);
  assert.match(field,/api\.respondPatrol=function/);
  assert.match(field,/startPatrol/);
  assert.match(field,/escortDistance/);
  assert.match(field,/keys\.mobileFire/);
  assert.match(field,/mode==='patrol'/);
  assert.match(field,/q17FightRoom/);
  assert.match(field,/resetMission\('isolation'/);
  assert.match(field,/자동포탑/);
  assert.match(field,/state\.crates/);
  assert.match(field,/state\.survivors/);
  assert.match(field,/bridge\(\)/);
  assert.doesNotMatch(field,/kidscade-avatar|avatar-studio-preview|guest-default\.png/);
  assert.match(field,/Q17Field3DBridge/);
  assert.match(field,/지휘소 장비 책상/);
  assert.match(field,/보급 천막·적재물/);
  assert.match(field,/addObstacle\(770,95,38,82,'금속 쉘터'\)/);
  assert.match(field,/\{x:760,y:395,r:15,opened:false/);
  assert.match(surveillance,/지휘소 장비 책상/);
  assert.match(surveillance,/보급 천막·적재물/);
  assert.match(surveillance,/경찰차/);
  assert.match(surveillance,/지원 밴/);
  assert.match(main3d,/plane\(world,15,16,0x4a4d49\)/);
  assert.match(main3d,/\[-\.65,\.865,2\.08\]/);
  assert.match(facility,/\[X\(247\),\.95,Z\(102\)\]/);
  assert.match(facility,/\[X\(273\),\.95,Z\(102\)\]/);
  assert.match(facility,/\[\[520,234\],\[760,395\],\[350,288\]\]/);

  assert.match(field,/aimAt:\(x,y,down=false\)/);
  assert.match(field,/window\.Q17Field3D\?\.active/);
  assert.match(field,/function moveTowardSmart/);
  assert.match(field,/function pointBlocked/);
  assert.match(field,/function segmentBlockedFor/);
  assert.match(field,/function fieldWaypoint/);
  assert.match(field,/const step=20,r=e\.r\|\|10/);
  assert.doesNotMatch(field,/폐기물 컨테이너/);
  assert.doesNotMatch(field3d,/A\.dumpster/);
  assert.doesNotMatch(facility,/A\.dumpster/);
  assert.match(field,/function findWalkable/);
  assert.match(field,/function segmentBlocked/);
  assert.match(field,/state\.pendingThreats/);
  assert.match(field,/sourceResidents/);
  assert.match(field,/sourceThreats/);
  assert.match(field,/lostIds:state\.survivors/);
  assert.match(field,/Math\.max\(1,Number\(state\.payload\.count\)\|\|1\)/);
  assert.match(surveillance,/const CAMP_OBSTACLES=/);
  assert.match(surveillance,/function campBlockedAt/);
  assert.match(surveillance,/function campWaypoint/);
  assert.match(surveillance,/const step=3,minX=4,maxX=96/);
  assert.match(surveillance,/function fieldResidentSelection/);
  assert.match(surveillance,/survivorCount:fieldResidents\.length/);
  assert.match(surveillance,/residents:fieldResidents\.map/);
  assert.match(surveillance,/threats:active\.map/);
  assert.match(surveillance,/applyCombatLosses\(result\.losses\|\|0,result\.lostIds\)/);
  for(const asset of [
    'tent-detailed-open.glb','bed-single.glb','construction-fence.glb','ambulance.glb',
    'police.glb','van.glb','structure-metal.glb','structure-canvas.glb',
    'fence-fortified.glb','box-large.glb','barrel.glb','radio.glb','laptop.glb',
    'gatelng-gun-turret.glb','character-female-a.glb'
  ]) assert.ok(field3d.includes(asset),asset);
  assert.match(field3d,/raycaster\.ray\.intersectPlane/);
  assert.doesNotMatch(field3d,/kidscade-avatar|avatar-studio-preview|guest-default\.png/);
  assert.match(field3d,/q17FieldStage3D/);
  assert.match(field3d,/q17-field-input-layer/);
  assert.match(field3d,/version:'21\.8'/);
  assert.match(main3d,/Q-17 CHECKPOINT/);
  assert.match(main3d,/통과 · CAMP-17/);
  assert.match(main3d,/A 추가검사/);
  assert.match(main3d,/격리 · 소각 처리/);
  assert.match(main3d,/syncQueue/);
  assert.match(main3d,/q17-main3d/);
  assert.match(main3d,/version:'22\.5'/);
  assert.match(main3d,/bottom:390px/);
  assert.match(main3d,/camera\.aspect<\.9/);
  assert.match(main3d,/const DECISION_PATHS=/);
  assert.match(main3d,/\[-3\.15,1\.05\],\[3\.15,1\.05\]/);
  assert.match(main3d,/function pathPoint/);
  assert.match(main3d,/function walkPose/);
  assert.match(main3d,/queueActors\.get\(info\?\.id\)/);
  assert.match(main3d,/function mainSceneVisible/);
  for(const tool of ['id','doc','temp','uv','blood','resp','bag'])assert.ok(main3d.includes("tool==='"+tool+"'")||main3d.includes("tool==='"+tool+"'"),'3D tool feedback '+tool);
  assert.match(game,/처리 현황/);
  assert.match(game,/setTimeout\(nextCase,1050\)/);
  assert.match(game,/정유리'[\s\S]*infected:true/);
  assert.match(game,/김로아'[\s\S]*infected:true/);
  assert.match(game,/김현우'[\s\S]*infected:true/);
  assert.doesNotMatch(game,/pp\.infected&&action==='quarantine'\)state\.infection=clamp\(state\.infection-1/);
  assert.match(outbreak,/확진 소각 완료[\s\S]*시설 내 감염원 제거/);
  assert.doesNotMatch(outbreak,/burnDetainee[\s\S]{0,900}infectionDelta:-1/);
  assert.match(field,/mode==='camp'[\s\S]*infectionDelta:-1/);
  assert.match(surveillance,/\.slice\(0,12\)/);
  assert.match(surveillance,/Math\.hypot\(\(Number\(r\.x\)/);
  assert.match(facility,/\.slice\(0,20\)/);
  assert.match(facility,/q17Camp3DPopulation/);
  assert.match(facility,/3D 표시/);
  assert.match(outbreak,/admitResident/);
  assert.match(surveillance,/function admitResident/);
  assert.match(surveillance,/CAMP-17 입소/);
  assert.match(field,/slice\(0,12\)/);
  assert.match(field,/totalResidentCount/);
  assert.match(field,/위험구역 인근/);
  assert.match(field,/personId:src\.personId/);
  assert.match(game,/getMain3DSnapshot/);
  assert.match(game,/q17-main3d/);
  assert.match(game,/personId:'w'\+state\.weekIndex\+'c'\+state\.caseIndex/);
  assert.match(outbreak,/personId:p\.personId/);
  assert.match(surveillance,/personId:payload\.personId/);
  assert.match(field,/personId:seed\?\.personId/);
  assert.match(field3d,/function actorPath/);
  assert.match(facility,/function personAsset/);
  assert.match(field3d,/const playerRoot=new THREE\.Group\(\)/);
  assert.match(field3d,/cloneAsset\(A\.maleC,1\.72/);
  assert.match(field3d,/position\.y\+=\.95/);
  assert.match(field,/경찰차/);
  assert.match(field,/지원 밴/);
  assert.match(main3d,/A\.police/);
  assert.match(main3d,/A\.fortifiedFence/);
  assert.match(main3d,/A\.radio/);
  assert.match(main3d,/A\.laptop/);
  assert.match(facility,/A\.structureMetal/);
  assert.match(facility,/A\.sideTable/);

  for(const asset of [
    'tent-detailed-open.glb','bed-single.glb','construction-fence.glb','ambulance.glb',
    'police.glb','van.glb','structure-metal.glb','structure-canvas.glb',
    'fence-fortified.glb','box-large.glb','barrel.glb','radio.glb','laptop.glb',
    'trashcan.glb','gatelng-gun-turret.glb','character-male-a.glb'
  ]) assert.ok(facility.includes(asset),asset);
  assert.match(facility,/Q17Surveillance/);
  assert.match(facility,/getIsolationSnapshot/);
  assert.match(facility,/applyNoveltyPalette|function tint\(/);
  assert.match(facility,/q17Camp3D/);
  assert.match(facility,/q17Iso3D/);
  assert.match(facility,/position\.set\(0,13\.2,15\.8\)/);
  assert.match(facility,/position\.set\(0,10\.8,12\.5\)/);
  assert.match(facility,/air-lock entry/);
  assert.match(facility,/isoSlotLights/);
  assert.match(facility,/isoSlotAssignments/);
  assert.match(facility,/isoActorSlots/);
  assert.match(facility,/\.3,tz=\(Number\(info\.y\)-50\)\*\.16875/);
  assert.match(facility,/campBeacon/);
  assert.match(facility,/mode==='camp'\?1\.88:1\.72/);
  assert.match(facility,/version:'20\.8'/);
  for(const landmark of ['지휘소','A/B 격리동','보급창고','의무막사','외곽 검문 게이트']){
    assert.ok(facility.includes(landmark)&&field3d.includes(landmark),'same CAMP-17 landmarks: '+landmark);
  }
  assert.match(facility,/X\(270\)/);
  assert.match(field3d,/sx\(270\)/);
  assert.match(facility,/X\(720\)/);
  assert.match(field3d,/sx\(720\)/);
  assert.match(field3d,/function ensureCrate/);
  assert.match(field3d,/if\(!s\.active\)\{last=t;requestAnimationFrame\(frame\);return\}/);
  assert.match(outbreak,/resolveIsolationField:function/);
  assert.match(outbreak,/현장 소탕 완료/);

  assert.doesNotMatch(game,/field\.startPatrol\(/);
  assert.match(game,/support=\[1,3,5\]\.includes\(state\.weekIndex\)&&okCount\/Math\.max\(1,total\)>=\.88/);
  assert.match(game,/time:94/);
  assert.match(game,/time:102/);
  for(const rel of [
    'assets/game/3d/interiors/kenney-furniture-kit/bed-single.glb',
    'assets/game/3d/interiors/kenney-furniture-kit/radio.glb',
    'assets/game/3d/interiors/kenney-furniture-kit/laptop.glb',
    'assets/game/3d/interiors/kenney-furniture-kit/trashcan.glb',
    'assets/game/3d/survival/kenney-survival-kit/structure-metal.glb',
    'assets/game/3d/survival/kenney-survival-kit/structure-canvas.glb',
    'assets/game/3d/survival/kenney-survival-kit/fence-fortified.glb',
    'assets/game/3d/survival/kenney-survival-kit/box-large.glb',
    'assets/game/3d/survival/kenney-survival-kit/barrel.glb',
    'assets/game/3d/vehicles/kenney-car-kit/police.glb',
    'assets/game/3d/vehicles/kenney-car-kit/van.glb',
  ]) assert.ok(fs.existsSync(path.join(ROOT,rel)),'missing Q17 shared asset '+rel);
  assert.doesNotThrow(()=>new Function(field));
  assert.doesNotThrow(()=>new Function(surveillance));
  assert.doesNotThrow(()=>new Function(facility.replace(/^import .*$/mg,'').replace(/import\.meta\.url/g,'document.baseURI')));
  assert.doesNotThrow(()=>new Function(field3d.replace(/^import .*$/mg,'').replace(/import\.meta\.url/g,'document.baseURI')));
  assert.doesNotThrow(()=>new Function(main3d.replace(/^import .*$/mg,'').replace(/import\.meta\.url/g,'document.baseURI')));
  assert.doesNotThrow(()=>new Function(game));
  assert.doesNotThrow(()=>new Function(outbreak));
});

test('Q17 portraits and physical permit comparison are consistent',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const css=fs.readFileSync(path.join(gameDir,'inspection-desk.css'),'utf8');
 const start=game.indexOf('function portrait('),end=game.indexOf('function loadCase(',start);
 const portrait=new Function(game.slice(start,end)+'return portrait;')();
 const pp={name:'김도윤'};
 const img=portrait(pp,'player');
 assert.equal(img,portrait(pp,'player'));
 assert.notEqual(img,portrait(pp,'female'));
 assert.notEqual(img,portrait(pp,'player',true));
 assert.match(decodeURIComponent(img),/<svg[\s\S]*<\/svg>$/);
 const inspect=game.slice(game.indexOf('function inspectDocument()'),game.indexOf('function inspectTemp()'));
 assert.match(inspect,/docCompare'\)\.hidden=false/);
 assert.doesNotMatch(inspect,/documentCheck|pp\.forged/);
 assert.match(game,/pp\.docIssue==='expired'\?wi:8/);
 assert.match(game,/buttons\.id\.disabled=wi<2/);
 for(const id of ['idExpiry','livePhoto','liveDistrict','docStandard'])assert.ok(html.includes('id="'+id+'"'));
 assert.match(css,/@media\(max-width:760px\)/);
});
test('Q17 blood reading is available before the decision and cannot spill into another case',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const inspect=game.slice(game.indexOf('function inspectBlood()'),game.indexOf('function inspectResp()'));
 const state={started:true,locked:false,tests:{},bloodKits:2},buttons={blood:{disabled:false,classList:{add(){}}}};
 let result;
 const run=new Function('state','buttons','current','addChip','clickSound','emitMain3D','spendTime','setToolAvailability','showMsg','tone','emergencyKits','cancelProbe','function equipmentSound(){}\n'+inspect+'inspectBlood();');
 run(state,buttons,()=>({blood:true}),(label,value)=>{result=[label,value]},()=>{},()=>{},()=>{},()=>{},()=>{},()=>{},()=>false,()=>{});
 assert.deepEqual(result,['혈액','양성 (+)']);
 assert.equal(state.bloodKits,1);
 assert.equal(state.tests.blood,true);
 assert.doesNotMatch(inspect,/setTimeout/);
});
test('Q17 surveillance pauses during briefings, reports and hidden tabs',()=>{
 const s=fs.readFileSync(path.join(gameDir,'surveillance-v11.js'),'utf8');
 const pause=s.slice(s.indexOf('function inspectionPaused()'),s.indexOf('function simulationStep()'));
 const doc={hidden:false,querySelector:()=>null};
 const fn=new Function('document',pause+'return inspectionPaused;')(doc);
 assert.equal(fn(),false);
 doc.hidden=true;assert.equal(fn(),true);
 doc.hidden=false;doc.querySelector=()=>({});assert.equal(fn(),true);
 assert.match(s,/function simulationStep\(\)\{\s*if\(inspectionPaused\(\)\)return/);
 assert.match(s,/function isolationTick\(\)\{\s*if\(inspectionPaused\(\)\)return/);
});

test('Q17 detailed identity art is deterministic, distinctive and never keyed by infection',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const art=fs.readFileSync(path.join(gameDir,'checkpoint-backdrop.svg'),'utf8');
 const css=fs.readFileSync(path.join(gameDir,'inspection-desk.css'),'utf8');
 const start=game.indexOf('function portrait('),end=game.indexOf('function loadCase(',start);
 const portrait=new Function(game.slice(start,end)+'return portrait;')();
 const types=['player','female','adventurer','soldier'],samples=new Set();
 for(let i=0;i<80;i++){
   const person={name:'시민'+i,age:19+i%43},type=types[i%4],normal=portrait(person,type);
   assert.equal(normal,portrait({...person,infected:true,uv:true,blood:true},type));
   assert.notEqual(normal,portrait(person,types[(i+1)%4]));
   assert.match(decodeURIComponent(normal),/viewBox="0 0 96 128"/);
   samples.add(normal);
 }
 assert.equal(samples.size,80);
 assert.match(art,/viewBox="0 0 640 330"/);
 assert.match(css,/checkpoint-backdrop\.svg/);
});
test('Q17 analyzer shows only recorded evidence and resets between citizens',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const nodes={instrumentLabel:{},instrumentValue:{},instrumentNote:{}};
 const fn=new Function('$id',game.slice(game.indexOf('function setInstrument('),game.indexOf('function addChip('))+'return setInstrument;')(id=>nodes[id]);
 fn('체온','38.4℃');assert.equal(nodes.instrumentValue.textContent,'38.4℃');assert.equal(nodes.instrumentLabel.textContent,'체온');
 fn('대기 중','--','검사 장비를 선택하십시오.');assert.equal(nodes.instrumentValue.textContent,'--');
 assert.match(game,/function resetTests\(\)\{docNotes\.clear\(\);bagOpened\.clear\(\);renderDocNotes\(\);uvReadings\.clear\(\);cancelProbe\(\);setInstrument\('대기 중','--'/);
 assert.match(game,/function addChip\(label,value,cls\)\{if\(\[/);
 for(const id of Object.keys(nodes))assert.ok(html.includes('id="'+id+'"'));
 assert.match(game,/if\(state.tests.blood\)\{setInstrument\('혈액'/);
});

test('Q17 body probes reveal evidence only on the right target and UV needs all three regions',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const start=game.indexOf('const PROBE_REGIONS='),end=game.indexOf('function createUvSweep(',start);
 const part=game.slice(start,end)+'\nconst uvSweep={stop(){}};function equipmentSound(){}'
 const state={started:true,locked:false,tests:{}};
 const buttons=Object.fromEntries(['temp','uv','resp'].map(k=>[k,{disabled:false,classList:{add(){}},setAttribute(){}}]));
 const regions=['forehead','leftCheek','rightCheek','neck','chest'].map(region=>({dataset:{probeRegion:region},classList:{toggle(){}},setAttribute(){}}));
 const nodes={probeTargets:{dataset:{},querySelectorAll:()=>regions},probeHint:{}};
 let pp={name:'시민 A',temp:38.5,uv:true,resp:true},cost=0,chips=[],last=null;
 const api=new Function('state','buttons','$id','booth','current','clickSound','emitMain3D','setInstrument','spendTime','addChip',part+'return {selectProbe,scanRegion,cancelProbe,uvRegion,probeEvidence,clear:()=>uvReadings.clear()};')(state,buttons,id=>nodes[id],{classList:{toggle(){}}},()=>pp,()=>{},()=>{},(...args)=>{last=args},n=>{cost+=n},(...args)=>chips.push(args));
 api.selectProbe('temp');assert.equal(cost,0);assert.equal(state.tests.temp,undefined);api.scanRegion('neck');assert.equal(cost,0);
 api.scanRegion('forehead');assert.equal(state.tests.temp,true);assert.equal(cost,2);assert.equal(last[1],'38.5℃');
 api.selectProbe('temp');api.scanRegion('forehead');assert.equal(cost,2);assert.equal(chips.length,1);
 api.selectProbe('uv');const hit=api.uvRegion(pp),others=['leftCheek','rightCheek','neck'].filter(x=>x!==hit);
 api.scanRegion(others[0]);assert.equal(last[1],'반응 없음');assert.equal(state.tests.uv,undefined);
 api.scanRegion(others[0]);assert.equal(cost,2);
 api.cancelProbe();api.scanRegion(hit);assert.equal(state.tests.uv,undefined);
 api.selectProbe('uv');api.scanRegion(hit);assert.equal(last[1],'형광 반응 있음');assert.equal(state.tests.uv,undefined);
 api.scanRegion(others[1]);assert.equal(state.tests.uv,true);assert.equal(cost,5);assert.deepEqual(chips[1],['UV','형광 반응 있음','warn']);
 api.scanRegion(hit);assert.equal(cost,5);assert.equal(chips.length,2);
 api.selectProbe('resp');api.scanRegion('forehead');assert.equal(state.tests.resp,undefined);
 api.scanRegion('chest');assert.equal(cost,8);assert.equal(state.tests.resp,true);
 api.clear();api.cancelProbe();state.tests={};pp={name:'시민 B',temp:36.5,uv:false,resp:false};api.selectProbe('uv');
 for(const part of ['leftCheek','rightCheek','neck'])api.scanRegion(part);
 assert.equal(state.tests.uv,true);assert.deepEqual(chips[3],['UV','반응 없음','']);
 state.locked=true;api.selectProbe('resp');api.scanRegion('chest');assert.equal(state.tests.resp,undefined);
 for(const region of regions)assert.ok(html.includes('data-probe-region="'+region.dataset.probeRegion+'"'));
});

test('Q17 manual document notes and bag reveal do not expose answers or charge twice',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const part=game.slice(game.indexOf('const DOC_FIELDS='),game.indexOf('function resetTests()'))+'\nfunction equipmentSound(){}';
 const state={started:true,locked:false,tests:{id:true}};
 const buttons=Object.fromEntries(['doc','bag'].map(k=>[k,{disabled:false,classList:{add(){}}}]));
 const nodes={docCompare:{hidden:false,querySelectorAll:()=>[]},idCard:{classList:{contains:()=>true}},docProgress:{}};
 const bagPanel={innerHTML:'',classList:{contains:()=>true}};
 let pp={bagItems:['장갑','비밀 샘플','도시락'],bioSample:true},cost=0,chips=[];
 const api=new Function('state','buttons','$id','bagPanel','current','esc','spendTime','addChip','setInstrument',part+'return {recordDocument,documentNotesText,renderBag,revealBagItem,permitNumber,permitExpiry,clear:()=>{docNotes.clear();bagOpened.clear()}};')(state,buttons,id=>nodes[id],bagPanel,()=>pp,String,n=>{cost+=n},(...args)=>chips.push(args),()=>{});
 api.recordDocument('invalid','match');assert.equal(cost,0);
 api.recordDocument('photo','mismatch');api.recordDocument('photo','match');api.recordDocument('code','match');api.recordDocument('expiry','match');assert.equal(state.tests.doc,undefined);assert.equal(cost,0);
 api.recordDocument('district','mismatch');assert.equal(state.tests.doc,true);assert.equal(cost,2);assert.match(api.documentNotesText(),/거주지 불일치/);
 api.recordDocument('district','match');assert.equal(cost,2);assert.equal(chips.length,1);
 api.renderBag();assert.doesNotMatch(bagPanel.innerHTML,/비밀 샘플|도시락|장갑/);
 api.revealBagItem(1);assert.match(bagPanel.innerHTML,/비밀 샘플/);assert.doesNotMatch(bagPanel.innerHTML,/도시락|장갑|danger/);
 api.revealBagItem(1);assert.equal(cost,2);api.revealBagItem(0);assert.equal(state.tests.bag,undefined);
 api.revealBagItem(2);assert.equal(state.tests.bag,true);assert.equal(cost,5);assert.equal(chips.length,2);
 api.revealBagItem(2);assert.equal(cost,5);
 api.clear();state.tests={id:true};pp={bagItems:['다른 물품']};api.renderBag();assert.doesNotMatch(bagPanel.innerHTML,/다른 물품|비밀 샘플/);assert.equal(api.documentNotesText(),'');
 nodes.docCompare.hidden=true;api.recordDocument('photo','match');assert.equal(api.documentNotesText(),'');
 assert.match(api.permitNumber({},3,2),/^#17\d{4}-\d{2}$/);assert.equal(api.permitExpiry({docIssue:'expired'},3),3);
 for(const field of ['photo','code','expiry','district'])assert.ok(html.includes('data-doc-field="'+field+'"'));
 assert.ok(html.indexOf('id="deskPapers"')>html.indexOf('id="testStrip"'));
});

test('Q17 citizen stories are deterministic and do not reveal hidden infection or document results',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const part=game.slice(game.indexOf('const STORY_GROUPS='),game.indexOf('let activeStory='));
 const api=new Function(part+'return {citizenStory,citizenReaction,STORY_QUESTIONS};')();
 const roles=new Set(),purposes=new Set();
 for(const job of ['간호사','정비사','운송기사','연구원','학생','조리사']){
  for(let i=0;i<20;i++){
   const p={name:'가상 시민'+i,job,district:'D-7',cough:i%2===0};
   const story=api.citizenStory(p,3);
   assert.deepEqual(story,api.citizenStory(p,3));
   assert.deepEqual(story,api.citizenStory({...p,infected:true,forged:true,bioSample:true,temp:39.5,blood:true,uv:true,resp:true},3));
   assert.match(story.route,/D-7/);
   roles.add(story.role);purposes.add(story.purpose);
   assert.notEqual(api.citizenReaction('pass',story),api.citizenReaction('retest',story));
   assert.notEqual(api.citizenReaction('retest',story),api.citizenReaction('quarantine',story));
  }
 }
 assert.equal(roles.size,7);
 assert.ok(purposes.size>=12);
 for(const key of Object.keys(api.STORY_QUESTIONS))assert.ok(html.includes('data-interview="'+key+'"'));
 assert.doesNotMatch(game,/desk\.append\(\$id\('idCard'\)/);
 assert.match(game,/beginInterview\(pp,state\.weekIndex\)/);
});
test('Q17 interview notes are optional, case-scoped and cannot change the decision state',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const part=game.slice(game.indexOf('const STORY_GROUPS='),game.indexOf('const DOC_FIELDS='));
 const nodes={interview:{querySelectorAll:()=>[]},interviewRole:{},interviewLog:{replaceChildren(){},appendChild(){}}};
 const document={createElement:()=>({append(){}})};
 const state={started:true,locked:false,tests:{},score:7,time:20};
 const api=new Function('state','$id','document','clickSound',part+'return {beginInterview,askCitizen,notes:()=>Array.from(interviewNotes.entries())};')(state,id=>nodes[id],document,()=>{});
 api.beginInterview({name:'가상 시민 A',job:'학생',district:'A-1'},0);
 assert.equal(api.notes().length,1);
 api.askCitizen('health');api.askCitizen('health');api.askCitizen('pressure');api.askCitizen('unknown');assert.equal(api.notes().length,3);
 assert.deepEqual(state.tests,{});assert.equal(state.time,20);assert.equal(state.score,7);
 state.locked=true;api.askCitizen('route');assert.equal(api.notes().length,3);
 state.locked=false;api.beginInterview({name:'가상 시민 B',job:'간호사',district:'D-7'},1);assert.equal(api.notes().length,1);
});

test('Q17 UV sweep scans only touched regions once per gesture and releases on cancellation',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const fn=new Function('const PROBE_REGIONS={uv:["leftCheek","rightCheek","neck"]};'+game.slice(game.indexOf('function createUvSweep('),game.indexOf('function uvRegionAt('))+'return createUvSweep;')();
 const scans=[],captures=new Set(),classes=new Set();let active=true;
 const layer={classList:{add:k=>classes.add(k),remove:k=>classes.delete(k)},style:{setProperty(){}},getBoundingClientRect:()=>({left:0,top:0,width:100,height:100}),setPointerCapture:id=>captures.add(id),hasPointerCapture:id=>captures.has(id),releasePointerCapture:id=>captures.delete(id)};
 const sweep=fn(layer,(x,y)=>x<20?'leftCheek':x>80?'rightCheek':y>70?'neck':null,x=>scans.push(x),()=>active);
 const event=(x,y,id=1,button=0)=>({clientX:x,clientY:y,pointerId:id,button,isPrimary:true,preventDefault(){}});
 sweep.start(event(10,40));sweep.sample(event(11,40));sweep.sample(event(90,40,2));sweep.sample(event(50,80));sweep.end(event(90,40));
 assert.deepEqual(scans,['leftCheek','neck','rightCheek']);assert.equal(captures.size,0);assert.equal(classes.size,0);
 sweep.start(event(10,40,1,2));assert.equal(captures.size,0);
 sweep.start(event(50,40));sweep.cancel(event(50,40));sweep.sample(event(10,40));assert.equal(scans.length,3);
 sweep.start(event(10,40));active=false;sweep.sample(event(90,40));assert.equal(captures.size,0);assert.equal(scans.length,4);
 active=true;sweep.start(event(50,80));sweep.stop();assert.equal(captures.size,0);
 assert.match(game,/if\(tool!=='uv'\)uvSweep\.stop\(\)/);
});

test('Q17 CCTV floor uses all collision obstacle coordinates and compact state markers',()=>{
 const source=fs.readFileSync(path.join(gameDir,'surveillance-v11.js'),'utf8');
 const outbreak=fs.readFileSync(path.join(gameDir,'outbreak-v3.js'),'utf8');
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const bounds=source.slice(source.indexOf('const CAMP_OBSTACLES='),source.indexOf('const TASKS='));
 const art=source.slice(source.indexOf('function campFloorArt('),source.indexOf('function syncEntities('));
 const api=new Function('esc',bounds+art+'return {CAMP_OBSTACLES,campFloorArt,cctvMarker};')(String);
 const svg=api.campFloorArt(api.CAMP_OBSTACLES);
 assert.equal(api.CAMP_OBSTACLES.length,13);
 assert.equal((svg.match(/data-obstacle=/g)||[]).length,api.CAMP_OBSTACLES.length);
 for(const o of api.CAMP_OBSTACLES){
  const prefix='<g data-obstacle="'+o.label+'"><rect x="'+o.x*10+'" y="'+o.y*5+'" width="'+o.w*10+'" height="'+o.h*5+'"';
  assert.ok(svg.includes(prefix),o.label);
 }
 assert.match(svg,/viewBox="0 0 1000 500"/);
 assert.notEqual(api.cctvMarker('player','safe'),api.cctvMarker('player','bitten'));
 assert.notEqual(api.cctvMarker('player','safe'),api.cctvMarker('player','zombie'));
 assert.notEqual(api.cctvMarker('female','safe'),api.cctvMarker('soldier','safe'));
 assert.match(source,/img\.dataset\.artKey!==artKey/);
 assert.match(source,/campFloorArt\(CAMP_OBSTACLES\)/);
 assert.match(outbreak,/window\.Q17CitizenArt\(d,d\.status==='zombie'\)/);
 assert.match(outbreak,/name:p\.name,age:p\.age,sprite:p\.sprite/);
 assert.match(game,/name:pp\.name,age:pp\.age,sprite:pp\.sprite,job:pp\.job,district:pp\.district,infected:/);
 assert.match(game,/window\.Q17CitizenArt=\(person,zombie=false\)=>portrait\(person,person\.sprite,!!zombie\)/);
});

test('Q17 mandatory checklist exposes only known obligations and final week checks relevant evidence',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const part=game.slice(game.indexOf('function requiredChecks('),game.indexOf('function renderChecklist('));
 const api=new Function(part+'return {requiredChecks,visibleChecks};')();
 const pp={district:'A-1',cough:false,blood:true,resp:true,bagRequired:true,bloodRequired:true};
 assert.deepEqual(api.requiredChecks(pp,0),['temp']);
 assert.deepEqual(api.requiredChecks(pp,7),['uv','id','doc','blood','bag']);
 assert.deepEqual(api.visibleChecks(pp,7,{}).checks.map(x=>x.key),['uv','id','doc']);
 assert.equal(api.visibleChecks(pp,7,{}).pendingPermit,true);
 assert.deepEqual(api.visibleChecks(pp,7,{id:true}).checks.map(x=>x.key),['uv','id','doc','blood','bag']);
 assert.deepEqual(api.requiredChecks(pp,7,{blood:true}),['uv','id','doc','blood','bag','resp']);
 assert.deepEqual(api.requiredChecks({...pp,blood:false},7,{blood:true}),['uv','id','doc','blood','bag']);
 assert.ok(api.requiredChecks({...pp,cough:true},7).includes('temp'));
 assert.ok(!api.requiredChecks({...pp,cough:true},6).includes('temp'));
 assert.deepEqual(api.visibleChecks({...pp,infected:true,forged:true,bioSample:true,uv:true},7,{}),api.visibleChecks(pp,7,{}));
 assert.match(game,/requiredChecks\(current\(\),state.weekIndex,state.tests\)/);
 assert.match(html,/id="caseChecklist"/);
});
test('Q17 eight-week seeded campaign has sufficient mandatory blood kits and observable rule evidence',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const sys=fs.readFileSync(path.join(gameDir,'systems-v9.js'),'utf8');
 const getWeeks=new Function(game.slice(game.indexOf('function p('),game.indexOf('function $id('))+'return weeks;');
 const req=new Function(game.slice(game.indexOf('function requiredChecks('),game.indexOf('const CHECK_NAMES='))+'return requiredChecks;')();
 const costs={temp:2,uv:3,id:1,doc:2,blood:4,resp:3,bag:3};
 for(let i=0;i<30;i++){
  const window={};new Function('window','location','sessionStorage',sys)(window,{search:'?q17seed=regression-'+i},{getItem:()=>null,setItem(){}});
  const weeks=getWeeks();let count=0;
  weeks.forEach((w,wi)=>{
   const prep=window.Q17Systems.prepareWeek(w,wi);
   const available=w.bloodKits+(prep.bloodKitsDelta||0);
   let blood=0,time=0;
   for(const p of w.citizens){
    count++;const checks=req(p,wi),observed=req(p,wi,{blood:checks.includes('blood')});
    blood+=Number(checks.includes('blood'));time+=1+observed.reduce((sum,k)=>sum+costs[k],0);
    assert.ok(observed.every(k=>costs[k]));
    assert.ok(['pass','retest','quarantine'].includes(window.Q17Systems.evaluate(p,wi)));
    if(wi===7&&p.cough)assert.ok(observed.includes('temp')&&observed.includes('resp'));
    if(wi===7&&p.blood&&p.district!=='D-7')assert.ok(observed.includes('blood')&&observed.includes('resp'));
   }
   assert.ok(blood<=available+2,'mandatory kits exceed emergency reserve: week '+(wi+1));
   assert.ok(time<=w.time,'mandatory checks exceed shift time: week '+(wi+1));
  });
  assert.equal(count,62);
 }
});

test('Q17 linked citizen threads remember only prior decisions and remain separate from evidence',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const part=game.slice(game.indexOf('const STORY_GROUPS='),game.indexOf('let activeStory='));
 const api=new Function(part+'return {STORY_THREADS,threadAt,threadStory,rememberThread,threadReport,citizenStory};')();
 const ledger=new Map(),person={name:'이전 시민',job:'교사',district:'A-1',cough:false},next={...person,name:'다음 시민'};
 assert.equal(api.STORY_THREADS.length,3);
 const slots=new Set();
 for(const t of api.STORY_THREADS){
  for(const slot of [t.first,t.later,t.last])slots.add(slot.join(':'));
  for(const action of ['pass','retest','quarantine']){
   ledger.clear();
   const first=api.threadStory(person,...t.first,api.citizenStory(person,t.first[0]),ledger);
   assert.equal(first.threadStep,1);
   api.rememberThread(first,person,action,t.first[0],ledger);
   const later=api.threadStory(next,...t.later,api.citizenStory(next,t.later[0]),ledger);
   assert.equal(later.threadStep,2);
   assert.match(later.purpose,/이전 시민/);
   assert.match(later.purpose,action==='pass'?/통과 기록/:action==='retest'?/관찰실 접수/:/최종 격리 판정 기록/);
   assert.deepEqual(later,api.threadStory({...next,infected:true,forged:true,bioSample:true},...t.later,api.citizenStory({...next,infected:true},t.later[0]),ledger));
   api.rememberThread(later,next,'pass',t.later[0],ledger);
   const last=api.threadStory(person,...t.last,api.citizenStory(person,t.last[0]),ledger);
   assert.equal(last.threadStep,3);assert.match(last.purpose,/다음 시민/);
   assert.equal(api.threadReport(ledger).length,1);
  }
 }
 assert.equal(slots.size,9);
 ledger.clear();assert.deepEqual(api.threadReport(ledger),[]);
 const base=api.citizenStory(person,0);assert.deepEqual(api.threadStory(person,0,1,base,ledger),base);
 assert.match(game,/function restart\(\)\{threadLedger\.clear\(\)/);
});
test('Q17 inspection sounds use short local tones without continuous timers',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const part=game.slice(game.indexOf('function equipmentSound('),game.indexOf('function showMsg('));
 const calls=[];const play=new Function('tone',part+'return equipmentSound;')((...args)=>calls.push(args));
 for(const tool of ['temp','uv','resp','blood','paper','stamp'])play(tool);
 play('blood',true);play('unknown');
 assert.equal(calls.length,7);
 assert.notEqual(calls[3][0],calls[6][0]);
 assert.ok(calls.every(x=>x[1]<=.13&&x[3]<=.03));
 assert.doesNotMatch(part,/setInterval|setTimeout|fetch\(/);
});

test('Q17 live portraits vary body silhouettes and blink without changing static identity or hidden evidence',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const css=fs.readFileSync(path.join(gameDir,'inspection-desk.css'),'utf8');
 const portrait=new Function(game.slice(game.indexOf('function portrait('),game.indexOf('function loadCase('))+'return portrait;')();
 const builds=new Set(),expressions=new Set();
 for(let i=0;i<100;i++){
  const p={name:'가상 시민 '+i,age:20+i%41},sprite=['player','female','adventurer','soldier'][i%4];
  const still=decodeURIComponent(portrait(p,sprite)),live=decodeURIComponent(portrait(p,sprite,false,true));
  builds.add(still.match(/data-build="(\d)"/)[1]);
  assert.doesNotMatch(still,/q17-lids|@keyframes blink/);
  assert.match(live,/@keyframes blink/);
  assert.match(live,/prefers-reduced-motion:reduce/);
  assert.equal(live,decodeURIComponent(portrait({...p,infected:true,uv:true,blood:true,resp:true},sprite,false,true)));
  assert.equal(live.replace(/<g class="q17-lids"[\s\S]*?<\/g>/,''),still);
 }
 assert.equal(builds.size,4);
 assert.match(game,/img\.src=portrait\(pp,pp\.sprite,pp\.redEyes,true\)/);
 assert.match(css,/q17Breathe/);
 assert.match(css,/\.citizen:has\(\.probe-targets:not\(\[hidden\]\)\) \.body\{animation:none\}/);
});

test('Q17 mission targets use the same existing best ending thresholds and weekly guides',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const html=fs.readFileSync(path.join(gameDir,'격리구역 17.html'),'utf8');
 const outbreak=fs.readFileSync(path.join(gameDir,'outbreak-v3.js'),'utf8');
 const setup=game.slice(game.indexOf('const MISSION_TARGETS='),game.indexOf('let state='));
 const end=game.slice(game.indexOf('function endingData('),game.indexOf('const Q17_BEST_KEY='));
 const state={infection:8,trust:72,totalCases:50,totalCorrect:44};
 const api=new Function('state',setup+end+'return {missionStatus,endingData,guideMarkup,WEEK_GUIDES};')(state);
 assert.ok(api.missionStatus(state).checks.every(x=>x.met));
 assert.equal(api.endingData()[0],'철벽과 신뢰');
 for(const [key,bad,good] of [['infection',9,8],['trust',71,72],['totalCorrect',43,44]]){
  state[key]=bad;assert.ok(!api.missionStatus(state).checks.every(x=>x.met));assert.notEqual(api.endingData()[0],'철벽과 신뢰');state[key]=good;
 }
 assert.equal(api.missionStatus({...state,totalCases:0,totalCorrect:0}).accuracy,null);
 assert.equal(api.WEEK_GUIDES.length,8);
 for(let wi=0;wi<8;wi++)assert.match(api.guideMarkup(wi),/<ol><li>/);
 assert.match(html,/id="startBtnV2"/);assert.match(html,/id="campaignProgress"/);assert.match(html,/id="missionStatus"/);
 assert.ok(html.indexOf('id="instrumentLabel"')<html.indexOf('id="interview"'));
 assert.match(html,/href="#decisionPanel"/);assert.match(html,/href="#booth"/);
 assert.doesNotMatch(outbreak,/startForTutorial/);
 assert.match(game,/milestone\?\.\('q17_trust'/);
});
test('Q17 first-case practice follows outstanding visible checks without revealing a verdict',()=>{
 const game=fs.readFileSync(path.join(gameDir,'game-v2.js'),'utf8');
 const practice=game.slice(game.indexOf('const PRACTICE_ACTIONS='),game.indexOf('function renderPractice('));
 const req=game.slice(game.indexOf('function requiredChecks('),game.indexOf('function renderChecklist('));
 const hint=new Function(req+practice+'return practiceHint;')();
 const p={district:'A-1',cough:false,bloodRequired:false,bagRequired:false};
 assert.match(hint(p,0,{}),/이마/);
 assert.match(hint(p,0,{temp:true}),/판정 도장/);
 assert.equal(hint({...p,infected:true,forged:true,uv:true,blood:true},0,{}),hint(p,0,{}));
 assert.match(hint(p,1,{temp:true}),/UV/);
});

test('Q17 facility overview prioritizes observable danger and completed processing without hidden infection',()=>{
 const o=fs.readFileSync(path.join(gameDir,'outbreak-v3.js'),'utf8');
 const surv=fs.readFileSync(path.join(gameDir,'surveillance-v11.js'),'utf8');
 const overview=new Function(o.slice(o.indexOf('function isolationOverview('),o.indexOf('function renderIsolation('))+'return isolationOverview;')();
 const cap={A:4,B:2},person=(status,room='A')=>({status,room});
 const empty=overview([],cap);assert.equal(empty.ready,0);assert.match(empty.priority,/안정적/);
 const waiting=[person('testing'),person('exposed')];
 assert.equal(overview(waiting,cap).pending,2);
 assert.deepEqual(overview(waiting,cap),overview(waiting.map(x=>({...x,infectedAtEntry:true,acquired:true})),cap));
 const full=[person('testing'),person('testing'),person('testing'),person('testing')];
 assert.equal(overview(full,cap).aFull,true);assert.match(overview(full,cap).priority,/만실/);
 const ready=[person('cleared'),person('security'),person('testing')];
 assert.equal(overview(ready,cap).ready,2);assert.match(overview(ready,cap).priority,/퇴실/);
 assert.match(overview([person('positive'),...ready],cap).priority,/B실로 분리/);
 assert.match(overview([person('positive'),person('positive','B'),person('turning','B')],cap).priority,/B실이 만실/);
 assert.match(overview([person('zombie','B'),...ready],cap).priority,/좀비화 경보/);
 assert.match(o,/room\.dataset\.rendered!==next/);
 assert.match(o,/replacement\.focus\(\{preventScroll:true\}\)/);
 assert.match(surv,/isoReady\?'처리 '/);
 assert.match(surv,/currentView=isoOpen\?'isolation':campOpen\?'camp':'station'/);
});
