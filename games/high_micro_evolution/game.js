(() => {
'use strict';

const $ = id => document.getElementById(id);
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const lerp = (a,b,t) => a+(b-a)*t;
const TAU = Math.PI*2;
const rand = (a=1,b=0) => b + Math.random()*(a-b);
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const dist2 = (a,b) => { const x=wrappedDelta(a.x,b.x,WORLD.w),y=wrappedDelta(a.y,b.y,WORLD.h); return x*x+y*y; };
const angleDiff = (a,b) => Math.atan2(Math.sin(a-b),Math.cos(a-b));

const BIOMES = [
  {id:'pond',icon:'☀️',name:'햇빛 연못',desc:'라크리마리아와 버사리아가 짚신벌레를 사냥해요.',color:['#0c5d67','#153d52'],env:{light:92,temp:64,oxygen:78,salt:12,food:80,current:18,turbidity:28}},
  {id:'swamp',icon:'🌿',name:'탁한 습지',desc:'다세포 동물 플라나리아가 먹이 조각을 찾아 활주해요.',color:['#374d2b','#182f2d'],env:{light:42,temp:72,oxygen:36,salt:16,food:88,current:10,turbidity:91}},
  {id:'coast',icon:'🌊',name:'얕은 바다',desc:'빛은 충분하지만 파도와 물살이 강해요.',color:['#075b83','#092f59'],env:{light:77,temp:58,oxygen:83,salt:78,food:66,current:76,turbidity:35}},
  {id:'deep',icon:'🌌',name:'심해',desc:'빛이 거의 없어 화학 신호와 진동이 생존의 단서가 됩니다.',color:['#051936','#050d21'],env:{light:5,temp:22,oxygen:48,salt:73,food:34,current:28,turbidity:18}},
  {id:'vent',icon:'♨️',name:'열수구',desc:'뜨겁고 화학물질이 풍부한 극한 환경입니다.',color:['#402023','#0a1a22'],env:{light:3,temp:96,oxygen:27,salt:72,food:58,current:55,turbidity:62}},
  {id:'ice',icon:'❄️',name:'빙하 아래',desc:'차갑고 먹이가 적어 에너지 절약이 중요해요.',color:['#235477','#0a2746'],env:{light:31,temp:5,oxygen:88,salt:66,food:27,current:34,turbidity:16}},
  {id:'salt',icon:'🧂',name:'고염 호수',desc:'염도가 매우 높아 튼튼한 막과 삼투 조절이 중요해요.',color:['#57517c','#243653'],env:{light:82,temp:61,oxygen:57,salt:98,food:38,current:8,turbidity:24}}
];

const PARTS = {
  primitiveMouth:{id:'primitiveMouth',cat:'먹이',icon:'◌',name:'원시 섭식구',cost:0,external:true,max:1,starter:true,desc:'작은 영양 입자를 조금씩 흡수하는 초기 기관이에요.',science:'초기의 단순한 섭식은 특정 먹이에 고도로 특화되지 않습니다. 진화가 진행되면 포식·여과·광합성·기생처럼 서로 다른 전략이 더 효율적이 됩니다.'},
  predatorMouth:{id:'predatorMouth',cat:'먹이',icon:'🦷',name:'포식 입',cost:10,external:true,max:2,desc:'떠다니는 먹이보다 다른 생물을 사냥할 때 훨씬 큰 성장을 얻어요.',science:'포식자는 다른 생물을 먹어 유기물에서 에너지를 얻습니다. 입의 위치가 진행 방향과 잘 맞을수록 사냥하기 편해집니다.'},
  filter:{id:'filter',cat:'먹이',icon:'🪭',name:'여과기관',cost:10,external:true,max:3,desc:'플랑크톤 군집 안에서 작은 입자를 빠르게 걸러 생체량을 만들어요.',science:'여과섭식은 물을 통과시키며 작은 먹이 입자를 걸러 먹는 방식입니다. 먹이가 밀집된 곳을 찾는 것이 중요합니다.'},
  chloroplast:{id:'chloroplast',cat:'먹이',icon:'🌱',name:'광합성체',cost:14,external:false,max:4,desc:'밝은 수역에 머물면 에너지뿐 아니라 생체량도 꾸준히 만들어요.',science:'광합성 생물은 빛 에너지를 이용해 유기물을 만듭니다. 빛이 부족하면 같은 기관도 큰 도움이 되지 않습니다.'},
  parasite:{id:'parasite',cat:'먹이',icon:'🪝',name:'기생 흡착기',cost:14,external:true,max:2,desc:'큰 숙주에 달라붙어 에너지와 생체량을 지속적으로 빼앗아요.',science:'기생은 숙주에게서 자원이나 영양을 얻는 생활 방식입니다. 숙주와 가까이 붙어 있어야 합니다.'},

  flagellum:{id:'flagellum',cat:'이동',icon:'〰️',name:'편모',cost:8,external:true,max:6,desc:'긴 채찍 모양 기관. 뒤쪽에 달수록 직진 추진력이 커져요.',science:'편모는 회전하거나 휘어지며 세포를 추진합니다. 이 게임에서는 배치 방향이 추진 효율에 영향을 줍니다.'},
  cilia:{id:'cilia',cat:'이동',icon:'≋',name:'섬모',cost:9,external:true,max:6,desc:'짧은 털을 움직여 방향 전환과 미세 이동을 도와요.',science:'섬모는 짧은 털 모양 구조가 함께 움직여 이동과 물질 운반을 돕습니다.'},
  pseudopod:{id:'pseudopod',cat:'이동',icon:'🫧',name:'위족',cost:12,external:true,max:3,desc:'몸을 늘여 움직이고 가까운 먹이를 감싸 먹기 쉬워져요.',science:'아메바처럼 세포질을 한쪽으로 내밀어 만드는 돌기를 위족이라고 합니다. 이동과 포식에 함께 쓰일 수 있습니다.'},
  anchor:{id:'anchor',cat:'이동',icon:'⚓',name:'부착기관',cost:10,external:true,max:2,desc:'물살에 밀리는 힘을 줄이고 잠깐 고정할 수 있어요.',science:'많은 미생물은 표면에 달라붙어 물살에 휩쓸리는 것을 줄입니다.'},

  eyespot:{id:'eyespot',cat:'감각',icon:'👁️',name:'광수용기',cost:8,external:true,max:4,desc:'1개만 있어도 현재 밝기를 느끼고, 2개부터는 밝기 차이를 비교해 더 밝은 방향까지 알아내요.',science:'광수용 구조는 빛의 세기에 반응할 수 있습니다. 여러 수용기가 서로 다른 방향의 빛을 비교하면 빛이 강한 쪽을 더 잘 구별할 수 있습니다.'},
  chemo:{id:'chemo',cat:'감각',icon:'👃',name:'화학수용체',cost:8,external:true,max:4,desc:'먹이와 생물이 남기는 화학 신호를 멀리서 찾아요.',science:'세포도 주변 화학물질의 농도 차이를 감지해 먹이나 위험 쪽으로 이동하거나 피할 수 있습니다.'},
  mechano:{id:'mechano',cat:'감각',icon:'👂',name:'기계수용체',cost:10,external:true,max:4,desc:'물의 진동으로 가까워지는 큰 생물을 미리 느껴요.',science:'기계수용은 압력·진동·늘어남 같은 물리적 변화를 감지하는 방식입니다. 귀의 먼 조상 기능과 연결해 생각할 수 있습니다.'},
  tactile:{id:'tactile',cat:'감각',icon:'✋',name:'촉각섬모',cost:7,external:true,max:6,desc:'아주 가까운 물체와 물살 변화를 빠르게 알아차려요.',science:'세포막과 섬모는 접촉이나 흐름 변화에 반응할 수 있습니다. 가까운 위험을 알아차리는 데 유리합니다.'},
  thermo:{id:'thermo',cat:'감각',icon:'🌡️',name:'온도수용체',cost:8,external:false,max:2,desc:'위험한 온도 구역에서 경고를 받고 적응력이 좋아져요.',science:'생물은 온도 변화에 따라 단백질 작동과 대사 속도가 달라집니다. 온도를 감지하고 반응하는 것은 중요한 생존 전략입니다.'},
  electro:{id:'electro',cat:'감각',icon:'⚡',name:'전기 감각',cost:16,external:true,max:2,desc:'가까운 생물의 미세한 전기 변화를 감지해요.',science:'일부 동물은 전기장을 감지합니다. 게임에서는 진화가 많이 진행된 감각 계열의 특수 기관으로 단순화했습니다.'},

  membrane:{id:'membrane',cat:'방어',icon:'🛡️',name:'두꺼운 막',cost:10,external:false,max:4,desc:'공격과 염도 변화에 강해지지만 몸이 조금 무거워져요.',science:'세포막은 물질 출입을 조절합니다. 실제 생물의 세포벽·막 조성 변화처럼 환경에 대한 보호 기능을 게임식으로 단순화했습니다.'},
  spike:{id:'spike',cat:'방어',icon:'🔺',name:'가시',cost:10,external:true,max:6,desc:'몸에 부딪힌 포식자에게 피해를 주고 접근을 어렵게 해요.',science:'가시와 돌기는 포식자가 삼키거나 접근하기 어렵게 만드는 방어 형질이 될 수 있습니다.'},
  toxin:{id:'toxin',cat:'방어',icon:'☠️',name:'독소낭',cost:14,external:false,max:3,desc:'특수 행동으로 주변에 독소를 방출할 수 있어요.',science:'미생물도 다른 생물의 성장을 억제하거나 공격하는 화학물질을 만들 수 있습니다.'},
  camouflage:{id:'camouflage',cat:'방어',icon:'🫥',name:'위장색소',cost:12,external:false,max:3,desc:'가만히 있으면 포식자가 나를 알아채기 어려워져요.',science:'몸의 색이나 투명도는 배경과 비슷해져 발견될 가능성을 낮추는 데 도움이 될 수 있습니다.'},

  adhesion:{id:'adhesion',cat:'군체',icon:'🔗',name:'세포 접착',cost:18,external:false,max:1,desc:'분열한 세포가 떨어지지 않고 서로 붙어 있을 수 있게 해요.',science:'다세포성으로 가는 중요한 변화 중 하나는 세포들이 서로 붙어 협력할 수 있게 되는 것입니다.'},
  signaling:{id:'signaling',cat:'군체',icon:'📡',name:'세포간 신호',cost:22,external:false,max:1,requires:'adhesion',desc:'붙어 있는 세포들이 화학 신호를 주고받아 함께 반응해요.',science:'세포간 신호 전달은 여러 세포가 환경 변화에 맞춰 행동을 조절하고 협력하는 데 중요합니다.'},
  differentiation:{id:'differentiation',cat:'군체',icon:'🧩',name:'세포 분화',cost:28,external:false,max:1,requires:'signaling',desc:'모든 세포가 같은 일을 하지 않고 서로 다른 역할을 맡기 시작해요.',science:'다세포 생물에서는 세포가 서로 다른 구조와 기능을 갖도록 분화해 조직과 기관의 바탕을 만듭니다.'},

  bodyAxis:{id:'bodyAxis',cat:'조직',icon:'↔️',name:'몸의 앞뒤 축',cost:26,external:false,max:1,requires:'differentiation',colonyOnly:true,desc:'몸의 앞과 뒤가 구분되어 세포를 위치에 따라 다르게 배치할 수 있어요.',science:'초기 다세포 생물의 발달에서는 몸의 축과 위치 정보가 생겨 세포들이 어디에서 어떤 역할을 맡을지 정하는 데 도움이 됩니다.'},
  epithelium:{id:'epithelium',cat:'조직',icon:'🫧',name:'상피 조직',cost:30,external:false,max:1,requires:'bodyAxis',colonyOnly:true,desc:'바깥 세포들이 이어져 몸의 경계를 만들고 내부 세포를 보호해요.',science:'상피 조직은 세포들이 촘촘히 연결되어 몸의 표면이나 내부 공간의 경계를 만드는 기본 조직입니다.'}
};

const CATS = ['먹이','이동','감각','방어','군체','조직'];
const TISSUE_ROLES=Object.freeze({
  general:{name:'일반세포',icon:'○',color:'#7ccfc6',desc:'아직 특정 기능에 특화되지 않은 세포'},
  sensory:{name:'감각세포',icon:'👁',color:'#d9ff7e',desc:'감각 범위를 넓혀 주변 변화를 빨리 알아차림'},
  motor:{name:'운동세포',icon:'〰',color:'#73d9ff',desc:'수축과 추진을 도와 이동과 회전을 강화'},
  digestive:{name:'소화세포',icon:'◉',color:'#ffcf78',desc:'먹이에서 더 많은 생체량을 흡수'},
  protective:{name:'보호세포',icon:'⬡',color:'#b6c8ff',desc:'몸의 표면을 단단하게 해 피해를 줄임'},
  photo:{name:'광합성세포',icon:'🌱',color:'#9bf47c',desc:'광합성체가 있을 때 빛으로 만드는 생체량을 강화'}
});
const TISSUE_CELL_COUNT=7;
const BODY_SHAPES=Object.freeze({
  round:{name:'둥근형',x:1,y:1},
  oval:{name:'타원형',x:1.18,y:.82},
  long:{name:'유선형',x:1.48,y:.66},
  amoeba:{name:'아메바형',x:1.12,y:.88}
});
const BODY_PATTERNS=Object.freeze({
  none:'무늬 없음',spots:'반점',stripes:'줄무늬',glow:'발광 테두리'
});
const BODY_SYMMETRY=Object.freeze({
  bilateral:'좌우대칭',radial:'방사대칭',asymmetric:'비대칭'
});
const COLONY_PATH=['adhesion','signaling','differentiation'];
const CAMERA_ZOOM = 1.55;
const WORLD = {w:2300,h:1650};
const SAVE_KEY = window.KidscadeGame?.storageKey?.('high_micro_evolution','save') || 'kidscade_game_v1:high_micro_evolution:save';

let canvas,ctx,dpr=1,viewW=0,viewH=0,last=0,raf=0;
let running=false,paused=false,toastTimer=0,eventTimer=0,senseTimer=0;
let selectedBiome=BIOMES[0],selectedPart=null,activeTab='먹이',editorSnapshot=null,organStyleSlot=-1,selectedTissueCell=0;
let keys={},pointerTarget=null,joy={active:false,x:0,y:0,pid:null};
let foods=[],creatures=[],lightPatches=[],foodClusters=[],biomeProps=[],ripples=[],particles=[];
let baseEnv={...BIOMES[0].env},env={...BIOMES[0].env};
let eventDelta={},eventDuration=0;
let state = {
  generation:1,generationClock:0,eventClock:0,dna:4,score:0,survival:0,
  player:null,mission:0,discovered:{},facts:{},started:false,reproductions:0,
  activeEvent:null,activeEventLife:0,editorMode:null
};

function freshPlayer(){
  const slots=Array(12).fill(null);
  slots[0]='primitiveMouth';
  slots[6]='flagellum';
  return {x:WORLD.w/2,y:WORLD.h/2,vx:0,vy:0,angle:0,radius:30,energy:100,health:100,biomass:0,
    slots,inside:{chloroplast:0,thermo:0,membrane:0,toxin:0,camouflage:0,adhesion:0,signaling:0,differentiation:0},
    appearance:{shape:'oval',symmetry:'bilateral',base:'#29b5a7',accent:'#8cffe9',pattern:'none',opacity:1,length:1,width:1},
    slotMeta:Array.from({length:12},()=>({scale:1,twist:0})),stage:'unicellular',
    tissueRoles:Array(TISSUE_CELL_COUNT).fill('general'),
    pulseCd:0,biteCd:0,attached:null,lastMove:0,feedFlash:0,divisionFx:0,feedAudioCd:0,hurtAudioCd:0};
}
function resetState(){
  state={generation:1,generationClock:0,eventClock:0,dna:4,score:0,survival:0,player:freshPlayer(),mission:0,discovered:{},facts:{},started:true,reproductions:0,activeEvent:null,activeEventLife:0,editorMode:null};
}
function countPart(type,p=state.player){
  return p.slots.filter(x=>x===type).length + Number(p.inside[type]||0);
}
function allParts(p=state.player){
  const out={};
  p.slots.forEach(x=>{if(x)out[x]=(out[x]||0)+1});
  Object.entries(p.inside).forEach(([k,v])=>{if(v)out[k]=(out[k]||0)+v});
  return out;
}
function externalAngle(index){ return index/12*TAU; }
function ensureMorphology(p=state.player){
  if(!p)return;
  p.appearance={shape:'oval',symmetry:'bilateral',base:'#29b5a7',accent:'#8cffe9',pattern:'none',opacity:1,length:1,width:1,...(p.appearance||{})};
  if(!BODY_SHAPES[p.appearance.shape])p.appearance.shape='oval';
  if(!BODY_PATTERNS[p.appearance.pattern])p.appearance.pattern='none';
  if(!BODY_SYMMETRY[p.appearance.symmetry])p.appearance.symmetry='bilateral';
  p.slotMeta=Array.from({length:12},(_,i)=>({scale:1,twist:0,...((p.slotMeta||[])[i]||{})}));
  p.stage=p.stage||'unicellular';
  p.inside={chloroplast:0,thermo:0,membrane:0,toxin:0,camouflage:0,adhesion:0,signaling:0,differentiation:0,bodyAxis:0,epithelium:0,...(p.inside||{})};
  p.tissueRoles=Array.from({length:TISSUE_CELL_COUNT},(_,i)=>TISSUE_ROLES[(p.tissueRoles||[])[i]]?(p.tissueRoles||[])[i]:'general');
}
function colonyProgress(p=state.player){ ensureMorphology(p);return COLONY_PATH.reduce((n,id)=>n+(countPart(id,p)>0?1:0),0); }
function colonyReady(p=state.player){ return colonyProgress(p)===COLONY_PATH.length; }
function tissueCounts(p=state.player){
  ensureMorphology(p);const out={general:0,sensory:0,motor:0,digestive:0,protective:0,photo:0};
  p.tissueRoles.forEach(role=>out[role]=(out[role]||0)+1);return out;
}
function specializedTissueCount(p=state.player){const c=tissueCounts(p);return TISSUE_CELL_COUNT-(c.general||0);}
function specializedTissueTypes(p=state.player){const c=tissueCounts(p);return Object.entries(c).filter(([k,v])=>k!=='general'&&v>0).length;}
function tissueEditorUnlocked(p=state.player){return p?.stage!=='unicellular'&&countPart('bodyAxis',p)>0&&countPart('epithelium',p)>0;}
function tissuePlacementBonuses(p=state.player){
  ensureMorphology(p);const r=p.tissueRoles;
  return {
    sensoryFront:(r[0]==='sensory'?1:0)+(r[1]==='sensory'?.35:0)+(r[2]==='sensory'?.35:0),
    motorRear:(r[5]==='motor'?1:0)+(r[6]==='motor'?1:0)+(r[3]==='motor'?.25:0)+(r[4]==='motor'?.25:0),
    digestiveCore:(r[3]==='digestive'?1:0)+(r[4]==='digestive'?1:0)+(r[1]==='digestive'?.3:0)+(r[2]==='digestive'?.3:0),
    protectiveSurface:[0,1,2,5,6].reduce((n,i)=>n+(r[i]==='protective'?1:0),0)
  };
}
function multicellularReady(p=state.player){return p?.stage==='colony'&&tissueEditorUnlocked(p)&&specializedTissueCount(p)>=4&&specializedTissueTypes(p)>=2;}
function stageLabel(p=state.player){
  if(p?.stage==='multicellular')return '초기 다세포';
  if(p?.stage==='colony')return '군체';
  return '단세포';
}
function bodyExtents(appearance){
  const app=appearance||{shape:'oval',length:1,width:1},shape=BODY_SHAPES[app.shape]||BODY_SHAPES.oval;
  return {x:shape.x*clamp(Number(app.length)||1,.7,1.45),y:shape.y*clamp(Number(app.width)||1,.7,1.45)};
}
function toast(msg){
  const el=$('toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);
  toastTimer=setTimeout(()=>el.classList.remove('show'),1800);
}
const AUDIO_KEYS=Object.freeze({
  click:'ui.click',
  select:'ui.select',
  confirm:'ui.confirm',
  error:'ui.error',
  eat:'collect.coin_pickup',
  reward:'collect.coin_drop',
  bite:'combat.impact_heavy',
  hurt:'combat.hurt_grunt',
  dash:'combat.projectile_whoosh',
  event:'ui.open',
  generation:'ui.confirm'
});
const GAME_AUDIO_KEYS=[...new Set([...Object.values(AUDIO_KEYS),'ambient.underwater'])];
let ambienceHandle=null,ambienceToken=0;
function audioApi(){ return window.KidscadeAudio||null; }
function sound(name,options={}){
  const key=AUDIO_KEYS[name]||name;
  try{return audioApi()?.play?.(key,options)?.catch?.(()=>{})}catch(_){}
}
function preloadAudio(){
  try{return audioApi()?.preload?.(GAME_AUDIO_KEYS)?.catch?.(()=>{})}catch(_){}
}
function stopAmbience(){
  ambienceToken++;
  try{ambienceHandle?.stop?.()}catch(_){}
  ambienceHandle=null;
}
async function startAmbience(){
  const audio=audioApi();if(!audio?.play)return;
  stopAmbience();const token=ambienceToken;
  const volume=selectedBiome.id==='deep'?0.18:selectedBiome.id==='vent'?0.15:selectedBiome.id==='coast'?0.13:0.10;
  const rate=selectedBiome.id==='deep'?0.92:selectedBiome.id==='ice'?1.05:1;
  try{
    const handle=await audio.play('ambient.underwater',{loop:true,volume,rate});
    if(token!==ambienceToken){handle?.stop?.();return}
    ambienceHandle=handle?.ok?handle:null;
  }catch(_){}
}
function sdkStart(){ try{window.KidscadeGame&&KidscadeGame.start({mode:'microbe-evolution',biome:selectedBiome.id})}catch(_){} }
function sdkScore(){ try{window.KidscadeGame&&KidscadeGame.score(Math.round(state.score))}catch(_){} }

function buildBiomeCards(){
  const grid=$('biomeGrid');grid.innerHTML='';
  BIOMES.forEach(b=>{
    const btn=document.createElement('button');btn.className='biome-card';btn.type='button';
    const avg=Math.round((b.env.light+b.env.food+b.env.oxygen)/3/20);
    btn.innerHTML='<span class="icon">'+b.icon+'</span><b>'+b.name+'</b><small>'+b.desc+'</small><div class="mini-bars">'+Array.from({length:5},(_,i)=>'<i class="'+(i<avg?'on':'')+'"></i>').join('')+'</div>';
    btn.addEventListener('click',()=>startGame(b));
    grid.appendChild(btn);
  });
}
function toggleBiomePanel(){ $('biomePanel').classList.toggle('hidden'); }
function randomBiome(){ startGame(pick(BIOMES)); }

function startGame(biome){
  selectedBiome=biome;
  resetState();
  baseEnv={...biome.env};env={...baseEnv};eventDelta={};eventDuration=0;
  $('startScreen').classList.add('hidden');$('gameScreen').classList.remove('hidden');$('editorScreen').classList.add('hidden');
  resize();
  setupWorld();
  stockPond();
  refreshHud(true);
  running=true;paused=false;last=performance.now();
  sdkStart();
  reportJournal();
  preloadAudio();sound('confirm',{volume:.20,rate:1.04});startAmbience();
  cancelAnimationFrame(raf);
  requestAnimationFrame(()=>{ resize(); last=performance.now(); raf=requestAnimationFrame(loop); });
  toast(biome.icon+' '+biome.name+' — 환경을 읽고 살아남아 보세요!');
}
function goHome(){
  running=false;cancelAnimationFrame(raf);stopAmbience();sound('click',{volume:.16});
  $('gameScreen').classList.add('hidden');$('editorScreen').classList.add('hidden');$('startScreen').classList.remove('hidden');
}

function setupWorld(){
  foods=[];creatures=[];lightPatches=[];foodClusters=[];biomeProps=[];ripples=[];particles=[];
  state.player.x=WORLD.w/2;state.player.y=WORLD.h/2;
  const patchCount=selectedBiome.id==='deep'||selectedBiome.id==='vent'?4:6;
  for(let i=0;i<patchCount;i++)lightPatches.push({x:rand(WORLD.w-320,160),y:rand(WORLD.h-320,160),r:rand(330,190),strength:rand(1,.55)});
  buildBiomeProps();
  buildFoodClusters();

  const foodN=Math.round(46+env.food*.42);
  for(let i=0;i<foodN;i++){
    if(i<18){
      const a=rand(TAU),d=rand(470,110);
      spawnFood(i%3===0?'nutrient':'plankton',(state.player.x+Math.cos(a)*d+WORLD.w)%WORLD.w,(state.player.y+Math.sin(a)*d+WORLD.h)%WORLD.h);
    }else spawnFood();
  }

  for(let i=0;i<40;i++){
    if(i<12){
      const a=rand(TAU),d=rand(650,220);
      spawnCreature(i%6,(state.player.x+Math.cos(a)*d+WORLD.w)%WORLD.w,(state.player.y+Math.sin(a)*d+WORLD.h)%WORLD.h);
    }else spawnCreature(i%6);
  }
}
function buildBiomeProps(){
  biomeProps=[];
  const types={
    pond:['plant','bubble','leaf'],swamp:['reed','debris','murk'],coast:['kelp','sand','bubble'],
    deep:['glow','rock','glow'],vent:['vent','rock','plume'],ice:['ice','bubble','crystal'],salt:['crystal','salt','salt']
  }[selectedBiome.id]||['bubble'];
  const count=selectedBiome.id==='deep'?58:46;
  for(let i=0;i<count;i++){
    biomeProps.push({x:rand(WORLD.w),y:rand(WORLD.h),type:pick(types),size:rand(32,10),phase:rand(TAU)});
  }
}
function buildFoodClusters(){
  foodClusters=[];
  const clusterCount=selectedBiome.id==='deep'||selectedBiome.id==='ice'?5:7;
  for(let i=0;i<clusterCount;i++){
    const roll=Math.random();
    let type=roll<.58?'plankton':roll<.9?'nutrient':'meat';
    if(selectedBiome.id==='deep'&&roll<.34)type='meat';
    if(selectedBiome.id==='pond'&&roll<.68)type='plankton';
    foodClusters.push({x:rand(WORLD.w),y:rand(WORLD.h),r:rand(250,130),type,strength:rand(1,.58),phase:rand(TAU)});
  }
}
function pickFoodCluster(type){
  const matches=foodClusters.filter(c=>!type||c.type===type);
  return pick(matches.length?matches:foodClusters);
}
function spawnFood(type,x,y){
  const roll=Math.random();
  type=type||(roll<.56?'plankton':roll<.88?'nutrient':'meat');
  if(x==null||y==null){
    const cluster=pickFoodCluster(type);
    if(cluster){
      const a=rand(TAU),d=Math.sqrt(Math.random())*cluster.r;
      x=(cluster.x+Math.cos(a)*d+WORLD.w)%WORLD.w;
      y=(cluster.y+Math.sin(a)*d+WORLD.h)%WORLD.h;
      type=cluster.type;
    }else{x=rand(WORLD.w);y=rand(WORLD.h)}
  }
  foods.push({x,y,type,r:type==='plankton'?4:type==='nutrient'?6:8,phase:rand(TAU)});
}
function speciesTemplate(seed){
  const diets=['grazer','filter','hunter','photo','scavenger','parasite'];
  const diet=diets[seed%diets.length];
  return {diet,speed:.7+(seed%3)*.18,armor:.5+(seed%4)*.13,sense:.7+(seed%5)*.12,toxin:seed%4===0?.6:0,photo:diet==='photo'?1:0,filter:diet==='filter'?1:0,gen:1};
}
function spawnCreature(seed=0,x,y){
  const traits=speciesTemplate(seed);
  let r=rand(42,18);
  if(traits.diet==='hunter')r=rand(52,28);
  if(traits.diet==='filter')r=rand(38,22);
  creatures.push({x:x==null?rand(WORLD.w):x,y:y==null?rand(WORLD.h):y,vx:0,vy:0,angle:rand(TAU),r,energy:100,health:100,species:seed,traits,age:0,flash:0});
}

function resize(){
  canvas=$('world');dpr=Math.min(2,window.devicePixelRatio||1);viewW=canvas.clientWidth;viewH=canvas.clientHeight;
  canvas.width=Math.round(viewW*dpr);canvas.height=Math.round(viewH*dpr);ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);
}
function wrappedDelta(v,center,size){
  let d=v-center;
  if(d>size/2)d-=size;
  if(d<-size/2)d+=size;
  return d;
}
function worldToScreen(x,y){
  const p=state.player;
  return {x:wrappedDelta(x,p.x,WORLD.w)*CAMERA_ZOOM+viewW/2,y:wrappedDelta(y,p.y,WORLD.h)*CAMERA_ZOOM+viewH/2};
}
function directionVector(from,to){
  const dx=wrappedDelta(to.x,from.x,WORLD.w),dy=wrappedDelta(to.y,from.y,WORLD.h);
  const d=Math.hypot(dx,dy)||1;
  return {x:dx/d,y:dy/d,d};
}
function screenToWorld(x,y){
  const p=state.player;
  return {x:(p.x+(x-viewW/2)/CAMERA_ZOOM+WORLD.w)%WORLD.w,y:(p.y+(y-viewH/2)/CAMERA_ZOOM+WORLD.h)%WORLD.h};
}

function movementStats(p=state.player){
  ensureMorphology(p);
  const parts=allParts(p);
  let thrust=0,side=0;
  p.slots.forEach((type,i)=>{
    const a=externalAngle(i);
    if(type==='flagellum'){
      const rear=(1+Math.cos(a-Math.PI))/2;
      thrust+=.38+.82*rear;side+=.22*(1-rear);
    }else if(type==='cilia'){ thrust+=.24;side+=.65; }
    else if(type==='pseudopod'){ thrust+=.18;side+=.28; }
  });
  let armor=1+(parts.membrane||0)*.22;
  let speed=(76+thrust*35)/armor;
  let turn=2.35+side*1.2+(parts.cilia||0)*.5;
  let sense=110+(parts.eyespot||0)*35+(parts.chemo||0)*48+(parts.mechano||0)*42+(parts.tactile||0)*18+(parts.electro||0)*45;
  const tissues=tissueCounts(p),placement=tissuePlacementBonuses(p);
  if(p.stage==='colony'){speed*=.9;turn*=.88;sense*=1.12;armor+=.28}
  if(p.stage==='multicellular'){
    speed*=.84*(1+(tissues.motor||0)*.075+placement.motorRear*.045);
    turn*=.8*(1+(tissues.motor||0)*.06+placement.motorRear*.025);
    sense*=1.18+(tissues.sensory||0)*.095+placement.sensoryFront*.055;
    armor+=.42+(tissues.protective||0)*.13+placement.protectiveSurface*.035;
  }
  return {speed,turn,sense,armor,thrust};
}
function lightAt(x,y){
  const ambient=env.light/100*(1-env.turbidity/100*.38)*.42;
  let best=ambient;
  for(const q of lightPatches){
    const d=Math.sqrt(dist2({x,y},q));
    if(d<q.r)best=Math.max(best,ambient+(1-d/q.r)*q.strength*(env.light/100)*(1-env.turbidity/100*.24)*.72);
  }
  return clamp(best,0,1);
}
function lightLevelLabel(percent){
  if(percent<12)return '거의 없음';
  if(percent<30)return '아주 어두움';
  if(percent<48)return '어두움';
  if(percent<67)return '보통';
  if(percent<84)return '밝음';
  return '매우 밝음';
}
function lightCompass(angle){
  if(angle==null)return '·';
  const arrows=['→','↘','↓','↙','←','↖','↑','↗'];
  return arrows[Math.round((((angle%TAU)+TAU)%TAU)/(TAU/8))%8];
}
function lightSenseData(p=state.player){
  const eyes=p?countPart('eyespot',p):0;
  const local=p?lightAt(p.x,p.y):0;
  const percent=Math.round(local*100);
  const range=eyes?210+eyes*175:0;
  let target=null,bestScore=0,distance=Infinity;
  if(p&&eyes>=2){
    for(const q of lightPatches){
      const d=Math.sqrt(dist2(p,q));
      const edge=Math.max(0,d-q.r);
      if(edge>range)continue;
      const score=(q.strength*env.light/100)/(1+edge/170);
      if(score>bestScore){bestScore=score;target=q;distance=d;}
    }
  }
  const angle=target?Math.atan2(wrappedDelta(target.y,p.y,WORLD.h),wrappedDelta(target.x,p.x,WORLD.w)):null;
  return {eyes,local,percent,label:lightLevelLabel(percent),range,target,distance,angle,arrow:lightCompass(angle)};
}
function reproductionRequirement(){
  const base=28+Math.min(42,(state.generation-1)*6);
  if(state.player?.stage==='multicellular')return base+34;
  if(state.player?.stage==='colony')return base+16;
  return base;
}
const firstDiets={
  predatorMouth:['포식','작은 생물을 정면으로 들이받아 물어요.'],
  filter:['여과','플랑크톤 무리 속을 헤엄치며 걸러 먹어요.'],
  chloroplast:['광합성','밝은 물에 머물면 빛으로 자라요.'],
  parasite:['기생','큰 생물 곁에 붙어서 양분을 얻어요.']
};
function hasGift(part){
  return state.player.freeDiet===part.id && countPart(part.id)===1;
}
function removeGiftIfLast(part){
  if(hasGift(part))state.player.freeDiet=null;
}
function partPurchaseCost(part){
  const owned=countPart(part.id);
  const duplicateScale=1+owned*.32;
  return Math.ceil(part.cost*duplicateScale)-(owned===0&&inspirationSource(part)?2:0);
}
function partRefundValue(part){
  if(part.starter||hasGift(part))return 0;
  return Math.max(1,Math.floor(part.cost*.45));
}
function reproductionProgress(){
  if(!state.player)return 0;
  const biomass=clamp(state.player.biomass/reproductionRequirement(),0,1);
  const energy=clamp(state.player.energy/78,0,1);
  return Math.min(biomass,energy);
}
function canReproduce(){
  return !!state.player&&state.player.biomass>=reproductionRequirement()&&state.player.energy>=78;
}
function updateEnvironment(dt){
  if(state.activeEventLife>0){
    state.activeEventLife=Math.max(0,state.activeEventLife-dt);
  }
  const fade=state.activeEventLife<=0?0:clamp(state.activeEventLife/Math.min(6,eventDuration||6),0,1);
  for(const key of Object.keys(baseEnv)){
    env[key]=clamp(baseEnv[key]+Number(eventDelta[key]||0)*fade,0,100);
  }
  if(state.activeEventLife<=0&&state.activeEvent){
    state.activeEvent=null;eventDelta={};eventDuration=0;refreshEnvBars();
  }
}
function salinityStress(){
  const membrane=countPart('membrane'),target=50+membrane*13;
  return Math.max(0,Math.abs(env.salt-50)-target*.55)/50;
}
function temperatureStress(){
  const thermo=countPart('thermo'),comfort=34+thermo*10;
  return Math.max(0,Math.abs(env.temp-55)-comfort)/50;
}
function inputVector(){
  let x=0,y=0;
  if(keys.ArrowLeft||keys.a||keys.A)x--;
  if(keys.ArrowRight||keys.d||keys.D)x++;
  if(keys.ArrowUp||keys.w||keys.W)y--;
  if(keys.ArrowDown||keys.s||keys.S)y++;
  if(joy.active){x=joy.x;y=joy.y}
  else if(pointerTarget){
    const dx=pointerTarget.x-viewW/2,dy=pointerTarget.y-viewH/2,d=Math.hypot(dx,dy);
    if(d>38){x=dx/d;y=dy/d}
  }
  const d=Math.hypot(x,y);return d>1?{x:x/d,y:y/d}:{x,y};
}

function updatePlayer(dt){
  const p=state.player,move=inputVector(),stats=movementStats(p),mag=Math.hypot(move.x,move.y);
  if(mag>.05){
    const target=Math.atan2(move.y,move.x),diff=angleDiff(target,p.angle);
    p.angle+=clamp(diff,-stats.turn*dt,stats.turn*dt);
    const align=Math.max(.15,Math.cos(angleDiff(target,p.angle)));
    const speed=stats.speed*align;
    p.vx=lerp(p.vx,Math.cos(p.angle)*speed,clamp(dt*4,0,1));
    p.vy=lerp(p.vy,Math.sin(p.angle)*speed,clamp(dt*4,0,1));
    p.lastMove=state.survival;
  }else{
    p.vx*=Math.pow(.1,dt);p.vy*=Math.pow(.1,dt);
  }
  const flow=env.current/100*28,flowA=.35+Math.sin(state.survival*.05)*.25;
  const anchor=countPart('anchor');
  const flowScale=Math.max(.08,1-anchor*.38);
  p.x+= (p.vx+Math.cos(flowA)*flow*flowScale)*dt;
  p.y+= (p.vy+Math.sin(flowA)*flow*.45*flowScale)*dt;
  p.x=(p.x+WORLD.w)%WORLD.w;p.y=(p.y+WORLD.h)%WORLD.h;

  const moving=Math.hypot(p.vx,p.vy)>15;
  let drain=.55+(moving?.42:0)+stats.thrust*.035;
  if(p.stage==='multicellular')drain+=.18+specializedTissueCount(p)*.018;
  drain += salinityStress()*.9 + temperatureStress()*.8;
  p.energy-=drain*dt;

  const chlor=countPart('chloroplast');
  if(chlor){
    const localLight=lightAt(p.x,p.y);
    const gain=chlor*localLight*1.35*dt;
    p.energy+=gain;
    const photoCells=tissueCounts(p).photo||0;
    const photoBiomass=gain*(.14+Math.min(.06,chlor*.015))*(1+photoCells*.095);
    p.biomass+=photoBiomass;state.dna+=photoBiomass*.012;
    if(gain>.35)state.score+=gain*.12;
  }

  const filter=countPart('filter');
  if(filter){
    const rr=38+filter*18;
    for(let i=foods.length-1;i>=0;i--){
      const f=foods[i];if(f.type!=='plankton')continue;
      if(dist2(p,f)<rr*rr){consumeFood(i,1.65+filter*.32,'filter');}
    }
  }

  if(p.attached){
    const c=p.attached;
    if(!creatures.includes(c)||dist2(p,c)>Math.pow(p.radius+c.r+24,2)){p.attached=null}
    else if(countPart('parasite')){
      const organs=countPart('parasite');
      const gain=organs*1.05*dt;
      p.energy+=gain;
      const digestive=tissueCounts(p).digestive||0,placement=tissuePlacementBonuses(p);
      p.biomass+=gain*.34*(p.stage==='multicellular'?1+digestive*.065+placement.digestiveCore*.035:1);
      c.health-=gain*.72;
      state.dna+=gain*.018;state.score+=gain*.3;
      if(Math.random()<dt*.8)particles.push({x:p.x,y:p.y,vx:rand(24,-24),vy:rand(24,-24),life:.45,color:'#ff9fca'});
    }
  }

  p.pulseCd=Math.max(0,p.pulseCd-dt);p.biteCd=Math.max(0,p.biteCd-dt);
  p.feedAudioCd=Math.max(0,p.feedAudioCd-dt);p.hurtAudioCd=Math.max(0,p.hurtAudioCd-dt);
  p.feedFlash=Math.max(0,p.feedFlash-dt*2.4);p.divisionFx=Math.max(0,p.divisionFx-dt);
  p.energy=clamp(p.energy,0,135);
  if(p.energy<=0)p.health-=7*dt; else if(p.energy>75&&p.health<100)p.health+=.9*dt;
  p.health=clamp(p.health,0,100);
  if(p.health<=0)respawnPlayer();

  const baseRadius=p.stage==='multicellular'?36:p.stage==='colony'?33:30;
  const growTarget=baseRadius+Math.min(24,Math.sqrt(Math.max(0,p.biomass))*2.1);
  p.radius=lerp(p.radius,growTarget,clamp(dt*.7,0,1));
}
function consumeFood(index,mult=1,why='primitive'){
  const f=foods[index],p=state.player;
  const base=f.type==='meat'?9:f.type==='nutrient'?6:4;
  let biomassScale=.42,dnaScale=.04,energyScale=1;
  if(why==='primitive'){biomassScale=.31;dnaScale=.026;energyScale=.75}
  else if(why==='filter'){biomassScale=.54;dnaScale=.032;energyScale=.92}
  else if(why==='pseudopod'){biomassScale=.45;dnaScale=.034;energyScale=.9}
  else if(why==='predatorLoose'){biomassScale=.25;dnaScale=.018;energyScale=.68}
  const digestive=tissueCounts(p).digestive||0,placement=tissuePlacementBonuses(p);
  const tissueAssimilation=p.stage==='multicellular'?1+digestive*.085+placement.digestiveCore*.045:1;
  p.energy+=base*mult*energyScale;p.biomass+=base*biomassScale*mult*tissueAssimilation;state.dna+=base*dnaScale*mult;state.score+=base*mult;p.feedFlash=.8;
  state.discovered.firstFood=1;
  if(p.feedAudioCd<=0){
    const rate=f.type==='meat'?.72:f.type==='nutrient'?.90:1.12;
    sound('eat',{volume:f.type==='meat'?.17:.12,rate,rateJitter:.045,cooldownMs:70});
    p.feedAudioCd=.075;
  }
  foods.splice(index,1);spawnFood();
  burst(f.x,f.y,f.type==='meat'?'#ff8eb0':'#b9ef78');
  if(why==='filter'&&!state.discovered.filter){state.discovered.filter=1;toast('여과섭식 성공! 작은 입자를 걸러 먹었어요.')}
}
function respawnPlayer(){
  state.player.health=100;state.player.energy=82;state.player.biomass*=.72;state.dna=Math.max(0,state.dna-4);
  state.player.x=WORLD.w/2;state.player.y=WORLD.h/2;sound('error',{volume:.18,rate:.78});toast('세포가 크게 손상되어 안전한 곳에서 다시 시작했어요. DNA 4를 잃었습니다.');
}

function updateFoods(dt){
  const flow=env.current/100*9;
  foods.forEach(f=>{
    f.phase+=dt;
    f.x=(f.x+Math.cos(f.phase*.3)*flow*dt+WORLD.w)%WORLD.w;
    f.y=(f.y+Math.sin(f.phase*.24)*flow*.5*dt+WORLD.h)%WORLD.h;
  });
  const p=state.player;
  const primitive=countPart('primitiveMouth'),predator=countPart('predatorMouth'),pseudo=countPart('pseudopod');
  if(primitive||predator||pseudo){
    for(let i=foods.length-1;i>=0;i--){
      const f=foods[i],rr=p.radius+f.r+4;
      if(dist2(p,f)>=rr*rr)continue;
      if(pseudo)consumeFood(i,1.05,'pseudopod');
      else if(predator&&(f.type==='meat'||f.type==='nutrient'))consumeFood(i,.72,'predatorLoose');
      else if(primitive&&(f.type==='plankton'||f.type==='nutrient'))consumeFood(i,.62,'primitive');
    }
  }
}
// Freshwater encounters use the existing population budget. Sizes are illustrative.
const pondForms={
  neck:['라크리마리아',27,'hunter','#85ffde','#126c80'],
  cup:['버사리아',39,'hunter','#ffdc93','#af484f'],
  flat:['플라나리아',31,'scavenger','#ffeab9','#96543f'],
  stentor:['나팔벌레',24,'filter','#8ff5ff','#205cbc'],
  bell:['종벌레',17,'filter','#fff3ae','#b67845'],
  wheel:['윤충',21,'filter','#ffdfad','#bb657f'],
  blob:['아메바',24,'grazer','#bdffbc','#3d9271'],
  hydra:['히드라',32,'hunter','#c5ff86','#4b9348'],
  bear:['물곰',26,'grazer','#ffecbd','#a77054'],
  slipper:['짚신벌레',13,'grazer','#c8eeff','#5472bc']
};
const pondNotes={
  neck:'가느다란 목을 길게 뻗어 끝으로 먹이를 잡아요.',
  cup:'넓은 입 안으로 작은 생물을 쓸어 넣어요.',
  flat:'배 쪽 섬모로 바닥을 미끄러지듯 움직여요.',
  slipper:'온몸의 짧은 섬모를 저으며 헤엄쳐요.',
  stentor:'자극을 받으면 나팔처럼 펼친 몸을 오므려요.',
  bell:'위험이 다가오면 긴 자루를 용수철처럼 감아요.',
  wheel:'머리의 섬모가 수레바퀴처럼 움직여 먹이를 모아요.',
  blob:'위족으로 몸의 모양을 바꾸며 먹이를 감싸요.',
  hydra:'한곳에 붙어 긴 촉수로 작은 동물을 붙잡아요.',
  bear:'발톱이 달린 여덟 다리로 천천히 걸어요.'
};
const animals=new Set(['flat','bear','wheel','hydra']);
const rooted=new Set(['bell','stentor','hydra']);
const journalKey=SAVE_KEY+':pond-v1';
const sightings=new Set();
let memoryOnly=false;
// Each observation inspires one part. These are game bonuses, not anatomical labels.
const inspiration={
  neck:'tactile',cup:'predatorMouth',flat:'eyespot',slipper:'cilia',
  stentor:'mechano',bell:'anchor',wheel:'filter',blob:'pseudopod',
  hydra:'toxin',bear:'membrane'
};
function reportJournal(){
  if(!sightings.size)return;
  window.KidscadeGame?.achievementProgress?.('high_micro_evolution.pond_3',Math.min(3,sightings.size));
  window.KidscadeGame?.achievementProgress?.('high_micro_evolution.pond_10',sightings.size);
}
function inspirationSource(part){
  for(const form of sightings)if(inspiration[form]===part.id)return pondForms[form][0];
  return '';
}
function readJournal(){
  try{
    const records=JSON.parse(localStorage.getItem(journalKey)||'[]');
    if(Array.isArray(records))for(const id of records)if(Object.hasOwn(pondForms,id))sightings.add(id);
  }catch{memoryOnly=true}
  $('journalCount').textContent=sightings.size+' / '+Object.keys(pondForms).length;
}
function observePond(){
  if(sightings.size===10)return;
  const before=sightings.size;
  for(const c of creatures){
    if(!c.form||sightings.has(c.form)||dist2(c,state.player)>145*145)continue;
    const q=worldToScreen(c.x,c.y);
    if(q.x<15||q.x>viewW-15||q.y<80||q.y>viewH-76)continue;
    sightings.add(c.form);
  }
  if(before===sightings.size)return;
  try{localStorage.setItem(journalKey,JSON.stringify([...sightings]))}catch{memoryOnly=true}
  $('journalCount').textContent=sightings.size+' / '+Object.keys(pondForms).length;
  reportJournal();
  $('journalBtn').classList.add('new-find');
}
function showJournal(){
  const list=$('journalList');
  list.replaceChildren();
  $('journalBtn').classList.remove('new-find');
  $('journalIntro').textContent=$('journalCount').textContent+' · 연못과 습지에서 3종, 10종을 관찰하면 업적을 얻어요. 같은 기관 중 첫 번째는 DNA 2 할인. '+(memoryOnly?'이번 실행 동안만 기록해요.':'이 브라우저에 저장돼요.');
  for(const [form,[name,r]] of Object.entries(pondForms)){
    const found=sightings.has(form),card=document.createElement('article');
    card.className=found?'observed':'unknown';
    card.innerHTML='<canvas width="240" height="144"></canvas><small>'+(animals.has(form)?'다세포 동물':'단세포 생물')+'</small><b>'+name+'</b><p>'+(found?pondNotes[form]:'아직 만나지 못했어요.')+'</p>';
    if(found){
      const part=PARTS[inspiration[form]],bonus=document.createElement('small');
      bonus.textContent='진화 혜택 · '+part.cat+' › '+part.name+' −2 DNA';
      card.append(bonus);
    }
    const old=ctx;
    try{
      ctx=card.querySelector('canvas').getContext('2d');
      drawPondForm({form,r,angle:0,phase:0,reach:r*2.9,sweep:-.18,fold:0},{x:form==='neck'?75:120,y:72},form==='neck'?43:form==='hydra'?40:51,true);
    }finally{ctx=old}
    list.append(card);
  }
  $('journal').showModal();
  $('journal').scrollTop=0;
}
function pondMotion(c,dp,dt){
  if(!rooted.has(c.form))return;
  if(c.form==='hydra')return;
  const alarm=dp<95;
  c.fold=lerp(c.fold,alarm?1:0,Math.min(1,dt*(alarm?18:2.2)));
  const shift=c.fold*c.r*(c.form==='bell'?1.68:.58);
  c.x=(c.baseX-shift*Math.cos(c.angle)+WORLD.w)%WORLD.w;
  c.y=(c.baseY-shift*Math.sin(c.angle)+WORLD.h)%WORLD.h;
}
function gatherFood(c,f,dt){
  if(!f||c.fold>.5)return;
  const v=directionVector(c,f);
  if(v.d>c.r*3.1)return;
  if(['wheel','stentor','bell'].includes(c.form)&&Math.abs(angleDiff(Math.atan2(v.y,v.x),c.angle))<1){
    f.x=(f.x-v.x*dt*47+WORLD.w)%WORLD.w;
    f.y=(f.y-v.y*dt*47+WORLD.h)%WORLD.h;
  }
}

function setPondForm(c,form){
  const [,r,diet]=pondForms[form];
  Object.assign(c,{form,r,fold:0,baseX:c.x,baseY:c.y,reach:0,sweep:0,digest:0,phase:rand(TAU)});
  Object.assign(c.traits,{diet,photo:0,filter:0,speed:form==='slipper' ? .58 : .4});
}
function stockPond(){
  if(!['pond','swamp'].includes(selectedBiome.id))return;
  for(const c of creatures){
    if(dist2(c,state.player)<260*260)c.x=(c.x+WORLD.w/2)%WORLD.w;
  }
  spawnFood('meat',state.player.x+57,state.player.y+95);
  const forms=['neck','cup','flat','slipper','slipper','slipper','neck','cup','flat','slipper','slipper','slipper','stentor','bell','wheel','blob','hydra','bear'];
  const sites=[[-154,-42,0],[169,27,Math.PI],[-90,95,-.1],[-77,-55,1],[108,12,2],[12,118,-2]];
  forms.forEach((form,i)=>{
    const c=creatures[i];
    if(i>=12){
      const a=(i-12)*TAU/6+.4;
      c.x=state.player.x+295*Math.cos(a);c.y=state.player.y+295*Math.sin(a);
      c.angle=a+Math.PI;
    }
    setPondForm(c,form);

    if(sites[i]){
      const [x,y,a]=sites[i];
      if(form==='neck')c.phase=.55;
      c.x=state.player.x+x;c.y=state.player.y+y;c.angle=a;
    }
  });
}
function pondForage(c,prey,dt){
  c.digest=Math.max(0,c.digest-dt);
  const t=state.survival+c.phase;
  if(c.form==='neck'){
    const wave=(1-Math.cos(t*3.4))*.5;
    c.reach=c.r*(.95+3.4*wave);
    c.sweep=Math.sin(t*4)*(prey ? .13 : .62);
  }
  if(!prey||c.digest>0)return;
  if(c.form==='hydra'){
    const v=directionVector(c,prey);
    if(v.d>c.r*2.12||Math.abs(angleDiff(Math.atan2(v.y,v.x),c.angle))>1.16)return;
    c.digest=2.2;c.energy+=16;burst(prey.x,prey.y,'#bcff84');
    respawnCreature(prey,prey.species);return;
  }
  const v=directionVector(c,prey);
  const a=angleDiff(Math.atan2(v.y,v.x),c.angle);
  if(c.form==='neck'){
    // Same endpoint as the rendered neck, including across world seams.
    if(Math.hypot(v.d*Math.cos(a)-c.reach*Math.cos(c.sweep),
      v.d*Math.sin(a)-c.reach*Math.sin(c.sweep))>prey.r+5)return;
  }else{
    if(Math.abs(a)>.76||v.d>c.r*2.25)return;
    const pull=Math.min(v.d,dt*131);
    prey.x=(prey.x-v.x*pull+WORLD.w)%WORLD.w;
    prey.y=(prey.y-v.y*pull+WORLD.h)%WORLD.h;
    if(v.d>c.r*.62+prey.r)return;
  }
  c.digest=2.2;c.energy+=16;
  burst(prey.x,prey.y,pondForms[c.form][3]);
  respawnCreature(prey,prey.species);
}

function drawPondForm(c,p,r,portrait=false){
  const [name,,,hi,lo]=pondForms[c.form],t=state.survival+c.phase;
  const flat=c.form==='flat',cup=c.form==='cup',neck=c.form==='neck';
  ctx.save();ctx.translate(p.x,p.y);ctx.rotate(c.angle);ctx.scale(r,r);
  ctx.lineCap='round';ctx.lineJoin='round';
  const oval=(x,y,w,h,color,angle=0)=>{
    ctx.fillStyle=color;ctx.beginPath();ctx.ellipse(x,y,w,h,angle,0,TAU);ctx.fill();
  };
  const stroke=(color,w)=>{ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()};
  const g=ctx.createLinearGradient(0,-.9,0,.9);
  g.addColorStop(0,hi);g.addColorStop(.43,lo+'df');g.addColorStop(.82,lo+'ac');g.addColorStop(1,hi);
  if(neck){
    ctx.save();ctx.rotate(c.sweep);
    const x=c.reach/c.r,b=.35*Math.sin(5*t);
    ctx.beginPath();ctx.moveTo(.45,0);ctx.bezierCurveTo(x*.54,b,x*.78,-b,x,0);
    stroke(lo,.21);stroke(hi,.13);stroke('#ffffffaa',.04);
    oval(x,0,.21,.15,hi);oval(x+.07,0,.09,.065,lo);
    ctx.restore();
  }
  const line=(x,y,u,v,color,width)=>{
    ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(u,v);stroke(color,width);
  };
  const fan=(x,y,size)=>{
    for(let i=-6;i<=6;i++){
      const a=i*.21,b=a+.31*Math.sin(t*14+i*.7);
      line(x+size*Math.cos(a),y+size*Math.sin(a),x+size*1.52*Math.cos(b),y+size*1.52*Math.sin(b),hi,.038);
    }
  };
  if(c.form==='bear'){
    for(let i=0;i<4;i++){
      const x=i*.47-.76;
      for(const side of [-1,1]){
        const step=Math.sin(t*6+i*2+side*1.57),end=x+.14*step;
        line(x,side*.27,end,side*.73,lo,.25);
        oval(end,side*.71,.13,.12,hi);
        for(let j=-1;j<=1;j++)line(end+j*.07,side*.76,end+j*.085-.055,side*.89,hi,.034);
      }
      oval(x,0,.39,.57-i*.015,g);
      oval(x-.05,-.31,.18,.06,hi+'99');
    }
    oval(.94,0,.39,.42,g);
    for(const side of [-1,1])oval(1.07,side*.21,.056,.05,'#39283a');
    oval(1.29,0,.11,.095,hi);
  }else if(c.form==='blob'){
    ctx.beginPath();
    for(let i=0;i<=80;i++){
      const a=i*TAU/80,d=.8+.13*Math.sin(5*a+t*2)+.08*Math.cos(7*a-t)+.39*Math.pow(Math.max(0,Math.cos(a)),16);
      ctx.lineTo(d*Math.cos(a),d*Math.sin(a));
    }
    ctx.fillStyle=g;ctx.fill();stroke(hi,.05);
    if(c.digest)oval(.2+c.digest*.57,0,.13,.12,'#eaff98');
    oval(-.17,.09,.27,.24,lo);oval(-.21,.02,.14,.11,hi+'99');
    for(let i=0;i<9;i++)oval(.52*Math.cos(i*2.4+t*.3),.45*Math.sin(i*2.4+t*.3),.07,.07,hi+'aa');
  }else if(c.form==='hydra'){
    for(let i=-3;i<=3;i++){
      const a=i*.36+Math.sin(t*2+i)*.14,len=c.digest ? .65 : 1.78;
      ctx.beginPath();ctx.moveTo(.31,0);
      ctx.bezierCurveTo(.84,.12*i,.8+Math.cos(a)*.7,.3*i+.24*Math.cos(t+i),.31+len*Math.cos(a),len*Math.sin(a));
      stroke(lo,.104);stroke(hi,.051);
    }
    line(-1.16,0,.34,0,lo,.42);line(-1.13,-.06,.31,-.06,hi,.12);
    oval(-1.17,0,.11,.34,g);oval(.36,0,.23,.31,g);
  }else if(c.form==='wheel'){
    line(-.7,0,-1.27,.12,hi,.09);
    oval(-.14,0,.91,.46,g);oval(-.23,0,.43,.23,lo);
    for(const side of [-1,1]){
      oval(.64,side*.31,.32,.32,g);
      fan(.64,side*.31,.31);
      oval(.64,side*.31,.13,.13,hi);
    }
  }else if(c.form==='bell'||c.form==='stentor'){
    const bell=c.form==='bell',k=c.fold;
    if(bell){
      ctx.beginPath();ctx.moveTo(-.47+.23*k,0);
      for(let i=1;i<=64;i++)ctx.lineTo(-.47+.23*k-(1.73-1.45*k)*i/64,.14*k*Math.sin(i*TAU/8));
      stroke(hi,.059);
    }
    ctx.save();ctx.scale(1-.48*k,1-.25*k);
    ctx.beginPath();ctx.moveTo(bell?-.61:-1.2,0);
    if(bell){
      ctx.bezierCurveTo(-.34,-.91,.32,-.44,.74,-.77);
      ctx.lineTo(.74,.77);
      ctx.bezierCurveTo(.32,.44,-.34,.91,-.61,0);
    }else{
      ctx.quadraticCurveTo(.15,-.26,.74,-.77);ctx.lineTo(.74,.77);
      ctx.quadraticCurveTo(.15,.26,-1.2,0);
    }
    ctx.fillStyle=g;ctx.fill();stroke(hi,.042);
    oval(.74,0,.17,.77,hi);oval(.77,0,.11,.62,lo);
    for(let i=-6;i<=6;i++)line(.81,i*.1,1.02+Math.sin(t*11+i)*.06,i*.116,hi,.035);
    for(let i=0;i<5;i++)oval(.03+i*.124,.09*Math.sin(i),.063,.072,hi);
    ctx.restore();
  }else if(flat){
    // A continuous tapered body with two auricles and paired eyespots.
    const bend=.38*Math.sin(t*2);
    ctx.beginPath();ctx.moveTo(-2,bend);
    ctx.bezierCurveTo(-1.35,bend-.48,-.35,-.48,.58,-.39);
    ctx.quadraticCurveTo(.88,-.77,1.16,0);
    ctx.quadraticCurveTo(.88,.77,.58,.39);
    ctx.bezierCurveTo(-.35,.48,-1.35,bend+.48,-2,bend);
    ctx.closePath();
    ctx.fillStyle=g;ctx.fill();stroke(hi,.038);
    ctx.beginPath();ctx.moveTo(-1.65,bend);ctx.quadraticCurveTo(-.9,0,.65,0);stroke('#60342c99',.105);
    for(const side of [-1,1]){
      for(let i=0;i<8;i++){
        const x=.45-i*.21,y=bend*Math.pow(i/8,3);
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-.11,y+side*(.27-i*.015));stroke('#ffd99299',.043);
      }
      oval(.79,side*.19,.14,.105,'#fff9de');oval(.84,side*.19,.069,.075,'#291e32');
    }
  }else{
    const h=cup ? .92 : .58;
    ctx.beginPath();
    for(let i=0;i<44;i++){
      const a=i*TAU/44,x=Math.cos(a),y=h*Math.sin(a);
      if(cup&&x>.56)continue;
      ctx.moveTo(x,y);ctx.lineTo(x*1.13-.08,y*1.15+.055*Math.sin(t*13+i));
    }
    stroke(hi+'aa',.025);
    ctx.beginPath();
    if(cup){
      ctx.arc(0,0,.96,.73,TAU-.73);
      ctx.bezierCurveTo(-.69,-.84,-.69,.84,.715,.64);
    }else ctx.ellipse(0,0,1,h,0,0,TAU);
    ctx.fillStyle=g;ctx.fill();stroke(c.flash?'white':hi,.045);
    ctx.save();ctx.clip();
    for(let i=0;i<24;i++){
      const a=i*2.4+t*.12,d=.36+.56*(i%7)/7;
      oval(Math.cos(a)*d,Math.sin(a)*d*h,.052,.044,hi+'91');
    }
    oval(cup?-.56:-.18,.04,.19,.3,lo,-.4);oval(cup?-.56:-.18,.04,.14,.24,hi+'aa',-.4);
    if(c.digest)oval(-.48,-.19,.19,.12,'#d4eeff',t*2);
    ctx.restore();
    if(cup){
      for(let j=-2;j<=2;j++){
        const x=1-((t*1.4+j*.13+1)%1);
        oval(.14+x*1.9,j*(.065+.16*x),.12,.022,hi+'b0',j*.1);
      }
    }
  }
  ctx.restore();
  if(!portrait&&c.form!=='slipper'&&Math.abs(p.x-viewW/2)>65&&p.y>96&&p.y<viewH-80){
    ctx.save();ctx.textAlign='center';ctx.font='bold 12px system-ui';
    ctx.strokeStyle='#062330';ctx.lineWidth=3;ctx.strokeText(name,p.x,p.y+r+23);
    ctx.fillStyle=hi;ctx.fillText(name,p.x,p.y+r+23);ctx.restore();
  }
}

function nearestFood(c){
  let best=null,bd=Infinity;
  for(const f of foods){if(c.form==="flat"&&f.type!=="meat")continue;const d=dist2(c,f);if(d<bd){bd=d;best=f}}
  return best;
}
function scanCreatureRelations(c,idx){
  let danger=null,dangerD=Infinity,prey=null,preyD=Infinity,host=null,hostD=Infinity;
  for(let j=0;j<creatures.length;j++){
    if(j===idx)continue;
    const o=creatures[j];if(!o||o.health<=0)continue;
    const d=Math.sqrt(dist2(c,o));
    if(o.traits.diet==='hunter'&&o.r>c.r*1.16&&d<dangerD){danger=o;dangerD=d}
    if(c.traits.diet==='hunter'&&o.r<c.r*.76&&d<preyD){prey=o;preyD=d}
    if(c.traits.diet==='parasite'&&o.r>c.r*1.15&&d<hostD){host=o;hostD=d}
  }
  return {danger,dangerD,prey,preyD,host,hostD};
}
function respawnCreature(c,seed){
  const base=speciesTemplate(seed%6);
  const inherited=mutateTraits({...base,speed:(base.speed+c.traits.speed)/2,armor:(base.armor+c.traits.armor)/2,sense:(base.sense+c.traits.sense)/2},.1);
  let r=inherited.diet==='hunter'?rand(52,28):rand(41,18);
  Object.assign(c,{x:rand(WORLD.w),y:rand(WORLD.h),vx:0,vy:0,angle:rand(TAU),r,energy:100,health:100,traits:inherited,age:0,flash:0});
  if(c.form)setPondForm(c,c.form);
}
// Gameplay analogues, not biological recipes. Both share one digestion timer.
function huntingTraits(){
  return {neck:!!(countPart('predatorMouth')&&countPart('tactile')),
    cup:!!(countPart('filter')&&countPart('cilia'))};
}
function huntPose(p,h){
  const t=state.survival;
  const extension=(1-Math.cos(t*3.8))*.5;
  return {...h,reach:p.radius*(1.15+extension*2.7),sweep:.32*Math.sin(t*3.8),
    range:p.radius*3.1,rest:p.huntRest||0};
}
function huntSmallPrey(p,c,h,dt){
  if(p.huntRest>0||c.r>=p.radius*.78||c.health<=0)return;
  const v=directionVector(p,c);
  if(v.d>p.radius*4+c.r+6)return;
  const a=angleDiff(Math.atan2(v.y,v.x),p.angle);
  const tipHit=h.neck && Math.hypot(v.d*Math.cos(a)-h.reach*Math.cos(h.sweep),
    v.d*Math.sin(a)-h.reach*Math.sin(h.sweep))<=c.r+5;
  if(!tipHit){
    if(!h.cup||Math.abs(a)>.63||v.d>h.range)return;
    const pull=Math.min(v.d,dt*156);
    c.x=(c.x-v.x*pull+WORLD.w)%WORLD.w;
    c.y=(c.y-v.y*pull+WORLD.h)%WORLD.h;
    if(v.d-pull>p.radius+c.r*.5)return;
  }
  // Let the normal hunt settlement grant DNA, biomass and a single respawn.
  c.health=0;p.huntRest=2.4;p.biteCd=.58;
  burst(c.x,c.y,tipHit?'#96ffda':'#ffdb89');
}
function drawHunt(p,r,preview=false){
  const h=huntPose(p,huntingTraits());
  if(!h.neck&&!h.cup)return;
  const t=state.survival;
  ctx.save();ctx.translate(viewW/2,viewH/2);ctx.rotate(preview?0:p.angle);
  ctx.scale(r,r);ctx.lineCap='round';
  if(!preview&&h.rest>0)ctx.globalAlpha=.32;
  if(h.cup){
    const range=preview?1.94:h.range/p.radius;
    const flow=ctx.createLinearGradient(.7,0,range,0);
    flow.addColorStop(0,'#ffd98d55');flow.addColorStop(1,'#ffd98d00');
    ctx.fillStyle=flow;ctx.beginPath();ctx.moveTo(.65,0);ctx.arc(0,0,range,-.63,.63);ctx.fill();
    for(const side of [-1,1]){
      ctx.beginPath();ctx.moveTo(.61,side*.54);ctx.quadraticCurveTo(1.03,side*.22,1.34,side*.81);
      ctx.strokeStyle='#a56032';ctx.lineWidth=.14;ctx.stroke();
      ctx.strokeStyle='#ffeaad';ctx.lineWidth=.078;ctx.stroke();
    }
    ctx.strokeStyle='#ffe6a8';ctx.lineWidth=.035;
    for(let i=0;i<13;i++){
      const a=(i-6)*.091,d=range-((t*1.15+i*.382)%1)*(range-.9);
      ctx.beginPath();ctx.moveTo(d*Math.cos(a),d*Math.sin(a));
      ctx.lineTo((d-.15)*Math.cos(a),(d-.15)*Math.sin(a));ctx.stroke();
    }
  }
  if(h.neck){
    const d=preview?1.98:h.reach/p.radius;
    ctx.rotate(preview?-.22:h.sweep);
    const bend=Math.sin(t*6)*.34;
    ctx.beginPath();ctx.moveTo(.6,0);ctx.bezierCurveTo(d*.57,bend,d*.82,-bend,d,0);
    for(const [width,color] of [[.215,'#145964'],[.15,'#51c8b6'],[.045,'#d6ffef']]){
      ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();
    }
    ctx.fillStyle='#8cffdf';ctx.beginPath();ctx.ellipse(d,0,.205,.157,0,0,TAU);ctx.fill();
    ctx.fillStyle='#104556';ctx.beginPath();ctx.arc(d+.065,0,.077,0,TAU);ctx.fill();
  }
  ctx.restore();
}
function huntGuide(){
  const h=huntingTraits();
  if(h.neck&&h.cup)return '복합 사냥 · 정면으로 끌어당기고 목 끝으로 잡아요.';
  if(h.neck)return '라크리마리아형 · 목 끝을 작은 생물에 맞춰요.';
  if(h.cup)return '버사리아형 · 작은 생물을 입 앞으로 유인하세요.';
  return '';
}

function updateCreatures(dt){
  const p=state.player;
  p.huntRest=Math.max(0,(p.huntRest||0)-dt);
  const hunt=huntPose(p,huntingTraits());
  creatures.forEach((c,idx)=>{
    c.age+=dt;c.flash=Math.max(0,c.flash-dt);
    let tx=0,ty=0,goalStrength=1;
    const dp=Math.sqrt(dist2(c,p));
    const hunter=c.traits.diet==='hunter',parasite=c.traits.diet==='parasite';
    const rel=scanCreatureRelations(c,idx);
    const camouflage=countPart('camouflage'),still=Math.hypot(p.vx,p.vy)<12;
    const playerVisibility=camouflage?clamp((still?.42:.76)-Math.max(0,camouflage-1)*.09,.22,1):1;
    const see=190+c.traits.sense*120;

    if(rel.danger&&rel.dangerD<300+c.traits.sense*35){
      const v=directionVector(c,rel.danger);tx=-v.x;ty=-v.y;goalStrength=1.28;
    }else if(hunter&&rel.prey&&rel.preyD<see){
      const v=directionVector(c,rel.prey);tx=v.x;ty=v.y;goalStrength=1.16;
    }else if(parasite&&rel.host&&rel.hostD<see){
      const v=directionVector(c,rel.host);tx=v.x;ty=v.y;
    }else if(hunter&&!c.form&&c.r>p.radius*.9&&dp<see*1.15*playerVisibility){
      const v=directionVector(c,p);tx=v.x;ty=v.y;goalStrength=1.12;
    }else if(c.r<p.radius*.84&&dp<300){
      const v=directionVector(c,p);tx=-v.x;ty=-v.y;goalStrength=1.2;
    }else{
      const f=nearestFood(c);
      if(f){const v=directionVector(c,f);tx=v.x;ty=v.y}
      else{tx=Math.cos(c.angle);ty=Math.sin(c.angle)}
    }

    if(c.traits.photo>0&&lightAt(c.x,c.y)>.65){tx*=.28;ty*=.28;c.energy+=.5*dt}
    const desired=Math.atan2(ty,tx);
    pondMotion(c,dp,dt);
    if(!rooted.has(c.form))c.angle+=clamp(angleDiff(desired,c.angle),-2.5*dt,2.5*dt);
    if(c.form==='neck')goalStrength*=rel.preyD<122 ? .05 : .56;
    if(c.form==='flat')goalStrength*=.63;
    if(rooted.has(c.form))goalStrength=0;
    if(c.form==='bear')goalStrength*=.21;
    if(c.form==='blob'){
      goalStrength*=.34;
      c.digest=Math.max(0,c.digest-dt);
    }
    const sp=(38+c.traits.speed*46)/(1+c.traits.armor*.16)*goalStrength;
    c.vx=lerp(c.vx,Math.cos(c.angle)*sp,clamp(dt*3.2,0,1));c.vy=lerp(c.vy,Math.sin(c.angle)*sp,clamp(dt*3.2,0,1));
    c.x=(c.x+c.vx*dt+WORLD.w)%WORLD.w;c.y=(c.y+c.vy*dt+WORLD.h)%WORLD.h;

    const f=nearestFood(c);
    if(c.form)gatherFood(c,f,dt);
    if(!(c.form&&hunter)&&!(c.fold>.5)&&f&&dist2(c,f)<Math.pow(c.r+f.r,2)){const i=foods.indexOf(f);if(i>=0){foods.splice(i,1);spawnFood();c.energy+=8;if(c.form==='blob')c.digest=1}}

    if(c.form&&hunter)pondForage(c,rel.prey,dt);
    else if(hunter&&rel.prey&&rel.preyD<c.r+rel.prey.r+5){
      rel.prey.health-=(15+Math.max(0,c.r-rel.prey.r)*.22)*dt;
      rel.prey.flash=.12;c.energy+=1.2*dt;
      if(rel.prey.health<=0){
        burst(rel.prey.x,rel.prey.y,'#aef18a');c.r=clamp(c.r+1.1,18,58);
        respawnCreature(rel.prey,rel.prey.species);
      }
    }

    if(hunt.neck||hunt.cup)huntSmallPrey(p,c,hunt,dt);
    const rr=c.r+p.radius,hit=c.health>0&&dist2(c,p)<rr*rr;
    if(hit){
      if(hunter&&c.r>p.radius*.86){
        let dmg=(8+c.r*.1)*dt/(1+countPart('membrane')*.32);
        if(countPart('camouflage')&&Math.hypot(p.vx,p.vy)<12)dmg*=.45;
        const protective=tissueCounts(p).protective||0;
        if(p.stage==='multicellular')dmg/=1+protective*.09;
        p.health-=dmg;c.flash=.12;
        if(p.hurtAudioCd<=0){sound('hurt',{volume:.17,rate:.92,rateJitter:.07,cooldownMs:420});p.hurtAudioCd=.44}
        if(countPart('spike')){c.health-=countPart('spike')*2.5*dt;c.vx*=-.75;c.vy*=-.75}
      }
      if(countPart('predatorMouth')&&p.radius>c.r*.78&&p.biteCd<=0){
        const front=Math.abs(angleDiff(Math.atan2(wrappedDelta(c.y,p.y,WORLD.h),wrappedDelta(c.x,p.x,WORLD.w)),p.angle));
        if(front<1.05){c.health-=20+countPart('predatorMouth')*8;p.biteCd=.58;p.feedFlash=.55;sound('bite',{volume:.16,rate:.82,rateJitter:.06,cooldownMs:180});burst(c.x,c.y,'#ff889e')}
      }
      if(countPart('parasite')&&c.r>p.radius*.9&&!p.attached)p.attached=c;
    }
    if(c.health<=0){
      const sizeFactor=clamp((c.r-18)/34,0,1);
      const huntReward=1.35+sizeFactor*1.25;
      const digestive=tissueCounts(p).digestive||0,placement=tissuePlacementBonuses(p);
      const biomassReward=(8+sizeFactor*8)*(p.stage==='multicellular'?1+digestive*.075+placement.digestiveCore*.04:1);
      state.dna+=huntReward;state.score+=30+sizeFactor*20;p.energy+=15+sizeFactor*7;p.biomass+=biomassReward;p.feedFlash=.8;
      sound('reward',{volume:.15,rate:.78+Math.min(.3,huntReward*.08),rateJitter:.04,cooldownMs:160});
      burst(c.x,c.y,'#ff78a4');
      respawnCreature(c,idx%6);
      state.discovered.firstPrey=1;
      if(!state.discovered.predator){state.discovered.predator=1;toast('포식 성공! 작은 생물은 먹이가 되고, 큰 포식자는 반대로 나를 노립니다.')}
    }
    if(c.age>72){c.age=0;c.traits=mutateTraits(c.traits,.08)}
  });
}
function mutateTraits(t,amount=.15){
  const n={...t};n.speed=clamp(n.speed+rand(amount,-amount),.35,1.8);n.armor=clamp(n.armor+rand(amount,-amount),.25,1.8);n.sense=clamp(n.sense+rand(amount,-amount),.3,1.9);
  if(Math.random()<.09)n.toxin=clamp(n.toxin+rand(.25,0),0,1.2);
  return n;
}

function burst(x,y,color){
  for(let i=0;i<8;i++)particles.push({x,y,vx:rand(65,-65),vy:rand(65,-65),life:rand(.7,.35),color});
}
function updateParticles(dt){
  particles.forEach(q=>{q.x+=q.vx*dt;q.y+=q.vy*dt;q.life-=dt;q.vx*=.96;q.vy*=.96});
  particles=particles.filter(q=>q.life>0);
  ripples.forEach(q=>{q.r+=55*dt;q.life-=dt});ripples=ripples.filter(q=>q.life>0);
}

const EVENTS=[
  {id:'rain',icon:'🌧️',title:'폭우',desc:'잠시 영양분과 물살이 크게 늘어납니다.',duration:18,delta:{food:18,current:24}},
  {id:'sun',icon:'☀️',title:'강한 햇빛',desc:'한동안 빛과 수온이 상승합니다.',duration:20,delta:{light:22,temp:13}},
  {id:'murk',icon:'🌫️',title:'탁도 증가',desc:'부유물이 퍼져 잠시 빛이 줄고 시야가 나빠집니다.',duration:18,delta:{turbidity:25,light:-16}},
  {id:'oxygen',icon:'🫧',title:'산소 증가',desc:'일시적으로 물속 산소가 풍부해집니다.',duration:20,delta:{oxygen:20}},
  {id:'evaporate',icon:'🧂',title:'증발',desc:'잠시 물이 농축되어 염도가 높아지고 먹이가 줄어듭니다.',duration:18,delta:{salt:19,food:-8}},
  {id:'bloom',icon:'🌱',title:'플랑크톤 번성',desc:'짧은 시간 플랑크톤 군집이 폭발적으로 늘어납니다.',duration:22,delta:{food:22},burst(){for(let i=0;i<24;i++)spawnFood('plankton')}}
];
function triggerEvent(){
  const e=pick(EVENTS);state.activeEvent=e.id;eventDelta={...e.delta};eventDuration=e.duration||18;state.activeEventLife=eventDuration;e.burst?.();updateEnvironment(0);
  if(e.id==='rain')sound('dash',{volume:.10,rate:.66});
  else if(e.id==='bloom')sound('eat',{volume:.12,rate:1.18});
  else sound('event',{volume:.16,rate:e.id==='sun'?1.12:e.id==='murk'?.86:1});
  $('eventIcon').textContent=e.icon;$('eventTitle').textContent=e.title;$('eventDesc').textContent=e.desc;
  $('eventBanner').classList.remove('hidden');clearTimeout(eventTimer);eventTimer=setTimeout(()=>$('eventBanner').classList.add('hidden'),4000);
  refreshEnvBars();
}
function advanceGeneration(){
  state.generation++;state.reproductions++;state.generationClock=0;state.dna+=2;state.score+=75;
  const p=state.player;ensureMorphology(p);
  const colonyPromotion=p.stage==='unicellular'&&colonyReady(p);
  const multicellularPromotion=p.stage==='colony'&&multicellularReady(p);
  if(colonyPromotion){p.stage='colony';state.score+=180;state.discovered.colony=1}
  if(multicellularPromotion){p.stage='multicellular';state.score+=320;state.discovered.multicellular=1}
  p.biomass=0;p.energy=clamp(p.energy-(multicellularPromotion?22:18),58,100);p.health=100;p.radius=multicellularPromotion?34:30;p.divisionFx=multicellularPromotion?2.8:colonyPromotion?2.2:1.5;p.attached=null;
  creatures.forEach((c,i)=>{
    const pressure=(env.current>65?.08:0)+(env.food<40?.06:0)+(env.turbidity>65?.05:0);
    c.traits=mutateTraits(c.traits,.1+pressure);c.traits.gen=state.generation;
    if(env.current>65)c.traits.speed=clamp(c.traits.speed+.06,.3,2);
    if(env.food<40)c.traits.sense=clamp(c.traits.sense+.06,.3,2);
    if(state.discovered.predator&&c.r<34)c.traits.armor=clamp(c.traits.armor+.035,.25,2);
  });
  burst(p.x,p.y,'#d6ff9a');ripples.push({x:p.x,y:p.y,r:10,life:1.8});
  if(multicellularPromotion)toast('🧬 초기 다세포 진화 성공! 세포 역할이 조직처럼 협력하기 시작했습니다.');
  else if(colonyPromotion)toast('🌐 군체 진화 성공! 여러 세포가 붙어 하나의 생물처럼 협력하기 시작했습니다.');
  else toast('🧬 '+state.generation+'세대 탄생! DNA +2 · 환경은 시간이 지나면 평상 상태로 돌아갑니다.');
  const promoted=colonyPromotion||multicellularPromotion;
  try{
    KidscadeGame?.achievement?.('high_micro_evolution.first_generation');
    KidscadeGame?.achievementProgress?.('high_micro_evolution.generations_10',state.reproductions);
    if(colonyPromotion)KidscadeGame?.achievement?.('high_micro_evolution.colony');
    if(multicellularPromotion)KidscadeGame?.achievement?.('high_micro_evolution.multicellular');
  }catch(_){}
  sound('generation',{volume:promoted?.34:.28,rate:multicellularPromotion?.82:colonyPromotion?.92:1.03});setTimeout(()=>sound('reward',{volume:.11,rate:promoted?.72:.84}),70);save();
}
function updateMissions(){
  const m=state.mission;
  if(m===0&&canReproduce()){state.mission=1;sound('confirm',{volume:.24,rate:1.12});toast('충분히 성장했어요! 이제 번식 · 진화로 다음 세대를 만들어 보세요.')}
  else if(m===1&&state.generation>=2){state.mission=2;state.dna+=1;toast('첫 번식 성공! DNA +1 · 다음 세대에는 감각기관도 시험해 보세요.')}
  else if(m===2&&(countPart('eyespot')+countPart('chemo')+countPart('mechano')+countPart('tactile'))>0){state.mission=3;state.dna+=1;toast('감각기관 획득! 환경을 읽는 방법이 달라졌어요. DNA +1')}
  else if(m===3&&classifyNiche().name!=='초기 미생물'){state.mission=4;state.dna+=2;toast('새 생태적 지위를 만들었어요! DNA +2')}
}
function missionText(){
  if(state.mission===0)return ['먹고 성장하기','먹이와 사냥으로 생체량을 모아 번식할 준비를 하세요.'];
  if(state.mission===1)return ['첫 번식','아래 번식 · 진화 버튼으로 자손의 몸을 설계하세요.'];
  if(state.mission===2)return ['새 감각 시험하기','다음 번식에서 광수용기·화학수용체 같은 감각기관을 달아 보세요.'];
  if(state.mission===3)return ['나만의 생존 전략','기관을 조합해 뚜렷한 생태적 지위를 만들어 보세요.'];
  return ['자유 진화','먹고, 번식하고, 환경과 다른 종의 변화에 맞춰 계통을 이어가세요.'];
}
function classifyNiche(){
  const c=t=>countPart(t),scores=[
    {name:'추격형 포식자',desc:'빠른 이동으로 다른 생물을 쫓아가 잡아먹어요.',s:c('predatorMouth')*3+c('flagellum')*2+c('eyespot')+c('mechano')},
    {name:'여과섭식자',desc:'물속의 작은 먹이 입자를 끊임없이 걸러 먹어요.',s:c('filter')*4+c('cilia')*1.5},
    {name:'매복 포식자',desc:'가만히 숨어 진동을 느끼고 가까운 먹이를 기습해요.',s:c('predatorMouth')*2+c('spike')+c('camouflage')*3+c('mechano')*2},
    {name:'방어형 부착생물',desc:'흐름에 붙어 버티며 단단한 몸으로 공격을 견뎌요.',s:c('membrane')*2.5+c('anchor')*3+c('spike')},
    {name:'광합성 유영생물',desc:'빛을 찾아 이동하며 스스로 에너지를 만들어요.',s:c('chloroplast')*3+c('eyespot')*2+c('flagellum')},
    {name:'숙주 추적 기생생물',desc:'화학 신호를 따라 숙주를 찾고 달라붙어 영양을 얻어요.',s:c('parasite')*5+c('chemo')*2},
    {name:'감각 특화 탐색자',desc:'여러 감각기관으로 넓은 범위를 탐색해요.',s:c('eyespot')+c('chemo')+c('mechano')+c('tactile')+c('electro')*2}
  ];
  scores.sort((a,b)=>b.s-a.s);
  const result=scores[0].s>=6?scores[0]:{name:'초기 미생물',desc:'아직 뚜렷한 생활 방식이 없어요.'};
  if(state.player?.stage==='multicellular')return {name:'초기 다세포 · '+result.name,desc:'역할이 다른 세포들이 조직처럼 협력합니다. '+result.desc};
  if(state.player?.stage==='colony')return {name:'군체 · '+result.name,desc:'여러 세포가 붙어 협력합니다. '+result.desc};
  return result;
}

function update(dt){
  if(paused||$('journal').open)return;
  state.survival+=dt;state.generationClock+=dt;state.eventClock+=dt;
  updateEnvironment(dt);
  updatePlayer(dt);updateFoods(dt);updateCreatures(dt);observePond();updateParticles(dt);updateMissions();
  if(state.eventClock>=45){state.eventClock=0;triggerEvent()}
  if(Math.random()<dt*.5&&foods.length<112)spawnFood();
  if(Math.random()<dt*.18&&countPart('mechano')){const source=pick(creatures);if(source)ripples.push({x:source.x,y:source.y,r:5,life:1});}
  if(state.survival-senseTimer>.15){senseTimer=state.survival;updateSenseOverlay()}
  refreshHud(false);
}

function drawBackground(){
  const g=ctx.createLinearGradient(0,0,viewW,viewH);g.addColorStop(0,selectedBiome.color[0]);g.addColorStop(1,selectedBiome.color[1]);ctx.fillStyle=g;ctx.fillRect(0,0,viewW,viewH);

  if(selectedBiome.id==='deep'){
    const vignette=ctx.createRadialGradient(viewW/2,viewH/2,40,viewW/2,viewH/2,Math.max(viewW,viewH)*.66);
    vignette.addColorStop(0,'rgba(4,23,48,.02)');vignette.addColorStop(1,'rgba(0,3,15,.52)');ctx.fillStyle=vignette;ctx.fillRect(0,0,viewW,viewH);
  }else if(selectedBiome.id==='vent'){
    const hot=ctx.createRadialGradient(viewW*.55,viewH*.82,0,viewW*.55,viewH*.82,viewH*.62);
    hot.addColorStop(0,'rgba(255,104,54,.13)');hot.addColorStop(1,'rgba(255,104,54,0)');ctx.fillStyle=hot;ctx.fillRect(0,0,viewW,viewH);
  }else if(selectedBiome.id==='ice'){
    ctx.fillStyle='rgba(188,232,255,.06)';ctx.fillRect(0,0,viewW,viewH);
  }else if(selectedBiome.id==='swamp'){
    ctx.fillStyle='rgba(79,87,33,.08)';ctx.fillRect(0,0,viewW,viewH);
  }

  ctx.globalAlpha=.16;
  for(let i=0;i<34;i++){
    const speed=state.activeEvent==='rain'?18:5;
    const x=(i*179+state.survival*speed)%(viewW+120)-60,y=(i*83+Math.sin(i)*30)%viewH;
    ctx.beginPath();ctx.arc(x,y,2+(i%4),0,TAU);ctx.fillStyle=selectedBiome.id==='deep'?'#5bd9ef':'#dffeff';ctx.fill();
  }
  ctx.globalAlpha=1;

  if(state.activeEvent==='rain'){
    ctx.strokeStyle='rgba(168,226,240,.22)';ctx.lineWidth=1.5;
    for(let i=0;i<28;i++){const x=(i*83+state.survival*170)%viewW,y=(i*47+state.survival*90)%viewH;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+42,y+9);ctx.stroke()}
  }else if(state.activeEvent==='sun'){
    ctx.fillStyle='rgba(255,244,145,.07)';ctx.fillRect(0,0,viewW,viewH);
  }else if(state.activeEvent==='murk'){
    ctx.fillStyle='rgba(79,92,57,.16)';ctx.fillRect(0,0,viewW,viewH);
  }else if(state.activeEvent==='evaporate'){
    ctx.strokeStyle='rgba(255,224,184,.11)';for(let y=20;y<viewH;y+=28){ctx.beginPath();ctx.moveTo(0,y+Math.sin(state.survival*2+y)*4);ctx.lineTo(viewW,y);ctx.stroke()}
  }else if(state.activeEvent==='oxygen'){
    ctx.strokeStyle='rgba(202,247,255,.3)';for(let i=0;i<24;i++){const x=(i*97)%viewW,y=(viewH-((state.survival*34+i*61)%(viewH+40)));ctx.beginPath();ctx.arc(x,y,2+(i%4),0,TAU);ctx.stroke()}
  }else if(state.activeEvent==='bloom'){
    ctx.fillStyle='rgba(170,239,116,.2)';for(let i=0;i<46;i++){const x=(i*71+state.survival*5)%viewW,y=(i*43+Math.sin(i)*22)%viewH;ctx.beginPath();ctx.arc(x,y,2+(i%3),0,TAU);ctx.fill()}
  }
}
function drawBiomeScenery(){
  biomeProps.forEach(q=>{
    const p=worldToScreen(q.x,q.y),z=CAMERA_ZOOM,sz=q.size*z;
    if(p.x<-80||p.x>viewW+80||p.y<-80||p.y>viewH+80)return;
    ctx.save();ctx.translate(p.x,p.y);const wave=Math.sin(state.survival*1.8+q.phase);
    if(q.type==='plant'||q.type==='kelp'||q.type==='reed'){
      ctx.strokeStyle=q.type==='reed'?'rgba(177,190,102,.42)':'rgba(92,205,145,.42)';ctx.lineWidth=Math.max(2,sz*.1);ctx.lineCap='round';
      ctx.beginPath();ctx.moveTo(0,sz*.55);ctx.quadraticCurveTo(wave*sz*.18,0,wave*sz*.26,-sz*.65);ctx.stroke();
      if(q.type!=='reed'){ctx.fillStyle='rgba(112,224,157,.26)';ctx.beginPath();ctx.ellipse(wave*sz*.18,-sz*.18,sz*.26,sz*.09,wave*.3,0,TAU);ctx.fill()}
    }else if(q.type==='bubble'){
      ctx.strokeStyle='rgba(196,242,255,.23)';ctx.lineWidth=1.5;ctx.beginPath();ctx.arc(0,-((state.survival*9+q.phase*13)%(sz*2)),Math.max(2,sz*.14),0,TAU);ctx.stroke();
    }else if(q.type==='leaf'||q.type==='debris'||q.type==='murk'){
      ctx.fillStyle=q.type==='leaf'?'rgba(147,195,92,.24)':'rgba(163,137,91,.2)';ctx.beginPath();ctx.ellipse(0,0,sz*.5,sz*.17,q.phase+wave*.08,0,TAU);ctx.fill();
    }else if(q.type==='glow'){
      const rg=ctx.createRadialGradient(0,0,0,0,0,sz);rg.addColorStop(0,'rgba(94,239,255,.38)');rg.addColorStop(1,'rgba(94,239,255,0)');ctx.fillStyle=rg;ctx.beginPath();ctx.arc(0,0,sz,0,TAU);ctx.fill();
      ctx.fillStyle='rgba(190,255,255,.65)';ctx.beginPath();ctx.arc(0,0,Math.max(2,sz*.08),0,TAU);ctx.fill();
    }else if(q.type==='rock'||q.type==='sand'||q.type==='salt'){
      ctx.fillStyle=q.type==='sand'?'rgba(225,210,153,.13)':q.type==='salt'?'rgba(233,238,255,.17)':'rgba(119,139,146,.2)';
      ctx.beginPath();ctx.ellipse(0,0,sz*.65,sz*.34,q.phase,0,TAU);ctx.fill();
    }else if(q.type==='vent'){
      ctx.fillStyle='rgba(67,66,66,.5)';ctx.beginPath();ctx.moveTo(-sz*.35,sz*.55);ctx.lineTo(-sz*.18,-sz*.5);ctx.lineTo(sz*.18,-sz*.62);ctx.lineTo(sz*.38,sz*.55);ctx.closePath();ctx.fill();
      ctx.fillStyle='rgba(255,124,73,.18)';ctx.beginPath();ctx.arc(0,-sz*.62,sz*.28+wave*2,0,TAU);ctx.fill();
    }else if(q.type==='plume'){
      ctx.fillStyle='rgba(214,202,180,.08)';for(let k=0;k<3;k++){ctx.beginPath();ctx.arc(wave*sz*.2,-k*sz*.3,sz*(.24+k*.08),0,TAU);ctx.fill()}
    }else if(q.type==='ice'||q.type==='crystal'){
      ctx.fillStyle=q.type==='ice'?'rgba(187,236,255,.23)':'rgba(241,247,255,.28)';ctx.beginPath();ctx.moveTo(0,-sz*.7);ctx.lineTo(sz*.38,0);ctx.lineTo(0,sz*.55);ctx.lineTo(-sz*.35,0);ctx.closePath();ctx.fill();
    }
    ctx.restore();
  });
}
function drawPatches(){
  const sense=state.player?lightSenseData(state.player):{eyes:0,target:null};
  lightPatches.forEach(q=>{const p=worldToScreen(q.x,q.y),vr=q.r*CAMERA_ZOOM;if(p.x<-vr||p.x>viewW+vr||p.y<-vr||p.y>viewH+vr)return;
    const sensoryBoost=sense.eyes?Math.min(.16,sense.eyes*.055):0;
    const alpha=q.strength*(.12+sensoryBoost)*env.light/100;
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,vr);g.addColorStop(0,'rgba(244,255,166,'+alpha+')');g.addColorStop(1,'rgba(244,255,166,0)');ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,vr,0,TAU);ctx.fill();
    if(sense.eyes>=2&&q===sense.target){
      ctx.save();ctx.strokeStyle='rgba(239,255,133,.3)';ctx.lineWidth=2;ctx.setLineDash([7,9]);ctx.beginPath();ctx.arc(p.x,p.y,vr*.72,0,TAU);ctx.stroke();ctx.restore();
    }
  });
}
function drawFoodClusters(){
  foodClusters.forEach(c=>{
    const p=worldToScreen(c.x,c.y),vr=c.r*CAMERA_ZOOM;
    if(p.x<-vr||p.x>viewW+vr||p.y<-vr||p.y>viewH+vr)return;
    const color=c.type==='plankton'?'168,237,123':c.type==='nutrient'?'255,224,138':'255,140,167';
    const g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,vr);
    g.addColorStop(0,'rgba('+color+','+(0.035*c.strength)+')');g.addColorStop(.65,'rgba('+color+','+(0.018*c.strength)+')');g.addColorStop(1,'rgba('+color+',0)');
    ctx.fillStyle=g;ctx.beginPath();ctx.arc(p.x,p.y,vr,0,TAU);ctx.fill();
  });
}
function drawFoods(){
  foods.forEach(f=>{
    const p=worldToScreen(f.x,f.y);if(p.x<-28||p.x>viewW+28||p.y<-28||p.y>viewH+28)return;
    const pulse=1+Math.sin(state.survival*3+f.phase)*.12,r=f.r*CAMERA_ZOOM*pulse;
    ctx.save();ctx.globalAlpha=.9;ctx.shadowBlur=8;ctx.shadowColor=f.type==='meat'?'#ff8ca7':f.type==='nutrient'?'#ffe08a':'#a8ed7b';
    ctx.beginPath();ctx.arc(p.x,p.y,r,0,TAU);ctx.fillStyle=f.type==='meat'?'#ff8ca7':f.type==='nutrient'?'#ffe08a':'#a8ed7b';ctx.fill();
    if(f.type==='plankton'){ctx.globalAlpha=.38;ctx.beginPath();ctx.arc(p.x+Math.cos(f.phase)*r*1.6,p.y+Math.sin(f.phase)*r*1.6,r*.45,0,TAU);ctx.fill()}
    ctx.restore();
  });
}
function shadeHex(hex,factor){
  const h=String(hex||'#29b5a7').replace('#','').padEnd(6,'0').slice(0,6);
  const n=parseInt(h,16),r=(n>>16)&255,g=(n>>8)&255,b=n&255;
  const cv=v=>clamp(Math.round(v*factor),0,255).toString(16).padStart(2,'0');
  return '#'+cv(r)+cv(g)+cv(b);
}
function traceBodyPath(r,appearance){
  const app=appearance||{shape:'oval',length:1,width:1},ext=bodyExtents(app);
  ctx.beginPath();
  if(app.shape==='amoeba'){
    const pts=18;
    for(let i=0;i<=pts;i++){
      const a=i/pts*TAU,warp=1+.08*Math.sin(a*3+1.1)+.055*Math.sin(a*5-0.7);
      const x=Math.cos(a)*r*ext.x*warp,y=Math.sin(a)*r*ext.y*(1+.05*Math.sin(a*4))*warp;
      if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
    }
    ctx.closePath();
  }else ctx.ellipse(0,0,r*ext.x,r*ext.y,0,0,TAU);
}
function drawBodyPattern(r,appearance){
  const app=appearance||{},ext=bodyExtents(app),pattern=app.pattern||'none';
  if(pattern==='none')return;
  ctx.save();traceBodyPath(r,app);ctx.clip();
  ctx.globalAlpha*=.42;
  ctx.fillStyle=app.accent||'#8cffe9';ctx.strokeStyle=app.accent||'#8cffe9';
  if(pattern==='spots'){
    const pts=app.symmetry==='radial'?8:app.symmetry==='asymmetric'?7:6;
    for(let i=0;i<pts;i++){
      let x,y;
      if(app.symmetry==='radial'){
        const a=i/pts*TAU;x=Math.cos(a)*r*ext.x*.52;y=Math.sin(a)*r*ext.y*.52;
      }else if(app.symmetry==='bilateral'){
        const row=Math.floor(i/2)-1,xside=i%2?1:-1;x=xside*r*ext.x*(.24+.11*Math.abs(row));y=row*r*ext.y*.34;
      }else{
        x=Math.sin(i*2.13)*r*ext.x*.58;y=Math.cos(i*1.47)*r*ext.y*.5;
      }
      ctx.beginPath();ctx.arc(x,y,Math.max(3,r*(.055+(i%3)*.012)),0,TAU);ctx.fill();
    }
  }else if(pattern==='stripes'){
    ctx.lineWidth=Math.max(3,r*.075);
    for(let i=-4;i<=4;i++){
      const x=i*r*ext.x*.2;
      ctx.beginPath();ctx.moveTo(x-r*.25,-r*ext.y*1.1);ctx.lineTo(x+r*.22,r*ext.y*1.1);ctx.stroke();
    }
  }else if(pattern==='glow'){
    ctx.globalAlpha*=1.3;ctx.lineWidth=Math.max(5,r*.1);ctx.shadowBlur=18;ctx.shadowColor=app.accent||'#8cffe9';
    traceBodyPath(r*.92,app);ctx.stroke();
  }
  ctx.restore();
}
function drawBodyCell(r,appearance,colors,armor,flash,isPlayer,scale=1,ox=0,oy=0){
  const app=appearance||{shape:'oval',base:'#29b5a7',accent:'#8cffe9',opacity:1,length:1,width:1};
  ctx.save();ctx.translate(ox,oy);ctx.scale(scale,scale);
  const base=isPlayer?(app.base||'#29b5a7'):colors.mid,accent=isPlayer?(app.accent||'#8cffe9'):colors.hi,dark=shadeHex(base,.5);
  const body=ctx.createRadialGradient(-r*.25,-r*.25,r*.08,0,0,r*1.2);
  body.addColorStop(0,accent);body.addColorStop(.58,base);body.addColorStop(1,flash>0?'#fff':dark);
  if(isPlayer&&app.pattern==='glow'){ctx.shadowBlur=24;ctx.shadowColor=accent}
  const t=state.survival;
  if(isPlayer){
    const flex=.024*Math.sin(t*3.8+ox)+.085*Math.sin(flash*3.9);
    ctx.scale(1+flex,1-flex);
  }
  ctx.fillStyle=body;traceBodyPath(r,app);ctx.fill();
  ctx.lineWidth=2+armor*1.6;ctx.strokeStyle=armor?'rgba(202,247,255,.75)':'rgba(255,255,255,.22)';ctx.stroke();
  drawBodyPattern(r,app);
  if(isPlayer){
    traceBodyPath(r,app);ctx.clip();
    ctx.fillStyle='rgba(255,255,255,.32)';
    for(let i=0;i<9;i++){
      const a=i*2.4+t*(.14+i*.012),d=r*(.44+i%4*.11);
      ctx.beginPath();ctx.arc(Math.cos(a)*d,Math.sin(a)*d*.84,r*(.027+i%3*.012),0,TAU);ctx.fill();
    }
    ctx.lineWidth=r*.055;ctx.strokeStyle='rgba(255,255,255,.46)';
    ctx.beginPath();ctx.ellipse(0,0,r*.85,r*.72,0,3.65,4.46);ctx.stroke();
  }
  ctx.restore();
}
function drawOrganism(x,y,r,angle,slots,inside,isPlayer=false,flash=0,tint=null,appearance=null,slotMeta=null,stage='unicellular',tissueRoles=null){
  const app=appearance||{shape:'oval',symmetry:'bilateral',base:'#29b5a7',accent:'#8cffe9',pattern:'none',opacity:1,length:1,width:1};
  const metas=slotMeta||Array.from({length:12},()=>({scale:1,twist:0}));
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  const camo=(inside&&inside.camouflage)||0,armor=(inside&&inside.membrane)||0;
  ctx.globalAlpha=(isPlayer?clamp(Number(app.opacity)||1,.35,1):clamp(.9-camo*.12,.52,.92));
  const colors=tint||{hi:'#73cfe8',mid:'#2b829e',lo:'#124f62'};

  if(stage==='colony'){
    const offsets=app.symmetry==='radial'
      ?[[.76,0],[-.38,.66],[-.38,-.66],[.18,.78],[.18,-.78]]
      :app.symmetry==='asymmetric'
      ?[[.8,.12],[-.62,.5],[-.28,-.76],[.35,.72],[-.82,-.16]]
      :[[.72,.43],[.72,-.43],[-.72,.43],[-.72,-.43]];
    offsets.forEach(o=>drawBodyCell(r*.52,app,colors,Math.max(0,armor-1),flash,isPlayer,.9,o[0]*r,o[1]*r));
    drawBodyCell(r,app,colors,armor,flash,isPlayer);
  }else if(stage==='multicellular'){
    drawBodyCell(r*1.08,app,colors,armor,flash,isPlayer);
    const roles=Array.from({length:TISSUE_CELL_COUNT},(_,i)=>TISSUE_ROLES[(tissueRoles||[])[i]]?(tissueRoles||[])[i]:'general');
    const cells=[
      [.54,0,.28], [.18,-.38,.24], [.18,.38,.24],
      [-.2,-.42,.23],[-.2,.42,.23],[-.57,-.25,.22],[-.57,.25,.22]
    ];
    cells.forEach((cell,i)=>{
      const role=TISSUE_ROLES[roles[i]]||TISSUE_ROLES.general;
      ctx.save();ctx.globalAlpha*=.76;ctx.fillStyle=role.color;ctx.strokeStyle='rgba(255,255,255,.28)';ctx.lineWidth=1.4;
      ctx.beginPath();ctx.ellipse(cell[0]*r,cell[1]*r,cell[2]*r,cell[2]*r*.82,0,0,TAU);ctx.fill();ctx.stroke();
      ctx.globalAlpha*=.7;ctx.fillStyle='#18343a';ctx.beginPath();ctx.arc(cell[0]*r+cell[2]*r*.12,cell[1]*r,Math.max(1.8,r*.035),0,TAU);ctx.fill();ctx.restore();
    });
    ctx.save();ctx.strokeStyle='rgba(230,255,248,.28)';ctx.lineWidth=Math.max(1.5,r*.035);ctx.setLineDash([4,5]);
    ctx.beginPath();ctx.moveTo(-r*.82,0);ctx.lineTo(r*.82,0);ctx.stroke();ctx.restore();
  }else{
    drawBodyCell(r,app,colors,armor,flash,isPlayer);
  }

  if(inside&&inside.chloroplast){
    ctx.fillStyle='#8ce66a';ctx.shadowBlur=10;ctx.shadowColor='#8ce66a';
    for(let i=0;i<inside.chloroplast*2;i++){const a=i*2.4+state.survival*.08;ctx.beginPath();ctx.ellipse(Math.cos(a)*r*.42,Math.sin(a)*r*.35,Math.max(4,r*.1),Math.max(3,r*.06),a,0,TAU);ctx.fill()}ctx.shadowBlur=0;
  }
  if(stage!=='multicellular'){
    ctx.fillStyle=isPlayer?shadeHex(app.accent||'#8cffe9',.78):'#7165aa';
    const nucleusX=app.symmetry==='asymmetric'?-r*.18:-r*.08;
    ctx.beginPath();ctx.arc(nucleusX,2,r*.28,0,TAU);ctx.fill();ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=2;ctx.stroke();
  }

  const ext=bodyExtents(app);
  (slots||[]).forEach((type,i)=>{
    if(!type)return;
    const a=externalAngle(i),meta=metas[i]||{scale:1,twist:0},px=Math.cos(a)*r*ext.x*.92,py=Math.sin(a)*r*ext.y*.92;
    ctx.save();ctx.translate(px,py);ctx.rotate(a+(Number(meta.twist)||0));const sc=clamp(Number(meta.scale)||1,.55,1.8);ctx.scale(sc,sc);
    drawPart(type,r,isPlayer);ctx.restore();
  });
  ctx.restore();
}

