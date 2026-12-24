const DispatchChat = (function dispatchChat(){
 const names=["동네한바퀴","퇴근중","골목친구","차분하게","우리동네","산책중","초록우산","길찾는중","따뜻한차","자전거좋아","창가자리","이웃입니다"];
 const styles=[
 ["지금 {area}인데요. ","{area} 쪽이에요. ","저 {area}에 있어요. "],
 ["{area}입니다. ","현재 {area}. ","위치는 {area}입니다. "],
 ["나 지금 {area}야. ","여기 {area}인데, ","{area} 쪽에 있어. "],
 ["{area}에 있습니다. ","제가 있는 곳은 {area}입니다. ","{area} 쪽 상황 공유합니다. "]
 ];
 const lines={
 observe:["근처에 감염자가 보여요. 다들 조심하세요.","주변 도로에 감염자가 있습니다.","감염자가 가까이 있어요. 다른 길을 알아볼게요.","이쪽에는 감염자가 보이니 확인해 주세요.","멀리 가지 않고 주변부터 살피고 있어요.","아직 이동할 수 있어요. 조심해서 갈게요."],
 calm:["지금은 가까운 곳에 감염자가 보이지 않아요.","일단 주변은 조용해요. 대피 방법을 확인 중입니다.","길을 살피고 있어요. 소식 있으면 알려 드릴게요.","이쪽은 지금 이동할 수 있어요.","안전한 길을 찾는 중입니다.","안내를 기다리면서 주변을 확인하고 있어요."],
 worry:["가까운 길에 감염자가 많아요. 도움이 필요해요.","지금 근처에 감염자가 몰려 있어요. 어떻게 이동할까요?","이쪽으로 구조 지원을 보내 주실 수 있나요?","혼자 이동하기가 불안해요. 위치 남깁니다.","감염자가 가까워요. 구조팀이 필요합니다.","대피할 길을 찾고 있어요. 지원 부탁합니다."],
 reply:["위치 확인했어요. 구조팀이 확인할 수 있게 남겨 두세요.","제보 봤어요. 무리해서 이동하지 마세요.","알려 줘서 고마워요. 저도 주변을 살피겠습니다.","지도에 표시된 곳을 확인해 주세요.","다른 분들도 제보 위치를 확인해 주세요.","소식 기다릴게요. 상황이 달라지면 알려 주세요."],
 safe:["대피했습니다! 고맙습니다.","저도 안전하게 대피했어요. 도움 주셔서 감사합니다.","이제 대피 완료예요. 다른 분들도 무사하시길.","덕분에 안전한 곳에 들어왔습니다.","이제 안심이 되네요.","무사히 도착했어요. 정말 감사합니다."],
 boarded:["구조 수송에 탑승했습니다. 이제 이동 중이에요.","구조팀이 왔어요. 수송을 시작했습니다.","지금 구조 차량에 타거나 헬기로 이동 중입니다.","지원 감사합니다. 아직 대피 완료 전이지만 이동 중이에요."],
 resumed:["수송에서 내려 다시 이동 중입니다. 위치를 남깁니다.","아직 대피를 마치지 못했어요. 다시 길을 찾고 있어요.","다시 도로로 나왔습니다. 구조 상황 확인 부탁해요."],
 recovered:["치료를 받았습니다. 다시 대피할 길을 찾고 있어요.","이제 감염에서 회복했어요. 안내를 따라갈게요.","다시 이동할 수 있게 됐습니다. 구조 지원 감사합니다."],
 relief:["감염자가 많이 줄었다는 소식이네요. 조금 안심돼요.","상황이 나아지고 있네요. 끝까지 조심할게요.","아까보다 감염자가 줄었대요. 대피 안내를 확인하겠습니다.","조금 희망이 보이네요. 아직 남은 분들도 무사했으면 좋겠어요."],
 end:["작전이 끝났네요. 구조해 주셔서 감사합니다.","무사히 대피했습니다. 모두 고생하셨어요.","구조해 주신 분들께 감사드립니다."]
 };
 const inMap=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1000&&p.y>=0&&p.y<=1000;
 function create(state,position,areaName,seed=0){
  // Independent random stream; writing chat must never change simulation RNG.
  let rng=(seed^0x6a09e667)>>>0;
  const random=()=>{rng=(Math.imul(rng,1664525)+1013904223)>>>0;return rng/4294967296};
  const roster=[],used=new Set(),recent=new Map(),nextName=Math.floor(random()*names.length);
  let next=1,lastSample=-Infinity,lastZ=state.initial||0,pending=null,finished=false,requestSeq=0;
  const point=a=>position(state,a);
  const pick=(key,list)=>{let history=recent.get(key)||[],options=list.filter(x=>!history.includes(x));if(!options.length)options=list;const value=options[Math.floor(random()*options.length)];recent.set(key,[...history,value].slice(-Math.max(1,list.length-1)));return value};
  function say(profile,key,p=null,urgent=false,replyTo=null){
   const area=inMap(p)?areaName(p):"이곳";
   const base=pick(key,lines[key]);const located=["observe","calm","worry","resumed"].includes(key)&&inMap(p);
   const prefix=located?pick("style"+profile.style,styles[profile.style]).replace("{area}",area):"";
   return {speaker:profile.name,text:prefix+base,point:inMap(p)?{x:p.x,y:p.y}:null,urgent,replyTo};
  }
  function bind(agent){
   let profile=roster.find(x=>x.agent===agent);
   if(profile)return profile;
   if(roster.length>=names.length)return null;
   const index=(nextName+roster.length)%names.length;
   profile={name:names[index],style:index%styles.length,agent,last:agent.kind,request:null,spoke:false,recoveryAt:null,lastRecovery:-Infinity,lastRequest:-Infinity};
   roster.push(profile);used.add(agent);return profile;
  }
  function snapshot(){
   const cells=new Map(),citizens=[],safe=[];let z=0,c=0;
   for(const a of state.agents){if(a.kind==="z"){z++;const p=point(a);if(!inMap(p))continue;const key=Math.floor(p.x/60)+","+Math.floor(p.y/60);let b=cells.get(key);if(!b)cells.set(key,b=[]);b.push(p)}
    else if(a.kind==="c"){c++;const p=point(a);if(inMap(p))citizens.push({a,p})}
    else if(a.kind==="safe")safe.push(a);
   }
   function danger(p){let count=0,x=Math.floor(p.x/60),y=Math.floor(p.y/60);
    for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const q of cells.get((x+dx)+","+(y+dy))||[]){if((q.x-p.x)**2+(q.y-p.y)**2<=60**2&&++count>=6)return count}
    return count;
   }
   return {citizens,safe,z,c,danger};
  }
  function select(candidates,preferNew=true){
   const available=candidates.filter(x=>used.has(x.a)||roster.length<names.length);
   if(!available.length)return null;
   const unseen=preferNew?available.filter(x=>!used.has(x.a)):[];const pool=unseen.length?unseen:available;
   return pool[Math.floor(random()*pool.length)];
  }
  function active(){
   return roster.filter(x=>x.request&&x.agent.kind==="c").map(x=>({id:x.request.id,speaker:x.name,point:point(x.agent),time:x.request.time})).filter(x=>inMap(x.point)).slice(0,3);
  }
  function step(force=false){
   const out=[];if(state.phase==="plan")return out;
   const t=state.time;
   for(const p of roster){
    const kind=p.agent.kind;
    if(kind!==p.last){
      if(kind==="safe"&&p.spoke){out.push(say(p,"safe",null,false,p.request?.id||null));p.request=null;p.recoveryAt=null}
      else if(kind==="aboard"&&p.spoke){out.push(say(p,"boarded",null,false,p.request?.id||null));p.request=null;p.recoveryAt=null}
      else if(kind==="z"){p.request=null;p.recoveryAt=null;if(pending?.source===p)pending=null}
      else if(kind==="c"&&p.spoke){if(p.last==="z")p.recoveryAt=t;else if(p.last==="aboard")out.push(say(p,"resumed",point(p.agent)))}
      p.last=kind;
    }
    if(kind==="c"&&p.recoveryAt!==null&&t-p.recoveryAt>=5){
      if(t-p.lastRecovery>=25){out.push(say(p,"recovered"));p.lastRecovery=t}
      p.recoveryAt=null;
    }
   }
   if(state.phase==="end"){
    if(!finished){finished=true;const existing=roster.find(p=>p.agent.kind==="safe");const a=state.agents.find(a=>a.kind==="safe"&&!used.has(a));const p=existing||(a?bind(a):null);if(p&&!out.some(m=>m.speaker===p.name))out.push(say(p,"end"))}
    return out;
   }
   if(t+1e-7<next&&!force)return out;
   if(t-lastSample<1&&!force)return out;
   lastSample=t;
   const s=snapshot(),ratio=s.z/Math.max(1,state.total);
   next=t+(ratio>=.8?14:ratio>=.3?3:ratio>=.12?4.5:6)+random()*2;
   if(!s.citizens.length)return out;
   if(pending&&pending.source.agent.kind==="c"&&t-pending.time<=15){
    const other=select(s.citizens.filter(x=>x.a!==pending.source.agent));
    if(other){const p=bind(other.a);if(p){p.spoke=true;out.push(say(p,"reply",null,false,pending.id));pending=null;return out}}
   }
   pending=null;
   // Sample bounded candidates; urgent requests require real nearby infected agents.
   const samples=[];const stride=Math.max(1,Math.floor(s.citizens.length/80)),start=Math.floor(random()*stride);
   for(let i=start;i<s.citizens.length&&samples.length<100;i+=stride){const item=s.citizens[i];if(!used.has(item.a)&&roster.length>=names.length)continue;samples.push({...item,risk:s.danger(item.p)})}
   for(const p of roster)if(p.agent.kind==="c"){const q=point(p.agent);if(inMap(q)&&!samples.some(x=>x.a===p.agent))samples.push({a:p.agent,p:q,risk:s.danger(q)})}
   const threatened=samples.filter(x=>x.risk>=3&&!roster.some(p=>p.agent===x.a&&(p.request||t-p.lastRequest<18)));
   const visible=samples.filter(x=>x.risk>0),calm=samples.filter(x=>!x.risk);
   let target,key;
   if(threatened.length&&active().length<3){target=select(threatened);key="worry"}
   else if(s.z<lastZ-Math.max(3,state.total*.025)&&calm.length){target=select(calm);key="relief"}
   else if(visible.length){target=select(visible);key="observe"}
   else if(calm.length){target=select(calm);key="calm"}
   lastZ=s.z;
   if(!target)return out;
   const p=bind(target.a);if(!p)return out;p.spoke=true;
   if(key==="worry"){
    p.request={id:++requestSeq,time:t};p.lastRequest=t;pending={source:p,id:p.request.id,time:t};
    const msg=say(p,key,target.p,true);msg.requestId=p.request.id;out.push(msg);
   }else out.push(say(p,key,target.p));
   return out;
  }
  return {step,active,roster};
 }
 return {create};
})();
if(typeof module !== 'undefined') module.exports=DispatchChat;
