// Coordinates are in street pixels. Each route stays on a pedestrian apron.
export const jobs=['의사','간호사','환자','구급대원','태권도 사범','태권도 수련생','배달원','경찰관','제빵사','교사','학생','편의점 점원'];
const tasks=['진찰을 하고 목에 청진기를 걸었어요','환자를 돌보며 민트색 근무복을 입었어요','진료를 기다리는 줄무늬 환자복 차림이에요','구급차에서 내린 주황색 구조복 차림이에요','검은 띠를 매고 발차기를 가르쳐요','노란 띠를 매고 태권도를 배우고 있어요','갈색 상자를 들고 물건을 전해요','남색 제복을 입고 길을 순찰해요','흰 앞치마를 두르고 빵을 구워요','보라색 옷에 출석부를 들고 수업을 준비해요','빨간 책가방을 메고 학교에 가요','초록 조끼를 입고 상품을 정리해요'];
const uniforms=['#fffdf1','#53d7c2','#a6d7f4','#ff792b','#fff9ee','#fff9ee','#ffce42','#385593','#cd6a43','#a87ac2','#ffcf56','#27977d'];
const looks=['동그란 안경','고양이 귀','빨간 뿔','금빛 왕관','토끼 귀'];
const spots=[
 [0,168,392],[1,328,445],[2,493,378],[0,633,456],[3,92,524],
 [2,211,560],[1,462,544],[3,600,583],[6,750,398],[7,739,551],
 [4,921,384],[5,1080,440],[5,1222,377],[4,1340,531],[5,925,556],
 [6,1153,552],[2,298,838],[7,596,809],[6,872,847],[5,1055,834],
 [8,1534,398],[8,1712,413],[6,1598,556],[7,1784,565],
 [9,1950,390],[10,2116,432],[9,2226,554],[10,1976,558],
 [11,2375,411],[11,2550,396],[6,2401,554],[11,2586,558],
 [8,1678,836],[10,1884,828],[10,2050,840],[9,2400,832]
];
export function residents(random=Math.random){
 const used=jobs.map(()=>Math.floor(random()*5));
 return spots.map(([job,x,y],id)=>{
  const look=used[job]++%5;
  return {job,x,y,id,look,hair:Math.floor(random()*16),phase:random()*12,
   clue:tasks[job]+' · '+looks[look]+(look===1||look===4?'를':'을')+' 찾아요'};
 });
}
// A full circuit alternates short transfers and two longer work stops.
const route=[[-1,0],[-1,-1],[1,-1],[1,0],[1,1],[-1,1],[-1,0],[0,-1],[1,0],[0,1],[-1,0]];
export function pose(person,time){
 // The patient and the doctor meet at opposite ends of their routes.
 const consult=person.id===2||person.id===3;
 const pace=consult?1.55:1.4+(person.id%4)*.09;
 const tick=((consult ? .25:person.phase)+time/pace)%12;
 const waiting=tick<1||tick>=6&&tick<7;
 const i=tick<1?0:tick<6?Math.floor(tick)-1:tick<7?5:Math.floor(tick)-2;
 const [x,y]=route[i],[a,b]=route[i+1];
 const f=waiting?0:tick%1;
 const u=i===4||i===9?f*(2-f):i===0||i===5?f*f:f;
 const mirror=person.id===2?-1:1;
 const radius=[3,4,5,8,9].includes(person.id)?28:42;
 const left=waiting?person.id!==2:mirror*(a===x?-x:a-x)<0;
 return {person,x:person.x+mirror*radius*(x+(a-x)*u),y:person.y+22*(y+(b-y)*u)+(person.id===2?24:person.id===3?-32:0),
  left,step:waiting?0:Math.floor(u*Math.hypot((a-x)*radius,(b-y)*22)/6)%8,action:waiting?tick%1:null};
}
const ink='#44343d';
function brush(c){
 const fill=(color,edge=ink,w=4)=>{
  c.fillStyle=color;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 };
 const box=(x,y,w,h,color,r=0,edge=ink,l=4)=>{
  c.beginPath();c.roundRect(x,y,w,h,r);fill(color,edge,l)
 };
 const oval=(x,y,w,h,color,edge=ink,l=4)=>{
  c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);fill(color,edge,l)
 };
 const poly=(points,color,edge=ink,l=4)=>{
  c.beginPath();for(let i=0;i<points.length;i+=2)c.lineTo(points[i],points[i+1]);
  c.closePath();fill(color,edge,l)
 };
 const label=(txt,x,y,size,color)=>{
  c.font='900 '+size+'px Hangul, "Malgun Gothic", sans-serif';c.textAlign='center';c.fillStyle=color;c.fillText(txt,x,y)
 };
 c.lineJoin='round';return {box,oval,poly,label}
}
function eastBlock(c){
 const {box,oval,poly,label}=brush(c);
 const cream='#fff3d2',wood='#834531',glass='#70afb5';
 function bread(x,y){
  oval(x,y,27,14,'#e69540',wood,3);
  for(let j=-1;j<=1;j++)poly([x+j*11-4,y-9,x+j*11+2,y-10,x+j*11+5,y+1],cream,null)
 }
 function shop(x,bakery){
  c.save();c.translate(x,0);
  const color=bakery?'#b54d37':'#1a806d';
  poly([0,301,376,244,414,315,350,357,41,357],'#70333733',null);
  poly([342,91,381,49,381,277,342,316],bakery?'#ab6947':'#739ba2');
  box(0,80,342,234,bakery?'#f9d89a':'#d2f3e4',3);
  box(0,276,342,38,color);
  if(bakery){
   poly([-13,93,34,23,396,23,350,93],'#b44b32');
   for(let j=0;j<13;j++){
    const a=j*28;
    poly([a-12,90,a+34,24,a+60,24,a+14,90],'#d8784b',wood,3);
    poly([a-6,85,a+34,28,a+40,28,a,85],'#fabc7d',null)
   }
   box(276,11,45,49,wood,4);box(269,7,58,15,'#cb704d',4);
   box(43,56,257,73,wood,23);box(51,62,241,60,cream,20);
   bread(92,92);label('햇살빵집',199,104,33,wood)
  }else{
   poly([-4,56,43,16,391,16,347,56],'#9fc7bd');
   box(-5,54,353,87,'#fffbe5',5);
   for(const a of [59,120])box(-4,a,351,14,color,1,null);
   box(-4,112,351,7,'#ef9338',1,null);
   label('초록 편의점',136,104,32,color);box(257,77,66,32,color,8,null);label('24h',290,102,24,cream)
  }
  box(15,151,202,120,'#39696f',4);
  box(22,156,188,108,bakery?'#fff0b0':'#ace2db',3,null);
  for(let j=0;j<3;j++){
   if(bakery){
    for(let k=0;k<3;k++)bread(54+k*61,174+j*34)
   }else for(let k=0;k<9;k++){
    const a=30+k*20,b=163+j*34;
    box(a+3,b,9,8,cream,1,ink,2);
    box(a,b+5,15,20,['#ff985c','#e35047','#80ba53','#78abde'][(k+j)%4],3,ink,2);
    box(a,b+11,15,6,cream,1,null)
   }
   box(21,187+j*34,190,6,bakery?wood:color,1,ink,2)
  }
  box(228,149,97,160,glass,4);box(236,157,81,97,'#b1e0d8',2);
  poly([239,216,281,159,308,159,239,245],'#fffcea85',null);
  box(239,221,9,48,cream,3);box(221,305,112,13,wood,3);
  if(bakery){
   for(let j=0;j<12;j++){
    const a=j*30-10;
    box(a,131,31,39,j%2?cream:color,9,wood,3)
   }
  }else{
   box(88,136,163,18,cream,3);box(14,226,43,78,'#bf4945',5);
   box(20,235,30,12,'#ffeebf',1,null);label('우편',36,268,14,cream)
  }
  c.restore()
 }
 shop(1477,true);shop(2283,false);
 c.save();c.translate(1872,0);
 poly([0,305,368,252,407,323,379,351,19,351],'#83574044',null);
 poly([362,96,393,64,393,276,362,311],'#9e614b');
 box(0,80,362,232,'#cd7854');
 for(let j=0;j<17;j++)for(let k=0;k<11;k++)
  box(k*32+(j%2)*7,91+j*12,27,3,'#ffe7a84a',1,null);
 poly([-7,94,39,27,349,27,377,94],'#526994');
 box(-7,88,383,14,'#304d70',3);
 for(const a of [13,263])for(const b of [119,209]){
  box(a,b,86,68,cream,3);
  for(let j=0;j<3;j++){
   box(a+6+j*26,b+5,23,55,glass,1,ink,2);
   box(a+7+j*26,b+19,20,4,cream,0,null)
  }
  box(a-4,b+63,94,10,cream,2)
 }
 box(110,73,143,240,'#ffe9b9');
 poly([95,83,181,8,268,83],'#405779');
 oval(181,64,33,33,cream);
 poly([177,42,184,42,184,64,200,70,198,76,177,68],ink,null);
 box(71,105,220,50,'#375c65',8);
 label('새싹초등학교',181,140,28,cream);
 for(const a of [126,182]){
  box(a,181,55,125,'#4a8791',3);
  box(a+5,189,45,84,'#a2d6cf',1);
  box(a+3,247,49,9,cream,1,null)
 }
 for(let j=0;j<3;j++)box(109-j*8,300+j*10,146+j*16,11,cream,2);
 c.restore();
 // Bakery pavement board, playground and produce crates.
 box(1453,502,61,77,'#ae6544',5);
 box(1459,507,49,63,'#365554',3);
 bread(1483,529);label('빵',1484,561,18,cream);
 for(let k=0;k<5;k++){
  const a=2023+(k%2)*37,b=473+k*21;
  box(a,b,36,21,'#fff4cb33',2,'#fff9eb',3);
  label(String(k+1),a+18,b+16,15,'#a87551')
 }
 for(const x of [2465,2520]){
  box(x,515,52,49,wood,3);
  for(let k=0;k<6;k++)oval(x+9+(k%3)*16,516+Math.floor(k/3)*12,9,8,x===2465?'#ef5441':'#bada58',ink,2);
  box(x,539,52,21,'#cf874a',3)
 }
 for(const x of [1520,2202,2580]){
  oval(x,866,77,14,'#65403040',null);
  box(x-67,825,134,36,'#ad6645',5);
  for(let k=-2;k<=2;k++){
   oval(x+k*26,824,20,15,'#519c5e',ink,2);
   oval(x+k*26,814-k%2*7,8,9,k%2?'#ff9378':'#ffde64',ink,2)
  }
 }
}