function drawPart(type,r,isPlayer){
  const k=clamp(r/30,.75,2.35),t=state.survival;
  ctx.lineCap='round';ctx.lineJoin='round';
  if(type==='flagellum'){
    ctx.strokeStyle=isPlayer?'#8effef':'#8bd8ee';ctx.lineWidth=3.2*k;ctx.beginPath();ctx.moveTo(0,0);ctx.bezierCurveTo(12*k,Math.sin(t*7)*5*k,27*k,-10*k,43*k+Math.sin(t*8)*6*k,Math.cos(t*8)*5*k);ctx.stroke();
  }else if(type==='cilia'||type==='tactile'){
    ctx.strokeStyle=type==='tactile'?'#ffe492':'#b6fff5';ctx.lineWidth=1.5*k;for(let j=-1;j<=1;j++){ctx.beginPath();ctx.moveTo(0,j*4*k);ctx.lineTo((14+Math.sin(t*11+j)*3)*k,j*6*k);ctx.stroke()}
  }else if(type==='pseudopod'){
    const stretch=(1.05+Math.sin(t*4)*.18)*k;ctx.fillStyle='#49b8a8';ctx.beginPath();ctx.ellipse(12*k*stretch,0,18*k*stretch,7*k,0,0,TAU);ctx.fill();
  }else if(type==='anchor'){
    ctx.strokeStyle='#c8e4e8';ctx.lineWidth=3*k;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(18*k,0);ctx.lineTo(13*k,-7*k);ctx.moveTo(18*k,0);ctx.lineTo(13*k,7*k);ctx.stroke();
  }else if(type==='primitiveMouth'){
    ctx.strokeStyle='rgba(226,255,242,.9)';ctx.lineWidth=2*k;ctx.beginPath();ctx.arc(7*k,0,6*k,-1.15,1.15);ctx.stroke();
    ctx.fillStyle='rgba(185,239,120,.38)';ctx.beginPath();ctx.arc(13*k,0,(2.2+Math.sin(t*5)*.6)*k,0,TAU);ctx.fill();
  }else if(type==='predatorMouth'){
    const gape=(isPlayer&&state.player.biteCd>0?3+9*Math.abs(Math.cos(state.player.biteCd*5.4)):8+Math.sin(t*7)*3)*k;ctx.fillStyle='#fff2df';ctx.beginPath();ctx.moveTo(0,-gape);ctx.lineTo(18*k,-3*k);ctx.lineTo(5*k,0);ctx.lineTo(18*k,7*k);ctx.lineTo(0,gape);ctx.closePath();ctx.fill();
    ctx.strokeStyle='rgba(100,35,50,.45)';ctx.lineWidth=1.2*k;ctx.beginPath();ctx.moveTo(4*k,0);ctx.lineTo(17*k,0);ctx.stroke();
  }else if(type==='filter'){
    ctx.strokeStyle='#d5ffb1';ctx.lineWidth=1.5*k;for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo((18+Math.sin(t*6+j)*2)*k,j*4.5*k);ctx.stroke()}
  }else if(type==='parasite'){
    ctx.strokeStyle='#ffb2cd';ctx.lineWidth=3*k;ctx.beginPath();ctx.arc(9*k,0,(8+Math.sin(t*5)*1.5)*k,-1.3,1.3);ctx.stroke();
  }else if(type==='spike'){
    ctx.fillStyle='#d8fbff';ctx.beginPath();ctx.moveTo(0,-5*k);ctx.lineTo(22*k,0);ctx.lineTo(0,5*k);ctx.closePath();ctx.fill();
  }else if(type==='eyespot'){
    ctx.shadowBlur=8*k;ctx.shadowColor='#eaff7a';ctx.fillStyle='#eaff7a';ctx.beginPath();ctx.arc(6*k,0,5*k,0,TAU);ctx.fill();ctx.shadowBlur=0;ctx.fillStyle='#153b42';ctx.beginPath();ctx.arc(8*k,0,2.2*k,0,TAU);ctx.fill();
  }else if(type==='chemo'){
    ctx.fillStyle='#9af6ff';for(let j=0;j<3;j++){ctx.globalAlpha=.65+.25*Math.sin(t*4+j);ctx.beginPath();ctx.arc((4+j*5)*k,(j-1)*3.5*k,2.5*k,0,TAU);ctx.fill()}ctx.globalAlpha=1;
  }else if(type==='mechano'){
    ctx.strokeStyle='#ffdda3';ctx.lineWidth=1.6*k;ctx.beginPath();ctx.arc(4*k,0,7*k,-1.1,1.1);ctx.arc(8*k,0,12*k,-1.1,1.1);ctx.stroke();
  }else if(type==='electro'){
    ctx.strokeStyle='#fff47d';ctx.lineWidth=2.4*k;ctx.beginPath();ctx.moveTo(0,-5*k);ctx.lineTo(6*k,0);ctx.lineTo(2*k,4*k);ctx.lineTo(14*k,2*k);ctx.stroke();
  }
}
function creatureSlots(c){
  const slots=Array(12).fill(null),diet=c.traits.diet;
  if(diet==='hunter'){slots[0]='predatorMouth';slots[6]='flagellum';if(c.traits.speed>1.02)slots[5]='flagellum';if(c.traits.speed>1.32)slots[7]='flagellum'}
  if(diet==='filter'){slots[0]='filter';slots[1]='filter';slots[6]='cilia';slots[7]='cilia';if(c.traits.filter>1)slots[11]='filter'}
  if(diet==='parasite'){slots[0]='parasite';slots[6]='flagellum';slots[5]='chemo'}
  if(diet==='photo'){slots[5]='eyespot';slots[6]='flagellum';if(c.traits.sense>1.05)slots[11]='eyespot'}
  if(diet==='grazer'){slots[0]='pseudopod';slots[6]='cilia'}
  if(c.traits.sense>1.08&&!slots[11])slots[11]='mechano';
  if(c.traits.armor>1.0)slots[3]='spike';
  if(c.traits.armor>1.35)slots[9]='spike';
  return slots;
}
function creatureTint(c){
  if(c.traits.diet==='hunter')return {hi:'#ff9aa7',mid:'#b84d68',lo:'#63273e'};
  if(c.traits.diet==='photo')return {hi:'#b6f28a',mid:'#5eac67',lo:'#2f6247'};
  if(c.traits.diet==='filter')return {hi:'#9ce9ff',mid:'#4f9bc0',lo:'#27516d'};
  if(c.traits.diet==='parasite')return {hi:'#ffafd6',mid:'#af6494',lo:'#5e365d'};
  if(c.traits.diet==='scavenger')return {hi:'#ffe198',mid:'#b79754',lo:'#68512c'};
  return {hi:'#a2e6dd',mid:'#4faaa2',lo:'#285e66'};
}
function drawCreatures(){
  const player=state.player;
  creatures.forEach(c=>{
    const p=worldToScreen(c.x,c.y),vr=c.r*CAMERA_ZOOM;
    const margin=c.form==='neck'?220:110;
    if(p.x<-margin||p.x>viewW+margin||p.y<-margin||p.y>viewH+margin)return;
    const prey=c.r<player.radius*.78;
    const danger=c.traits.diet==='hunter'&&c.r>player.radius*.92;
    if(prey||danger){
      ctx.save();
      ctx.strokeStyle=prey?'rgba(185,239,120,.32)':'rgba(255,108,125,.48)';
      ctx.lineWidth=danger?3:2;
      ctx.setLineDash(danger?[6,6]:[3,7]);
      ctx.beginPath();ctx.arc(p.x,p.y,vr+9,0,TAU);ctx.stroke();ctx.restore();
    }
    const inside={chloroplast:c.traits.photo?2:0,membrane:c.traits.armor>1.25?1:0,camouflage:0};
    if(c.form)drawPondForm(c,p,vr);
    else drawOrganism(p.x,p.y,vr,c.angle,creatureSlots(c),inside,false,c.flash,creatureTint(c));
    if(danger&&Math.sqrt(dist2(c,player))<320){
      ctx.save();ctx.fillStyle='rgba(255,133,147,.9)';ctx.font='900 12px system-ui';ctx.textAlign='center';
      ctx.fillText('!',p.x,p.y-vr-14);ctx.restore();
    }
  });
}
function drawPlayer(){
  const p=state.player,vr=p.radius*CAMERA_ZOOM;
  ctx.save();
  const halo=ctx.createRadialGradient(viewW/2,viewH/2,vr*.5,viewW/2,viewH/2,vr*2.25);
  halo.addColorStop(0,'rgba(83,255,224,.14)');halo.addColorStop(1,'rgba(83,255,224,0)');
  ctx.fillStyle=halo;ctx.beginPath();ctx.arc(viewW/2,viewH/2,vr*2.25,0,TAU);ctx.fill();
  if(p.divisionFx>0){const life=clamp(p.divisionFx/2.8,0,1),expand=(1-life)*90;ctx.strokeStyle='rgba(220,255,151,'+life+')';ctx.lineWidth=3;ctx.beginPath();ctx.arc(viewW/2,viewH/2,vr+expand,0,TAU);ctx.stroke()}
  ctx.restore();

  drawOrganism(viewW/2,viewH/2,vr,p.angle,p.slots,p.inside,true,p.feedFlash,null,p.appearance,p.slotMeta,p.stage,p.tissueRoles);
  drawHunt(p,vr);
  const range=movementStats(p).sense*CAMERA_ZOOM;ctx.strokeStyle='rgba(102,245,231,.07)';ctx.lineWidth=1;ctx.beginPath();ctx.arc(viewW/2,viewH/2,Math.min(range,360),0,TAU);ctx.stroke();

  if(countPart('filter')){
    ctx.save();ctx.fillStyle='rgba(207,255,177,.48)';
    for(let i=0;i<8;i++){const a=i*.79+state.survival*.35,d=vr+18+(i%3)*8;ctx.beginPath();ctx.arc(viewW/2+Math.cos(a)*d,viewH/2+Math.sin(a)*d,2+(i%2),0,TAU);ctx.fill()}
    ctx.restore();
  }
  if(p.attached){ctx.strokeStyle='rgba(255,153,190,.55)';ctx.lineWidth=2;ctx.setLineDash([5,5]);ctx.beginPath();const q=worldToScreen(p.attached.x,p.attached.y);ctx.moveTo(viewW/2,viewH/2);ctx.lineTo(q.x,q.y);ctx.stroke();ctx.setLineDash([])}
  ctx.save();ctx.font='800 10px system-ui';ctx.textAlign='center';ctx.fillStyle='rgba(226,255,250,.74)';ctx.fillText('나',viewW/2,viewH/2-vr-12);ctx.restore();
}
function drawEffects(){
  particles.forEach(q=>{const p=worldToScreen(q.x,q.y);ctx.globalAlpha=clamp(q.life*2,0,1);ctx.fillStyle=q.color;ctx.beginPath();ctx.arc(p.x,p.y,3*CAMERA_ZOOM,0,TAU);ctx.fill()});ctx.globalAlpha=1;
  ripples.forEach(q=>{const p=worldToScreen(q.x,q.y);ctx.globalAlpha=q.life;ctx.strokeStyle='#ffd99b';ctx.beginPath();ctx.arc(p.x,p.y,q.r*CAMERA_ZOOM,0,TAU);ctx.stroke()});ctx.globalAlpha=1;
}
function render(){
  if(!ctx)return;ctx.setTransform(dpr,0,0,dpr,0,0);drawBackground();drawBiomeScenery();drawPatches();drawFoodClusters();drawFoods();drawCreatures();drawEffects();drawPlayer();
}
function loop(ts){
  if(!running)return;
  if(viewW<10||viewH<10||canvas.width<10||canvas.height<10){resize();last=ts;raf=requestAnimationFrame(loop);return}
  const dt=Math.min(.034,(ts-last)/1000||0);last=ts;update(dt);render();raf=requestAnimationFrame(loop);
}

