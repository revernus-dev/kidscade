// Display time is measured in months. The history archive keeps annual snapshots.
export function tickMonths(offset,ms,yearsPerSecond){
  const next=offset+ms*yearsPerSecond*12/1000;
  const years=Math.floor((next+1e-9)/12);
  return {years,offset:Math.max(0,next-12*years)};
}

const colors={k:"#26343b",s:"#857567",w:"#fff5cd",r:"#c85434",g:"#346352",l:"#89b456",b:"#be8248",a:"#97e1d9",y:"#ffcf56"};
const patterns={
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
export function city(ctx,x,y,n){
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
