import {effects,powers,strike} from "./calamities.mjs";
export const palette = ["#cb7a59","#d6a54d","#6ca38e","#987eaf","#8bb4bf","#c88a9b","#a8ae69","#e0b982","#6a9eb5","#ca6d73","#7faa69","#b39772"];
const yieldByTerrain = {"사막":0.35,"산지":0.55,"강 유역":1.65,"해안":1.15,"평야":1.2};
const pair = (a,b) => [Math.min(a,b),Math.max(a,b)].join(":");
const MAX_YEAR = 1000;
export {MAX_YEAR};

const styles=["정복","수비","농업","상업","해양"];
export const styleOf=(state,id)=>styles[(state.origin+id)%styles.length];
export const gifts={harvest:"풍년",shield:"수호",peace:"평화"};
export function bless(state,id,kind){
  if(!Object.hasOwn(gifts,kind)||!state.owner.includes(id)||state.year<state.ready||state.year>=MAX_YEAR)return false;
  state.blessing={id,kind,end:state.year+40};
  state.ready=state.year+40;
  record(state,{kind:"gift",gift:kind,nation:id,to:state.owner.indexOf(id)});
  return true;
}

export function createWorld(map, seed) {
  const capitals = map.nodes.flatMap((node,i) => node.name ? [i] : []);
  const names = capitals.map(i => map.nodes[i].name);
  const owner = map.nodes.map(node => capitals.reduce((best,i,k) => {
    const capital = map.nodes[i];
    const score = Math.hypot(capital.x-node.x,capital.y-node.y);
    return score < best[0] ? [score,k] : best;
  },[Infinity,0])[1]);
  const world = {year:0, origin:seed>>>0, ready:0, blessing:null, rng:seed >>> 0, owner, names, capitals, treaties:{},
    residents:map.nodes.map(node=>Math.round(7000*yieldByTerrain[node.terrain])),
    pressure:names.map(()=>0), events:[], milestones:[], foundingCount:names.length};
  capitals.forEach((to,nation)=>record(world,{kind:"founding",nation,to}));
  return world;
}

function random(world) {
  world.rng = (Math.imul(world.rng,1664525)+1013904223) >>> 0;
  return world.rng / 4294967296;
}

function record(world,details) {
  const event={year:world.year,...details};
  world.events.unshift(event);
  if (["founding","independence","annexation"].includes(event.kind)) world.milestones.unshift(event);
  world.events.length = Math.min(world.events.length,80);
}

export function ally(world,a,b,from,to) {
  world.treaties[pair(a,b)] = world.year + 80;
  record(world,{kind:"treaty",nation:a,other:b,from,to});
}

export function disaster(map,state,kind,site,month){
  if(!strike(map,state,kind,site,month))return false;
  record(state,{kind:"disaster",power:kind,nation:state.owner[site],to:site,month});
  return true;
}

export function census(world){
  const totals=world.names.map(()=>0);
  world.owner.forEach((id,i)=>totals[id]+=world.residents[i]);
  return totals;
}

export function activeRoutes(world){
  const alive=new Set(world.owner);
  return Object.entries(world.treaties)
    .filter(([,end])=>end>world.year)
    .map(([key])=>key.split(":").map(Number))
    .filter(([a,b])=>alive.has(a)&&alive.has(b));
}

