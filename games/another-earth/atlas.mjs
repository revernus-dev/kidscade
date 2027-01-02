// Display time is measured in months. The history archive keeps annual snapshots.
export function tickMonths(offset,ms,yearsPerSecond){
  const next=offset+ms*yearsPerSecond*12/1000;
  const years=Math.floor((next+1e-9)/12);
  return {years,offset:Math.max(0,next-12*years)};
}

const colors={k:"#26343b",s:"#857567",w:"#fff5cd",r:"#c85434",g:"#346352",l:"#89b456",b:"#be8248",a:"#97e1d9",y:"#ffcf56"};
const patterns={
  walker:[".kkk.",".byb.",".kwk.","kyryk",".rrr.",".k.k."],
  cart:["..rrr..",".rwwwr.","kbbbbbk",".kyyyk.",".k...k."],
  market:[".kkkkkkk.","krwrwrwrk","krwrwrwrk",".b.....b.",".bylylyb.",".kkkkkkk."],
  tower:[".....kyyy....",".....krr.....",".....k.......","....krk......","...krrrk.....","..krrrrrk....","...kwwwk.....","...kwkwk.....","kwkkwwwkkkwkk","kwwwwwwwwwwwk","kswkwkkkwkwsk","kswwkbbbkwwsk","kssskbbbksssk","kkkkkkkkkkkkk"],
  peak:[".....kk....","....kwwk...","...kwwwwk..","..kswsswsk.",".ksssssbbsk","kssssbbbbbk"],
  pine:["..g..",".glg.","gglgg",".glg.","gglgg","..b.."],
  house:["...k...","..krk..",".krrrk.","krrrrrk",".kwwwk.",".kwkwk.",".kkkkk."],
  keep:["....kyy....","....k......","kwk.k...kwk","kwkkkkkkkwk","kswwwwwwwsk","kswwkkkwwsk","kswskkkswsk","kkkkkkkkkkk"],
  boat:[".....k.....","....wkr....","...wwkww...","..wwwkwww..",".....k.....","kbbbbbbbbbk",".kkkkkkkkk.","..aaa.aaa.."],
  pier:["kbbkbbk",".sbsbs.",".sbsbs.","kbbkbbk"]
};
const sprites=new Map();
function stamp(ctx,key,x,y,size=2){
  if(!sprites.has(key)){
    const rows=patterns[key],icon=document.createElement("canvas");
    icon.width=rows[0].length;icon.height=rows.length;
    const pen=icon.getContext("2d");
    rows.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(colors[c]){pen.fillStyle=colors[c];pen.fillRect(i,j,1,1)}
    }));
    sprites.set(key,icon);
  }
  const image=sprites.get(key),w=image.width*size,h=image.height*size;
  ctx.imageSmoothingEnabled=false;
  ctx.drawImage(image,Math.round(x-w/2),Math.round(y-h/2),w,h);
}
export function city(ctx,x,y,n,scale,phase){
  if(scale>1.25){
    const z=scale>=2.4?3:2;
    const size=n>=350000?3:n>=140000?2:1;
    ctx.fillStyle="#34241840";
    ctx.fillRect(x-8*z,y+4*z,16*z,2*z);
    if(size>=2){
      stamp(ctx,"house",x-6*z,y+z,z);
      stamp(ctx,"market",x+6*z,y+3*z,z);
    }
    if(size===3){
      stamp(ctx,"house",x+6*z,y-2*z,z);
      stamp(ctx,"tower",x,y-z,z);
    }else stamp(ctx,size===2?"keep":"house",x,y,z);
    for(let j=0;j<3;j++){
      const t=(phase/3+j/3)%1;
      ctx.fillStyle="rgba(255,248,210,"+(.78*(1-t))+")";
      ctx.fillRect(x+z*((size>=2?-6:0)+t*3),y-z*(3+t*6),z*(1+t),z*(1+t));
    }
    return;
  }
  if(n>=140000)stamp(ctx,"house",x-8,y-2);
  if(n>=350000)stamp(ctx,"house",x+8,y-2);
  stamp(ctx,n>=350000?"keep":"house",x+(n>=140000&&n<350000?6:0),y+2);
}
export function terrainArt(ctx,x,y,type,i){
  if(type==="산지"){
    stamp(ctx,"peak",x+8,y+2,1);
    stamp(ctx,"peak",x-3,y);
  }else if((type==="평야"||type==="강 유역")&&i%3===0){
    stamp(ctx,"pine",x-4,y,1);stamp(ctx,"pine",x+3,y-2);
  }
}

