export const powers={
  bolt:["낙뢰",4,1,12,"한 지역에 불을 붙여요"],
  fire:["산불",12,4,36,"이웃 땅으로 매달 번져요"],
  rain:["폭우",5,7,12,"불을 끄고 농지를 적셔요"],
  quake:["지진",15,4,48,"성벽과 방어력을 약화해요"],
  volcano:["화산",30,5,60,"분화 후 화산재가 땅을 비옥하게 해요"],
  meteor:["운석",40,7,72,"충돌 지역의 생산과 방어를 낮춰요"],
  rebuild:["복구",8,4,12,"피해를 걷어내고 수확을 도와요"]
};
export function impact(map,site,kind){
  const tiles=[site];
  for(let k=0;k<tiles.length;k++){
    for(const [a,b,water] of map.edges){
      if(tiles.length>=powers[kind][2])return tiles;
      const next=a===tiles[k]?b:b===tiles[k]?a:-1;
      if(!water&&next>=0&&!tiles.includes(next))tiles.push(next);
    }
    if(kind!=="fire")break;
  }
  return tiles;
}
export function strike(map,state,kind,site,month){
  if(!Object.hasOwn(powers,kind)||!map.nodes[site]||state.year>=1000)return false;
  const time=state.year*12+month;
  state.damage??=[];
  for(const [order,i] of impact(map,site,kind).entries()){
    const start=time+(kind==="fire"?order:0);
    if(kind==="rain"||kind==="rebuild"){
      for(const d of state.damage)if(d.i===i&&(kind==="rebuild"||["bolt","fire"].includes(d.kind)))d.end=Math.min(time,d.end);
    }
    state.damage.push({i,center:i===site,kind,start,end:start+powers[kind][3]});
  }
  return true;
}
export function effects(state,time){
  const active=new Map();
  for(const d of state.damage||[]){
    if(time<d.start||time>=d.end)continue;
    const age=time-d.start;
    const fertile=d.kind==="volcano"&&age>=36;
    const kind=fertile?"ash":d.kind;
    const crop={fire:.3,bolt:.55,meteor:.15,volcano:.2,quake:.6,ash:1.45,rain:1.25,rebuild:1.15}[kind];
    const prev=active.get(d.i);
    if(prev&&prev.crop<crop)continue;
    active.set(d.i,{kind,crop,age,center:d.center});
  }
  return active;
}