// Same monthly settlement for a partial year, a replay and a fast-forward.
const harvest=[0.55,0.6,0.75,0.85,1,1.1,1.15,1.25,1.5,1.65,0.95,0.65];
export const localMonth=(m,latitude)=>(m+(latitude<0?6:0))%12;
function supply(world){
  const partners=new Set(activeRoutes(world).flat());
  const gift=world.blessing;
  return world.names.map((_,id)=>{
    const style=styleOf(world,id);
    const trade=partners.has(id)?(style==="상업"?1.9:1.6):1;
    const bonus=gift?.id===id&&gift.kind==="harvest"&&world.year<gift.end?2:1;
    return trade*bonus*(style==="농업"?1.2:1);
  });
}
export function preserveMonths(world,count){
  const rates=supply(world);
  world.prior??=[];
  while(world.prior.length<count)world.prior.push(rates);
  world.prior.length=count;
}
export function monthly(map,world,count){
  const rates=supply(world);
  const damage=world.damage?.length?Array.from({length:count+1},(_,m)=>effects(world,world.year*12+m)):null;
  let food=0;
  const residents=world.residents.map((initial,i)=>{
    const node=map.nodes[i],id=world.owner[i],base=yieldByTerrain[node.terrain];
    let n=initial;
    for(let m=0;m<=count;m++){
      const effect=damage?.[m].get(i);
      const crop=(effect?.crop??1)*base*(world.prior?.[m]??rates)[id]*harvest[localMonth(m,node.y)];
      if(m===count){food+=crop;break}
      if(effect?.crop<1)n-=Math.floor(n*(1-effect.crop)*.007);
      n+=Math.round((18000*crop-n)*0.00096);
    }
    return n;
  });
  return {...world,residents,food:Math.round(food*100)};
}

export function step(map,world) {
  if (world.year >= MAX_YEAR) return;
  world.residents=monthly(map,world,12).residents;
  delete world.prior;
  world.year++;
  if(world.damage)world.damage=world.damage.filter(d=>d.end>world.year*12);
  if (world.year % 4) return;
  const {owner,names,capitals,pressure,treaties} = world;
  const regions = names.map(()=>[]);
  const output = names.map(()=>0);
  owner.forEach((k,i)=>{
    regions[k].push(i);
    output[k] += yieldByTerrain[map.nodes[i].terrain];
  });
  const gift=world.blessing;
  const has=(id,kind)=>gift?.id===id&&gift.kind===kind&&gift.end>world.year;
  regions.forEach((list,k)=>{
    if (!list.length) return;
    if (owner[capitals[k]] !== k) capitals[k]=list[0];
    pressure[k] = Math.max(0, pressure[k] + (list.length > 29 ? (list.length-29)*0.42 : -2));
  });
  const unstable = regions.findIndex((list,k)=>list.length >= 13 && pressure[k] > 90);
  if (unstable >= 0) {
    const center = map.nodes[capitals[unstable]];
    const distance = i=>Math.hypot(map.nodes[i].x-center.x,map.nodes[i].y-center.y);
    const outer = regions[unstable].filter(i=>i!==capitals[unstable]).sort((a,b)=>distance(b)-distance(a))[0];
    const next = names.length;
    names.push("독립 연맹 "+(next-world.foundingCount+1));
    capitals.push(outer);
    pressure.push(0);
    owner[outer]=next;
    const adjacent = map.edges.flatMap(([a,b,sea])=>sea?[]:a===outer?[b]:b===outer?[a]:[]);
    adjacent.filter(i=>owner[i]===unstable&&i!==capitals[unstable]).slice(0,4).forEach(i=>owner[i]=next);
    pressure[unstable]=10;
    record(world,{kind:"independence",nation:next,other:unstable,from:capitals[unstable],to:outer});
    return;
  }
  const battle=selectFront(map,world,has);
  if(!battle)return;
  const {a,b,sea,attacker,defender}=battle;
  if(battle.trade){ally(world,attacker,defender,a,b);return}
  const damage=effects(world,world.year*12-1);
  const attackLoss=1-(damage.get(a)?.crop??1);
  const defenseLoss=1-(damage.get(b)?.crop??1);
  const disruption=(defenseLoss-attackLoss)*.4+(damage.get(b)?.kind==="quake" ? .22 : 0);
  const terrain=map.nodes[b].terrain;
  const resistance=sea?0.28:terrain==="산지"?0.24:terrain==="사막"?0.18:0;
  const support=map.edges.filter(([u,v,water])=>!water&&(u===b&&owner[v]===attacker||v===b&&owner[u]===attacker)).length;
  const trade=k=>Object.entries(treaties).filter(([key,until])=>until>world.year&&key.split(":").map(Number).includes(k)).length;
  const strength=k=>Math.sqrt(output[k])+trade(k)*0.4-pressure[k]*0.025;
  const offense=styleOf(world,attacker)==="정복" ? 0.09:sea&&styleOf(world,attacker)==="해양" ? 0.25:0;
  const defense=(styleOf(world,defender)==="수비" ? 0.12:0)+(has(defender,"shield") ? 0.35:0);
  const chance=0.46+disruption+offense-defense+(strength(attacker)-strength(defender))*0.055+support*0.05-resistance;
  if (random(world) >= Math.max(0.06,Math.min(0.84,chance))){
    record(world,{kind:"repelled",nation:defender,other:attacker,from:a,to:b});
    return;
  }
  owner[b]=attacker;
  const reason=sea?"항로를 통해":terrain==="산지"?"산지의 방어를 넘어":support>1?"여러 접경 지역에서":"국경을 넘어";
  record(world,{kind:regions[defender].length===1?"annexation":"border",
    nation:attacker,other:defender,reason,terrain,from:a,to:b});
}