// Pick short clear water lanes at actual shorelines once per scenario.
export function harbors(ctx,land,sites,nodes,[left,top,w,h]){
  const ports=[];
  for(const [i,[x,y]] of sites.entries()){
    if(nodes[i].terrain!=="해안"||!ctx.isPointInPath(land,x,y))continue;
    for(let j=0;j<12;j++){
      const dx=Math.cos(j*Math.PI/6),dy=Math.sin(j*Math.PI/6);
      const at=d=>[x+dx*d,y+dy*d];
      let d=3;
      while(d<30&&ctx.isPointInPath(land,...at(d)))d+=3;
      const [u,v]=at(d),[a,b]=at(d+45);
      if(d>=30||a<left+10||b<top+10||a>left+w-10||b>top+h-10)continue;
      if(ports.some(p=>Math.hypot(p.u-u,p.v-v)<88))continue;
      if([6,12,18,24,30,36,42,45].some(s=>ctx.isPointInPath(land,...at(d+s))))continue;
      ports.push({u,v,dx,dy});break;
    }
    if(ports.length>=6)break;
  }
  return ports;
}
export function shipping(ctx,ports,months){
  ports.forEach(({u,v,dx,dy},i)=>{
    stamp(ctx,"pier",u,v);
    const distance=15+29*(1-Math.cos((months+i*4)*Math.PI/6))/2;
    stamp(ctx,"boat",u+dx*distance,v+dy*distance);
  });
}

// Fixed geographic links, filtered against the owner snapshot on each border change.
export function roadCandidates(map,sites,onLand){
  return map.edges.filter(([a,b,sea])=>{
    if(sea)return false;
    const [x,y]=sites[a],[u,v]=sites[b];
    const distance=Math.hypot(u-x,v-y);
    if(distance<16||distance>84)return false;
    // Both Voronoi cells are convex. An unobstructed midpoint keeps each
    // half of the segment inside its respective endpoint's territory.
    if(sites.some(([p,q],i)=>i!==a&&i!==b&&
      (2*p-x-u)**2+(2*q-y-v)**2<distance**2-1e-6))return false;
    const steps=Math.ceil(distance);
    for(let i=0;i<=steps;i++){
      if(!onLand(x+(u-x)*i/steps,y+(v-y)*i/steps))return false;
    }
    return true;
  }).map(([a,b])=>({a,b,length:Math.hypot(sites[a][0]-sites[b][0],sites[a][1]-sites[b][1])}))
    .sort((a,b)=>a.length-b.length);
}

export function settlementPlan(candidates,owner,capitals){
  const linked=new Set(capitals),roads=[],degree=owner.map(()=>0);
  // Grow from capitals, keeping junctions sparse enough to see the terrain.
  for(let pass=0;pass<3;pass++){
    const starts=new Set(linked);
    for(const {a,b} of candidates){
      if(owner[a]!==owner[b]||linked.has(a)===linked.has(b))continue;
      const [from,to]=linked.has(a)?[a,b]:[b,a];
      if(!starts.has(from)||degree[from]>=3)continue;
      linked.add(to);degree[from]++;degree[to]++;
      roads.push([from,to]);
    }
  }
  return roads;
}

export function villages(ctx,roads,sites,state,phase,scale,nodes){
  const near=scale>=1.85;
  ctx.save();
  ctx.beginPath();
  for(const [a,b] of roads){
    ctx.moveTo(...sites[a]);ctx.lineTo(...sites[b]);
  }
  ctx.lineCap="round";
  ctx.lineWidth=near?1.9:1.45;ctx.strokeStyle="#583b275c";ctx.stroke();
  ctx.lineWidth=near?1.1:.78;ctx.strokeStyle="#f7dc9ac9";ctx.stroke();
  for(const [a,b] of roads){
    const [x,y]=sites[a],[u,v]=sites[b];
    if(near||state.residents[b]>=7800){
      const terrain=nodes[b].terrain;
      stamp(ctx,terrain==="해안"?"market":"house",u,v,near?1.2:.88);
      if(near&&terrain==="산지")stamp(ctx,"pine",u-6,v+2,1);
      if(near&&terrain==="평야"&&b%5===0){
        const angle=phase*Math.PI/3+b;
        ctx.fillStyle="#69412d";ctx.fillRect(u-8,v-6,2,9);
        ctx.save();ctx.translate(u-7,v-5);ctx.rotate(angle);
        ctx.fillStyle="#fff1b6";
        for(let j=0;j<4;j++){ctx.fillRect(0,-1,5,1.4);ctx.rotate(Math.PI/2)}
        ctx.restore();
      }
      if(near&&terrain==="강 유역"&&state.residents[b]>=9000)stamp(ctx,"market",u+7,v+3,1);
    }
    if(!near&&b%3)continue;
    const t=.5-.37*Math.cos((phase+b*1.7)*Math.PI/6);
    const px=x+(u-x)*t,py=y+(v-y)*t;
    stamp(ctx,b%4===0?"cart":"walker",px,py-1+(Math.floor(phase*4)%2)*.45,near ? .97 : .82);
  }
  ctx.restore();
}