function refreshEnvBars(){
  const labels={light:'평균빛',temp:'온도',oxygen:'산소',salt:'염도',food:'먹이',current:'물살'};
  $('envBars').innerHTML=Object.entries(labels).map(([k,n])=>'<div class="env-row"><span>'+n+'</span><div class="bar"><i style="width:'+env[k]+'%"></i></div><b>'+Math.round(env[k])+'</b></div>').join('');
}
function updateLightSensor(){
  const box=$('lightSensor');if(!box||!state.player)return;
  const sense=lightSenseData(state.player);
  if(!sense.eyes){box.classList.add('hidden');return}
  box.classList.remove('hidden');
  $('eyeCountText').textContent='×'+sense.eyes;
  $('localLightFill').style.width=sense.percent+'%';
  if(sense.eyes===1){
    $('localLightLevel').textContent=sense.label;
    $('localLightLabel').textContent='현재 밝기';
    $('lightDirectionArrow').textContent='?';
    $('lightDirectionText').textContent='광수용기 하나로는 밝은 방향 비교가 어려워요';
  }else{
    $('localLightLevel').textContent=sense.percent+'%';
    $('localLightLabel').textContent=sense.label+' · 현재 위치';
    $('lightDirectionArrow').textContent=sense.arrow;
    if(sense.target){
      const extra=sense.eyes>=3?' · 약 '+Math.round(sense.distance/50)*50+' 거리':'';
      $('lightDirectionText').textContent=sense.arrow+' 쪽이 더 밝아요'+extra;
    }else{
      $('lightDirectionText').textContent='주변 광량이 비슷해 뚜렷한 방향이 없어요';
    }
  }
}
function updateStarterGuide(){
  const box=$('starterGuide');if(!box||!state.player)return;
  const step=$('starterStep'),title=$('starterTitle'),textEl=$('starterText'),hint=$('starterHint');
  const grow=Math.round(reproductionProgress()*100);
  box.classList.remove('done');
  if(!state.discovered.firstFood){
    step.textContent='1';title.textContent='반짝이는 먹이부터 먹어 보세요';
    textEl.textContent='화면을 끌거나 방향키로 움직여 초록빛 먹이에 닿아 보세요.';
    hint.textContent='첫 번식 때 먹이 기관 하나를 무료로 골라요.';
  }else if(state.generation>1 && !canReproduce()){
    const diet=firstDiets[state.player.freeDiet];
    step.textContent=state.generation;
    title.textContent=stageLabel()+' · 성장 '+grow+'%';
    textEl.textContent=huntGuide()||(diet?diet[1]:'먹이를 모아 다음 세대를 준비하세요.');
    hint.textContent=state.player.stage==='unicellular'?'군체 목표 · 세포 접착, 세포간 신호, 세포 분화를 모으세요.':'조직 탭에서 세포마다 역할을 정해 보세요.';
  }else if(!canReproduce()){
    step.textContent='2';title.textContent='먹으면서 성장하세요 · '+grow+'%';
    textEl.textContent='지금은 원시 섭식 단계예요. 먹이 군집을 찾아 성장하고 다음 세대에 전문 섭식기관을 선택하세요.';
    hint.textContent='DNA는 장기 진화 자원이에요. 한 세대에 다 쓰기보다 여러 세대 동안 모아 큰 기관을 노려도 돼요.';
  }else if(state.generation===1){
    step.textContent='3';title.textContent='번식 준비 완료!';
    textEl.textContent='아래에서 빛나는 “번식 · 진화” 버튼을 눌러 다음 세대의 몸을 설계하세요.';
    hint.textContent='먹이 탭에서 원하는 기관 하나를 무료로 장착하세요.';
  }else{
    step.textContent='✓';title.textContent=stageLabel()+' · '+state.generation+'세대 생존 중';
    if(state.player.stage==='multicellular'){
      textEl.textContent='세포 역할 분담이 실제 능력을 바꿉니다. 환경에 맞춰 조직 구성을 다시 설계하세요.';
      hint.textContent='감각·운동·소화·보호·광합성세포의 비율에 따라 같은 기관 조합도 다른 생물이 됩니다.';
    }else if(state.player.stage==='colony'){
      textEl.textContent='여러 세포가 붙어 협력하고 있어요. 조직 탭에서 몸의 축과 상피 조직을 진화시켜 보세요.';
      hint.textContent='조직 기반을 만든 뒤 4개 이상의 세포를 2종 이상 역할로 나누면 초기 다세포가 열립니다.';
    }else{
      textEl.textContent='먹기 → 성장 → 번식 · 진화를 반복하며 환경 변화에 맞춰 계통을 이어가세요.';
      hint.textContent='작은 생물은 먹이, 큰 포식자는 위험. 환경에 따라 유리한 기관이 달라집니다.';
    }
    box.classList.add('done');
  }
}
function refreshHud(force){
  if(!state.player)return;
  const grow=Math.round(reproductionProgress()*100),req=reproductionRequirement(),ready=canReproduce();
  $('biomeIcon').textContent=selectedBiome.icon;$('biomeName').textContent=selectedBiome.name;$('generationText').textContent=stageLabel()+' · '+state.generation+'세대 · 성장 '+grow+'%';
  $('dnaText').textContent=Math.floor(state.dna);$('energyText').textContent=Math.round(state.player.energy);$('healthText').textContent=Math.round(state.player.health);
  const n=classifyNiche();$('nicheName').textContent=n.name;$('nicheDesc').textContent=n.desc;
  const m=missionText();$('missionTitle').textContent=m[0];$('missionDesc').textContent=m[1];
  const btn=$('editorBtn');if(btn){btn.classList.toggle('ready',ready);$('editorBtnLabel').textContent=ready?'번식 · 진화':'성장 중';$('editorBtnSub').textContent=ready?'다음 세대 만들기':'생체량 '+Math.floor(state.player.biomass)+'/'+req+' · 에너지 78+'}
  updateStarterGuide();
  if(force){refreshEnvBars();updateLightSensor();}
}
function updateSenseOverlay(){
  const el=$('senseOverlay');if(!state.player){el.innerHTML='';return}
  updateLightSensor();
  let html='',p=state.player,range=movementStats(p).sense;
  if(!state.discovered.firstFood){
    let target=null,bd=Infinity;
    for(const c of foodClusters){const d=dist2(p,c);if(d<bd){bd=d;target=c}}
    if(!target){for(const f of foods){const d=dist2(p,f);if(d<bd){bd=d;target=f}}}
    if(target){
      const dx=wrappedDelta(target.x,p.x,WORLD.w),dy=wrappedDelta(target.y,p.y,WORLD.h),a=Math.atan2(dy,dx);
      const lx=viewW/2+Math.cos(a)*100,ly=viewH/2+Math.sin(a)*100;
      html+='<div class="sense-arrow" style="width:88px;height:5px;transform:translate(-4px,-2px) rotate('+a+'rad);background:linear-gradient(90deg,rgba(185,239,120,.98),transparent)"></div>';
      html+='<span class="sense-label" style="left:'+lx+'px;top:'+ly+'px;color:#eaffad;border-color:rgba(185,239,120,.4)">첫 먹이</span>';
    }
  }
  if(countPart('chemo')){
    let target=null,bd=Infinity;for(const f of foods){const d=dist2(p,f);if(d<bd){bd=d;target=f}}
    if(target&&Math.sqrt(bd)<range*2.1){const a=Math.atan2(target.y-p.y,target.x-p.x);html+='<div class="sense-arrow" style="transform:translate(-4px,-2px) rotate('+a+'rad);background:linear-gradient(90deg,rgba(168,237,123,.9),transparent)"></div>'}
  }
  const lightSense=lightSenseData(p);
  if(lightSense.eyes>=2&&lightSense.angle!=null){
    const a=lightSense.angle,width=lightSense.eyes>=3?145:118;
    const lx=viewW/2+Math.cos(a)*(width+24),ly=viewH/2+Math.sin(a)*(width+24);
    html+='<div class="sense-arrow light-arrow" style="width:'+width+'px;--counter-rotate:'+(-a)+'rad;transform:translate(-4px,-3px) rotate('+a+'rad)"></div>';
    html+='<span class="sense-label light-label" style="left:'+lx+'px;top:'+ly+'px">'+lightSense.percent+'% · '+lightSense.label+'</span>';
  }
  if(countPart('mechano')||countPart('electro')){
    creatures.forEach(c=>{const d=Math.sqrt(dist2(p,c));if(d>range*1.2||d<5)return;if(c.r<p.radius*.9&&!countPart('electro'))return;const s=worldToScreen(c.x,c.y);if(s.x<0||s.x>viewW||s.y<0||s.y>viewH)return;html+='<span class="sense-label" style="left:'+s.x+'px;top:'+s.y+'px">'+(c.r>p.radius?'〰 큰 진동':'⚡ 생체 신호')+'</span>'});
  }
  el.innerHTML=html;
}

