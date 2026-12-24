const CityEffects = (function effects(){
 const SIZE=24,RADIUS=24;
 function build(map){
  return map.buildings.map((poly,id)=>{
   if(!poly.length||poly.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.y)))return null;
   let minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity;
   for(const p of poly){minX=Math.min(minX,p.x);minY=Math.min(minY,p.y);maxX=Math.max(maxX,p.x);maxY=Math.max(maxY,p.y)}
   if(maxX<0||maxY<0||minX>1000||minY>1000)return null;
   return {id,minX,minY,maxX,maxY,x:(minX+maxX)/2,y:(minY+maxY)/2,height:map.heights[id]||5};
  });
 }
 function assess(buildings,infected){
  const buckets=new Map();
  for(const p of infected){if(!Number.isFinite(p.x)||!Number.isFinite(p.y))continue;const x=Math.floor(p.x/SIZE),y=Math.floor(p.y/SIZE),key=x+","+y;let bucket=buckets.get(key);if(!bucket)buckets.set(key,bucket=[]);bucket.push(p)}
  const levels=new Uint8Array(buildings.length),hot=[];
  for(const b of buildings){if(!b)continue;let count=0;
   scan:for(let x=Math.floor((b.minX-RADIUS)/SIZE);x<=Math.floor((b.maxX+RADIUS)/SIZE);x++)for(let y=Math.floor((b.minY-RADIUS)/SIZE);y<=Math.floor((b.maxY+RADIUS)/SIZE);y++){
    for(const p of buckets.get(x+","+y)||[]){const dx=Math.max(b.minX-p.x,0,p.x-b.maxX),dy=Math.max(b.minY-p.y,0,p.y-b.maxY);if(dx*dx+dy*dy<=RADIUS*RADIUS){count++;if(count>=24)break scan}}
   }
   const level=count>=24?3:count>=9?2:count>=3?1:0;levels[b.id]=level;
   if(level===3)hot.push({...b,count});
  }
  return {levels,hot:hot.slice(0,12)};
 }
 function vehiclePose(state,v){
  const a=state.map.nodes[v.path[v.index]],b=state.map.nodes[v.path[v.index+1]]||a;
  let dx=b.x-a.x,dy=b.y-a.y;
  if(dx===0&&dy===0&&v.index>0){const prev=state.map.nodes[v.path[v.index-1]];dx=a.x-prev.x;dy=a.y-prev.y}
  return {x:a.x+dx* (b===a?0:v.t),y:a.y+dy*(b===a?0:v.t),heading:Math.atan2(-dy,dx),elevation:v.type==="helicopter"?95:1};
 }
 return {build,assess,vehiclePose};
})();
if(typeof module !== 'undefined') module.exports=CityEffects;
