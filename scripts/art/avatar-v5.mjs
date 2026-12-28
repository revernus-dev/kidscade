// 48px workshop sprite. Each cell is drawn at native resolution with integer spans.
export const directions = ['남','남동','동','북동','북','북서','서','남서'];
export const outfits = ['000000000','110111000'];
const ink='#302039', skin='#ffdcab', warm='#ee996f', white='#fff9dd';
const hair=[
 ['#48263a','#793d37','#ac593c','#e98c50','#ffbb6d'],
 ['#40223c','#713046','#a64350','#d9635c','#ff9880']
];
const tops=[
 ['#25437c','#2874b5','#49b7e0','#a2edee'],
 ['#952e55','#db4964','#ff7980','#ffc3a1']
];
export function outfit(code,codec){
 const parts=codec.decode(code);
 if(!parts)throw Error('V4 코드를 확인해 주세요.');
 const missing=[];
 const ids=parts.map((v,i)=>{
  if(v===0||([0,1,3,4,5].includes(i)&&v===1))return v;
  missing.push(codec.groups[i][v+1]);return 0
 });
 return {ids,missing};
}
export function draw(c,ids,dir=0,mode='idle',step=0){
 const [style,eyes,,top,skirt,shoe]=ids;
 const h=hair[style],t=tops[top], profile=Math.min(dir,8-dir);
 const side=profile===2, back=profile>=3;
 const turn=[0,5,9,5,0][profile], dx=[0,.7,1,.7,0][profile];
 const run=mode==='run', idle=mode==='idle';
 const swing=idle?0:[0,.7,1,.7,0,-.7,-1,-.7][step];
 const bob=idle?[0,0,-1,0,0,1,1,0][step]:[0,-1,-1,0][step%4]*(run?2:1);
 const x=24+Math.round(run*dx*2);
 function rect(a,b,w,l,col){
  c.fillStyle=col;c.fillRect(Math.round(a),Math.round(b),w,l)
 }
 function oval(a,b,w,l,col){
  for(let j=-l;j<=l;j++){
   const span=Math.round(w*Math.sqrt(1-(j/(l+.25))**2));
   rect(a-span,b+j,span*2+1,1,col)
  }
 }
 function bead(a,b,w,l,col){
  oval(a,b,w+1,l+1,ink);oval(a,b,w,l,col)
 }
 c.save();
 if(dir>4){c.translate(48,0);c.scale(-1,1)}
 const y=19+Math.max(-1,bob);
 // Back locks and the loose ends of the ribbon.
 if(style)for(const m of [-1,1]){
  const a=x+m*11-Math.round(dx*2), b=y+6+Math.round(m*swing);
  bead(a,b,4,7,h[1]);bead(a-m,b+6,4,4,h[1]);
  oval(a,b+4,3,4,h[2]);rect(a-1,b+3,2,3,h[3])
 }
 function leg(m){
  const phase=m*swing;
  const a=24+m*(side?0:turn?2:4)+Math.round(phase*dx*(run?7:4));
  const lift=idle?0:Math.round(Math.max(0,-phase)*(run?4:2));
  const b=41-lift+(run?bob:0)+Math.round((1-dx)*phase)*(back?-1:1);
  const knee=24+m*(side?0:turn?2:4)+Math.round(dx*(phase*2+Math.abs(swing)*2));
  for(let j=0;j<=4;j++){
   const u=knee+(a-knee)*j/4,v=34+bob+(b-35-bob)*j/4;
   rect(u-3,v,7,4,ink);rect(u-2,v,5,3,j<2?warm:white)
  }
  const foot=a+(side?1:turn?0:m);
  bead(foot,b,3,2,shoe?'#773442':'#2d4b75');
  rect(foot-3,b+1,7,1,shoe?'#db7355':white);
  rect(foot-1,b-1,3,1,shoe?'#ffb787':'#78c2df')
 }
 leg(swing>0?-1:1);leg(swing>0?1:-1);
 function arm(m){
  const a=24+m*(side?3:9)-Math.round(m*swing*dx*(run?8:5));
  const b=34+bob-Math.round(Math.max(0,m*swing)*3)+(run?-2:0);
  const shoulder=24+m*(side?1:6);
  bead((shoulder+a)/2,(b+26+bob)/2,3,3,t[0]);
  oval((shoulder+a)/2,(b+25+bob)/2,2,3,t[2]);
  bead(a,b,2,2,warm);rect(a-1,b-1,3,2,skin)
 }
 arm(1);
 const w=side?5:7;
 rect(24-w,30+bob,2*w+1,7,ink);
 rect(25-w,32+bob,2*w-1,4,skirt?'#ac4356':'#3c4966');
 if(skirt)for(let i=-w;i<=w;i+=3)rect(24+i,34+bob,2,2,'#f57d71');
 bead(24,28+bob,w-1,5,t[0]);oval(24,28+bob,w-2,4,t[1]);
 rect(26-w,29+bob,2*w-3,3,t[2]);rect(26-w,33+bob,2*w-3,1,t[3]);
 if(!back&&!side){
  rect(23+turn/2,28+bob,2,4,white);
  rect(22+turn/2,29+bob,4,2,white)
 }
 if(back){
  bead(24-turn*.5,31+bob,4,3,'#bf6b35');rect(21-turn*.5,29+bob,7,2,'#ffb04b');rect(24-turn*.5,31+bob,1,2,white)
 }
 arm(-1);
 // The hair cap has a common silhouette. Turn the face inside it.
 bead(x,y-2,13,11,h[0]);oval(x,y-2,13,10,h[1]);
 oval(x-1,y-4,12,8,h[2]);oval(x-3,y-6,9,5,h[3]);
 const ear=x-turn;
 if(!back)for(const m of [-1,1]){
  const a=ear+11*m;
  if(Math.abs(a-x)<15)bead(a,y+3,2,2,warm)
 }
 if(!back){
  const fx=x+(side?7:turn),fw=side?6:profile?9:11;
  oval(fx,y+3,fw+1,8,ink);oval(fx,y+3,fw,7,warm);
  oval(fx,y+4,fw,6,skin);
  for(const m of side?[1]:[-1,1]){
   const a=fx+(side?2:m*(profile?4:5));
   oval(a+(side?-3:m),y+6,2,1,'#ff9981');
   if(eyes||idle&&step===6){
    rect(a-2,y+3,4,1,ink);rect(a-1,y+2,2,1,ink)
   }else{
    rect(a-1,y+1,3,4,ink);rect(a-1,y+1,1,1,white);rect(a,y+4,1,1,'#b16849')
   }
  }
  rect(fx+(side?5:profile?0:-1),y+7,side?1:3,1,'#943e43');
  if(!side)rect(fx+(profile?1:0),y+8,1,1,'#ed7864');
  for(const m of [-1,1]){
   const a=fx+m*fw;
   if(Math.abs(a-x)<14)oval(a,y,2,4,h[1])
  }
  for(let j=-2;j<=2;j++){
   const a=x+j*5+Math.round(turn*.44);
   if(Math.abs(a-x)>12)continue;
   const b=y-6+(style?[0,1,-1,0,1]:[0,-1,1,-1,0])[j+2];
   oval(a,b,3,5,ink);oval(a,b-1,3,5,h[2]);oval(a-1,b-2,2,3,h[3])
  }
 }else{
  for(let j=-2;j<=2;j++)oval(x+j*4,y+4-Math.abs(j),3,4,h[1]);
  oval(x,y-2,11,8,h[2]);oval(x-2,y-5,10,5,h[3]);
  if(profile===3){
   bead(x+11,y+4,2,2,warm);rect(x+11,y+3,2,2,skin);
   oval(x+8,y+2,2,4,h[1])
  }
 }
 for(const [a,b,w] of [[-10,-6,2],[-7,-7,4],[-2,-6,2],[6,-6,2]])rect(x+a,y+b,w,2,h[4]);
 if(style){
  const a=x-5+Math.round(turn*.5),b=y-12;
  for(const m of [-1,1]){
   bead(a+4*m,b-1,3,2,'#ca264d');rect(a+4*m-1,b-2,3,2,'#ff6680')
  }
  bead(a,b,1,1,'#ffca55')
 }else{
  rect(x-1,y-14,2,4,ink);
  bead(x-3,y-14,2,1,'#70be45');bead(x+2,y-15,2,1,'#a5dc47');
  rect(x+1,y-16,3,1,'#e4f975')
 }
 c.restore()
}