function useSpecial(){
  const p=state.player;if(p.pulseCd>0){sound('error',{volume:.10,rate:1.2});toast('특수 행동 재사용까지 '+p.pulseCd.toFixed(1)+'초');return}
  if(countPart('toxin')){
    p.pulseCd=8;sound('bite',{volume:.18,rate:.58});creatures.forEach(c=>{const d=Math.sqrt(dist2(p,c));if(d<150)c.health-=12+countPart('toxin')*10});ripples.push({x:p.x,y:p.y,r:10,life:1.7});toast('☠️ 독소를 방출했습니다.');
  }else if(countPart('anchor')&&env.current>40){
    p.pulseCd=5;p.vx*=.1;p.vy*=.1;sound('confirm',{volume:.14,rate:.75});toast('⚓ 부착기관으로 물살을 버팁니다.');
  }else{
    p.pulseCd=4;p.vx+=Math.cos(p.angle)*150;p.vy+=Math.sin(p.angle)*150;p.energy-=5;sound('dash',{volume:.14,rate:1.08,rateJitter:.03});toast('💥 순간적으로 몸을 수축해 빠르게 벗어났어요.');
  }
}

function openEditor(){
  if(!state.started||!$('editorScreen').classList.contains('hidden'))return;
  if(!canReproduce()){
    const req=reproductionRequirement();sound('error',{volume:.13});
    toast('아직 번식할 수 없어요 · 생체량 '+Math.floor(state.player.biomass)+'/'+req+', 에너지 '+Math.round(state.player.energy)+'/78');
    return;
  }
  ensureMorphology();state.editorMode='reproduction';paused=true;editorSnapshot=JSON.parse(JSON.stringify({freeDiet:state.player.freeDiet,slots:state.player.slots,inside:state.player.inside,appearance:state.player.appearance,slotMeta:state.player.slotMeta,stage:state.player.stage,tissueRoles:state.player.tissueRoles,dna:state.dna}));
  $('gameScreen').classList.add('hidden');$('editorScreen').classList.remove('hidden');
  $("editorScreen").classList.toggle('first-diet',state.generation===1);
  $("editorScreen").scrollTop=0;
  sound('event',{volume:.16,rate:1.08});selectedPart=null;activeTab='먹이';renderEditor();
}
function closeEditor(saveChanges){
  if(!saveChanges&&editorSnapshot){state.player.slots=[...editorSnapshot.slots];state.player.inside={...editorSnapshot.inside};state.player.appearance=JSON.parse(JSON.stringify(editorSnapshot.appearance));state.player.slotMeta=JSON.parse(JSON.stringify(editorSnapshot.slotMeta));state.player.stage=editorSnapshot.stage;state.player.tissueRoles=[...editorSnapshot.tissueRoles];state.player.freeDiet=editorSnapshot.freeDiet;state.dna=editorSnapshot.dna}
  $('editorScreen').classList.add('hidden');$('gameScreen').classList.remove('hidden');paused=false;selectedPart=null;
  if(saveChanges&&state.editorMode==='reproduction'){
    const beforeStage=state.player.stage;advanceGeneration();const n=classifyNiche();save();
    if(beforeStage===state.player.stage)toast('🧬 '+state.generation+'세대 · '+n.name+' 계통이 이어집니다.');
  }else if(!saveChanges){sound('click',{volume:.12})}
  state.editorMode=null;updateLightSensor();updateSenseOverlay();last=performance.now();
}
function syncMorphologyControls(){
  ensureMorphology();const app=state.player.appearance;
  if($('bodyShapeSelect'))$('bodyShapeSelect').value=app.shape;
  if($('bodySymmetrySelect'))$('bodySymmetrySelect').value=app.symmetry;
  if($('bodyPatternSelect'))$('bodyPatternSelect').value=app.pattern;
  if($('bodyBaseColor'))$('bodyBaseColor').value=app.base;
  if($('bodyAccentColor'))$('bodyAccentColor').value=app.accent;
  const len=Math.round(app.length*100),wid=Math.round(app.width*100),op=Math.round(app.opacity*100);
  if($('bodyLengthRange'))$('bodyLengthRange').value=len;if($('bodyLengthValue'))$('bodyLengthValue').textContent=len+'%';
  if($('bodyWidthRange'))$('bodyWidthRange').value=wid;if($('bodyWidthValue'))$('bodyWidthValue').textContent=wid+'%';
  if($('bodyOpacityRange'))$('bodyOpacityRange').value=op;if($('bodyOpacityValue'))$('bodyOpacityValue').textContent=op+'%';
  refreshOrganStyleControls();updateColonyProgressUI();
}
function refreshOrganStyleControls(){
  ensureMorphology();const sel=$('organStyleSelect');if(!sel)return;
  const occupied=state.player.slots.map((type,i)=>({type,i})).filter(x=>x.type);
  if(!occupied.some(x=>x.i===organStyleSlot))organStyleSlot=occupied.length?occupied[0].i:-1;
  sel.innerHTML='<option value="">기관을 선택하세요</option>'+occupied.map(x=>'<option value="'+x.i+'">'+(x.i+1)+'번 · '+PARTS[x.type].icon+' '+PARTS[x.type].name+'</option>').join('');
  sel.value=organStyleSlot>=0?String(organStyleSlot):'';
  const meta=organStyleSlot>=0?state.player.slotMeta[organStyleSlot]:{scale:1,twist:0};
  const scale=Math.round((meta.scale||1)*100),twist=Math.round((meta.twist||0)*180/Math.PI);
  if($('organScaleRange')){$('organScaleRange').disabled=organStyleSlot<0;$('organScaleRange').value=scale}
  if($('organTwistRange')){$('organTwistRange').disabled=organStyleSlot<0;$('organTwistRange').value=twist}
  if($('organScaleValue'))$('organScaleValue').textContent=scale+'%';
  if($('organTwistValue'))$('organTwistValue').textContent=twist+'°';
}
function updateColonyProgressUI(){
  const p=state.player;if(!p||!$('colonyProgressBox'))return;
  const ids=[['adhesion','colonyStepAdhesion'],['signaling','colonyStepSignaling'],['differentiation','colonyStepDifferentiation']];
  ids.forEach(([part,id])=>$(id)?.classList.toggle('on',countPart(part)>0));
  const progress=colonyProgress();
  $('colonyStageText').textContent=p.stage==='multicellular'?'초기 다세포':p.stage==='colony'?'군체 생물':progress+'/3 준비';
  if(p.stage==='multicellular')$('colonyProgressText').textContent='군체 핵심 형질이 유지되고 있습니다. 이제 조직 역할 분담이 몸의 실제 기능을 결정합니다.';
  else if(p.stage==='colony')$('colonyProgressText').textContent='군체 단계에 진입했습니다. 조직 탭에서 몸의 앞뒤 축과 상피 조직을 얻으면 세포 역할을 나눌 수 있어요.';
  else if(progress===3)$('colonyProgressText').textContent='군체 진화 준비 완료! 이번 번식을 마치면 여러 세포가 붙어 사는 군체 단계로 넘어갑니다.';
  else $('colonyProgressText').textContent='군체 탭에서 세포 접착 → 세포간 신호 → 세포 분화를 순서대로 진화시키세요.';
  $('colonyProgressBox').classList.toggle('ready',p.stage==='unicellular'&&progress===3);
}
function applyMorphologyControl(id,value){
  ensureMorphology();const app=state.player.appearance;
  if(id==='shape')app.shape=value;
  else if(id==='symmetry')app.symmetry=value;
  else if(id==='pattern')app.pattern=value;
  else if(id==='base')app.base=value;
  else if(id==='accent')app.accent=value;
  else if(id==='length')app.length=clamp(Number(value)/100,.7,1.45);
  else if(id==='width')app.width=clamp(Number(value)/100,.7,1.45);
  else if(id==='opacity')app.opacity=clamp(Number(value)/100,.4,1);
  renderSlots();drawEditorPreview();syncMorphologyControls();
}
function renderTissueEditor(){
  ensureMorphology();const box=$('tissueEditorBox');if(!box)return;
  const unlocked=tissueEditorUnlocked(),roles=state.player.tissueRoles;
  box.classList.toggle('locked',!unlocked);box.classList.toggle('ready',multicellularReady());
  $('multicellularStageText').textContent=state.player.stage==='multicellular'?'초기 다세포':unlocked?'역할 배치 가능':'군체에서 해금';
  const grid=$('tissueCellGrid');grid.innerHTML='';
  roles.forEach((role,i)=>{
    const def=TISSUE_ROLES[role]||TISSUE_ROLES.general,b=document.createElement('button');
    b.type='button';b.className='tissue-cell'+(i===selectedTissueCell?' selected':'');b.disabled=!unlocked;b.dataset.cell=String(i);
    b.style.background='color-mix(in srgb, '+def.color+' 28%, rgba(8,26,33,.9))';b.style.borderColor=def.color;b.textContent=def.icon;b.title=(i+1)+'번 세포 · '+def.name;
    b.addEventListener('click',()=>{selectedTissueCell=i;sound('select',{volume:.07});renderTissueEditor()});grid.appendChild(b);
  });
  const role=roles[selectedTissueCell]||'general',sel=$('tissueRoleSelect');sel.value=role;sel.disabled=!unlocked;
  const posHint=selectedTissueCell===0?' · 몸 앞쪽':selectedTissueCell>=5?' · 몸 뒤쪽':' · 몸 중심/옆';
  $('tissueRoleInfo').textContent=(TISSUE_ROLES[role]||TISSUE_ROLES.general).desc+posHint;
  const spec=specializedTissueCount(),types=specializedTissueTypes();
  $('tissueSpecializedCount').textContent=spec+'/7';$('tissueTypeCount').textContent=types+'/2';
  if(state.player.stage==='multicellular'){
    $('tissueHelpText').textContent='세포 역할과 위치를 계속 바꿀 수 있어요. 앞쪽 감각세포, 뒤쪽 운동세포, 중심 소화세포처럼 알맞은 위치에 두면 추가 보너스가 생깁니다.';
    $('multicellularReadyText').textContent='초기 다세포 단계 · 조직 역할이 실제 능력에 반영됩니다.';
  }else if(!unlocked){
    $('tissueHelpText').textContent='군체가 된 뒤 조직 탭에서 몸의 앞뒤 축과 상피 조직을 진화시키면 세포별 역할을 정할 수 있어요.';
    $('multicellularReadyText').textContent='몸의 앞뒤 축 + 상피 조직이 필요해요.';
  }else if(multicellularReady()){
    $('tissueHelpText').textContent='충분한 세포 분업이 만들어졌어요. 이번 번식을 마치면 초기 다세포 단계로 진화합니다.';
    $('multicellularReadyText').textContent='다세포 진화 준비 완료!';
  }else{
    $('tissueHelpText').textContent='7개 세포 중 최소 4개를 전문화하고, 서로 다른 역할을 2종 이상 사용하세요.';
    $('multicellularReadyText').textContent='전문화 4개 + 역할 2종 필요';
  }
}
function renderEditor(){
  $('editorDnaText').textContent=Math.floor(state.dna);
  const tabs=$('partTabs');tabs.innerHTML='';
  CATS.forEach(cat=>{const b=document.createElement('button');b.className='part-tab'+(cat===activeTab?' active':'');b.textContent=cat;b.addEventListener('click',()=>{activeTab=cat;selectedPart=null;sound('select',{volume:.09});renderEditor()});tabs.appendChild(b)});
  const list=$('partList');list.innerHTML='';
  Object.values(PARTS).filter(p=>p.cat===activeTab&&!p.starter).forEach(part=>{
    const count=countPart(part.id),prereqLocked=part.requires&&!countPart(part.requires),stageLocked=part.colonyOnly&&state.player.stage==='unicellular',locked=count>=part.max,cost=partPurchaseCost(part);
    const b=document.createElement('button');b.className='part-card'+(selectedPart===part.id?' selected':'')+((locked||prereqLocked||stageLocked)?' locked':'');b.type='button';if(part.cat==='군체')b.dataset.colony='1';
    const reqText=stageLocked?' · 군체 단계에서 해금':prereqLocked?' · 먼저 '+PARTS[part.requires].name+' 필요':'';
    b.innerHTML='<div class="part-line"><span class="part-icon">'+part.icon+'</span><span class="cost">🧬 '+cost+'</span></div><b>'+part.name+' '+(count?'×'+count:'')+'</b><small>'+part.desc+reqText+(count?' · 같은 기관을 더 달면 DNA 비용이 증가해요.':'')+'</small>';
    const source=!count&&inspirationSource(part);
    if(source)b.querySelector('small').textContent=source+' 관찰 · DNA 2 할인 적용. '+part.desc;
    if(state.generation===1 && !state.player.freeDiet && firstDiets[part.id]){
      const [label,tip]=firstDiets[part.id];
      b.classList.add('diet-choice');
      b.dataset.diet=part.id;
      b.innerHTML='<span class="part-line"><span class="part-icon">'+part.icon+'</span><strong>첫 진화 무료</strong></span><b>'+label+' · '+part.name+'</b><small>'+tip+'</small>';
    }
    b.addEventListener('click',()=>choosePart(part));list.appendChild(b);
    if(!part.external&&count>0){
      const remove=document.createElement('button');remove.type='button';remove.className='part-remove';
      remove.textContent='− '+part.name+' 제거 · DNA '+partRefundValue(part)+' 회수';
      remove.addEventListener('click',()=>removeInternalPart(part));
      list.appendChild(remove);
    }
  });
  renderSlots();drawEditorPreview();updateTraitSummary();updateScienceCard();syncMorphologyControls();renderTissueEditor();
  if(!selectedPart)$('placementTip').textContent=huntGuide()||'부품을 선택하면 배치 가능한 위치가 빛나요.';
  const finish=$('finishEvolutionBtn');if(finish){
    if(state.player.stage==='unicellular'&&colonyReady())finish.textContent='군체 생물로 진화하기';
    else if(state.player.stage==='colony'&&multicellularReady())finish.textContent='초기 다세포로 진화하기';
    else finish.textContent=state.generation===1 && state.player.freeDiet ? firstDiets[state.player.freeDiet][0]+'형으로 출발하기' : '이 모습으로 생존하기';
  }
}
function choosePart(part){
  updateScienceCard(part);
  if(state.generation===1 && !state.player.freeDiet && firstDiets[part.id]){
    const p=state.player;
    if(part.external){
      const slot=[0,1,11,2,10,3,9,4,8,5,7,6].find(i=>!p.slots[i]);
      if(slot===undefined){toast('빈 자리를 하나 만들어 주세요.');return}
      p.slots[slot]=part.id;
      organStyleSlot=slot;
    }else p.inside[part.id]=1;
    p.freeDiet=part.id;
    selectedPart=null;
    sound('confirm',{volume:.18,rate:1.1});
    renderEditor();
    toast(part.name+' 장착 완료 · 되돌리면 다시 고를 수 있어요.');
    return;
  }
  if(part.colonyOnly&&state.player.stage==='unicellular'){sound('error',{volume:.12});toast('군체 단계에 먼저 진입해야 이 조직 형질을 진화시킬 수 있어요.');return}
  if(part.requires&&!countPart(part.requires)){sound('error',{volume:.12});toast(PARTS[part.requires].name+'을(를) 먼저 진화시켜야 해요.');return}
  if(state.player.stage==='colony'&&COLONY_PATH.includes(part.id)&&countPart(part.id)>=part.max){sound('error',{volume:.12});toast('군체 유지에 필요한 핵심 형질이에요.');return}
  if(countPart(part.id)>=part.max){sound('error',{volume:.12});toast('이 기관은 더 이상 달 수 없어요.');return}
  const cost=partPurchaseCost(part);
  if(state.dna<cost){sound('error',{volume:.12});toast('DNA가 '+(cost-state.dna).toFixed(1)+' 부족해요. 여러 세대 동안 모으거나 큰 먹이를 노려 보세요.');return}
  if(part.external){selectedPart=selectedPart===part.id?null:part.id;sound('select',{volume:.12,rate:selectedPart?1.04:.92});$('placementTip').textContent=selectedPart?part.icon+' '+part.name+' 배치 · 필요 DNA '+cost:'부품을 선택하면 배치 가능한 위치가 빛나요.';renderEditor()}
  else{
    state.player.inside[part.id]=(state.player.inside[part.id]||0)+1;state.dna-=cost;selectedPart=null;sound('confirm',{volume:.18,rate:1.04});renderEditor();toast(part.icon+' '+part.name+' 추가 · DNA -'+cost);
  }
}
function renderSlots(){
  ensureMorphology();
  const layer=$('slotLayer');layer.innerHTML='';const cx=50,cy=50,ext=bodyExtents(state.player.appearance);
  const rrX=clamp(34*ext.x,30,43),rrY=clamp(38*ext.y,27,43);
  state.player.slots.forEach((type,i)=>{
    const a=externalAngle(i),b=document.createElement('button');b.type='button';b.className='part-slot'+(selectedPart?' available':'')+(type?' occupied':'');
    b.style.left=(cx+Math.cos(a)*rrX)+'%';b.style.top=(cy+Math.sin(a)*rrY)+'%';b.textContent=type?PARTS[type].icon:'+';
    b.title=type?PARTS[type].name:'빈 슬롯';
    b.addEventListener('click',()=>slotClick(i));layer.appendChild(b);
  });
}
function removeInternalPart(part){
  const current=Number(state.player.inside[part.id]||0);
  if(current<=0)return;
  if(state.player.stage!=='unicellular'&&COLONY_PATH.includes(part.id)){sound('error',{volume:.12});toast('군체 이후에는 이 핵심 형질을 제거할 수 없어요.');return}
  if(part.id==='adhesion'&&(countPart('signaling')||countPart('differentiation'))){sound('error',{volume:.12});toast('세포간 신호와 분화가 이 형질에 의존하고 있어 먼저 제거할 수 없어요.');return}
  if(part.id==='signaling'&&countPart('differentiation')){sound('error',{volume:.12});toast('세포 분화를 먼저 제거해야 세포간 신호를 되돌릴 수 있어요.');return}
  if(part.id==='bodyAxis'&&countPart('epithelium')){sound('error',{volume:.12});toast('상피 조직을 먼저 제거해야 몸의 축을 되돌릴 수 있어요.');return}
  if(part.id==='epithelium'&&(specializedTissueCount()>0||state.player.stage==='multicellular')){sound('error',{volume:.12});toast('세포 역할 분담이 이 조직에 의존하고 있어 제거할 수 없어요.');return}
  const refund=partRefundValue(part);
  removeGiftIfLast(part);
  state.player.inside[part.id]=current-1;
  state.dna+=refund;selectedPart=null;
  sound('click',{volume:.12,rate:.86});toast(part.name+' 제거 · DNA '+refund+' 회수');renderEditor();
}
function slotClick(i){
  const old=state.player.slots[i];
  if(selectedPart){
    const part=PARTS[selectedPart],cost=partPurchaseCost(part);if(state.dna<cost){sound('error',{volume:.12});toast('DNA가 부족해요. 필요 '+cost);return}
    if(old){state.dna+=partRefundValue(PARTS[old]);removeGiftIfLast(PARTS[old])}
    state.player.slots[i]=selectedPart;state.dna-=cost;organStyleSlot=i;sound('confirm',{volume:.17,rate:1.08});selectedPart=null;renderEditor();
  }else if(old){
    const refund=partRefundValue(PARTS[old]);removeGiftIfLast(PARTS[old]);state.player.slots[i]=null;state.player.slotMeta[i]={scale:1,twist:0};if(organStyleSlot===i)organStyleSlot=-1;state.dna+=refund;sound('click',{volume:.12,rate:.86});toast(PARTS[old].name+' 제거 · DNA '+refund+' 회수');renderEditor();
  }
}
function updateScienceCard(part){
  const box=$('scienceCard');
  if(!part){
    const guide=huntGuide();
    const recipes='포식 입 + 감각 탭의 촉각섬모 → 목 사냥<br>여과기관 + 이동 탭의 섬모 → 흡입 사냥';
    box.innerHTML='<span class="kicker">사냥 조합 · 게임 속 진화</span><b>'+(guide||'두 기관을 달면 자동으로 사냥해요')+'</b><p>'+recipes+'</p>';
    return;
  }
  box.innerHTML='<span class="kicker">과학 노트</span><b>'+part.icon+' '+part.name+'</b><p>'+part.science+'</p>';
}
function drawEditorPreview(){
  const c=$('editorCanvas'),g=c.getContext('2d'),w=c.width,h=c.height;g.clearRect(0,0,w,h);
  const bg=g.createRadialGradient(w/2,h/2,10,w/2,h/2,w*.48);bg.addColorStop(0,'rgba(71,196,190,.12)');bg.addColorStop(1,'rgba(6,24,31,0)');g.fillStyle=bg;g.fillRect(0,0,w,h);
  const oldCtx=ctx,oldW=viewW,oldH=viewH;ctx=g;viewW=w;viewH=h;ensureMorphology();const previewStage=state.player.stage==='colony'&&specializedTissueCount()>0?'multicellular':state.player.stage;drawOrganism(w/2,h/2,105,0,state.player.slots,state.player.inside,true,0,null,state.player.appearance,state.player.slotMeta,previewStage,state.player.tissueRoles);drawHunt(state.player,105,true);ctx=oldCtx;viewW=oldW;viewH=oldH;
}
function updateTraitSummary(){
  const s=movementStats(state.player);$('traitSpeed').textContent=(s.speed/76).toFixed(1)+'×';$('traitTurn').textContent=(s.turn/2.35).toFixed(1)+'×';$('traitSense').textContent=(s.sense/110).toFixed(1)+'×';$('traitArmor').textContent=s.armor.toFixed(1)+'×';
}

