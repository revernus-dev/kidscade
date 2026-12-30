import {mountBench} from './electromagnet.mjs';
import {elements,tools as elementTools,describe} from './elements.mjs?v=fourteen1';
import {createBook} from './book.mjs';
import {validRoute,tickWaterway,rainRoute,seedRainBasin} from './waterway.mjs';
import {tickGenerator} from './generator.mjs';
import {mountDiscoveries} from './discoveries.mjs?v=discovery1';
const $=id=>document.getElementById(id);
const grid=window.MatterGrid;
const discoveries=mountDiscoveries({grid});
const stage=$('stage'),cursor=$('cursor');
const storeKey='kidscade:matter-playground:v1:';
const data={
  '자연':[['clay','점토','물을 섞거나 700℃까지 구워 보세요.'],['malachite','공작석'],['cassiterite','주석석'],['sand','모래','뜨거운 용암을 부어 유리를 만들어 보세요.'],['soil','흙','흙 위에 씨앗과 물을 놓아 보세요.'],['stone','돌'],['wood','나무'],['plant','풀'],['seed','씨앗','물기 있는 흙에서 싹이 나요.'],['vine','덩굴'],['rainbow','무지개 모래'],['snow','눈'],['ash','재'],['limestone','석회암'],['sandstone','사암'],['slate','점판암'],['marble','대리석']],
  '액체·기체':[['water','물','낮은 곳으로 흐르고 온도에 따라 모습이 바뀌어요.'],['oil','기름','물 위에 떠요.'],['ice','얼음'],['steam','수증기'],['lava','용암','물과 만나면 흑요석, 모래와 만나면 유리가 될 수 있어요.'],['honey','꿀'],['brine','소금물','물과 섞어 농도를 낮춰 보세요. 온도계로 어는점과 끓는점을 비교할 수 있어요.'],['smoke','연기'],['cloud','비구름','시간이 지나면 빗방울이 떨어져요.'],['oxygen','산소'],['nitrogen','질소','전기 도구로 누르면 분홍빛이 나요.'],['neon','네온','전기 도구로 누르면 주황빛이 나요.'],['argon','아르곤','전기 도구로 누르면 보랏빛이 나요.'],['helium','헬륨','천장을 그려 헬륨이 위로 빠져나가는 것을 막아 보세요.'],['co2','이산화탄소'],['cuso4','황산 구리 수용액','실험판에서 아연·철·코발트·은에 떨어뜨려 보세요. 상온의 표면 반응만 비교해요.'],['salt','소금']],
  '도구·전기':[['eraser','지우개'],['wall','벽','흐르는 물을 막는 벽을 그려 보세요.'],['inspect','온도계','재료를 바꾸지 않고 한 곳의 온도와 상태를 관찰해요.','#59e1dd'],['heat','데우기','누르고 있으면 최대 1,800°C까지 가열해요. 철의 녹는점은 1,538°C예요.'],['cool','식히기'],['fire','불'],['glass','유리'],['metal','철'],['zinc','아연','황산 구리 수용액과 만나면 표면에 구리가 생겨요.'],['cobalt','코발트','자석에 끌려요. 황산 구리 수용액과도 반응해요.'],['silicon','규소','녹는점이 1,414°C예요. 니켈과 비교해 보세요.'],['nickel','니켈','철보다 낮은 1,455°C에서 녹아요.'],['platinum','백금','멈춘 상태에서 1,800°C까지 데운 뒤 다시 시작해 보세요.'],['graphite','흑연','탄소로 된 흑연이에요. 실험판에서 700°C 이상으로 데우고 산소를 놓아 보세요.'],['copper','구리선','선을 그려 전구를 연결하고, 선 끝에 전기를 찍어 보세요.'],['bulb','전구'],['spark','전기','구리선 위에 잠깐 찍으면 전기가 흘러요.'],['tin','주석'],['bronze','청동'],['steel','강철'],['gold','금'],['silver','은'],['coal','석탄'],['ironOre','철광석'],['obsidian','흑요석'],['rust','녹']],
  '요리':[['berry','딸기','물에 섞어 주스를 만들거나 설탕과 함께 데워 보세요.'],['milk','우유','밀가루에 섞거나 식혀 보세요.'],['egg','달걀','밀가루와 섞어 반죽을 만든 뒤 데워 보세요.'],['flour','밀가루','물을 조금 부어 반죽해 보세요.'],['sugar','설탕','물을 섞거나 데워 보세요.'],['corn','옥수수','데우기로 팝콘을 만들어 보세요.']],
  '방사능':[
    ['uranium','우라늄','방사성 금속이에요. 빛과 반응 속도는 게임에서 과장했어요.'],
    ['plutonium','플루토늄','온도계로 열 변화를 관찰해요. 색과 온도는 게임 속 표현이에요.'],
    ['neutron','중성자','눈에 보이지 않는 중성자를 밝은 점으로 표시했어요.'],
    ['controlRod','제어봉','중성자를 흡수하는 모습을 관찰해 보세요.'],
    ['fallout','방사성 낙진','크릴과 섬모충의 피폭을 온도계로 확인해요. 발광과 재로 변하는 모습은 상상이에요.']
  ],
  '생태계 확장':[
    ['mold','곰팡이','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['spore','조류 포자','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['sapling','새싹','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['krillCyst','크릴 휴면란','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['ciliateCyst','섬모충 휴면체','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['corpse','생물의 잔해','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['glowKrill','발광 크릴','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.'],
    ['glowCiliate','발광 섬모충','게임 속 생태계 모형이에요. 발광 생물은 상상의 모습이에요.']
  ],
  '원소·화합물':[
    ['sodium','나트륨','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['magnesium','마그네슘','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['aluminum','알루미늄','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['chlorine','염소','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['mercury','수은','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['saltpeter','초석','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['aqua','왕수','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.'],
    ['cinnabar','진사','색과 반응 속도를 단순화했어요. 실제로 따라 하지 마세요.']
  ],
  '불꽃':[
    ['firework','불꽃놀이','누르면 불꽃이 올라가요. 잠시 뒤 다시 눌러 보세요.'],
    ['gunpowder','화약','게임 전용 효과예요. 실제로 따라 하지 마세요.'],
    ['thermite','테르밋','게임 전용 효과예요. 실제로 따라 하지 마세요.'],
    ['fuse','도화선','게임 전용 효과예요. 실제로 따라 하지 마세요.'],
    ['nitro','니트로','게임 전용 효과예요. 실제로 따라 하지 마세요.']
  ],
  '상상 실험':[
    ['slime','슬라임','상상 속 효과를 자유롭게 관찰해 보세요.'],
    ['antimatter','반물질','상상 속 효과를 자유롭게 관찰해 보세요.'],
    ['nigredo','니그레도','상상 속 효과를 자유롭게 관찰해 보세요.'],
    ['albedo','알베도','상상 속 효과를 자유롭게 관찰해 보세요.'],
    ['citrinitas','시트리니타스','상상 속 효과를 자유롭게 관찰해 보세요.'],
    ['philosopher','현자의 돌','상상 속 효과를 자유롭게 관찰해 보세요.']
  ],
  '생태계':[['algae','조류','물과 빛이 있는 곳에서 자라요.'],['krill','크릴','물속에 놓으면 조류를 먹어요.'],['ciliate','섬모충','크릴을 먹는 작은 생물이에요.'],['bacillus','분해균','죽은 생물을 분해해요.'],['nutrient','영양분','조류가 자라는 데 쓰여요.']]
};
const parts={
  '재료':[['water','물','누르고 있으면 물이 계속 나와요.','#389ef2'],['float','가벼운 블록','물 위에 뜨는지 살펴보세요.','#f7ce8d'],['weight','무거운 블록','물에 놓고 가벼운 블록과 비교해 보세요.','#87d9b5'],['gel','말랑 고무','떨어뜨리면 모양이 찌그러졌다 돌아와요.','#b99cff']],
  '만들기':[['wall','받침대','시작점부터 끝점까지 끌어서 선을 그려요.','#728da1'],['wheel','물레방아','축이 고정돼 있어요. 날개 한쪽에 물을 부으면 돌아가요.','#ec9e63'],['hinge','회전 관절','두 부품을 차례로 누르면 가운데 축으로 연결돼요.','#f9cf79'],['spring','스프링','두 부품을 차례로 누르고 잡아당겨 보세요.','#d5a5ff'],['rod','연결봉','두 부품의 간격을 일정하게 유지해요.','#b6e9f5'],['slider','피스톤 관절','받침대와 블록을 차례로 누르면 한 방향으로만 움직여요.','#84d9ae'],['unlink','연결 지우기','연결된 두 부품을 차례로 눌러 연결만 없애요.','#bbc8d9'],['grab','잡고 움직이기','블록을 잡고 물속으로 끌어 보세요.','#f6d891'],['erase','지우개','블록이나 물을 터치해서 지워요.','#bbc8d9']],
  '회전 장치':[['motor','모터','고정된 축이 계속 돌아요.','#78d6a9'],['gearSmall','작은 기어','다른 기어와 연결하면 빠르게 돌아요.','#b1c5d8'],['gearLarge','큰 기어','다른 기어와 연결하면 느리게 돌아요.','#b1c5d8'],['gear','기어 연결','회전 장치 두 개를 차례로 누르면 반대 방향으로 회전해요.','#b1c5d8']]
};
const titles={matter:'빈 실험판',mechanics:'빈 실험판'};
for(const [kPa,boil] of Object.entries(grid.atmospheres).sort(([a],[b])=>Number(a)-Number(b))){
  const label=Number(kPa)===101.325?'표준 101.3':kPa;
  $('ambientKPa').add(new Option(label+' kPa · '+boil+'°C',kPa));
}
const defaults={ambientKPa:101.325,wind:0,sun:54,gravity:'down',view:'normal'};
let settings={...defaults},workshop=null,workshopPromise=null,mode='matter',modeRequest=0;
const selected={matter:'sand',mechanics:'water'},group={matter:'자연',mechanics:'재료'};
const dirty={matter:false,mechanics:false},paused={matter:false,mechanics:false};
let route={intake:null,outlet:null,open:false},placing=null,routeFrame=0,flowState='closed',powerState='off';
const linked=()=>validRoute(route,grid.width,grid.height);
const portMode=k=>k==='outlet'?'mechanics':'matter';
const reverse=()=>route.direction==='reverse';
const portName=k=>k==='pump'?'펌프 단자':k==='power'?'발전 단자':(k==='intake')!==reverse()?'물 받는 곳':'물 나오는 곳';
let tool=null, pointer=null, keyboard={x:144,y:90}, heldAt=0, nextStep=false, ghost=null;
const list=()=>mode==='matter'?data:parts;
const label=key=>Object.values(data).flat().find(x=>x[0]===key)?.[1]||({sapling:'새싹',molten:'녹은 금속',starmist:'별빛 구름'})[key]||'변화한 물질';
const status=t=>{$('status').textContent=t;};

function syncTools(){
  const current=list(),cats=$('cats'),pal=$('palette');
  cats.replaceChildren();pal.replaceChildren();
  for(const name of Object.keys(current)){
    const b=document.createElement('button');b.textContent=name;
    b.setAttribute('aria-pressed',String(group[mode]===name));
    b.onclick=()=>{group[mode]=name;syncTools();cats.querySelector('[aria-pressed=true]').focus();};
    cats.append(b);
  }
  for(const [key,name,,color] of current[group[mode]]){
    const b=document.createElement('button'),i=document.createElement('i');
    b.dataset.key=key;b.setAttribute('aria-pressed',String(selected[mode]===key));
    i.style.setProperty('--swatch',color||grid.color(key));i.setAttribute('aria-hidden','true');
    b.append(i,document.createTextNode(name));
    b.onclick=()=>{
      selected[mode]=key;selectTool();
      pal.querySelectorAll('button').forEach(el=>el.setAttribute('aria-pressed',String(el===b)));
    };pal.append(b);
  }
  selectTool();
}
function selectTool(){
  workshop?.cancelLink();
  tool=Object.values(list()).flat().find(a=>a[0]===selected[mode]);
  $('selected').textContent=tool[1];$('tip').textContent=tool[2]||(mode==='matter'?'실험판에 놓고 다른 재료와 섞어 보세요.':'실험판에 놓아 보세요.');
}
function syncPlay(){
  $('play').textContent=paused[mode]?'▶ 다시 시작':'⏸ 멈추기';
  $('play').setAttribute('aria-pressed',String(paused[mode]));$('step').disabled=!paused[mode];
}
function applySettings(){
  for(const [k,v] of Object.entries(settings))$(k).value=v;
  grid.setAtmosphere(settings.ambientKPa);
  grid.wind(settings.wind/100);grid.sun(settings.sun/100);grid.gravity(settings.gravity);grid.view(settings.view);
}
async function initWorkshop(){
  workshopPromise??=import('./mechanics.mjs?v=water2').then(m=>m.makeWorkshop($('physics'))).then(w=>workshop=w).catch(e=>{workshopPromise=null;throw e;});
  return workshopPromise;
}
async function switchMode(wanted){
  let r=++modeRequest;
  if(wanted===mode)return true;
  if(wanted==='mechanics'){
    status('기계 실험을 여는 중…');$('mechanics').setAttribute('aria-busy','true');
    try{await initWorkshop();}catch(e){status('기계 실험을 열지 못했어요. 물질 실험은 계속 할 수 있어요.');console.error(e);return false;}
    finally{$('mechanics').removeAttribute('aria-busy');}
  }
  if(r!==modeRequest)return false;
  end();mode=wanted;nextStep=false;if(placing&&portMode(placing)!==wanted)placing=null;
  for(const x of ['matter','mechanics'])$(x).setAttribute('aria-pressed',String(x===mode));
  const m=mode==='matter';
  for(const id of ['sim','glow','settings','brush-row','periodic'])$(id).hidden=!m;
  $('heat-compare').hidden=!m||!thermalDemo;
  $('physics').hidden=m;$('probe').textContent='';probePoint=null;
  $('bench-label').textContent=m?'MATERIALS':'WORKSHOP';
  $('bench-title').textContent=m?'어떤 재료를 놓을까요?':'무엇을 만들어 볼까요?';
  $('hint').textContent=m?'물질을 골라 실험판에 손가락으로 그려 보세요.':'물을 붓고 길을 그리거나 블록을 떨어뜨려 보세요.';
  $('scene-title').textContent=titles[mode];syncTools();syncPlay();syncRoute();status('');return true;
}
$('matter').onclick=()=>{if(mode==='matter')status('');void switchMode('matter');};
$('mechanics').onclick=()=>void switchMode('mechanics');
$('play').onclick=()=>{paused[mode]=!paused[mode];if(route.open)paused[mode==='matter'?'mechanics':'matter']=paused[mode];syncPlay();syncRoute();};
$('step').onclick=()=>{nextStep=true;};
$('brush').oninput=e=>{$('size').value=e.target.value;};
for(const k of Object.keys(defaults))$(k).addEventListener('input',()=>{
  settings[k]=typeof defaults[k]==='number'?Number($(k).value):$(k).value;applySettings();dirty.matter=true;
});

function positionMarker(marker,port){
  marker.style.left=Math.min(90,Math.max(10,port.x/grid.width*100))+'%';
  marker.style.top=Math.min(94,Math.max(6,port.y/grid.height*100))+'%';
}
function syncRoute(){
  const k=mode==='matter'?'intake':'outlet',port=route[k],marker=$('water-marker');
  marker.hidden=!port;
  if(port){
    positionMarker(marker,port);
    marker.textContent=portName(k);
  }
  marker.dataset.flow=String(route.open&&flowState==='flow'&&!paused[mode]);
  const powerMarker=$('power-marker');
  powerMarker.hidden=mode!=='matter'||!route.power;
  if(route.power)positionMarker(powerMarker,route.power);
  powerMarker.dataset.flow=String(route.open&&powerState==='power'&&!paused[mode]);
  $('power-state').textContent=!route.power?'구리선 위에 발전 단자를 놓아 보세요.':!route.open?'물길을 열면 발전도 연결돼요.':paused[mode]?'발전 실험이 멈췄어요.':({power:'발전 중 · 구리선으로 전기가 흘러요.',still:'물레방아가 돌아가기를 기다려요.',wire:'발전 단자 아래에 구리선을 그려 주세요.'})[powerState]||'발전 연결 준비 중';
  $('place-power').disabled=!linked();
  $('remove-power').disabled=!route.power;
  const pumpMarker=$('pump-marker');
  pumpMarker.hidden=mode!=='matter'||!route.pump;
  if(route.pump)positionMarker(pumpMarker,route.pump);
  pumpMarker.dataset.flow=String(route.open&&flowState==='flow'&&!paused[mode]);
  $('place-pump').disabled=!linked();
  $('remove-pump').disabled=!route.pump;
  $('pump-switch').disabled=!route.pump;
  $('pump-switch').setAttribute('aria-pressed',String(!!route.pump&&route.pumpOn===true));
  $('pump-switch').textContent=route.pumpOn===true&&route.pump?'펌프 스위치: 켜짐':'펌프 스위치: 꺼짐';
  $('pump-state').textContent=!route.pump?'펌프를 연결하지 않으면 기존 물길처럼 움직여요.':!route.pumpOn?'스위치를 켜야 물이 흐를 수 있어요.':!route.open?'물길을 열어 주세요.':paused[mode]?'펌프 실험이 멈췄어요.':({'no-wire':'펌프 단자 아래에 구리선을 그려 주세요.','no-power':'구리선에 전기가 도착하기를 기다려요.','switch-off':'스위치가 꺼졌어요.',flow:'펌프 작동 중 · 물이 이동해요.',full:'도착 지점이 가득 찼어요.',empty:'전원이 공급되었지만 받을 물이 부족해요.'})[flowState]||'전기 연결 확인 중';
  for(const key of ['intake','outlet','power','pump']){
    const b=$('place-'+key);
    b.textContent=portName(key)+(route[key]?' 옮기기':' 놓기');
    b.setAttribute('aria-pressed',String(placing===key));
  }
  $('save').textContent=linked()?'물길 작품 저장':'작품 저장';
  $('direction').value=reverse()?'reverse':'forward';
  $('flow').disabled=!linked();
  $('flow').textContent=route.open?'물길 닫기':'물길 열기';
  const text=placing?portName(placing)+'을 놓을 자리를 실험판에서 눌러요.':
    route.open?(paused[mode]?'두 실험판이 멈췄어요.':({flow:reverse()?'물이 물질 실험판으로 흐르고 있어요.':'물이 기계 실험판으로 흐르고 있어요.',full:reverse()?'물 나오는 곳 주변이 막혔어요. 빈 공간을 만들어 주세요.':'기계 실험판이 가득 찼어요. 물을 지우면 다시 흘러요.',empty:'물 받는 곳에 물이 모이면 흘러가요.','switch-off':'펌프 스위치가 꺼져 물이 멈췄어요.','no-wire':'펌프에 구리선을 연결해 주세요.','no-power':'펌프에 전기가 공급되면 물이 흘러요.'})[flowState]||'물길이 열렸어요.'):
    linked()?'두 곳이 연결됐어요. 물길을 열면 물이 흘러요.':'두 실험판에 물길의 시작과 끝을 놓아 보세요.';
  $('flow-state').textContent=text;
}
function savePort(p){
  const k=placing;
  route[k]={x:Math.min(grid.width-1,Math.max(0,Math.floor(p.x))),y:Math.min(grid.height-1,Math.max(0,Math.floor(p.y)))};
  if(k==='pump')route.pumpOn=false;
  placing=null;flowState='closed';powerState='off';dirty[mode]=true;syncRoute();
  status(portName(k)+'을 놓았어요.');
}
for(const k of ['intake','outlet','power','pump'])$('place-'+k).onclick=async()=>{
  if(placing===k){placing=null;syncRoute();return;}
  if(!await switchMode(portMode(k)))return;
  end();placing=k;$('waterway').open=true;syncRoute();stage.focus();
};
$('remove-power').onclick=()=>{route.power=null;placing=null;powerState='off';dirty.matter=true;syncRoute();};
$('remove-pump').onclick=()=>{
  // Removing a pump must not unexpectedly start unpowered water transfer.
  route.pump=null;route.pumpOn=false;route.open=false;placing=null;routeFrame=0;flowState='closed';powerState='off';
  dirty.matter=dirty.mechanics=true;syncRoute();
};
$('pump-switch').onclick=()=>{
  if(!route.pump)return;
  route.pumpOn=!route.pumpOn;flowState=route.pumpOn?'closed':'switch-off';
  dirty.matter=dirty.mechanics=true;syncRoute();
};
$('direction').onchange=()=>{
  route.direction=$('direction').value;
  route.open=false;placing=null;routeFrame=0;flowState='closed';powerState='off';
  dirty.matter=dirty.mechanics=true;syncRoute();
};
$('flow').onclick=()=>{
  if(!linked())return;
  placing=null;route.open=!route.open;routeFrame=0;flowState='closed';powerState='off';
  if(route.open)paused[mode==='matter'?'mechanics':'matter']=paused[mode];
  dirty.matter=dirty.mechanics=true;syncRoute();
};

let probePoint=null,probeTime=0;
function observe(p){
  const v=grid.read(p.x,p.y);
  if(!v)return;
  const name=v.molten?'녹은 '+(v.metalKey?label(v.metalKey):'금속'):v.name||label(v.key);
  const point=v.meltPoint?'녹는점 '+v.meltPoint+'°C':v.freezeAt!=null?
    (v.saltUnits?'모형 농도 '+v.saltUnits+'/4 · ':'')+'어는점 '+v.freezeAt+'°C · 끓는점 '+v.boilAt+'°C':
    v.key==='steam'?'물의 끓는점 '+v.boilAt+'°C':v.key==='ice'?'녹는점 0°C':v.key==='salt'?'소금 '+v.saltUnits+'/4':'';
  const spec=grid.electrical(v.key,v.saltUnits);
  const conduction=spec?(!Number.isFinite(spec.resistance)?'절연체':
    '전도성 '+(spec.resistance<.2?'매우 높음':spec.resistance<1?'높음':spec.resistance<6?'보통':'낮음')):'';
  const text=[v.id===0?'빈 칸':name,v.key==='neutron'?'입자':v.phase,v.exposure!=null?'피폭 지수 '+v.exposure+'(게임 값)':'',v.glowing?'방전 중':'',v.temp+'°C',point,conduction,spec?.magnetic?'자석에 끌림':'',v.brightness!=null?'밝기 '+Math.round(100*v.brightness)+'%':'',v.airPercent!=null?'공기 중 산소 약 '+v.airPercent.toFixed(1)+'%':'',v.specificHeat?'비열 약 '+v.specificHeat+' J/(g·K)':'',v.boilAt!=null?Number(v.ambientKPa.toFixed(1))+' kPa':'',settings.view==='pressure'?'상대 압력 '+v.pressure:''].filter(Boolean).join(' · ');
  if($('probe').value!==text)$('probe').value=text;
}
function mark(p) {
  cursor.hidden=false;cursor.style.left=(p.x/288*100)+'%';cursor.style.top=(p.y/180*100)+'%';
  const d=mode==='matter'?(+$('brush').value*2+1)/288*100:2;
  cursor.style.width=d+'%';cursor.style.aspectRatio=1;
  if(mode==='matter'){
    probePoint=p;
    observe(p);
  }
}
function at(e){
  const r=stage.getBoundingClientRect(),clamp=(v,max)=>Math.min(max-1,Math.max(0,v));
  return {x:clamp((e.clientX-r.left)/r.width*288,288),y:clamp((e.clientY-r.top)/r.height*180,180)};
}
function mix(p,q=p,erase=false){
  if(tool[0]==='inspect'){mark(p);return;}
  if(thermalDemo)resetPair();
  grid.paint(erase?'eraser':tool[0],+$('brush').value,q.x,q.y,p.x,p.y);dirty.matter=true;
}
const meters=p=>[p.x/18,p.y/18];
function machine(p,q=p,key=tool[0]) {
  const result=workshop.action(key,...meters(p),...meters(q));if(key!=='grab')dirty.mechanics=true;
  if(typeof result==='string')status(result);
}
stage.addEventListener('pointerdown',e=>{
  if(pointer||e.button>2)return;
  e.preventDefault();if(placing){savePort(at(e));return;}
  stage.setPointerCapture(e.pointerId);
  const p=at(e),key=selected[mode];mark(p);
  pointer={id:e.pointerId,p,origin:p,key,erase:e.button===2};heldAt=performance.now();
  if(mode==='matter')mix(p,p,pointer.erase);
  else if(key!=='wall')machine(p,p,key);
});
stage.addEventListener('pointermove',e=>{
  const p=at(e);if(!pointer||pointer.id!==e.pointerId){if(e.pointerType==='mouse')mark(p);return;}
  mark(p);
  if(mode==='matter')mix(p,pointer.p,pointer.erase);
  else if(pointer.key==='wall')ghost=[...meters(pointer.origin),...meters(p)];
  else if(pointer.key==='grab'){workshop.move(...meters(p));dirty.mechanics=true;}
  pointer.p=p;
});
function end(e){
  if(!pointer||(e&&e.pointerId!==pointer.id))return;
  if(e?.type==='pointerup'&&mode==='mechanics'&&pointer.key==='wall')machine(at(e),pointer.origin,'wall');
  if(workshop)workshop.release();
  pointer=null;ghost=null;cursor.hidden=true;
}
for(const name of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(name,end);
stage.addEventListener('pointerleave',()=>{if(!pointer)cursor.hidden=true;});
stage.addEventListener('contextmenu',e=>e.preventDefault());
window.addEventListener('blur',()=>end());
stage.addEventListener('keydown',e=>{
  const shift=e.shiftKey?10:3;
  const dirs={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  if(e.key==='Escape'&&placing){placing=null;syncRoute();return;}
  if(e.key==='Escape'&&mode==='mechanics'){workshop.cancelLink();status('연결 선택을 취소했어요.');return;}
  if(dirs[e.key]){
    e.preventDefault();const [dx,dy]=dirs[e.key];keyboard={x:Math.min(287,Math.max(0,keyboard.x+dx*shift)),y:Math.min(179,Math.max(0,keyboard.y+dy*shift))};mark(keyboard);
  }else if(e.key===' '||e.key==='Enter'){
    e.preventDefault();if(placing){savePort(keyboard);return;}
    if(mode==='matter')mix(keyboard);else if(tool[0]!=='grab')machine(keyboard,keyboard);
  }
});
stage.addEventListener('focus',()=>mark(keyboard));
stage.addEventListener('blur',()=>{if(!pointer)cursor.hidden=true;});
function advanceScene(engine,n){
  if(!route.open||!workshop){engine.advance(n);return;}
  for(let i=0;i<n;i++){
    grid.advance();
    if(++routeFrame%3===0){
      const power=tickGenerator(grid,workshop,route);
      const state=tickWaterway(grid,workshop,route);
      if(state==='flow')dirty.matter=dirty.mechanics=true;
      if(power==='power')dirty.matter=dirty.mechanics=true;
      if(flowState!==state||powerState!==power){flowState=state;powerState=power;syncRoute();}
    }
    workshop.advance();
  }
}
let thermalDemo=null,thermalTime=0;
function refreshPair(){
  if(!thermalDemo)return;
  const values=thermalDemo.points.map(([x,y,key,name])=>{
    const v=grid.read(x,y);
    if(thermalDemo.candles)return name+' '+(v.airPercent==null?'—':v.airPercent.toFixed(1)+'%')+(v.candleLit?' 타는 중':' 꺼짐');
    return name+' '+(v.key===key?v.temp+'°C':'—');
  });
  const line=values.join('  ·  ');
  if($('heat-pair').textContent!==line)$('heat-pair').textContent=line;
}
function resetPair(){
  thermalDemo=null;
  $('heat-compare').hidden=true;
}
$('heat-both').onclick=()=>{
  if(mode!=='matter')return;
  if(thermalDemo?.candles){
    thermalDemo.uncover();
    $('heat-both').disabled=true;
    $('heat-instruction').textContent='작은 컵을 열었어요. 공기가 다시 들어와도 꺼진 촛불은 저절로 켜지지 않아요.';
    dirty.matter=true;refreshPair();return;
  }
  if(!thermalDemo?.pulse)return;
  thermalDemo.pulse();
  $('heat-both').disabled=true;
  $('heat-instruction').textContent='같은 질량에 같은 열을 줬어요. 비열이 큰 쪽은 온도가 덜 올라요. 다시 시작을 누르면 열이 퍼져요.';
  dirty.matter=true;refreshPair();
};
let last=performance.now(),acc=0,slow=0;
function frame(now){
  const dt=Math.min(50,now-last);last=now;
  acc=Math.min(acc+dt,50);
  if(pointer&&now-heldAt>60){
    if(mode==='matter')mix(pointer.p,pointer.p,pointer.erase);
    else if(pointer.key==='water')machine(pointer.p,pointer.p,'water');
    heldAt=now;
  }
  const m=mode==='matter',engine=m?grid:workshop;
  if(engine){
    const period=1000/(slow>10?30:60),n=Math.floor(acc/period);
    if($('book').open)acc=0;
    else if(!paused[mode]&&n){advanceScene(engine,Math.min(n,2));acc-=n*period;}
    else if(nextStep){advanceScene(engine,1);nextStep=false;acc=0;}
    if(m&&probePoint&&now-probeTime>=150){
      observe(probePoint);probeTime=now;
    }
    if(m&&thermalDemo&&now-thermalTime>=150){refreshPair();thermalTime=now;}
    book.collect(grid.peekDiscoveries());
    if(m)grid.draw(now);else workshop.draw(ghost);
  }
  discoveries.poll(now);
  slow=Math.max(0,slow+(performance.now()-now>20?2:-1));
  requestAnimationFrame(frame);
}

function prepareThermalDemo(key,grid){
  const put=grid.seedRect;
  if(key==='candles'){
    const points=[[43,106,null,'열린 곳'],[128,106,null,'작은 컵'],[228,106,null,'큰 컵']];
    put('wall',6,151,276,6);
    for(const [x] of points)grid.seedCandle(x,150);
    for(const [x,top,r] of [[128,72,28],[228,26,48]]){
      put('glass',x-r,top,4,151-top);
      put('glass',x+r-3,top,4,151-top);
      put('glass',x-r,top,2*r+1,4);
    }
    return {points,candles:true,uncover(){put('eraser',100,72,57,4);}};
  }
  if(key==='capacity'){
    const points=[[77,112,'water','왼쪽 물'],[203,112,'sand','오른쪽 모래']];
    for(const [x,y,material] of points){
      put('wall',x-47,66,94,82);
      put('eraser',x-43,66,86,78);
      put(material,x-43,80,86,64);
    }
    return {points,pulse(){for(const [x,y] of points)grid.paint('heat',15,x,y);}};
  }
  const points=[[149,58,'copper','위 구리'],[149,122,'wood','아래 나무']];
  for(const [,y,material] of points){
    put(material,40,y-14,104,28,4,120);
    put(material,144,y-14,104,28,4,20);
  }
  return {points};
}
function seedElements(key,put){
  if(key==='air-boil'){
    [95,105,115].forEach((temp,i)=>{
      const x=14+i*92;
      put('wall',x,76,76,72);
      put('eraser',x+4,76,68,68);
      put('water',x+4,101,68,43,0,temp);
    });
  }else if(key==='salinity'){
    [0,2,4].forEach((level,i)=>{
      const x=14+92*i;
      put('wall',x,76,76,68);
      put('eraser',x+4,76,68,64);
      put(level?'brine':'water',x+4,90,68,50,level,-8);
    });
  }else if(key==='gas-lights'){
    ['neon','nitrogen','argon'].forEach((gas,i)=>{
      const y=24+52*i;
      put('wall',38,y,212,28);
      put(gas,42,y+4,204,20);
    });
  }else if(key==='helium-lids'){
    for(const x of [30,166]){
      put('wall',x,35,4,120);put('wall',x+88,35,4,120);
      put('wall',x,155,92,4);put('helium',x+18,124,56,15);
    }
    put('wall',30,32,92,4);
  }else if(key==='displacement'){
    ['zinc','metal','cobalt','silver'].forEach((metal,i)=>{
      const x=8+i*69;
      put('wall',x,125,63,4);put('wall',x,66,4,59);put('wall',x+59,66,4,59);
      put(metal,x+4,101,55,24);
      put('cuso4',x+4,100,55,1);
    });
  }else if(key==='metals'){
    ['nickel','metal','platinum'].forEach((metal,i)=>{
      const x=14+i*92;
      put('wall',x,138,76,4);put('wall',x,100,4,38);put('wall',x+72,100,4,38);
      put(metal,x+24,64,28,28);
    });
  }
}
const exampleSets={
  matter:[
    ['candles','어느 촛불이 먼저 꺼질까?','같은 촛불 세 개를 열린 곳과 크기가 다른 두 컵에 놓았어요. 불이 꺼졌을 때도 산소가 남아 있을까요?'],
    ['capacity','물과 모래에 같은 열을 주면?','같은 질량으로 가정한 물과 모래가 20°C에서 시작해요. 두 곳의 온도 변화를 비교해 보세요.'],
    ['conduction','구리와 나무의 열전도','두 막대의 왼쪽 절반만 120°C로 데웠어요. 열이 어느 쪽에서 더 빨리 퍼질까요?'],
    ['air-boil','95°C 물도 끓을까?','왼쪽부터 95°C, 105°C, 115°C예요. 기압을 고른 뒤 한 단계를 눌러 보세요. 예제를 다시 열면 처음 온도로 돌아와요.'],
    ['salinity','같은 −8°C, 어느 쪽이 얼까?','왼쪽부터 물, 묽은 소금물, 진한 소금물이에요. 온도계로 어는점을 확인하고 한 단계씩 진행해 보세요.'],
    ['gas-lights','빛나는 기체관','위부터 네온, 질소, 아르곤이에요. 전기 도구로 관 안을 눌러 빛깔을 비교해 보세요. 색은 모형으로 표현했어요.'],
    ['displacement','어느 금속에 구리가 생길까?','아연 · 철 · 코발트 · 은 위에 같은 양의 황산 구리 수용액을 놓아요.'],
    ['helium-lids','헬륨과 두 개의 통','왼쪽 통만 뚜껑을 닫았어요. 다시 시작하면 헬륨은 어디로 갈까요?'],
    ['metals','어느 금속이 먼저 녹을까?','왼쪽부터 니켈, 철, 백금이에요. 멈춘 채로 같은 곳을 같은 시간만큼 데워 보세요.'],
    ['dessert','딸기와 케이크','딸기 주스를 얼리고, 달걀과 밀가루로 케이크를 구워 보세요.'],
    ['starfall','무지개 비 정원','별빛 구름에서 내린 비가 씨앗과 만나면 어떻게 될까요?'],
    ['kiln','용암 유리 공방','같은 용암을 모래, 흙, 무지개 모래에 부어 보세요.'],
    ['bakery','작은 빵집','밀가루와 물로 만든 반죽을 데워 보세요. 옆에는 옥수수와 설탕도 있어요.'],
    ['garden','두 가지 나무','진흙과 무지개 물에서 자라는 나무를 비교해 보세요.'],
    ['pond','빗방울 연못','비가 내려 물이 차고 작은 생물이 물가에 모여요.'],
    ['volcano','작은 화산','뜨거운 용암이 차가운 물을 만나 어떻게 바뀌는지 보세요.'],
    ['lamp','전구가 켜지는 길','구리선을 따라 전기가 흐르면 전구가 켜져요.'],
    ['freeze','얼었다 녹는 물','물통 한쪽을 식히고 다른 쪽을 데워 보세요.']],
  mechanics:[
    ['wave','뜨는 블록, 가라앉는 블록','같은 크기의 가벼운 블록과 무거운 블록을 물에 떨어뜨려요.'],
    ['slide','말랑 고무 미끄럼틀','고무가 튕기는 모습과 단단한 블록의 움직임을 비교해요.'],
    ['wheel','물로 돌리는 물레방아','날개 위에 물을 부어 물레방아를 돌려 보세요.'],['joints','관절과 스프링 실험','회전 관절, 스프링, 연결봉에 매달린 블록을 잡아당겨 비교해요.'],['gears','기어와 피스톤','크기가 다른 기어의 회전과 직선 이동 관절을 관찰해요.']]
};
function replaceConfirm(target=mode){
  if(!(target==='waterway'?(dirty.matter||dirty.mechanics):dirty[target]))return Promise.resolve(true);
  const d=$('confirm-dialog');d.returnValue='cancel';d.showModal();
  return new Promise(resolve=>d.addEventListener('close',()=>resolve(d.returnValue==='replace'),{once:true}));
}
function disconnect(which){
  route[which==='matter'?'intake':'outlet']=null;route.power=null;route.pump=null;route.pumpOn=false;route.open=false;placing=null;flowState='closed';powerState='off';syncRoute();
}
function fresh(){end();disconnect(mode);if(mode==='matter'){resetPair();grid.clear();settings={...defaults};applySettings();}else workshop.reset();dirty[mode]=false;}
$('examples').onclick=()=>{
  const list=$('example-list');list.replaceChildren();
  for(const [key,name,desc] of [...exampleSets[mode],['rain-route','빗물로 물레방아 돌리기','빗물을 수로에 모아 다른 실험판의 물레방아로 보내요. 두 실험판이 바뀌어요.'],['hydro-route','빗물로 전구 켜기','물레방아 회전으로 구리선에 전기를 보내요.'],['pump-route','전기 펌프 실험','스위치를 켜고 구리선에 전기를 보내면 물길이 움직여요.']]){
    const b=document.createElement('button'),small=document.createElement('small');
    small.textContent=desc;b.append(document.createTextNode(name),small);b.dataset.example=key;
    b.onclick=async()=>{
      $('example-dialog').close();
      if(key==='rain-route'||key==='hydro-route'||key==='pump-route'){
        if(!await replaceConfirm('waterway'))return;
        try{await initWorkshop();}catch{status('기계 실험을 열지 못했어요.');return;}
        await switchMode('matter');end();resetPair();grid.clear();settings={...defaults};applySettings();seedRainBasin(grid);
        workshop.example('bridge-wheel');route=rainRoute();placing=null;routeFrame=0;flowState='closed';powerState='off';
        if(key==='hydro-route'||key==='pump-route'){
          grid.seedRect('copper',20,16,76,1);grid.seedRect('bulb',96,14,6,5);
          route.power={x:20,y:16};
        }
        if(key==='pump-route'){
          route.pump={x:42,y:16};route.pumpOn=false;
          selected.matter='spark';group.matter='도구·전기';syncTools();
        }
        titles.matter=key==='pump-route'?'전기 펌프':key==='hydro-route'?'빗물 발전소':'빗물 수로';titles.mechanics='빗물 물레방아';
        $('scene-title').textContent=titles.matter;$('waterway').open=true;
        dirty.matter=dirty.mechanics=true;syncRoute();
        status(key==='pump-route'?'물길을 열고 펌프 스위치를 켠 뒤 펌프 단자 아래 구리선에 전기를 찍어 보세요. 계속 돌리려면 물레방아에도 물을 부어 주세요.':key==='hydro-route'?'물길을 열고 물레방아가 돌 때 구리선과 전구를 관찰해 보세요.':'물길을 열고 기계 실험에서 물레방아를 확인해 보세요.');
        return;
      }
      if(!await replaceConfirm())return;
      fresh();titles[mode]=name;$('scene-title').textContent=name;
      if(mode==='mechanics'){workshop.example(key);}
      else{
        const put=grid.seedRect;
        if(key==='capacity'||key==='conduction'||key==='candles'){
          thermalDemo=prepareThermalDemo(key,grid);
          paused.matter=true;nextStep=false;syncPlay();
          selected.matter='inspect';group.matter='도구·전기';syncTools();
          settings.view=thermalDemo.candles?'normal':'heat';applySettings();
          $('heat-compare').hidden=false;
          $('heat-both').hidden=!thermalDemo.pulse&&!thermalDemo.candles;
          $('heat-both').textContent=thermalDemo.candles?'작은 컵 열기':'같은 열 주기';
          $('heat-both').disabled=false;
          $('heat-instruction').textContent=thermalDemo.candles?
            '다시 시작을 누르고 산소 비율을 비교해 보세요. 이 모형에서는 약 16%에서 촛불이 꺼져요.':thermalDemo.pulse?
            '두 컵의 가운데 온도예요. 같은 열 주기를 누르고 온도 차이를 확인해 보세요.':
            '다시 시작을 누르세요. 120°C와 20°C가 맞닿은 경계에서 오른쪽으로 6칸 떨어진 곳의 온도예요.';
          refreshPair();
        }else if(key==='air-boil'){
          seedElements(key,put);
          paused.matter=true;nextStep=false;syncPlay();
          selected.matter='inspect';group.matter='도구·전기';syncTools();
          $('settings').open=true;
          status('왼쪽부터 95°C · 105°C · 115°C. 실험 설정에서 주변 기압을 고르고 한 단계를 눌러 보세요.');
        }else if(key==='salinity'){
          seedElements(key,put);
          paused.matter=true;nextStep=false;syncPlay();
          selected.matter='inspect';group.matter='도구·전기';syncTools();
          status('처음 온도는 모두 −8°C예요. 물 · 농도 2 · 농도 4 순서로 비교하세요.');
        }else if(key==='gas-lights'){
          seedElements(key,put);
          paused.matter=false;nextStep=false;syncPlay();
          selected.matter='spark';group.matter='도구·전기';syncTools();
          status('위부터 네온 · 질소 · 아르곤. 관 안을 눌러 색을 비교해 보세요.');
        }else if(key==='displacement'){
          seedElements(key,put);
          paused.matter=true;nextStep=false;syncPlay();
          selected.matter='inspect';group.matter='도구·전기';syncTools();
          status('왼쪽부터 아연 · 철 · 코발트 · 은. 다시 시작한 뒤 표면의 구리와 용액 색을 온도계로 확인해 보세요.');
        }else if(key==='helium-lids'||key==='metals'){
          seedElements(key,put);
          paused.matter=true;nextStep=false;syncPlay();
          selected.matter=key==='metals'?'heat':'inspect';group.matter='도구·전기';syncTools();
          status(key==='metals'?'왼쪽부터 니켈 · 철 · 백금. 가운데를 데우고 다시 시작해 보세요.':'다시 시작을 눌러 두 통을 비교해 보세요.');
        }else if(key==='dessert'){
          for(const [x,lower,upper] of [[35,'berry','water'],[163,'flour','egg']]){
            put('wall',x,142,90,4);put('wall',x,85,4,57);put('wall',x+86,85,4,57);
            put(lower,x+4,131,82,11);put(upper,x+4,95,82,11);
          }
          selected.matter='cool';group.matter='도구·전기';syncTools();
          status('왼쪽 주스를 꾹 눌러 얼려 보세요. 오른쪽 반죽은 데우기로 구워요.');
        }else if(key==='starfall'){
          put('wall',20,154,248,4);put('wall',20,123,4,31);put('wall',264,123,4,31);
          for(let x=40;x<255;x+=36)put('seed',x,153,3,1);
          put('starmist',36,30,216,8);
          selected.matter='seed';group.matter='자연';syncTools();
          status('무지개 비가 내리는 곳에 씨앗을 더 뿌려 보세요.');
        }else if(key==='kiln'||key==='bakery'||key==='garden'){
          const beds=key==='kiln'?['sand','soil','rainbow']:key==='bakery'?['flour','corn','sugar']:['mud','magic'];
          beds.forEach((mat,n)=>{
            const x=beds.length===3?18+n*88:55+n*108;
            put('wall',x,140,76,4);put('wall',x,90,4,50);put('wall',x+72,90,4,50);
            put(mat,x+4,126,68,14);
            if(key==='kiln')put('lava',x+22,42,32,18);
            if(mat==='flour')put('water',x+4,98,68,14);
            if(key==='garden')put('seed',x+30,100,16,1);
          });
          selected.matter=key==='kiln'?'lava':key==='bakery'?'heat':'seed';
          group.matter=key==='kiln'?'액체·기체':key==='bakery'?'도구·전기':'자연';
          syncTools();status(key==='kiln'?'왼쪽부터 모래, 흙, 무지개 모래예요.':key==='bakery'?'왼쪽 반죽을 꾹 눌러 보세요. 너무 오래 데우면 타요.':'왼쪽은 진흙, 오른쪽은 무지개 물이에요.');
        }else if(key==='pond'){
          put('wall',32,90,4,81);put('wall',252,90,4,81);put('wall',32,169,224,4);
          put('water',36,121,216,48);put('soil',36,158,216,11);put('cloud',90,29,112,8);
          put('nutrient',90,153,100,5);put('algae',83,120,42,2);put('krill',104,129,7,2);
          put('ciliate',134,136,3,2);put('bacillus',157,161,10,2);put('seed',166,154,15,2);
        }else if(key==='volcano'){
          put('wall',26,156,236,5);put('wall',25,117,4,40);put('wall',258,116,4,40);
          put('water',156,133,102,23);for(let i=0;i<56;i++)put('stone',71+i,106+i/2,3,3);
          put('lava',61,81,31,10);
        }else if(key==='lamp'){
          put('copper',60,99,145,3);put('copper',61,90,4,11);put('bulb',203,95,12,12);
          selected.matter='spark';group.matter='도구·전기';syncTools();
          status('왼쪽 구리선 끝을 전기 도구로 톡 눌러 보세요.');
        }else if(key==='freeze'){
          put('wall',50,131,188,4);put('wall',49,88,4,45);put('wall',235,88,4,45);
          put('water',53,99,182,32);put('ice',61,93,40,6);
        }
      }
      dirty[mode]=true;
    };list.append(b);
  }
  $('example-dialog').showModal();
};
$('clear').onclick=async()=>{
  if(!await replaceConfirm())return;
  fresh();titles[mode]='빈 실험판';$('scene-title').textContent=titles[mode];status('새 실험판을 열었어요.');
};
function snapshot(){
  if(linked())return {version:2,mode:'waterway',active:mode,route,titles,settings,grid:grid.snapshot(),workshop:workshop.snapshot()};
  return {version:1,mode,title:titles[mode],settings:mode==='matter'?settings:undefined,state:mode==='matter'?grid.snapshot():workshop.snapshot()};
}
function persist(project){
  try{
    localStorage.setItem(storeKey+project.mode,JSON.stringify(project));
    for(const key of project.mode==='waterway'?['matter','mechanics']:[mode])dirty[key]=false;
    status(project.mode==='waterway'?'두 실험판을 물길 작품으로 저장했어요.':'이 브라우저에 작품을 저장했어요.');
  }catch{status('브라우저에 저장할 공간이 없어요. 파일로 내보낼 수 있어요.');}
}
$('save').onclick=()=>persist(snapshot());
function restoreSettings(s={}){
  s=s||{};
  settings={
    ambientKPa:grid.setAtmosphere(s.ambientKPa),
    wind:Number.isFinite(s.wind)?Math.min(100,Math.max(-100,s.wind)):0,
    sun:Number.isFinite(s.sun)?Math.min(100,Math.max(0,s.sun)):54,
    gravity:['down','up','left','right','none'].includes(s.gravity)?s.gravity:'down',
    view:['normal','heat','pressure'].includes(s.view)?s.view:'normal'};
  applySettings();
}
const titleOf=s=>typeof s==='string'?s.slice(0,30):'불러온 작품';
let loading=false;
async function restore(text){
  if(loading)return;
  loading=true;
  try{
    if(text.length>1500000)throw Error('size');
    const o=JSON.parse(text);
    if(o?.version===2&&o.mode==='waterway'){
      if(!validRoute(o.route,grid.width,grid.height)||!Object.hasOwn(titles,o.active))throw Error('format');
      const w=await initWorkshop();
      grid.validateAndRead(o.grid);w.validate(o.workshop);
      if(!await replaceConfirm('waterway'))return;
      await switchMode(o.active);end();
      grid.restore(o.grid);resetPair();w.restore(o.workshop);restoreSettings(o.settings);
      route={intake:o.route.intake,outlet:o.route.outlet,open:o.route.open,direction:o.route.direction??'forward',power:o.route.power??null,pump:o.route.pump??null,pumpOn:o.route.pumpOn===true};
      routeFrame=0;flowState='closed';powerState='off';placing=null;
      for(const key of ['matter','mechanics']){titles[key]=titleOf(o.titles?.[key]);dirty[key]=false;paused[key]=true;}
      $('scene-title').textContent=titles[mode];$('waterway').open=true;syncPlay();syncRoute();
      status('물길 작품을 불러왔어요. 다시 시작을 누르면 물이 움직여요.');
      return;
    }
    if(o?.version!==1||!Object.hasOwn(titles,o.mode)||!o.state)throw Error('format');
    const w=o.mode==='matter'?null:await initWorkshop();
    if(w)w.validate(o.state);
    else grid.validateAndRead(o.state);
    if(!await replaceConfirm(o.mode))return;
    if(o.mode==='matter'){grid.restore(o.state);resetPair();restoreSettings(o.settings);}
    else w.restore(o.state);
    disconnect(o.mode);
    await switchMode(o.mode);titles[mode]=titleOf(o.title);
    $('scene-title').textContent=titles[mode];dirty[mode]=false;status('작품을 불러왔어요.');
  }catch{status('이 작품을 열 수 없어요. 물질 놀이터에서 저장한 파일인지 확인해 주세요.');}
  finally{loading=false;}
}
function loadSlot(key){
  try{
    const s=localStorage.getItem(storeKey+key);
    if(!s){status(key==='waterway'?'저장한 물길 작품이 아직 없어요.':'이 모드에서 저장한 작품이 아직 없어요.');return;}
    void restore(s);
  }catch{status('이 브라우저에서 저장한 작품을 읽을 수 없어요.');}
}
$('load').onclick=()=>loadSlot(mode);
$('route-load').onclick=()=>loadSlot('waterway');
$('file-save').onclick=()=>{
  const project=snapshot();
  const url=URL.createObjectURL(new Blob([JSON.stringify(project)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download='물질-놀이터-'+({matter:'물질',mechanics:'기계',waterway:'물길'})[project.mode]+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
  status('작품 파일 내보내기를 시작했어요.');
};
$('file-open').onclick=()=>$('file').click();
$('file').onchange=async()=>{
  const f=$('file').files[0];$('file').value='';
  if(!f)return;
  if(f.size>1500000){status('파일이 너무 커서 열 수 없어요.');return;}
  try{await restore(await f.text());}catch{status('작품 파일을 읽지 못했어요.');}
};
const book=createBook(data,()=>{if(mode==='matter')syncTools();},async key=>{
  if(mode!=='matter')await switchMode('matter');
  group.matter=Object.keys(data).find(k=>data[k].some(a=>a[0]===key));
  selected.matter=key;syncTools();
});
mountBench(document,grid,()=>!!(linked()&&route.open&&route.power&&workshop&&
  !paused.matter&&!paused.mechanics&&powerState==='power'&&grid.read(route.power.x,route.power.y)?.key==='copper'),
  ()=>mode==='matter'?selected.matter:null);
syncTools();applySettings();syncPlay();syncRoute();requestAnimationFrame(frame);

// One selection drives the table, the information card and the existing palette.
const table=$('elements'),search=$('element-search'),cells=[];
let currentElement=25;
function showElement(index,scroll=false){
  cells[currentElement]?.setAttribute('aria-pressed','false');
  currentElement=index;
  const cell=cells[index],[symbol,name]=elements[index],info=describe(index);
  cell.setAttribute('aria-pressed','true');
  $('element-title').textContent=info.title;
  $('element-values').textContent=info.values;
  $('element-note').textContent=info.note;
  $('element-use').disabled=!elementTools[symbol];
  $('element-use').textContent=elementTools[symbol]?name+' 선택하기':'관찰 전용';
  if(scroll)$('element-scroll').scrollLeft=cell.offsetLeft-$('element-scroll').offsetLeft-100;
}
function buildTable(){
  const gridNode=$('element-grid');
  elements.forEach(([symbol,name,col,row],i)=>{
    const b=document.createElement('button'),num=document.createElement('small');
    num.textContent=i+1;
    b.append(num,symbol);
    b.style.gridArea=row+' / '+col;
    b.title=name;
    b.setAttribute('aria-label',(i+1)+'번 '+name+' '+symbol);
    b.setAttribute('aria-pressed','false');
    b.onclick=()=>{search.value='';$('element-result').textContent='';showElement(i);table.scrollTop=0;};
    cells.push(b);gridNode.append(b);
    if(elementTools[symbol]){
      b.className='usable';
      const shortcut=document.createElement('button');
      shortcut.textContent=symbol+' '+name;
      shortcut.onclick=()=>{b.click();showElement(i,true);};
      $('element-shortcuts').append(shortcut);
    }
  });
  for(const [row,text] of [[6,'57–71'],[7,'89–103']]){
    const stub=document.createElement('span');
    stub.style.gridArea=row+' / 3';stub.textContent=text;gridNode.append(stub);
  }
}
$('periodic').onclick=()=>{
  if(!cells.length)buildTable();
  const match=elements.findIndex(([s])=>elementTools[s]===selected.matter);
  search.value='';$('element-result').textContent='';
  table.showModal();table.scrollTop=0;
  showElement(match<0?currentElement:match,true);
};
search.oninput=()=>{
  const q=search.value.trim().toLowerCase();
  const i=elements.findIndex(([s,n],i)=>s.toLowerCase()===q||n===q||String(i+1)===q);
  $('element-result').textContent=q&&i<0?'일치하는 원소 없음':'';
  if(i>=0)showElement(i,true);
  else $('element-use').disabled=!!q||!elementTools[elements[currentElement][0]];
};
$('element-use').onclick=()=>{
  if($('element-use').disabled)return;
  const key=elementTools[elements[currentElement][0]];
  const category=Object.keys(data).find(k=>data[k].some(([id])=>id===key));
  if(!category||mode!=='matter')return;
  end();placing=null;group.matter=category;selected.matter=key;
  syncTools();syncRoute();table.close();stage.focus();
  status(label(key)+' 선택 완료 · 실험판에 그려 보세요.');
};