export const WIDTH=2688,HEIGHT=900;
export function street(c){
 const {box,oval,poly,label}=brush(c);
 box(0,0,WIDTH,900,'#edc796',0,null);
 for(let row=0;row<24;row++)for(let k=-1;k<34;k++)
  box(k*84+row%2*42,row*40,82,38,['#f5dbad','#f8dfb4','#f3d6a4'][(k+row*7+3)%3],3,null);
 box(0,0,WIDTH,234,'#a3cf7c',0,null);
 for(let j=0;j<61;j++)oval(j*46,56+j%4*19,67,75,j%2?'#649b65':'#77b269','#4e7952',3);
 box(0,602,WIDTH,166,'#807d84',0,null);
 for(const y of [600,753]){
  box(0,y,WIDTH,18,'#a19288',0,null);
  for(let x=0;x<WIDTH;x+=72)box(x,y,70,10,'#fff1cb',2,null)
 }
 for(let x=0;x<WIDTH;x+=110)box(x,681,64,6,'#ffd481',2,null);
 for(const x of [310,1020,1970,2440])for(let j=0;j<7;j++)box(x,621+j*19,138,12,'#fff4da',2,null);
 // Recessed lane and cast shadows between the two blocks.
 box(625,0,223,327,'#b99e8f',0,null);
 for(let i=0;i<12;i++){
  box(627,i*27,217,24,'#d1b6a3',2,null);
  box(680+i%2*57,i*27,3,25,'#b99e8f',0,null)
 }
 poly([630,0,697,0,779,305,632,305],'#5c45502e',null);
 for(let i=0;i<2;i++){
  const x=710+i*51;
  box(x,60,42,58,'#476d73',6);
  box(x-3,58,48,11,'#9dcdba',4);
  box(x+10,82,22,11,'#ffeaad',3,null)
 }
 for(let j=0;j<3;j++)box(700,154+j*8,56,5,'#705a56',2,null);
 function building(x,y,w,clinic){
  c.save();c.translate(x,y);
  const roof=clinic?'#367780':'#393752',sign=clinic?'#166763':'#9e3e37';
  const wood='#743936',paper='#fff1ce';
  poly([-8,308,w+60,258,w+114,304,w+42,369,74,369],'#74483632',null);
  poly([w,87,w+62,41,w+62,264,w,314],clinic?'#a0b8aa':'#b17c59');
  for(let j=0;j<2;j++){
   const a=w+9+j*26;
   poly([a,152-j*19,a+18,139-j*19,a+18,230-j*19,a,243-j*19],'#395a6b');
   poly([a+3,156-j*19,a+15,147-j*19,a+15,186-j*19,a+3,194-j*19],'#83a8ad',null)
  }
  box(0,90,w,224,clinic?'#fff6df':'#ffdea4',3);
  for(let j=0;j<10;j++)box(2,119+j*19,w-4,2,'#73504426',0,null);
  box(0,281,w,33,roof);
  box(0,285,w,5,'#ffebb447',0,null);
  if(clinic){
   // Parapet, cooling units, skylights and a freestanding round emblem.
   poly([-8,66,49,8,w+66,8,w+8,66],'#b5d9d0');
   poly([w+8,66,w+66,8,w+66,62,w+8,121],'#578695');
   for(const u of [107,198]){
    box(u,23,80,36,'#86a5a3',4);
    box(u,18,80,32,'#e5f0da',4);
    oval(u+20,34,12,12,'#659495',ink,3);
    for(let j=0;j<4;j++)box(u+41,24+j*6,31,3,'#517581',0,null)
   }
   for(let j=0;j<4;j++){
    const a=318+j*43;
    poly([a,56,a+29,25,a+67,25,a+37,56],'#6eabc3',ink,3);
    poly([a+12,53,a+38,28,a+47,28,a+21,53],'#b2e9e0',null)
   }
   box(-8,61,w+16,63,roof,5);
   box(-8,58,w+16,12,'#d8f2dd',3);
   box(0,75,w,6,'#80b2a4',0,null);
   box(105,64,317,65,'#fdf7df',14);
   label('새 봄 병 원',262,109,37,sign);
   oval(49,72,49,49,'#f9efd1');oval(49,72,40,40,sign,null);
   for(const [a,b] of [[18,53],[53,18]])box(49-a/2,72-b/2,a,b,paper,3,null);
   label('24시',w-55,108,24,'#fff1c9')
  }else{
   // Swept tile eaves above a timber frame.
   poly([-29,89,67,16,w+59,16,w+79,48,w+22,109],'#444362');
   for(let i=0;i<26;i++){
    const a=-29+i*22,b=65+i*19;
    const r=94-19*Math.pow((i-13)/13,2);
    poly([a,r,b,20,b+19,20,a+23,r+2],i%2?'#596185':'#656c90',ink,2);
    poly([a+4,r-4,b+3,25,b+8,25,a+10,r-4],'#9da1b8',null);
    oval(a+11,r,11,8,roof,ink,2);oval(a+10,r-2,5,3,'#bdb0a5',null)
   }
   box(52,10,w-4,17,roof,8);
   for(const a of [53,w+47])oval(a,17,12,12,'#8b8190');
   box(-9,104,w+17,24,wood,3);
   for(let k=0;k<16;k++)box(9+k*33,104,18,29,'#307567',4);
   box(107,72,w-214,67,'#622e31',7);
   box(114,77,w-228,54,sign,5,'#ecb760',3);
   label('힘찬 태권도',w/2,117,35,paper);

  }
  box(1,135,w-2,15,'#43344426',0,null);
  for(const side of [0,1]){
   const u=side?w-183:19;
   c.save();c.translate(u,153);
   box(0,0,164,120,clinic?'#417582':'#66443a',4);
   box(6,6,152,108,clinic?'#d5ecda':'#ffdb99',1,null);
   box(6,81,152,33,clinic?'#85b2a4':'#be7451',0,null);
   if(clinic&&!side){
    for(let j=0;j<3;j++){
     for(let k=0;k<6;k++){
      const a=17+k*23,b=12+j*21;
      box(a,b,15,16,['#f7ffec','#ff9684','#7ecabb'][(k+j)%3],2,'#4c6063',2);
      box(a,b+5,14,4,'#ffffca',0,null)
     }
     box(9,27+j*21,146,4,'#517678',0,null)
    }
    box(9,76,146,37,'#fff8cd',3);
    box(7,73,150,9,roof,2);
    label('접 수',80,106,21,sign)
   }else if(clinic){
    box(29,21,51,33,'#385668',3);
    poly([34,40,45,40,51,28,60,49,66,37,76,37],'#8bffb9',null);
    box(120,10,5,85,'#577a82',0,null);box(105,16,20,27,'#ecffff',5);
    for(const a of [36,125])oval(a,104,7,7,'#5a6373');
    box(18,76,130,22,'#fff6e0',5);box(20,61,48,19,'#ffffff',8);
    box(57,66,88,31,'#8cc7e0',6)
   }else if(!side){
    box(28,12,109,52,wood,3);
    for(const [j,belt] of ['#fffdf4','#f6cd3e','#5ea576','#3c77aa','#c84233','#312734'].entries()){
     box(34+j*17,18,12,40,belt,3,ink,2);
     box(34+j*17,41,12,3,'#fff9e880',0,null)
    }
    for(let k=0;k<4;k++)box(19,104-k*9,126-k*5,9,k%2?'#cf4a38':'#5075a0',3,ink,2)
   }else{
    for(const a of [46,115]){
     box(a-2,5,5,30,ink,0,null);box(a-19,24,38,77,'#bc403a',14);
     box(a-13,35,6,53,'#ed7352',3,null);box(a-19,44,38,12,'#fff1ce',2)
    }
   }
   poly([8,63,49,7,69,7,8,93],'#ffffff35',null);
   box(-4,116,172,10,paper,3);
   c.restore()
  }
  for(const a of [0,185,w-198,w-12])box(a,140,13,171,clinic?'#7eaca9':wood,2,ink,3);
  if(!clinic){
   for(const a of [9,w-8]){
    box(a-3,116,6,37,ink,0,null);
    oval(a,161,22,32,'#d6543d');oval(a-7,155,6,18,'#ff9671',null);
    for(const h of [129,187])box(a-13,h,26,8,'#f2b65b',3)
   }
  }
  box(w/2-62,153,124,158,'#264958',4);
  for(let k=0;k<2;k++){
   const a=w/2-57+58*k;
   box(a,160,55,149,clinic?'#78baba':'#99553e',1);
   box(a+5,168,45,85,clinic?'#c0ebe1':'#ffd78c',2);
   if(!clinic)for(let j=1;j<=3;j++)box(a+4,167+j*21,47,3,wood,0,null);
   box(a+(k?6:42),222,7,40,'#ffd773',3)
  }
  for(let j=0;j<3;j++)box(w/2-74-9*j,302+j*11,148+18*j,12,j%2?'#c6a48e':'#fff1cb',3,ink,3);
  c.restore()
 }
 eastBlock(c);
 building(37,0,535,true);building(815,0,520,false);
 // Corner planters, sidewalk signs and zebra crossings mark the entrances.
 for(const x of [57,532,823,1274]){
  oval(x+38,338,52,9,'#7a513740',null);
  box(x,306,79,29,'#bb6742',6);
  for(let j=0;j<5;j++){
   oval(x+10+j*15,302-j%2*9,14,14,'#66a653','#3f7251',3);
   oval(x+10+j*15,297-j%2*9,6,6,j%2?'#ff9c9c':'#fff9b4',null)
  }
 }
 for(const x of [280,1004]){
  oval(x,589,29,7,'#42324242',null);
  box(x-5,482,10,109,'#f4e6c6',3);
  box(x-30,450,60,60,'#337b99',10);
  poly([x,455,x-24,500,x+24,500],'#fffbde',null);
  oval(x,476,4,4,ink,null);
  poly([x-1,481,x+7,481,x+12,496,x+6,496,x,489,x-8,496,x-13,496],ink,null)
 }
 for(const x of [451,1216]){
  oval(x,864,78,11,'#5d463952',null);
  for(const a of [-46,46])box(x+a,819,9,44,'#38625e',3);
  for(const y of [786,804,831])box(x-64,y,128,16,'#c47a44',5)
 }
 // Drainage grates, tactile paving and a few leaves along the curb.
 for(const a of [310,1020,1970,2440]){
  for(const y of [582,771])for(let j=0;j<7;j++){
   const x=a+j*20;box(x,y,19,16,'#e4a642',2,'#c68738',1);
   for(const k of [5,13])for(const h of [5,11])oval(x+k,y+h,2,2,'#ffda69',null)
  }
 }
 for(const x of [510,897,1353]){
  box(x,619,49,18,'#504e59',4,ink,2);
  for(let j=0;j<6;j++)box(x+4+j*7,622,4,11,'#919399',1,null)
 }
 for(let j=0;j<120;j++){
  const x=(j*293)%WIDTH,y=359+(j*97)%230;
  oval(x,y,4+j%4,2,'#be844f44',null)
 }
 for(const x of [182,416,756,1300])for(let j=0;j<4;j++){
  c.save();c.translate(x+j*14,570+j%3*7);c.rotate(j*1.2);
  oval(0,0,7,3,j%2?'#c88c39':'#9da33e',null);c.restore()
 }
 // Parked ambulance and lane markings.
 c.save();c.translate(25,577);c.scale(.8,.8);
 oval(115,103,123,20,'#42324255',null);
 box(0,15,165,84,'#fffbea',10);
 poly([165,36,204,36,235,72,235,99,165,99],'#fffbea');
 poly([174,43,199,43,216,67,174,67],'#689faa');
 poly([3,20,13,17,13,65,3,65],'#d6d8be',null);
 box(86,18,3,75,'#866956',0,null);box(150,44,9,5,ink,2,null);
 poly([176,45,195,45,181,65,176,65],'#b6ebeb',null);
 box(3,68,229,14,'#e75239',1,null);box(135,4,25,11,'#ea473a',5);
 box(16,27,62,33,'#527f88',5);box(108,26,12,35,'#19816f',1,null);box(96,38,36,11,'#19816f',1,null);
 box(3,88,229,8,'#d5d4c7',2,null);
 box(223,76,13,10,'#fff59e',2,ink,2);box(4,77,8,10,'#da3b37',2,ink,2);
 for(const x of [46,194]){oval(x,98,22,22,'#413643');oval(x,98,10,10,'#cec6b6')}
 c.restore();
 for(let j=0;j<4;j++){
  const x=1230+j*52;box(x,662,39,9,'#fff3d4',3);
  poly([x+4,662,x+15,620,x+22,620,x+35,662],'#eb593b');box(x+12,640,14,7,'#fff2d5',0,null)
 }
}
export function tree(c,x,y){
 const {box,oval}=brush(c);
 oval(x+11,y,60,16,'#6b592d44',null);box(x-10,y-88,21,89,'#986040',6);
 for(const [dx,dy,r,color] of [[0,-91,65,'#47865b'],[-32,-104,44,'#74af55'],[32,-109,45,'#74af55'],[0,-147,48,'#99c851']])
  oval(x+dx,y+dy,r,r*.89,color,'#365a40',4);
 for(let j=0;j<17;j++){
  const a=x+Math.sin(2.4*j)*Math.sqrt(j)*13,b=y-123+Math.cos(2.4*j)*Math.sqrt(j)*11;
  const tone=j%3?'#ddf99088':'#27583955';
  oval(a,b,7,4,tone,null);oval(a+8,b-6,4,5,tone,null)
 }
}
export function dress(c,api,person,step){
 const handing=step===8;if(handing)step=0;
 const {job,look,hair}=person;
 const state=api.blank();state[0]=hair;state[3]=[19,20,20,17,19,19,4,21,1,21,4,20][job];
 state[4]=[12,4,10,12,12,12,2,12,6,12,2,12][job];state[5]=[1,0,0,23,0,0,12,23,1,1,0,0][job];
 state[6]=[0,2,9,1,8][look];state[7]=look===0?1:0;
 const p=api.motionPose(step?'walk':'stand',step);
 // Keep the V4 head and feet. A job-specific layer follows the torso.
 p.raise=0;p.swing=0;
 api.render(c,state,p,false);
 c.save();c.translate(344+(p.lean||0)*.6,573+p.breath-p.lift);
 const {box,oval,poly}=brush(c),cloth=uniforms[job];
 // Trouser cuffs track the same knee rotation as the V4 shoes.
 const pants=['#414863','#368b88','#8bc6ee','#333952','#fffdf0','#fffdf0','#485c78','#303957','#793f32','#4d3d6c','#27577e','#364c52'][job];
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  poly([-3,220,91,219,110,320,98,340,8,339,-3,300],pants,ink,7);
  c.translate(52,323);c.rotate(side*(p.stride||0)-Math.abs(p.stride||0)*.42);
  poly([-44,-19,46,-19,40,80,-39,80],pants,ink,6);
  poly([-40,-16,39,-16,36,0,-41,7],'#281e3929',null);
  box(-34,60,69,8,job===3?'#ffed67':'#2e204533',2,null);
  c.restore()
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  poly([64,77,110,80,144,122,155,202,94,211,65,128],cloth,ink,8);
  poly([97,171,151,161,154,184,99,195],job===3?'#fff550':job===7?'#f4bf53':'#37245230',null);
  c.restore()
 }
 poly([-62,60,-96,94,-82,158,-102,245,102,245,82,158,96,94,62,60,0,71],cloth,ink,8);
 poly([-85,150,-48,215,94,208,100,238,-96,238],'#361b4824',null);
 poly([-46,61,0,75,46,61,0,120],'#faf0d8',ink,6);
 if(job===0){
  poly([-21,75,21,75,0,160],'#3378af');
  c.beginPath();c.arc(-6,120,51,0,Math.PI);c.strokeStyle=ink;c.lineWidth=11;c.stroke();
  box(-62,86,11,38,ink,0,null);box(40,86,11,38,ink,0,null);oval(44,156,18,18,'#74c9ce',ink,7);
  box(-66,186,54,34,'#c8e7ee',4)
 }else if(job===1){
  box(-65,138,52,61,'#fffef0',5);box(-45,148,12,36,'#158479',0,null);box(-57,160,36,12,'#158479',0,null);
  box(15,164,55,35,'#329991',4)
 }else if(job===2){
  for(let y=129;y<=223;y+=31)box(-78,y,156,13,'#4779b2',1,null)
 }else if(job===3){
  box(-88,156,176,26,'#fff574',0);box(-7,89,14,150,ink,0,null);box(-26,191,52,36,'#fff5c0',3);box(-5,194,10,29,'#e25132',0,null);box(-16,203,32,10,'#e25132',0,null)
 }else if(job===4||job===5){
  const belt=job===4?'#302238':'#ffcf19';
  poly([-45,62,0,112,45,62,63,74,0,147,-63,74],job===4?ink:'#cec6cf',ink,5);
  box(-96,174,192,32,belt,4);poly([0,183,53,230,29,247,0,207,-26,248,-49,232],belt)
 }else if(job===6){
  if(!handing){
  box(-99,139,198,120,'#c28249',8,ink,9);box(-20,141,40,114,'#ffdc89',0,null);
  box(35,183,51,37,'#fff5db',3);for(const x of [-107,107])oval(x,210,24,28,'#ffd3ac')
  }
 }else if(job===8){
  poly([-57,65,-40,65,-27,111,27,111,40,65,57,65,72,231,-72,231],'#fff6da');
  oval(0,170,46,24,'#d58337');for(const u of [-23,0,23])box(u-5,157,10,19,'#ffdf82',3,null)
 }else if(job===9){
  box(-64,117,123,119,'#325c64',9,ink,7);box(-54,126,12,102,'#82bcb0',2,null);
  for(let j=0;j<3;j++)box(-24,149+23*j,67-j*8,8,'#fff5c4',2,null)
 }else if(job===10){
  for(const u of [-74,51])box(u,88,24,144,'#da483e',9,ink,6);
  box(84,108,57,108,'#d94538',14,ink,6)
 }else if(job===11){
  box(-90,137,180,27,'#ffcf52',1,null);box(-90,164,180,14,'#fff7de',1,null);
  box(16,107,58,29,'white',3);box(-6,110,12,125,ink,0,null)
 }else{
  poly([-22,72,20,72,0,161],'#222239');
  poly([28,122,75,122,72,158,52,174,30,158],'#ffd456');
  box(-97,195,194,28,'#232131',4);box(-21,195,42,28,'#ffc152',4)
 }
 c.restore()
}