function openEnvInfo(){
  $('infoTitle').textContent=selectedBiome.icon+' '+selectedBiome.name;
  const data=[['빛','광합성에 사용할 수 있는 에너지. 탁한 물이나 심해에서는 낮습니다.'],['온도','너무 높거나 낮으면 대사에 부담을 줍니다. 온도 감각과 적응 기관이 도움이 됩니다.'],['산소','활발한 생물 활동과 연결되는 환경 조건입니다.'],['염도','세포 안팎의 물 이동에 영향을 줍니다. 극단적인 염도에서는 막 보호가 중요합니다.'],['먹이','주변에 떠다니는 유기물과 플랑크톤의 양입니다.'],['물살','세포를 밀어내는 힘입니다. 편모로 헤엄치거나 부착기관으로 버틸 수 있습니다.']];
  $('infoBody').innerHTML=data.map(x=>'<div class="info-row"><b>'+x[0]+'</b><p>'+x[1]+'</p></div>').join('');$('infoModal').classList.remove('hidden');
}

function save(){
  try{
    ensureMorphology();
    localStorage.setItem(SAVE_KEY,JSON.stringify({biome:selectedBiome.id,generation:state.generation,dna:state.dna,score:state.score,slots:state.player.slots,inside:state.player.inside,appearance:state.player.appearance,slotMeta:state.player.slotMeta,stage:state.player.stage,tissueRoles:state.player.tissueRoles,discovered:state.discovered}));
    sdkScore();
  }catch(_){}
}