function selectFront(map,world,has){
  const {owner,treaties}=world;
  const frontier=map.edges.filter(([a,b])=>owner[a]!==owner[b]&&!has(owner[a],"peace")&&!has(owner[b],"peace")&&!(treaties[pair(owner[a],owner[b])]>world.year));
  if (!frontier.length || random(world)<0.12) return;
  const [left,right,sea]=frontier[Math.floor(random(world)*frontier.length)];
  const [a,b]=random(world)<0.5?[left,right]:[right,left];
  const attacker=owner[a], defender=owner[b];
  if (sea && random(world)<0.35) {
    return {a,b,sea,attacker,defender,trade:true};
  }
  return {a,b,sea,attacker,defender};
}

// Preview the same draw on a private RNG cursor. Rendering never advances history.
export function front(map,state){
  if(state.year>=MAX_YEAR)return;
  const year=state.year+4-state.year%4;
  const gift=state.blessing;
  const battle=selectFront(map,{...state,year},(id,kind)=>gift?.id===id&&gift.kind===kind&&gift.end>year);
  if(battle&&!battle.trade)return {...battle,year,siege:state.capitals[battle.defender]===battle.b};
}

export function advance(map,world,year) {
  while(world.year < Math.min(MAX_YEAR,year)) step(map,world);
  return world;
}

export function nationName(state,nation,changes=[],year=state.year) {
  return changes.findLast(change=>change.nation===nation&&change.year<=year)?.name ?? state.names[nation];
}

export function nameAtEvent(state,event,changes,input) {
  if (!event || event.year!==state.year || !state.owner.includes(event.nation) ||
      !state.milestones.some(item=>item.kind===event.kind&&item.year===event.year&&item.nation===event.nation)) {
    return {error:"건국, 독립 또는 병합 사건에서 이름을 정할 수 있어요."};
  }
  const name=input.trim().replace(/\s+/g," ");
  if (!name || Array.from(name).length>20 || /[\p{Cc}\p{Cf}]/u.test(name)) {
    return {error:"나라 이름을 1~20자로 입력해 주세요."};
  }
  if ([...new Set(state.owner)].some(id=>id!==event.nation&&nationName(state,id,changes).normalize("NFKC").toLowerCase()===name.normalize("NFKC").toLowerCase())) {
    return {error:"이미 다른 나라가 쓰는 이름이에요."};
  }
  const journal=changes.filter(c=>c.nation!==event.nation||c.year!==event.year);
  journal.push({nation:event.nation,year:event.year,name});
  return {journal:journal.sort((a,b)=>a.year-b.year)};
}

export function eventText(state,event,changes) {
  const name=nationName(state,event.nation,changes,event.year);
  const other=nationName(state,event.other,changes,event.year);
  switch(event.kind){
    case "disaster": return (event.month+1)+"월 · "+name+" · "+powers[event.power][0];
    case "repelled": return name+" · "+other+"의 공격을 막아냈어요";
    case "gift": return name+" · "+gifts[event.gift]+"의 권능";
    case "founding": return name+" 건국";
    case "independence": return name+" 독립 · "+other+"에서 분리";
    case "annexation": return name+" · "+other+" 병합";
    case "treaty": return name+" ↔ "+other+" · 80년 교역 협정";
    default: return name+" · "+event.reason+" "+other+"의 "+event.terrain+" 지역을 차지";
  }
}