export const trees=[[20,403],[646,306],[1425,350],[91,880],[1350,883],[723,801],[1863,331],[2270,325],[2668,337]];
export function pick(entries,x,y){
 for(let i=entries.length-1;i>=0;i--){
  const a=entries[i];
  if(a.person&&Math.abs(x-a.x)<=46&&y>=a.y-136&&y<=a.y+4)return a.person;
 }
}
export function district(p){
 const place=p.x>2260?'편의점':p.x>1840?'학교':p.x>1440?'빵집':p.x>810?'태권도장':p.x>660?'병원과 도장 사이':'병원';
 return place+(p.y>755?' 건너편':place.endsWith('사이')?'':' 앞')
}
export function deal(list,random=Math.random){
 const deck=[];
 for(const group of [[0,1,2,3],[4,5],[8,6],[9,10],[11,7]]){
  const pool=list.filter(p=>group.includes(p.job)&&!deck.some(q=>q.job===p.job));
  deck.push(pool[Math.floor(random()*pool.length)])
 }
 return deck
}
// A passing shuttle uses the far lane only, clear of the pedestrian targets.
function traffic(c,time){
 const {box,oval,poly,label}=brush(c);
 const x=WIDTH-((time+5)*95%(WIDTH+670));
 if(x < -217)return;
 c.save();c.beginPath();c.rect(0,0,WIDTH,900);c.clip();c.translate(x,680);c.scale(.78,.78);
 oval(126,98,142,15,'#3f304562',null);
 box(0,6,258,87,'#e89835',18);
 box(9,0,243,20,'#ffdf79',9);
 box(4,14,250,52,'#ffbd43',8,null);
 for(let j=0;j<6;j++){
  const a=11+40*j;
  box(a,22,35,36,'#466276',6,ink,3);
  poly([a+3,45,a+20,25,a+31,25,a+12,55,a+3,55],'#88b7c4',null)
 }
 box(5,63,245,7,'#ffedc2',0,null);
 box(1,75,18,10,'#fff9b6',4,ink,2);
 box(243,74,13,9,'#e44d3c',3,ink,2);
 label('마을 버스',126,87,17,ink);
 for(const k of [45,211]){
  oval(k,91,19,19,'#373441');oval(k,91,10,10,'#cfc2af',ink,2);
  oval(k+6*Math.cos(time*5),91+6*Math.sin(time*5),3,3,'#766164',null)
 }
 c.restore()
}
// Local coordinates point left, matching the V4 artwork. Actions reuse idle
// sprites so working poses don't multiply the per-resident animation cache.
function work(c,person,t){
 const {job}=person;
 const {box,oval,poly}=brush(c);
 const pulse=Math.sin(t*Math.PI),reach=Math.sin(t*Math.PI*2);
 const sleeve=uniforms[job];
 function arm(x,y){
  c.beginPath();c.moveTo(-14,-53);c.lineTo(-23,-43);c.lineTo(x,y);
  c.lineCap='round';c.lineJoin='round';
  for(const [w,color] of [[12,ink],[9,sleeve]]){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  oval(x,y,5,5,'#ffceaa',ink,1.7)
 }
 if(job===4||job===5){
  // Bend at the knee first, then extend the foot and retract.
  const rise=Math.sin(t*Math.PI);
  const stretch=Math.pow(rise,5);
  const kneeX=-10-19*rise,kneeY=-23-19*rise;
  const toeX=kneeX-22*stretch,toeY=kneeY+17-26*stretch;
  const trouser='#fffdef';
  c.beginPath();c.moveTo(-8,-34);c.lineTo(kneeX,kneeY);c.lineTo(toeX,toeY);
  c.lineCap='round';c.lineJoin='round';
  for(const [width,color] of [[15,ink],[12,trouser]]){c.lineWidth=width;c.strokeStyle=color;c.stroke()}
  c.save();c.translate(toeX,toeY);c.rotate(stretch*1.12);
  box(-13,-2,19,9,'#f9f2da',4,ink,2);box(-11,1,14,2,'#4371bf',1,null);c.restore();
  arm(-27,-53-rise*6)
 }else if(person.id===3){
  const x=-22-35*pulse;
  c.beginPath();c.moveTo(-7,-58);c.quadraticCurveTo(-35,-16,x,-51);
  c.strokeStyle=ink;c.lineWidth=3;c.stroke();
  arm(x+6,-49);oval(x,-51,6,6,'#76d7d4',ink,2)
 }else if(job===0||job===1){
  c.save();c.translate(-29,-42-6*pulse);c.rotate(.18*reach);
  box(-10,-15,21,30,'#fff5d5',2,ink,2);box(-5,-17,10,5,'#51887f',1,ink,1);
  for(let j=0;j<3;j++)box(-6,-7+j*6,12,2,'#72918b',0,null);
  c.restore();arm(-23,-38-6*pulse)
 }else if(job===2){
  arm(-17,-59-3*pulse);
  oval(-22,-62-3*pulse,8,6,'#fffbec',ink,1)
 }else if(job===3){
  const y=-31-8*pulse;arm(-28,y);
  box(-35,y,14,7,'#ddd',2,ink,2);box(-42,y+4,29,20,'#e76544',4,ink,2);
  box(-30,y+7,5,13,'white',1,null);box(-34,y+11,13,5,'white',1,null)
 }else if(job===6){
  c.save();c.translate(-23*pulse,-39+20*pulse);
  box(-16,-11,32,21,'#c6894e',2,ink,2);box(-4,-10,8,19,'#ffe0a4',1,null);
  box(6,-4,7,5,'#fff8db',1,null);c.restore();arm(-15-18*pulse,-37+17*pulse)
 }else if(job===7){
  const x=-27-9*pulse,y=-51-10*pulse;
  arm(x,y);c.save();c.translate(x,y);c.rotate(-.4-.8*pulse);
  box(-3,-26,6,25,'#ff6944',3,ink,1.5);box(-3,-11,6,5,'#fff5bf',0,null);c.restore()
 }else if(job===8){
  const y=-43-5*pulse;
  arm(-28,y);box(-47,y,39,5,'#985039',2,ink,2);
  for(let k=0;k<2;k++){
   const x=-38+k*17;
   oval(x,y-5,9,6,'#faba59',ink,1.6);box(x-3,y-9,3,5,'#fff3bf',1,null)
  }
 }else if(job===9){
  arm(-26-10*pulse,-62-5*reach);
  box(-43-10*pulse,-64-5*reach,16,3,'#ffcb69',1,ink,1)
 }else if(job===10){
  c.save();c.translate(0,-41+3*reach);
  poly([-20,-9,0,-4,20,-9,20,9,0,14,-20,9],'#fff4ca',ink,2);
  box(-1,-5,2,18,'#a48368',0,null);
  for(const x of [-19,19])oval(x,4,5,5,'#ffd3ac',ink,1.5);
  c.restore()
 }else{
  const y=-42-9*pulse;arm(-30,y);box(-40,y-16,15,22,'#ffb747',3,ink,2);
  box(-40,y-12,15,6,'#fff4dc',1,null)
 }
}

export function compose(c,people,time,sprite,minX=0,maxX=WIDTH){
 traffic(c,time);
 const entries=[...people.map(p=>pose(p,time)),...trees.map(([x,y])=>({x,y}))].sort((a,b)=>a.y-b.y);
 for(const {x,y,person,left,step,action} of entries){
  // Keep world-space picking, but defer offscreen avatar rasterization.
  if(x<minX-90||x>maxX+90)continue;
  if(!person){tree(c,x,y);continue}
  c.save();c.translate(x,y);c.scale(left?1:-1,1);
  c.fillStyle='#39202e44';c.beginPath();c.ellipse(0,0,39,9,0,0,7);c.fill();
  const active=action!==null,kick=active&&(person.job===4||person.job===5);
  const bob=active?Math.sin(action*Math.PI):0;
  c.save();
  if(active&&person.job!==10){
   // Remove only the resting forearm on the reaching side.
   c.beginPath();c.rect(-54,-165,108,112);c.rect(-15,-53,69,59);
   c.rect(-54,-32,39,38);c.clip()
  }
  if(kick){
   c.beginPath();c.rect(-54,-166,108,132);c.rect(0,-34,54,40);c.clip()
  }
  c.drawImage(sprite(person,active&&person.job===6?8:step),-52,-160+bob*2,104,164-bob*2);c.restore();
  if(active)work(c,person,action);
  c.restore()
 }
 return entries
}
function surface(w,h){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;return canvas
}
async function avatar(){
 if(!window.KidscadeAvatarV4)await new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='../../app/features/avatar/avatar-v4-runtime.js';
  script.onload=resolve;script.onerror=reject;document.head.append(script)
 });
 const api=window.KidscadeAvatarV4;await api.init();return api
}
export function mount(root,open){
 const find=id=>root.querySelector('#'+id);
 const canvas=find('streetView'),c=canvas.getContext('2d');
 const note=find('streetNote'),title=find('streetClue'),hint=find('streetHint');
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
 let people,deck,round,api,base,scratch,frame,token=0,ready=false,clock,last,entries=[],waiting=0;
 const sprites=new Map(),pointers=new Map();
 let zoom=1,scale=1,dx=0,dy=0,drag=false,start;
 function sprite(person,step){
  const key=person.id*9+step;
  if(!sprites.has(key)){
   dress(scratch,api,person,step);
   const tile=surface(136,214);
   tile.getContext('2d').drawImage(scratch.canvas,0,0,136,214);sprites.set(key,tile)
  }
  return sprites.get(key)
 }
 function fit(overview=false){
  const ratio=Math.min(2,window.devicePixelRatio||1);
  canvas.width=Math.max(1,Math.round(canvas.clientWidth*ratio));
  canvas.height=Math.max(1,Math.round(canvas.clientHeight*ratio));
  zoom=overview?1:clamp(canvas.height*WIDTH/(canvas.width*HEIGHT),1,5);
  dx=overview?0:WIDTH*canvas.height/HEIGHT;dy=0;camera()
 }
 function camera(){
  const w=canvas.width,h=canvas.height;
  scale=Math.min(w/WIDTH,h/900)*zoom;
  const mx=Math.max(0,(WIDTH*scale-w)/2),my=Math.max(0,(900*scale-h)/2);
  dx=clamp(dx,-mx,mx);dy=clamp(dy,-my,my)
 }
 function magnify(f,x=0,y=0){
  const old=zoom;zoom=clamp(old*f,1,5);
  dx=x+(dx-x)*zoom/old;dy=y+(dy-y)*zoom/old;camera()
 }
 function mission(){
  waiting=0;note.textContent='좌우로 밀어 거리를 살펴보고 두 손가락으로 확대해요.';
  title.textContent=(round+1)+' / 5　'+deck[round].clue;
  hint.textContent='힌트';hint.disabled=false
 }
 function reset(){
  people=residents();deck=deal(people);round=0;clock=0;last=performance.now();sprites.clear();mission();fit()
 }
 function draw(now){
  if(!ready)return;
  frame=requestAnimationFrame(draw);
  if(now-last<32)return;
  const dt=Math.min(.1,(now-last)/1000);last=now;
  if(!waiting)clock+=dt;
  else if(now>=waiting){
   round++;
   if(round===deck.length){
    title.textContent='다섯 명을 모두 찾았어요!';
    note.textContent='새로운 단서로 다시 도전해 보세요.';
    hint.textContent='한 판 더';hint.disabled=false;waiting=Infinity
   }else mission()
  }
  c.setTransform(1,0,0,1,0,0);c.fillStyle='#344956';c.fillRect(0,0,canvas.width,canvas.height);
  c.translate(canvas.width/2+dx,canvas.height/2+dy);c.scale(scale,scale);c.translate(-WIDTH/2,-HEIGHT/2);
  c.drawImage(base,0,0);
  const centerX=WIDTH/2-dx/scale,halfView=canvas.width/(2*scale);
  entries=compose(c,people,clock,sprite,centerX-halfView,centerX+halfView);
  if(waiting&&deck[round]){
   const a=entries.find(e=>e.person===deck[round]);
   c.beginPath();c.ellipse(a.x,a.y-67,58,85,0,0,7);c.strokeStyle='#fff935';c.lineWidth=8;c.stroke()
  }
 }
 function select(x,y){
  if(waiting||!ready)return;
  const person=pick(entries,WIDTH/2+(x-dx)/scale,450+(y-dy)/scale);
  if(!person)return;
  const target=deck[round];
  if(person===target){
   waiting=performance.now()+1100;hint.disabled=true;
   note.textContent='정답! '+jobs[person.job]+' 친구를 찾았어요.'
  }else note.textContent=person.job===target.job?'옷은 맞아요! 안경이나 머리 장식을 확인해요.':'이 친구는 '+jobs[person.job]+'예요. 단서를 다시 살펴봐요.'
 }
 function point(e){
  const r=canvas.getBoundingClientRect();
  return [(e.clientX-r.left)*canvas.width/r.width-canvas.width/2,(e.clientY-r.top)*canvas.height/r.height-canvas.height/2]
 }
 const distance=()=>{const [a,b]=pointers.values();return Math.hypot(a[0]-b[0],a[1]-b[1])};
 canvas.onpointerdown=e=>{
  if(!ready)return;
  canvas.setPointerCapture(e.pointerId);start=point(e);pointers.set(e.pointerId,start);drag=pointers.size>1
 };
 canvas.onpointermove=e=>{
  const prev=pointers.get(e.pointerId);if(!prev)return;
  const [x,y]=point(e);
  if(pointers.size===2){
   const before=distance();pointers.set(e.pointerId,[x,y]);
   const [a,b]=pointers.values();if(before>1)magnify(distance()/before,(a[0]+b[0])/2,(a[1]+b[1])/2)
  }else{
   if(Math.hypot(x-start[0],y-start[1])>8)drag=true;
   if(drag){dx+=x-prev[0];dy+=y-prev[1];camera()}
   pointers.set(e.pointerId,[x,y])
  }
 };
 canvas.onpointerup=e=>{if(pointers.delete(e.pointerId)&&!drag)select(...point(e))};
 canvas.onpointercancel=canvas.onlostpointercapture=e=>pointers.delete(e.pointerId);
 canvas.onwheel=e=>{e.preventDefault();magnify(e.deltaY<0?1.2:1/1.2,...point(e))};
 find('streetIn').onclick=()=>magnify(1.35);
 find('streetOut').onclick=()=>magnify(1/1.35);
 find('streetHome').onclick=()=>fit(true);
 hint.onclick=()=>{
  if(!ready)return;
  if(round===deck.length){reset();return}
  const target=deck[round],area=district(target);
  const center=target.x<660?330:target.x<810?730:target.x<1440?1110:target.x<1840?1660:target.x<2260?2050:2470;
  const overview=Math.min(canvas.width/WIDTH,canvas.height/HEIGHT);
  zoom=clamp(Math.min(canvas.width/820,canvas.height/430)/overview,1,5);camera();
  dx=(WIDTH/2-center)*scale;dy=(HEIGHT/2-(target.y>755?745:402))*scale;camera();
  note.textContent=area+'에서 '+looks[target.look]+' 장식을 찾아보세요.'
 };
 find('streetExit').onclick=()=>root.close();
 const resize=new ResizeObserver(()=>{
  if(!ready)return;
  const ratio=Math.min(2,window.devicePixelRatio||1);
  if(canvas.width!==Math.round(canvas.clientWidth*ratio)||canvas.height!==Math.round(canvas.clientHeight*ratio))fit()
 });
 root.onclose=()=>{
  token++;ready=false;cancelAnimationFrame(frame);resize.disconnect();pointers.clear();sprites.clear();
  entries=[];base=null;scratch=null;canvas.width=1;canvas.height=1
 };
 open.onclick=async()=>{
  const ticket=++token;root.showModal();hint.disabled=true;title.textContent='직업 거리';note.textContent='주민을 불러오는 중…';
  try{
   api=await avatar();if(ticket!==token||!root.open)return;
   base=surface(WIDTH,900);street(base.getContext('2d'));scratch=surface(688,1080).getContext('2d');
   reset();ready=true;resize.observe(canvas);frame=requestAnimationFrame(draw)
  }catch{note.textContent='거리를 불러오지 못했어요. 마을로 돌아가 다시 시도해 주세요.'}
 }
}
if(typeof document!=='undefined'&&document.getElementById){
 const root=document.getElementById('jobStreet');
 if(root)mount(root,document.getElementById('streetStart'))
}