function setupControls(){
  readJournal();
  $('journalBtn').addEventListener('click',showJournal);
  $('journalClose').addEventListener('click',()=>$('journal').close());
  $('journal').addEventListener('close',()=>{last=performance.now()});
  buildBiomeCards();
  $('randomStartBtn').addEventListener('click',randomBiome);$('toggleBiomeBtn').addEventListener('click',()=>{sound('click',{volume:.10});toggleBiomePanel()});$('rerollBtn').addEventListener('click',()=>{sound('select',{volume:.10});buildBiomeCards();toast('생태계 목록을 다시 살펴보세요.')});
  $('openTutorialBtn').addEventListener('click',()=>{sound('event',{volume:.12});$('tutorial').classList.remove('hidden')});$('tutorialCloseBtn').addEventListener('click',()=>{sound('click',{volume:.10});$('tutorial').classList.add('hidden')});$('tutorialPlayBtn').addEventListener('click',()=>{$('tutorial').classList.add('hidden');randomBiome()});
  $('homeBtn').addEventListener('click',goHome);$('editorBtn').addEventListener('click',openEditor);$('editorCloseBtn').addEventListener('click',()=>closeEditor(false));$('finishEvolutionBtn').addEventListener('click',()=>closeEditor(true));$('undoEvolutionBtn').addEventListener('click',()=>{if(editorSnapshot){state.player.slots=[...editorSnapshot.slots];state.player.inside={...editorSnapshot.inside};state.player.appearance=JSON.parse(JSON.stringify(editorSnapshot.appearance));state.player.slotMeta=JSON.parse(JSON.stringify(editorSnapshot.slotMeta));state.player.stage=editorSnapshot.stage;state.player.tissueRoles=[...editorSnapshot.tissueRoles];state.player.freeDiet=editorSnapshot.freeDiet;state.dna=editorSnapshot.dna;selectedPart=null;organStyleSlot=-1;selectedTissueCell=0;renderEditor();toast('이번 편집을 처음 상태로 되돌렸어요.')}});
  $('pulseBtn').addEventListener('click',useSpecial);$('pauseBtn').addEventListener('click',()=>{paused=!paused;sound('click',{volume:.10});if(paused)stopAmbience();else startAmbience();$('pauseBtn').querySelector('b').textContent=paused?'계속하기':'일시정지';last=performance.now()});
  $('envInfoBtn').addEventListener('click',()=>{sound('event',{volume:.10});openEnvInfo()});$('infoCloseBtn').addEventListener('click',()=>{sound('click',{volume:.09});$('infoModal').classList.add('hidden')});

  const morphBindings=[
    ['bodyShapeSelect','change','shape'],['bodySymmetrySelect','change','symmetry'],['bodyPatternSelect','change','pattern'],
    ['bodyBaseColor','input','base'],['bodyAccentColor','input','accent'],['bodyLengthRange','input','length'],
    ['bodyWidthRange','input','width'],['bodyOpacityRange','input','opacity']
  ];
  morphBindings.forEach(([id,event,key])=>$(id)?.addEventListener(event,e=>{applyMorphologyControl(key,e.target.value);if(event==='change')sound('select',{volume:.07})}));
  $('organStyleSelect')?.addEventListener('change',e=>{
    organStyleSlot=e.target.value===''?-1:Number(e.target.value);refreshOrganStyleControls();drawEditorPreview();
  });
  $('organScaleRange')?.addEventListener('input',e=>{
    if(organStyleSlot<0)return;ensureMorphology();state.player.slotMeta[organStyleSlot].scale=clamp(Number(e.target.value)/100,.55,1.8);
    $('organScaleValue').textContent=Math.round(state.player.slotMeta[organStyleSlot].scale*100)+'%';drawEditorPreview();
  });
  $('organTwistRange')?.addEventListener('input',e=>{
    if(organStyleSlot<0)return;ensureMorphology();const deg=clamp(Number(e.target.value),-60,60);state.player.slotMeta[organStyleSlot].twist=deg*Math.PI/180;
    $('organTwistValue').textContent=Math.round(deg)+'°';drawEditorPreview();
  });
  $('tissueRoleSelect')?.addEventListener('change',e=>{
    if(!tissueEditorUnlocked())return;
    ensureMorphology();const role=TISSUE_ROLES[e.target.value]?e.target.value:'general';
    state.player.tissueRoles[selectedTissueCell]=role;sound('select',{volume:.08,rate:1.02});
    renderTissueEditor();drawEditorPreview();updateTraitSummary();
    const finish=$('finishEvolutionBtn');if(finish)finish.textContent=state.player.stage==='colony'&&multicellularReady()?'초기 다세포로 진화하기':'이 모습으로 생존하기';
  });

  window.addEventListener('keydown',e=>{if($('journal').open)return;keys[e.key]=true;if(e.key==='e'||e.key==='E')openEditor();if(e.key===' ')useSpecial();if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key))e.preventDefault()});
  window.addEventListener('keyup',e=>{keys[e.key]=false});
  window.addEventListener('resize',resize);

  canvas=$('world');
  canvas.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')pointerTarget={x:e.clientX,y:e.clientY}});
  canvas.addEventListener('pointerleave',()=>pointerTarget=null);

  const joyEl=$('joystick'),stick=$('stick');
  function joyMove(e){
    if(!joy.active||e.pointerId!==joy.pid)return;const r=joyEl.getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2,dx=e.clientX-cx,dy=e.clientY-cy,max=r.width*.34,d=Math.hypot(dx,dy)||1,scale=Math.min(1,max/d);joy.x=dx/d*scale;joy.y=dy/d*scale;stick.style.transform='translate(calc(-50% + '+(joy.x*max)+'px),calc(-50% + '+(joy.y*max)+'px))';
  }
  joyEl.addEventListener('pointerdown',e=>{joy.active=true;joy.pid=e.pointerId;joyEl.setPointerCapture(e.pointerId);joyMove(e)});
  joyEl.addEventListener('pointermove',joyMove);
  function joyEnd(e){if(e.pointerId!==joy.pid)return;joy.active=false;joy.x=joy.y=0;joy.pid=null;stick.style.transform='translate(-50%,-50%)'}
  joyEl.addEventListener('pointerup',joyEnd);joyEl.addEventListener('pointercancel',joyEnd);
  try{
    KidscadeGame?.registerPauseHandlers?.({
      pause(){paused=true;stopAmbience();$('pauseBtn')?.querySelector('b')&&( $('pauseBtn').querySelector('b').textContent='계속하기');},
      resume(){paused=false;if(running)startAmbience();last=performance.now();$('pauseBtn')?.querySelector('b')&&( $('pauseBtn').querySelector('b').textContent='일시정지');}
    });
  }catch(_){}
}

document.addEventListener('DOMContentLoaded',()=>{canvas=$('world');resize();setupControls();refreshEnvBars();});
})();