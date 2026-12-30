/* Shared V4.5 renderer; same fitting-room artwork, no account or wallet writes. */
(function(root){
'use strict';
const atlasSource=new URL('../../../assets/avatar-v4/seed-pair.png',document.currentScript?.src||document.baseURI).href;
// The build enables this only after emitting and validating the optimized asset.
const hasOptimizedAtlas=false;
let atlas=document.createElement('canvas'),loaded=false,pending=null;
const groups=[
 ['헤어','새싹 숏컷','리본 웨이브','밤하늘','벚꽃 웨이브','꿀빛 숏컷','바다 물결','은빛 숏컷','포도 웨이브'],
 ['눈','반짝 눈','눈웃음','바다 눈','초록 눈','보랏빛','초승달','별빛 눈','졸린 눈'],
 ['입','미소','활짝','작은 O','고양이','일자 입','방긋','삐죽','장난꾸러기'],
 ['상의','파란 후드','분홍 니트','숲 후드','라일락','귤 후드','민트 니트','체리 후드','눈꽃 니트'],
 ['하의','반바지','주름치마','청반바지','보라 체크','초록 바지','바다 치마','밤색 바지','딸기 체크'],
 ['신발','운동화','로퍼','체리 슈즈','검정 구두','민트 슈즈','포도 구두','꿀벌 슈즈','바다 구두'],
 ['머리 장식','벗기','금빛 왕관','고양이 귀','별 핀','데이지','곰돌이 귀','딸기 핀','천사 링'],
 ['얼굴 장식','벗기','동글 안경','반창고','별 스티커','하트 볼','주근깨','냥이 수염','네모 안경'],
 ['등 장식','벗기','천사 날개','나비 날개','꼬마 악마','민트 요정','별 망토','꿀벌 날개','달빛 날개']
];
[
 '산호 숏컷|달빛 웨이브|민트 숏컷|꿀빛 웨이브|자두 숏컷|은빛 웨이브|초코 숏컷|라벤더',
 '호박 눈|분홍 눈|은빛 눈|청록 눈|초코 눈|하트 눈|질끈|무지개 눈',
 '헤헤|휘파람|깜짝|새침|우물우물|브이|시무룩|싱긋',
 '포도 후드|레몬 니트|하늘 후드|산호 니트|먹물 후드|숲 니트|장미 후드|우유 니트',
 '자주 바지|레몬 치마|바다 바지|살구 치마|먹물 바지|숲 체크|체리 바지|은빛 치마',
 '보라 슈즈|레몬 구두|하늘 슈즈|살구 구두|검정 슈즈|숲 구두|분홍 슈즈|은빛 구두',
 '토끼 귀|작은 악마|수박 핀|눈꽃 핀|사랑 안테나|귤 한 알|꼬마 행성|무지개',
 '하늘 안경|선글라스|딸기 볼|물방울|달 스티커|분홍 코|번개|꽃 스티커',
 '복숭아 날개|얼음 나비|용 날개|오로라|체리 망토|라임 나비|밤하늘|별빛 궤도'
].forEach((row,i)=>groups[i].push(...row.split('|')));
function extraHat(c,id){
 c.save();c.translate(-125,-225);
 if(id===8||id===9){
  c.translate(125,-71);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(110,0);
   if(id===8){
    shape(c,'M-32 -4 C-64 -180 76 -160 29 12Z','#fff5e7');
    detail(c,'M-22 -21 Q-38 -77 -17 -101','#f3bdaf',7);
    shape(c,'M-12 -17 Q-17 -132 13 -93 Q23 -64 10 -12Z','#ff9fa9',null)
   }else{
    panel(c,'M-38 -4 Q6 -33 22 -84 Q53 -34 21 16Z','#e2455a',-84,100);
    detail(c,'M-6 -18 Q14 -33 20 -52','#ffb993',6)
   }
   c.restore()
  }
 }else if(id===10){
  shape(c,'M-49 0 Q0 84 49 0Z','#73ce69');
  shape(c,'M-39 0 Q0 62 39 0Z','#ff5265',null);
  detail(c,'M-26 16 Q-23 8 -16 9','#ffdad1',6);
  for(const x of [-16,0,16])dot(c,x,x?10:19,3,'#42182b')
 }else if(id===11){
  for(let j=0;j<6;j++){c.rotate(Math.PI/3);c.strokeStyle='#327198';c.lineWidth=9;c.stroke(new Path2D('M0 0 V39'));dot(c,0,37,8,'#caffff',3)}
  gem(c,0,0,23,'#fff',6)
 }else if(id===12){
  c.translate(48,-95);c.lineWidth=7;c.strokeStyle='#582034';c.stroke(new Path2D('M0 15 L-18 -50'));
  shape(c,'M-18 -38 C-102 -95 -29 -121 -18 -90 C9 -127 62 -86 -18 -38Z','#ff5682')
 }else if(id===13){
  c.translate(48,-86);dot(c,0,0,43,'#ff9429',7);dot(c,-15,-13,9,'#ffe590');
  shape(c,'M0 -34 Q-40 -32 -44 -67 Q-2 -70 0 -34Z','#79d453','#342031',5)
 }else if(id===14){
  c.rotate(-.35);dot(c,0,0,32,'#9976ff',6);c.beginPath();c.ellipse(0,0,52,11,0,0,Math.PI);c.lineWidth=9;c.strokeStyle='#ffd96a';c.stroke();gem(c,43,-29,16,'#fff8af',4)
 }else{
  for(const [i,col] of ['#421a32','#f95878','#ffd55a','#66d9b7','#6196ff'].entries()){
   c.beginPath();c.arc(0,0,52-8*i,Math.PI,2*Math.PI);c.strokeStyle=col;c.lineWidth=11;c.stroke()
  }
  for(const x of [-40,40])dot(c,x,0,17,'#fff',4)
 }
 c.restore()
}
function extraFace(c,id){
 c.save();c.translate(35,-39);
 if(id===8||id===9){
  c.translate(-35,39);c.strokeStyle='#332138';c.lineWidth=7;c.stroke(new Path2D('M-54 -85 H-20'));
  for(const x of [-94,18]){
   c.save();c.translate(x,-83);
   shape(c,'M-45 -27 Q0 -36 45 -27 L38 9 Q28 47 -20 31 Q-43 26 -45 -27Z',id===9?'#312d52':'#6be4ff55',id===9?'#180f28':'#296985',6);
   detail(c,'M-32 9 Q-24 35 17 28','#76b9ff77',6);c.strokeStyle='#ffffffad';c.stroke(new Path2D('M-30 -7 L-21 -18 M-19 -8 L-11 -18'));c.restore()
  }
 }
 if(id===10)for(const x of [-133,4]){dot(c,x,2,11,'#ff6279',3);dot(c,x-4,2,4,'#ffdfab');gem(c,x,-7,7,'#91d66f')}
 if(id===11)shape(c,'M9 -10 Q-15 18 8 18 Q27 17 9 -10Z','#72dcff','#357797',3);
 if(id===11)dot(c,6,7,4,'#f4ffff');
 if(id===12)shape(c,'M9 -15 Q-21 6 13 10 Q-22 20 -14 -5 Q-9 -17 9 -15Z','#ffdb6e','#753844',2);
 if(id===13){dot(c,-80,-17,11,'#fc7995',3);dot(c,-83,-20,3,'white')}
 if(id===14)shape(c,'M0 -16 H16 L5 -1 H13 L-9 17 L-4 3 H-12Z','#ffdf4b','#6f3927',2);
 if(id===15){for(let i=0;i<5;i++){c.rotate(2*Math.PI/5);dot(c,0,10,6,'#fff',2)}dot(c,0,0,6,'#ffbd42')}
 c.restore()
}
groups[0].push('칼단발','포니테일','양갈래','삐죽 머리','만두 머리','긴 생머리','스포츠 컷','땋은 머리');
groups[1].push('매서운 눈','멍한 눈','콩알 눈','반쯤 뜬 눈','고양이 눈','왕방울','실눈','짝눈');
groups[3].push('세일러복','야구 점퍼','멜빵 셔츠','태권도복','줄무늬 티','정장','축구 셔츠','저고리');
groups[5].push('장화','샌들','털 부츠','발레 슈즈','하이탑','롤러화','나막신','워커');
groups.push(['장갑','맨손','벙어리장갑','고양이 발','권투 장갑','줄무늬','별 장갑','털장갑','로봇 손']);
// Local shapes follow the existing head, elbow and ankle transforms.
function detail(c,path,color,width=5){
 c.save();c.lineCap='round';c.lineJoin='round';c.strokeStyle=color;c.lineWidth=width;
 c.stroke(new Path2D(path));c.restore()
}
function panel(c,path,color,y,h){
 shape(c,path,color);
 mask(c,path,()=>{
  const g=c.createLinearGradient(0,y,0,y+h);
  for(const [p,v] of [[0,'#ffe5b666'],[.28,'#fff1ce19'],[.56,'#741b480a'],[.78,'#46113842'],[1,'#260c3566']])g.addColorStop(p,v);
  shape(c,path,g,null);
  detail(c,path,'#390d3155',24);
  detail(c,path,'#310f22',8)
 })
}
// Each lock has its own sweep, reflected light and pointed shadow.
function lock(c,color,x,y,angle,w,h,bend){
 c.save();c.translate(x,y);c.rotate(angle);c.scale(w/100,h/150);
 if(bend)c.scale(-1,1);
 const path='M0 0 C-58 19 -61 120 52 150 Q20 123 28 72 Q35 18 0 0Z';
 panel(c,path,color,0,146);
 shape(c,'M-35 62 Q-28 110 43 145 Q-16 126 -35 62M15 28 Q37 59 22 109 Q11 53 15 28','#310d344f',null);
 shape(c,'M-27 55 Q-19 24 5 20 Q-8 32 -10 51 L-6 44 L-4 61 L-17 57 L-21 66Z M2 46 L13 40 L16 54 L6 57Z','#ffdfb992',null);
 detail(c,'M-22 46 L-16 39 M-6 78 Q-2 98 11 107','#fff4da88',5);
 c.restore()
}
const fringe=[
 [[-22,-300,.75,80,155,1],[-36,-304,.19,94,166,1],[-30,-310,-.19,97,156],[1,-301,-.54,87,151],[62,-282,-.32,106,189]],
 [[18,-307,-.46,119,193],[15,-307,.8,109,151,1],[21,-310,.48,123,199,1],[7,-303,.22,88,154,1]],
 [[-37,-297,.42,115,185,1],[9,-301,-.63,121,160],[-30,-308,-.39,133,181],[-32,-288,.25,84,146,1]],
 [[-98,-249,.31,85,133,1],[72,-257,-.35,87,151],[24,-282,.13,99,145],[-23,-304,.02,89,184,1]],
 [[-32,-300,.58,96,156,1],[-31,-299,.02,85,159,1],[-20,-309,-.24,99,150],[15,-303,-.59,115,167]],
 [[-32,-301,.45,111,197,1],[-18,-310,-.68,132,205],[-23,-302,-.25,111,186]],
 [[-66,-259,.36,85,122,1],[49,-249,-.52,94,130],[-17,-271,.14,81,108,1],[2,-272,-.25,69,93]],
 [[29,-300,-.34,97,178],[25,-309,.68,120,172,1],[34,-305,.32,112,192,1],[38,-299,-.1,71,133]]
];
function styleHair(c,id,back,hatId=0){
 if(id<16){
  c.save();
  if(id>=2){
   const cut=Math.floor(id/2)-1;
   c.scale([1,.96,1.06,.95,1.04,.98,1.03][cut],1);
   if(back&&id%2)c.scale(1,[.76,1.18,.85,1.31,.9,1.09,.8][cut])
  }
  // Clip the atlas sprout where a crown, ears or antenna replaces it.
  if(!back&&[1,2,5,7,8,9,12,13,14,15].includes(hatId)){
   const crown=id%2?-286:-322;
   c.beginPath();c.moveTo(-300,crown+80);
   c.quadraticCurveTo(0,crown-80,300,crown+80);
   c.lineTo(300,260);c.lineTo(-300,260);c.closePath();c.clip()
  }
  dyed(c,id,k=>hair(c,k,back));
  if(id>=2&&back){
   const tone=dyes[(id>>1)-1][id%2];
   if(id===2||id===6||id===10)for(const side of [-1,1]){
    c.save();c.scale(side,1);
    lock(c,tone,151,-164,id===6 ? .24:-.11,86,id===2?136:id===6?188:157,id===10);
    c.restore()
   }
   if(id===5||id===9||id===13){
    lock(c,tone,173,-177,-.18,122,262,true);
    lock(c,tone,174,-139,.16,95,260)
   }
  }
  c.restore();return
 }
 const n=id-16,b=['#484063','#a74b37','#d96c91','#efa13b','#573956','#465fac','#395364','#a75432'][n];
 if(back){
  const end=n===0?15:n===5?178:-48;
  if(n===0||n===5)panel(c,'M-158 -210 Q0 -405 156 -215 L174 '+end+' Q0 '+(end+22)+' -166 '+end+'Z',b,-275,255);
  else shape(c,'M-139 -86 Q-145 -243 0 -245 Q148 -254 149 -78 Q53 -12 -139 -86Z',b);
  if(n===1){lock(c,b,155,-328,-.18,146,293);lock(c,b,180,-319,.08,124,236)}
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(144,-217);
   if(n===2){panel(c,'M-13 45 C139 -98 122 116 89 239 L65 202 L38 246 Q49 144 -13 45Z',b,-20,265);lock(c,b,60,8,.06,105,227);dot(c,23,35,21,'#ffc857',6)}
   if(n===4){dot(c,0,-52,72,b,8);dot(c,0,-58,52,'#a26180',5);lock(c,b,-21,-112,-.38,111,109);lock(c,b,16,-100,.18,79,85,1)}
   if(n===7){detail(c,"M12 125 Q18 223 12 298",b,38);for(let j=0;j<6;j++){lock(c,b,14+(j%2?9:-9),107+j*35,j%2 ? .25:-.25,91,80,j%2===1)}gem(c,18,329,26,'#ffcb40')}
   c.restore()
  }
  return
 }
 const top=n===3?'M-151 -80 L-214 -180 L-166 -152 L-203 -263 L-122 -218 L-140 -322 L-50 -264 L-17 -357 L23 -278 L95 -338 L77 -265 L185 -300 L145 -213 L210 -223 L151 -84':
 n===6?'M-146 -77 L-158 -181 L-101 -256 L-75 -240 L-29 -276 L0 -251 Q162 -264 144 -80':
 'M-149 -68 Q-202 -174 -137 -251 Q-82 -328 22 -304 Q192 -310 166 -130 L141 -79';
 const path=top+['L106 -9 L76 -11 L73 -143 H46 L37 -163 L30 -143 H-119 L-126 -19 L-159 -18Z','L93 -95 L73 -189 Q37 -153 -54 -143 L-24 -182 Q-76 -140 -132 -132Z','L81 -90 L58 -158 Q-5 -136 -32 -215 Q-74 -144 -133 -143Z','L94 -97 L68 -173 L36 -135 L5 -191 L-38 -121 L-60 -172 L-98 -132 L-107 -180 L-144 -132Z','L78 -84 L71 -155 L-8 -151 L-23 -183 L-26 -148 L-122 -148Z','L99 50 L73 -18 L69 -132 Q-4 -156 -27 -224 Q-56 -159 -114 -132 L-133 41 L-165 64Z','L105 -93 L76 -167 L28 -184 L-84 -173 L-115 -146Z','L95 -98 L60 -181 Q-26 -125 -106 -138 L-48 -173 L-137 -146Z'][n];
 panel(c,path,b,-315,225);
 if(n!==3)mask(c,path,()=>{
  detail(c,'M-92 -250 Q-64 -268 -20 -272 M20 -272 L38 -269','#ffedc250',10);
  detail(c,'M67 -270 Q125 -253 138 -207 M-139 -195 Q-133 -214 -119 -229','#260f374d',8)
 });
 if(n===0||n===5){
  const length=n===5?357:278;
  detail(c,'M-79 -272 Q-128 -244 -134 -169 M66 -281 Q129 -258 135 -208','#fff1da63',9);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape(c,'M98 -258 Q187 -223 153 -81 L167 '+(length-270)+' Q122 '+(length-252)+' 105 '+(length-285)+' Q133 -141 98 -258Z',b);
   detail(c,'M124 -202 Q153 -158 137 -79 L140 '+(length-286),'#ffe2e755',9);
   c.restore()
  }
 }
 if(n===6)detail(c,'M89 -211 Q112 -183 115 -148 M-129 -186 L-127 -164','#fff3e447',10);
 if(n===3)mask(c,path,()=>{
  shape(c,'M-200 -258 L-123 -187 L-139 -319 L-66 -207 L-16 -353 L8 -214 L92 -330 L60 -202 L181 -296 L117 -179 L208 -218 L123 -96 L-118 -91Z','#b0343155',null)
 });
 if(![0,3,5,6].includes(n)){
  lock(c,b,69,-281,.04,107,196);
  lock(c,b,-100,-252,.06,76,145,true)
 }
 for(const args of fringe[n])lock(c,b,...args);
}
function gaze(c,n,wink){
 for(const side of [-1,1]){
  c.save();c.translate(side<0?-93:13,-82);c.scale(side*(side<0 ? .78 : 1),1);
  c.strokeStyle='#34172d';c.lineWidth=7;c.lineCap='round';
  const line=s=>c.stroke(new Path2D(s));
  if(!wink&&[0,1,3,4,5].includes(n))shape(c,'M-30 -10 Q0 -32 34 -17 Q7 -9 -30 6','#8d304131',null);
  if(wink&&side===1)line('M-18 5 Q0 -14 20 5');
  else if(n===0||n===4){
   shape(c,'M-33 -1 L33 -23 Q30 32 -13 21Z','#fff9ed','#31132b',5);
   dot(c,1,4,15,n?'#e2ad30':'#5471ae');dot(c,1,4,9,'#2d1429');dot(c,6,-1,5,'white');dot(c,-5,12,3,'#ffedb9');
   line('M-32 -1 L37 -24 L43 -32');line('M-22 -20 L28 -41');
   if(n===4){line('M-22 29 L6 36');line('M-21 42 L0 46')}
  }else if(n===1||n===5){
   dot(c,0,0,n===1?23:34,'#fffcf4',5);dot(c,0,3,n===1?5:24,'#3d2234');
   if(n===5){detail(c,'M-15 11 Q0 28 16 10','#bc6062',7);dot(c,7,-6,9,'#fff');dot(c,-11,13,4,'#fff')}
  }else if(n===2){dot(c,0,3,9,'#37172d');dot(c,3,0,3,'#fff')}
  else if(n===3){shape(c,'M-27 -2 H27 Q23 26 0 25 Q-23 25 -27 -2Z','#fff','#351329',5);dot(c,0,9,11,'#422438');dot(c,4,6,4,'white');line('M-31 -2 H32');line('M-23 -18 H17')}
  else if(n===6||side<0)line('M-25 5 Q0 -3 28 3');
  else{dot(c,0,0,21,'#311427');dot(c,8,-7,7,'white');line('M-22 -29 L18 -40')}
  c.restore()
 }
}
function glove(c,id){
 c.save();c.scale(1.18,1.16);
 if(id===1||id===6)dot(c,-33,22,18,id===1?'#ee4961':'#92c7f5',6);
 const color=['','#ee4961','#fff1dc','#ce2740','#49bfb5','#7156bf','#92c7f5','#7589a4'][id];
 panel(c,id===7?'M-33 -4 H33 V40 L21 52 H-23 L-33 42Z':id===3?'M-36 -4 Q-65 49 -10 60 Q53 69 47 17 Q47 -8 30 -13Z':'M-29 -5 Q-50 9 -37 34 Q-22 62 21 47 Q51 34 33 -5Z',color,-6,61);
 shape(c,'M-35 -9 H34 V7 H-35Z',id===6?'white':color,'#35152e',5);
 detail(c,'M-26 -4 H19 M-28 17 L-30 27','#fff5d893',6);
 shape(c,'M-17 42 Q9 49 31 22 Q31 49 -17 42','#33103975',null);
 if(id===1)detail(c,'M-26 24 L-14 15 L0 26 L13 15 L26 24','#fff3cb',6);
 if(id===2){
  shape(c,'M-16 34 Q0 9 16 34 Q19 46 0 42 Q-19 46 -16 34Z','#ff8c9c','#9b415e',3);
  for(let x=-19;x<=19;x+=19)dot(c,x,x?19:14,7,'#ff98aa',2)
 }
 if(id===6){
  for(let j=0;j<3;j++){c.save();c.translate(0,27);c.rotate(j*Math.PI/3);detail(c,'M-17 0 H17','#fff',5);c.restore()}
 }
 if(id===4){
  detail(c,'M-32 14 Q0 22 30 12 M-29 28 Q0 36 29 26','#fff4d7',6)
 }
 if(id===7){
  for(let j=-1;j<=1;j++){
   c.save();c.translate(j*19,0);
   shape(c,'M-8 11 L7 10 L8 38 L-7 39Z','#4f637e','#2e203a',3);
   detail(c,'M-5 15 H4','#c9ebff',3);c.restore()
  }
  detail(c,'M-18 45 H16','#adc6db',3)
 }
 if(id===3){
  detail(c,'M-29 15 Q-22 0 10 4 M21 6 L27 9','#ffaaa3',6);
  shape(c,'M-28 25 Q-12 6 1 26 Q-4 51 -31 41Z','#a41c37','#44122a',4)
 }
 if(id===5)gem(c,0,26,19,'#ffd54e');
 if(id===6)for(const x of [-25,-8,9,26])dot(c,x,-2,10,'white',2);
 if(id===7){dot(c,0,26,11,'#166d90',4);dot(c,-1,24,6,'#83fffb')}
 c.restore()
}
// Gait drives both sleeve types. Positive reach brings a wrist toward the chest.
function armSwing(p,side){
 const amount=(p.stride||0)*side;
 return {shoulder:amount*.67-(p.jumpArms||0),elbow:amount*.47+(p.gaitBend||0),wrist:-amount*.21}
}
function blossom(c,x,y){
 for(const [dx,dy] of [[0,-9],[9,-3],[6,7],[-6,7],[-9,-3]])dot(c,x+dx,y+dy,6,'#fff3cd');
 dot(c,x,y,6,'#ce4263')
}
function shirt(c,id,p={},front=false){
 if(id<16)return dyed(c,id,k=>upperGarment(c,k,p,front,id));
 const n=id-16,color=['#fff6df','#a83443','#fef5c6','#fffbf4','#65caba','#263961','#158865','#ff98a2'][n];
 const trim=['#20355a','#fff4da','#376599','#24182c','#fff8dd','#ecbe60','#ffefb2','#802552'][n];
 const short=[0,2,4,6].includes(n),raise=p.raise||0;
 if(!front){
  shape(c,'M-30 -12 H32 V73 H-30Z','#ffd4bc');
  const cut=n===1?'L-89 153 Q-125 197 -91 218 L-86 244 Q0 258 86 244 L91 218 Q125 197 89 153':
   n===5?'L-82 161 L-103 244 Q-39 262 0 234 Q39 262 103 244 L82 161':
   n===3||n===7?'L-81 177 L-108 244 Q-19 269 108 244 L81 177':
   'L-83 173 Q-114 211 -96 221 L-99 239 Q-3 264 99 239 L96 221 Q114 211 83 173';
  panel(c,'M-31 48 Q-103 55 -103 108 '+cut+' L103 108 Q103 55 32 48Z',color,45,208);
  if(n===1){
   panel(c,'M-92 215 Q0 234 92 215 L87 244 Q0 262 -87 244Z','#972338',215,39);
   for(let x=-77;x<=77;x+=14){
    const y=231-x*x*.001;
    detail(c,'M'+x+' '+y+' v13','#5e14276b',5)
   }
  }
  if(n===5){
   shape(c,'M-69 75 L-81 111 L-57 116 L-69 131 L0 178Z','#45577c','#261a36',5);
   detail(c,'M-60 131 L-12 165','#8da4bc',4)
  }
  if(n===3||n===7){
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    shape(c,'M33 197 L75 239 L45 226 L29 244Z','#52205142',null);
    detail(c,'M33 217 L40 233','#fff6dc92',5);c.restore()
   }
  }
  // Collar shadow and side folds sit under the fasteners and lapels.
  shape(c,'M-38 53 Q0 68 39 53 Q4 106 -38 53Z','#7c304050',null);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape(c,'M82 106 Q65 153 34 164 L71 156 L48 178 L87 161 L78 135Z','#47113238',null);
   detail(c,'M29 202 Q47 214 70 212','#fffad747',6);
   c.restore()
  }
  if(n===4){
   for(let y=96;y<229;y+=38){
    detail(c,'M-81 '+y+' q81 17 162 0',trim,14);
    detail(c,'M-78 '+(y+10)+' q78 16 156 0','#27556488',4)
   }
   panel(c,'M-67 120 L-12 126 V168 L-40 181 L-67 163Z','#42acaa',120,62);
   detail(c,'M-61 133 L-19 138',trim,6);
   gem(c,-40,155,11,'#ffcf64')
  }
  if(n===1||n===5){
   detail(c,'M20 113 V236','#200c2e88',9);
   detail(c,'M24 113 V230','#ffdb9944',5);
   for(const x of [-1,1]){
    c.save();c.scale(x,1);detail(c,'M51 213 L78 189','#36122c',14);
    detail(c,'M51 210 L76 187',trim,6);c.restore()
   }
  }
  if(n===4||n===6){
   detail(c,'M-40 57 Q0 109 40 57','#35152e',23);
   detail(c,'M-40 57 Q0 109 40 57',trim,11);
   if(n===6){
    shape(c,'M-77 90 L-39 101 L-68 126 L-44 126 L-74 199Z','#045849',null);
    shape(c,'M40 94 H75 V121 L57 134 L40 121Z','#183e56',trim,4);
    gem(c,57,111,12,'#ffde72')
   }
  }
  if(n===0||n===5||n===1){
   shape(c,'M-68 74 L0 164 L68 74Z','#39152d60',null);
   shape(c,'M-23 52 H23 L0 103Z','#fffdf4',null);
   panel(c,'M-76 63 L-28 40 L0 101 L28 40 L76 63 L0 143Z',trim,40,103);
   detail(c,'M-61 64 L0 129 L61 64',n===0?'#fef3dc':color,6);
   if(n!==1)panel(c,'M-16 110 H16 L23 170 L0 191 L-23 170Z','#e03756',110,81);
   if(n===0){
    detail(c,'M-76 213 Q0 231 76 213',trim,8);
    detail(c,'M-70 201 Q0 219 70 201','#4d6285',4)
   }
   if(n===1){
    detail(c,'M-72 214 Q0 227 72 214',trim,7);
    detail(c,'M-45 131 L-58 162 M-44 131 L-32 162 M-54 152 H-37',trim,8)
   }
   if(n===5)detail(c,'M-70 138 L-35 145 M-65 131 L-49 123 L-41 135','#fff6cc',6);
   if(n!==1){
    panel(c,'M-20 110 Q0 104 20 110 L13 133 H-13Z','#da3954',105,30);
    detail(c,'M-6 141 L-10 161','#ffa49c',5)
   }
   if(n===1||n===5)for(const y of [135,172,210]){dot(c,48,y,9,'#c97935',4);dot(c,46,y-2,6,'#ffe48b');dot(c,44,y-4,2,'#fffce3')}
  }
  if(n===2){
   panel(c,'M-90 233 V133 H-68 V54 H-40 V133 H40 V54 H68 V133 H90 V233 Q0 253 -90 233Z',trim,56,185);
   detail(c,'M-35 59 Q0 105 35 59','#d29951',9);
   detail(c,'M-74 152 H74 M-75 218 L-52 202 M75 218 L52 202','#86bcdd',5);
   for(const x of [-54,54])dot(c,x,141,9,'#ffd860',4);
   panel(c,'M-39 168 H39 V204 L0 222 L-39 204Z','#628fc3',168,54);detail(c,'M-28 190 V199 L0 211 L28 199 V190','#f4cf88',4)
  }
  if(n===2)detail(c,'M-30 181 H28 M-53 73 V111 M53 73 V111','#aaccf9',5);
  if(n===3||n===7){
   shape(c,'M-45 50 L-18 37 L39 133 L22 158Z',trim);
   shape(c,'M46 43 L69 61 L-42 194 L-65 179Z',n===7?'#fff0d4':trim);
   if(n===3)shape(c,'M-97 185 H97 V217 H-97Z',trim);
   else shape(c,'M-15 121 L45 101 L50 142 L23 132 L67 205 L34 218 L0 143 L-22 212 L-49 191Z',trim)
  }
  if(n===3){
   detail(c,'M-28 59 L8 119 M52 66 L-38 180 M-80 195 H80','#70526c',6);
   detail(c,'M-60 201 H-35','#eeba58',7)
  }
  if(n===7){
   detail(c,'M-78 219 Q0 236 78 219','#fff2bc',10);
   detail(c,'M-30 58 L7 118','#fff1cf',7);
   blossom(c,-62,156)
  }
  if(n===3)panel(c,'M-16 186 L17 186 L31 238 L10 232 L0 207 L-19 239 L-35 229Z','#443146',180,59);
  if(n===7){detail(c,'M-37 188 L-15 145 M18 145 L46 195','#ea7697',6);gem(c,0,126,14,'#ffcf68')}
  if(n===6)shape(c,'M-32 108 H36 V130 L-4 211 H-31 L10 132 H-32Z',trim,'#12534a',4);
  for(const side of [-1,1]){
   c.save();c.scale(side,1);
   shape(c,'M91 99 L80 163 L46 143 L76 180 L61 177 L87 209 L50 201 L84 222 L96 217 L82 174Z','#37153950',null);
   detail(c,'M48 81 Q68 90 68 118 M45 190 L64 199','#fff0cb61',7);
   c.restore()
  }
  if(n!==5){
   detail(c,'M-91 225 Q0 247 91 225','#31133177',7);
   detail(c,'M-79 234 Q0 251 79 234','#ffeabf66',4)
  }
 }
 for(const side of [-1,1]){
  if(front!==(side===1&&!!(raise||p.reach)))continue;
  c.save();c.scale(side,1);c.translate(85,91);
  const gait=armSwing(p,side);
  c.rotate(gait.shoulder+(side===1?-1.57*raise-.2*(p.lift||0)/110+.78*(p.reach||0):0));
  const sleeve=n===1?'#fff3d8':color;
  const puff=n===1||n===7||n===0;
  panel(c,puff?'M-12 -22 Q34 -43 50 9 Q92 44 62 68 L1 85 Q-29 50 -12 -22Z':'M-12 -20 Q27 -36 46 11 L69 59 Q46 79 0 78 Q-22 35 -12 -20Z',sleeve,-18,106);
  detail(c,'M2 -9 Q25 -16 34 10 M35 18 L41 27','#fff4dc88',8);
  shape(c,'M-7 22 Q-2 50 35 39 L11 50 L47 48 L2 66Z','#37133855',null);
  if(n===6||n===1)detail(c,'M20 -13 Q40 0 50 35',n===6?trim:color,7);
  if(n===0||n===4||n===6)detail(c,'M-1 47 Q23 49 52 31',trim,8);
  if(n===7||((n===1||n===3)&&side===1)){
   dot(c,18,18,17,n===3?'#cd3f44':color,4);
   if(n===3)shape(c,'M3 18 Q11 3 18 18 T33 18 A15 15 0 0 1 3 18','#345d97',null);
   else if(n===7)blossom(c,18,18);
   else gem(c,18,18,12,'#fff5d9')
  }
  c.translate(35,63);c.rotate(gait.elbow+(side===1?-.57*raise+.2*(p.swing||0):0));
  panel(c,short?'M-31 -5 L30 -12 Q48 49 40 74 L-22 88 Q-34 51 -31 -5Z':'M-34 -9 Q2 -24 33 -22 Q66 45 39 72 L-23 86 Q-50 68 -34 -9Z',short?'#ffd3b8':sleeve,-10,97);
  if(!short){
   detail(c,'M-29 -7 Q0 -18 29 -20',sleeve,11);
   detail(c,'M-18 -4 Q-4 -10 11 -10','#fff2da61',5);
   shape(c,'M-32 2 Q-9 18 26 -3 L-7 22 L22 27 L-18 30 L-29 52Z','#40143852',null);
   detail(c,'M28 6 Q39 25 35 37 M-19 44 L-8 41','#fff5d684',8)
  }
  shape(c,short?'M-40 -13 L35 -25 L40 -2 L-36 12Z':'M-29 64 L40 52 L45 75 L-23 87Z',trim,'#381930',5);
  detail(c,short?'M-30 -6 L28 -15':'M-19 70 L33 60','#ffffff80',5);
  c.scale(side,1);hand(c,[side*10,79,-side*.16],side,side*gait.wrist+(side===1?(p.swing||0)-.55*raise:0),p.glove,p.props);
  c.restore()
 }
}
function boot(c,n){
 const paint=['#ffca32','#ad674b','#985447','#ff9dc4','#c7424c','#6b65d9','#905136','#443858'][n];
 const sole=n===5?67:88;
 c.save();c.scale(.92,1);
 if(n===5)for(const x of [-29,23]){dot(c,x,81,14,'#ed7294',5);dot(c,x,81,5,'#fff')}
 if(n===6)for(const x of [-29,21]){c.fillStyle='#442032';c.fillRect(x,66,25,25)}
 shape(c,'M-51 '+(sole-16)+' h94 v13 q-38 10 -93 2Z',n===6?'#ca8555':'#fff4df','#28172a',6);
 const high=[0,2,4,7].includes(n),y=high?-14:n===5?12:29;
 c.translate(0,sole-88);
 if(n===1||n===6){
  shape(c,'M-49 70 Q-44 33 -19 28 L28 27 L42 70Z','#ffe0be','#37172b',5);
  shape(c,n===1?'M-40 48 L28 23 L36 39 L-31 64Z':'M-43 45 L-9 26 L27 44 L21 54 L-9 39 L-37 57Z',paint,'#37172b',5);
  if(n===1){
   detail(c,'M-37 35 L21 57',paint,11);dot(c,12,38,8,'#ffda69',3)
  }else detail(c,'M-44 75 H35','#ffcf83',5)
 }else{
  panel(c,'M-51 71 Q-59 43 -29 37 L-35 '+y+' Q0 '+(y+9)+' 36 '+y+' L39 46 Q50 54 43 71 Q-5 80 -51 71Z',paint,y,85);
  shape(c,'M-30 39 Q7 51 15 29 L32 22 L36 63 Q2 75 -27 67 Q10 59 -30 39','#3e112f66',null);
  detail(c,'M-43 56 Q-34 41 -15 51 M-8 55 L-5 58','#fff5dfac',7);
  detail(c,'M-45 66 Q0 73 38 64','#34132f88',5);
  if(high)shape(c,'M-40 -17 H40 V1 H-40Z',n===2?'#fff0d2':paint,'#32182c',5);
  if(n===2)for(const x of [-30,-10,10,30])dot(c,x,-8,12,'#fff6df',2);
  if(n===3)shape(c,'M-21 30 L-43 20 V44 L-20 35 L0 44 V18Z','#ff5279','#6c203a',4);
  if(n===4||n===7||n===5)for(let k=0;k<(high?3:2);k++)detail(c,'M-23 '+((high?11:24)+k*11)+' l30 -3','#fff8db',5)
  if(n===0){
   detail(c,'M-30 7 Q0 12 32 7','#fff0a1',6);
   detail(c,'M-21 14 V32','#fff5bf',7);
   gem(c,13,30,14,'#fff6a0')
  }
  if(n===7){
   detail(c,'M-44 79 H37','#32203c',11);
   for(const x of [-33,-14,5,24])detail(c,'M'+x+' 78 v9','#6d5973',6)
  }
  if(n===4){shape(c,'M-48 63 Q-42 40 -19 50 L-9 68Z','#fff0da','#532037',4);gem(c,23,26,11,'#fff9cc')}
  if(n===5){
   detail(c,'M-26 57 Q4 66 31 45','#ffe0ab',6);
   detail(c,'M-19 48 L-6 50','#fc8dac',5)
  }
 }
 c.restore()
}
const blank=()=>groups.map(()=>0);
// One shared sheet per palette pair. Keep alpha, ink, skin and the sprout intact.
const sheets=[],baseSheet=atlas;
const dyes=[
 ['#324578','#ea7896','#299965','#9b65cf','#416aad','#925fc7','#e44355','#36394f'],
 ['#e79735','#278bbb','#ec8127','#28ada0','#528753','#397bc3','#1caca4','#965bba'],
 ['#abb6cc','#9664b9','#cb3554','#669add','#514259','#e05376','#e99a21','#327bb1']
,
 ['#df5e51','#37496e','#7642aa','#dfab21','#8e426e','#e8a834','#914ae6','#eab229'],
 ['#329a83','#cd8635','#2589bd','#f06562','#18849d','#ea8258','#309ee6','#e67c55'],
 ['#902766','#aba6be','#383546','#317859','#2e2f45','#20654f','#343446','#23745b'],
 ['#693c2c','#a477d1','#df477d','#c5bfc0','#a73245','#9097ad','#ee6399','#8f95a9']
];
function dyed(c,id,draw){
 const original=atlas;
 if(id>=2){
  const n=(id>>1)-1;
  if(!sheets[n]){
   const copy=document.createElement('canvas');copy.width=1024;copy.height=1536;
   const g=copy.getContext('2d'),pixels=original.getContext('2d').getImageData(0,0,1024,1536),d=pixels.data;
   const palette=dyes[n].map(hex=>hex.slice(1).match(/../g).map(v=>parseInt(v,16)));
   for(let k=0;k<d.length;k+=4){
    if(!d[k+3])continue;
    const x=(k>>2)%1024,y=k>>12,r=d[k],v=d[k+1],b=d[k+2];
    const zone=y<700?0:y<970?2:y<1060?4:6;
    if((x>833&&x<869&&y>395&&y<452&&r>155&&r>v*1.1)||y<202||y>=1060&&y<1254||zone===0&&(v>r||r>210&&v>140&&b>120&&y>350&&y<490)
      ||zone===2&&(v>r&&v>b||r>220&&v>155&&v>b)||zone===4&&y>1045&&r>210&&v>155&&v>b)continue;
    const lum=(r*3+v*5+b*2)/10;
    if(lum<28||lum>245)continue;
    const color=palette[zone+(x>=512?1:0)],t=Math.max(0,(lum-132)/123);
    for(let j=0;j<3;j++)d[k+j]=Math.min(1,lum/132)*color[j]*(1-t)+255*t
   }
   g.putImageData(pixels,0,0);sheets[n]=copy
  }
  atlas=sheets[n]
 }
 try{draw(id&1)}finally{atlas=original}
}
function gem(c,x,y,r,color,points=5){
 c.save();c.translate(x,y);c.beginPath();
 for(let j=0;j<points*2;j++){
  const a=j*Math.PI/points,d=j%2?r*.52:r;
  c.lineTo(Math.sin(a)*d,-Math.cos(a)*d)
 }
 c.closePath();c.fillStyle=color;c.fill();c.lineJoin='round';c.lineWidth=Math.max(2,r*.13);c.strokeStyle='#50243b';c.stroke();c.restore()
}
function dot(c,x,y,r,color,edge=0){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
 if(edge){c.strokeStyle='#39172d';c.lineWidth=edge;c.stroke()}
}
function fittedHat(c,id,h){
 c.save();
 if(h>=16){
  const drop=[19,14,20,0,16,19,52,20][h-16];
  c.translate(0,drop);
  if(h===19&&[1,2,5,8,9,12,13].includes(id))c.translate(0,-26);
  if(h===20&&(id===2||id===5))c.translate(0,-41);
  if(id===2||id===5||id===8||id===9){
   if(h===20){c.translate(0,5);c.scale(1.09,1)}
   else{c.translate(0,22);c.scale(.84,1)}
  }
 }
 if(h<16&&h%2&&[1,2,5,8,9,12,13,14,15].includes(id))c.translate(0,id===2?42:24);
 hat(c,id);c.restore()
}
function hat(c,id){
 if(id>=8)return extraHat(c,id);
 if(!id)return;
 c.save();
 if(id===1){
  c.translate(-65,-280);c.rotate(-.22);
  panel(c,'M-65 -64 L-26 -31 L0 -80 L27 -32 L65 -64 L50 0 Q0 12 -50 0Z','#ffca36',-80,86);
  detail(c,'M-48 -39 L-39 -23 M-11 -42 L-3 -60','#fffaaf',6);
  shape(c,'M-52 -15 H52 L49 0 Q0 10 -49 0Z','#ff963b','#713345',4);
  for(const x of [-65,0,65])dot(c,x,x?-64:-80,9,'#ffef81',5);
  dot(c,0,-28,12,'#ff5971',5);dot(c,-3,-32,4,'white')
 }else if(id===2||id===5){
  for(const side of [-1,1]){
   c.save();c.scale(side,1);c.translate(131,-295);
   if(id===2){
    shape(c,'M-61 -23 Q12 -102 37 -86 Q56 -44 44 29 Q-4 -12 -61 -23Z','#473452');
    shape(c,'M-27 -29 L26 -69 L30 3Z','#ffa0ac','#24152d',5)
   }else{dot(c,0,0,46,'#995139',8);dot(c,0,0,28,'#ffc995',5);dot(c,-13,-29,6,'#ffe1b9')}
   c.restore()
  }
 }else if(id===7){
  c.beginPath();c.ellipse(0,-397,112,23,-.09,0,7);
  for(const [w,color] of [[18,'#9d582f'],[12,'#ffdc4e'],[4,'#fffbc9']]){c.lineWidth=w;c.strokeStyle=color;c.stroke()}
  gem(c,100,-424,20,'#fff388',4)
 }else{
  c.translate(-143,-202);c.rotate(-.26);
  if(id===3){gem(c,0,0,43,'#ffe653');gem(c,46,-31,22,'#85f4fc',4)}
  if(id===4){for(let j=0;j<6;j++){c.rotate(Math.PI/3);dot(c,0,26,17,'#fffbed',5)}dot(c,0,0,18,'#ffae26',5)}
  if(id===6){
   shape(c,'M-33 -10 Q-25 -37 0 -25 Q42 -36 32 2 Q11 55 -10 32 Q-35 15 -33 -10Z','#f44662');
   gem(c,0,-25,24,'#8adb58');for(const x of [-14,10])dot(c,x,1,4,'#ffeca2');dot(c,0,18,4,'#ffeca2')
  }
 }
 c.restore()
}
function facewear(c,id){
 if(id>=8)return extraFace(c,id);
 c.save();c.lineCap='round';c.strokeStyle='#361b35';c.lineWidth=6;
 if(id===1||id===7){
  c.stroke(new Path2D('M-54 -83 Q-40 -93 -26 -83 M65 -85 L90 -98'));
  for(const x of [-94,18]){
   c.beginPath();
   if(id===1)c.arc(x,-82,42,0,7);else c.roundRect(x-45,-116,90,68,14);
   c.fillStyle='#8bd9ff22';c.fill();c.stroke();
   c.fillStyle='#ffffffbd';c.fillRect(x-25,-109,13,4);dot(c,x+30,-98,3,'#fff9e5')
  }
 }
 if(id===2){c.translate(41,-36);c.rotate(-.36);shape(c,'M-24 -9 H24 V9 H-24Z','#ffd089','#8b473d',3);c.fillStyle='#fff4c8';c.fillRect(-8,-8,16,16);for(const x of [-16,16])dot(c,x,0,2,'#ad674b')}
 if(id===3){gem(c,45,-38,19,'#ffdf4d');dot(c,42,-41,3,'#fffde2')}
 for(const x of [-96,36]){
  c.save();c.translate(x,-39);
  if(id===4){shape(c,'M0 12 Q-23 -3 -11 -11 Q-5 -15 0 -7 Q7 -16 13 -9 Q20 -1 0 12Z','#f05a79',null);dot(c,-7,-6,3,'#ffded8')}
  if(id===5)for(const [u,v] of [[-11,0],[0,-5],[10,3],[-3,7]])dot(c,u,v,v===7?2:3.5,'#a45236');
  if(id===6){c.scale(x<0?-1:1,1);c.lineWidth=4;c.stroke(new Path2D('M0 -3 L37 -9 M0 5 L34 13'))}
  c.restore()
 }
 c.restore()
}
function wings(c,id,p={}){
 if(!id)return;
 if(id===15){
  c.save();c.translate(0,94);c.rotate(-.23);c.beginPath();c.ellipse(0,0,262,113,0,Math.PI,2*Math.PI);c.strokeStyle='#ffbd56';c.lineWidth=8;c.stroke();
  for(const x of [-252,252])gem(c,x,0,40,'#ffed75');c.restore();return
 }
 const variant=id>=8;
 if(variant)id-=7;
 const colors=variant?['','#ff9caa','#83dafa','#27997c','#b68aff','#ab2045','#b9e654','#403977']:['','#fffdf0','#ea91e8','#7e588e','#6fe0c8','#3d61bc','#faefb5','#98b7ff'];
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  // Keep the cape at the collar. Lift the wing tips on takeoff.
  const lift=(p.lift||0)/110;
  if(id===5){
   c.scale(1,1-.15*((p.drop||0)/100));
   c.translate(95,74);
   c.transform(1,0,.06*lift+side*(p.capeDrift||0),1-(p.flare||0),0,0)
  }else{
   c.translate(98,63);
   c.rotate((variant?-.1:0)-.1*lift);
   c.scale(.96,1)
  }
  const fill=colors[id];
  if(id===2||id===4||id===6){
   shape(c,'M0 78 C35 -80 228 -146 186 -5 Q171 54 109 71 C234 108 118 230 0 78Z',fill);
   shape(c,'M54 59 Q98 -23 162 -41 Q150 20 54 59Z','#fff8df',null);
   dot(c,120,115,16,'#fff8df',4);
   detail(c,'M35 75 Q96 47 166 19 M46 80 L91 106','#58275188',6);
   if(id===4)gem(c,150,-18,21,'#fffcbd',4);
   if(id===6&&!variant)detail(c,'M84 5 L106 37 M116 -16 L133 12','#57354c',11);
   if(variant&&id===2){
    detail(c,'M122 41 L162 -12 M128 10 L141 17 L159 23 M157 -26 V9','#e3ffff',7);
    gem(c,169,-48,17,'#fff',4)
   }
   if(variant&&id===4){
    detail(c,'M59 99 Q157 138 166 84','#a6ffea',9);
    detail(c,'M85 13 Q133 -48 172 -48','#ffcdfb',9)
   }
   if(variant&&id===6)for(const x of [97,130,159])dot(c,x,73-x*.6,9,'#458c65',3)
  }else if(id===3){
   shape(c,'M5 55 Q88 -75 205 -53 Q148 11 199 98 Q123 74 95 147 Q58 103 0 125Z',fill);
   shape(c,'M3 75 Q92 -35 165 -31 L93 108Z',variant?'#95db8d':'#c972ac','#49234e',6);
   detail(c,'M165 -31 Q134 8 156 85 M165 -31 L95 124','#461f40',9)
  }else if(id===5){
   shape(c,'M-93 -37 L8 -57 Q120 96 145 264 Q62 217 -94 297Z',fill);
   detail(c,'M30 17 Q95 143 119 237 L22 230','#ffe595',9);
   detail(c,'M16 68 L55 207','#36123966',16);
   shape(c,'M24 36 Q104 171 92 218 L64 210Z','#330f384a',null);
   detail(c,'M54 201 L72 128 L77 197','#fffcda42',6);
   if(variant){
    detail(c,'M68 190 Q87 169 83 152 L101 182','#b2df71',7);
    for(const x of [69,99]){
     dot(c,x,191,16,'#fb3c61',5);dot(c,x-4,186,5,'#fff2b5')
    }
   }else gem(c,91,194,27,'#ffda54')
  }else{
   shape(c,'M0 43 Q138 30 205 -63 Q225 5 165 43 Q185 80 127 94 Q128 141 45 145Z',fill);
   c.strokeStyle=id===1?'#d3b9cf':'#6073b3';c.lineWidth=6;c.stroke(new Path2D('M80 82 Q155 57 181 17 M72 110 L113 94'));
   shape(c,'M95 66 Q151 36 193 -28 Q179 33 95 66Z','#fffae080',null);
   if(id===7){
    if(variant){
     gem(c,156,23,19,'#fff494',4);gem(c,123,67,11,'#fffacd',4);
     dot(c,183,2,5,'#fff')
    }else shape(c,'M160 4 A28 28 0 1 0 175 43 Q140 47 160 4Z','#fff5a9','#604467',4)
   }
  }
  c.restore()
 }
}
const boxes={hair:[[20,103,490,410],[496,94,516,562]],body:[[80,720,376,430],[551,720,382,434]],shoes:[[104,1254,326,146],[573,1255,322,144]]};
function piece(c,box,x,y,w,h){
 if(box===boxes.hair[0]||box===boxes.hair[1]){
  c.save();c.translate(x,y);c.scale(w/box[2],h/box[3]);c.translate(-box[0],-box[1]);
  c.beginPath();
  if(box===boxes.hair[0]){c.rect(20,103,490,307);c.rect(20,410,475,103)}
  else{c.rect(516,94,496,316);c.rect(496,410,516,246)}
  c.clip();c.drawImage(atlas,...box,...box);c.restore();return
 }
 c.drawImage(atlas,...box,x,y,w,h)
}
// All face layers share the same local neck origin. Only the hair uses style offsets.
function mask(c,path,draw){
 c.save();c.clip(new Path2D(path));draw();c.restore()
}
function hair(c,h,back){
 if(back&&!h){
  shape(c,'M-165 -160 H145 L155 -92 L126 -48 L72 -94 H-96 L-124 -64 L-151 -92Z','#431b28',null);
  return
 }
 c.save();c.translate(h?-738:-270,h?-480:-518);
 const box=boxes.hair[h],draw=()=>piece(c,box,...box);
 if(back)mask(c,'M496 410 H1012 V656 H496Z M621 410 L620 451 Q700 507 807 451 L807 410Z',draw);
 else if(h)mask(c,'M496 94 H1012 V415 L866 439 L837 446 L831 487 Q807 518 772 501 L804 474 L806 390 Q751 377 717 309 Q706 335 714 377 Q677 370 655 314 L657 339 L640 322 L629 360 L625 334 L613 410 L565 420 L496 399Z',draw);
 else mask(c,'M20 103 H510 V398 L416 451 Q414 397 373 410 Q358 437 332 441 Q349 405 337 390 Q313 389 302 369 Q309 278 270 295 Q244 304 258 372 L232 357 L242 397 Q197 403 180 350 L182 377 L163 352 L151 357 L141 390 L134 438 L119 453 H20Z',draw);
 if(!h){
  // Carry the swept fringe over the forehead with the atlas's own shading.
  c.translate(80,-34);
  mask(c,'M152 300 Q180 221 249 232 Q217 265 228 329 L232 357 L242 397 Q194 403 179 350 L164 324Z',draw)
 }
 c.restore()
}
function shape(c,path,fill,stroke='#310f22',width=8){
 const line=new Path2D(path);c.fillStyle=fill;c.fill(line);
 if(stroke){c.lineJoin='round';c.lineWidth=width;c.strokeStyle=stroke;c.stroke(line)}
}
function baseHead(c){
 const skin=c.createLinearGradient(0,-180,0,0);
 skin.addColorStop(0,'#ffd8bb');skin.addColorStop(.56,'#ffe0ca');skin.addColorStop(1,'#ffd6c0');
 shape(c,'M-120 -42 Q-139 -175 -81 -226 Q85 -274 115 -110 Q146 -108 134 -55 Q127 -20 74 -26 Q39 1 -39 1 Q-116 -3 -120 -42Z',skin);
 shape(c,'M91 -64 Q112 -93 124 -70 Q125 -52 99 -43 L106 -56 Q115 -69 91 -58Z','#f5957e',null);
 for(const x of [-95,31]){
  const glow=c.createRadialGradient(x,-40,0,x,-40,25);
  glow.addColorStop(0,'#ff9996');glow.addColorStop(1,'#ff999600');
  c.fillStyle=glow;c.fillRect(x-25,-65,50,50)
 }
}
function eyes(c,closed,wink){
 c.save();c.translate(-738,-480);
 c.strokeStyle='#49172b';c.lineCap='round';c.lineWidth=6;
 c.stroke(new Path2D('M622 338 Q636 328 650 334 M723 336 Q744 321 775 336'));
 for(const [i,x,w,path] of [
  [0,644,15,'M619 382 L627 361 Q647 357 664 378 L664 426 L636 429 L619 419Z'],
  [1,755,22,'M721 374 L734 356 L766 357 L805 386 L790 412 L764 429 L726 429Z']
 ]){
  if(wink?i===1:closed){
   c.lineWidth=8;c.beginPath();c.moveTo(x-w,402);c.quadraticCurveTo(x,379,x+w,402);c.stroke()
  }else mask(c,path,()=>c.drawImage(atlas,610,350,200,90,610,350,200,90))
 }
 c.restore()
}
function mouth(c,m){
 if(m)shape(c,'M-60 -39 Q-45 -36 -30 -39 Q-42 -8 -60 -39Z','#ff8883','#932f3c',4);
 else{c.strokeStyle='#b43b42';c.lineWidth=5;c.lineCap='round';c.stroke(new Path2D('M-56 -38 Q-45 -26 -34 -38'))}
}
// Keep the selected iris on the open side of a wink.
function selectedEyes(c,f,blink,wink){
 if(wink&&!blink&&f>1&&f<16){
  c.save();c.beginPath();c.rect(-155,-180,110,153);c.clip();
  selectedEyes(c,f,false,false);c.restore();
  detail(c,'M-11 -79 Q12 -103 39 -79 M34 -83 L45 -89','#481931',8);
  return
 }
 if(f>=16&&!blink)gaze(c,f-16,wink);
 else if(wink||blink||f<2)eyes(c,blink||f===1,wink);
 else if(f===14){c.strokeStyle='#461a2a';c.lineWidth=8;c.stroke(new Path2D('M-110 -99 L-80 -83 L-110 -68 M37 -99 L3 -83 L37 -68'))}
 else if(f===5||f===7){
  c.save();c.strokeStyle='#45192c';c.lineWidth=8;c.lineCap='round';
  c.stroke(new Path2D(f===5?'M-111 -90 Q-96 -65 -77 -90 M-6 -91 Q16 -62 39 -91':'M-112 -81 L-78 -80 M-5 -82 L39 -82'));c.restore()
 }else{
  eyes(c,false,false);
  for(const x of [-91,11]){
   if(f===13){c.save();c.translate(x,-83);shape(c,'M0 13 C-36 -11 -8 -24 0 -10 C12 -25 33 -9 0 13Z','#ff638f',null);c.restore()}
   else if(f===15){for(let j=0;j<3;j++)dot(c,x-7+j*7,-69,4,['#ff83a4','#ffeb85','#6cf5da'][j])}
   else if(f===6)gem(c,x,-82,14,'#ffef91',4);
   else{
    c.beginPath();c.ellipse(x,-72,x<0?10:17,15,0,0,Math.PI);
    c.fillStyle=['','','#408ec8','#279376','#a363cd','','','','#ec9836','#ed7295','#b6bacc','#14b6ac','#a85532'][f];c.fill();
    dot(c,x+3,-66,5,'#fff');dot(c,x-4,-74,3,'#fff')
   }
  }
 }
}
function expressionEyes(c,f,blink,wink,mood){
 if(mood==='smile'){
  detail(c,'M-115 -78 Q-96 -108 -75 -78 M-10 -78 Q16 -111 43 -78','#451832',8)
 }else if(mood==='hurt'&&blink){
  detail(c,'M-111 -98 L-79 -83 L-110 -69 M35 -99 L3 -83 L35 -68','#48182e',8)
 }else if(mood==='sad'){
  detail(c,'M-112 -90 Q-94 -70 -76 -87 M-10 -87 Q16 -66 39 -91','#48182e',8);
  detail(c,'M-116 -115 Q-94 -113 -76 -127 M-9 -127 Q11 -112 36 -115','#653242',6)
 }else if(mood==='surprise'){
  for(const x of [-94,14]){
   const r=x<0?23:31;
   dot(c,x,-84,r,'#fffdf4',5);dot(c,x,-83,12,'#3d1b34');dot(c,x+4,-88,5,'white')
  }
 }else selectedEyes(c,f,blink,wink);
 if(mood==='victory'||mood==='smile'){
  for(const x of [-97,33]){
   const glow=c.createRadialGradient(x,-42,0,x,-42,23);
   glow.addColorStop(0,'#f8547677');glow.addColorStop(1,'#ff89a000');
   dot(c,x,-42,23,glow)
  }
 }
}
function expressionMouth(c,m,mood){
 if(mood==='victory'||mood==='smile'){
  c.save();c.translate(-44,-36);
  if(mood==='smile')c.scale(.82,.78);
  shape(c,'M-24 -10 Q0 -5 24 -10 Q17 18 0 18 Q-18 18 -24 -10Z','#78233e','#86223c',4);
  shape(c,'M-14 8 Q0 -3 14 8 Q1 23 -14 8Z','#ff9392',null);
  detail(c,'M-16 -6 Q0 -3 16 -6','#fffbed',5);c.restore();return
 }
 if(mood==='hurt'){
  detail(c,'M-63 -30 L-53 -39 L-44 -33 L-35 -39 L-26 -32','#a12c46',5);return
 }
 if(mood==='sad'){
  detail(c,'M-61 -29 Q-44 -48 -27 -29','#a12c46',5);return
 }
 if(mood==='surprise'){
  dot(c,-44,-35,13,'#7d2844',3);detail(c,'M-50 -29 Q-44 -33 -38 -29','#ff8993',4);return
 }
 if(m<2)mouth(c,m);
 else{
  c.save();c.translate(-45,-36);c.scale(1.18,1.16);c.lineWidth=5;c.lineCap='round';c.strokeStyle='#ab3748';
  if(m>=8){
   const lips=['M-17 -6 Q-3 15 17 -7 Q3 23 -17 -6Z','M-8 -5 Q13 -12 7 5 Q-2 13 -8 -5Z','M-10 -6 Q1 -15 10 -6 V10 Q0 19 -10 10Z','M-13 2 L10 -5','M-17 -1 L-8 4 L0 -1 L9 4 L17 -1','M-13 -5 L0 7 L13 -5','M-15 6 Q0 -13 15 6','M-13 -7 Q1 9 16 -4'];
   const line=new Path2D(lips[m-8]);if(m<11){c.fillStyle=m===10?'#853149':'#ff9b92';c.fill(line)}c.stroke(line)
  }
  if(m===2)dot(c,0,0,9,'#a84158');
  if(m===3)c.stroke(new Path2D('M-18 -3 Q-8 10 0 -2 Q9 10 18 -3'));
  if(m===4)c.stroke(new Path2D('M-12 0 H12'));
  if(m===5)shape(c,'M-21 -6 H21 Q0 25 -21 -6Z','#fffdf5','#a83749',4);
  if(m===6)c.stroke(new Path2D('M-12 4 Q0 -8 12 4'));
  if(m===7){shape(c,'M-4 -1 H14 V6 Q4 19 -4 5Z','#fa8597','#a63845',3);c.stroke(new Path2D('M-15 -4 Q0 4 16 -4'))}
  c.restore()
 }
}
function portrait(c,h,f,m,blink,wink,hatId=0,mood='',look=0){
 baseHead(c);
 c.save();c.translate(blink?0:look,0);expressionEyes(c,f,blink,wink,mood);c.restore();
 expressionMouth(c,m,mood);
 styleHair(c,h,false,hatId)
}
// Garments share a waist and move with the same ankle-anchored body transform.
function baseBody(c,flight,p){
 shape(c,'M-26 12 H26 V65 L77 115 V247 L76 329 H-78 L-85 115 L-26 65Z','#ffdbc5');
 for(const x of [-52,52]){
  c.fillStyle='#ffcfb4';c.fillRect(x-29,306,58,48);
 }
 for(const x of [-52,52]){
  c.save();c.translate(x,326);c.rotate(knee(x,flight,p));
  c.drawImage(atlas,x<0?182:284,1054,71,33,-35,-4,70,52);c.restore()
 }
}
// Keep the original fabric shading and add cuts in local garment coordinates.
// Draw on the torso before the moving sleeves. IDs follow the saved wardrobe.
function chestEmbroidery(c,id){
 const light='#fff4d5',ink='#452037';
 c.save();c.translate(0,159);
 if(id===0||id===1){
  detail(c,id?'M-53 43 Q0 52 53 43':'M-32 35 H32','#ffffff58',4)
 }else if(id===2||id===13){
  for(const x of [-37,0,37]){
   c.save();c.translate(x,x?10:-4);
   shape(c,'M0 -30 L20 1 H11 L26 22 H-26 L-11 1 H-20Z',x?'#a5cf78':light,ink,4);
   detail(c,'M0 20 V29','#ffc976',6);c.restore()
  }
  if(id===13)detail(c,'M-64 -27 H64 M-64 47 H64',light,5)
 }else if(id===3||id===14){
  for(const x of (id===3?[-30,24]:[0])){
   c.save();c.translate(x,x?7:0);
   shape(c,'M0 16 Q-37 24 -32 -4 Q-8 -7 0 16 M0 16 Q38 23 32 -6 Q9 -7 0 16','#8fc067',ink,4);
   if(id===3){c.translate(0,-9);c.scale(1.6,1.6);blossom(c,0,0)}
   else{
    dot(c,0,-6,25,'#fa5574',5);
    detail(c,'M-15 -13 Q-2 -28 12 -15 Q22 3 0 8 Q-14 2 -5 -7 L4 -6','#982245',6)
   }
   c.restore()
  }
 }else if(id===4||id===9){
  if(id===9){c.scale(1.2,.85);c.rotate(-.45)}
  dot(c,0,0,30,id===4?'#ff9937':'#ffdb40',5);dot(c,0,0,24,light);
  for(let j=0;j<6;j++){
   c.rotate(Math.PI/3);shape(c,'M0 -4 L-9 -19 Q0 -24 9 -19Z',id===4?'#f38a2b':'#f6c329',null)
  }
  shape(c,'M0 -29 Q8 -53 35 -46 Q29 -27 0 -29Z','#80c855','#34362b',4)
 }else if(id===5){
  for(let y=-23;y<=23;y+=23)detail(c,'M-59 '+y+' l19 13 20 -13 20 13 20 -13 20 13 19 -13',light,7)
 }else if(id===6||id===8){
  c.translate(-9,6);
  detail(c,'M-23 6 Q0 -15 0 -30 L22 3','#aed664',6);
  const fruit=id===6?[[-23,9],[21,13]]:[[-20,-4],[18,-4],[0,12],[0,31]];
  for(const [x,y] of fruit){
   dot(c,x,y,17,id===6?'#f53959':'#ae77df',4);dot(c,x-5,y-6,5,'#ffdbdf')
  }
 }else if(id===7){
  for(let j=0;j<6;j++){
   c.rotate(Math.PI/3);detail(c,'M0 0 V-38 M-10 -29 L0 -18 L10 -29','#f7ffff',6)
  }
  dot(c,0,0,8,'#90dfff',3)
 }else if(id===10){
  shape(c,'M-52 8 Q-48 -17 -21 -9 Q-1 -54 27 -10 Q63 -18 55 17 H-52Z','#f0ffff','#644467',5)
 }else if(id===11){
  detail(c,'M0 31 V-23 M0 12 L-29 -4 V-21 M0 -4 L20 -18 V-33 M0 21 L31 4 V-10',light,9);
  for(const x of [-44,41])dot(c,x,-27,6,light)
 }else if(id===12){
  shape(c,'M-37 -33 Q0 -21 37 -33 L32 6 Q24 24 0 34 Q-24 24 -32 6Z','#30375a','#ffd363',6);
  gem(c,0,-1,20,'#ffe284')
 }else if(id===15){
  panel(c,'M-17 -32 H17 V-16 L27 -4 V32 H-27 V-4 L-17 -16Z','#fff9df',-32,64);
  detail(c,'M-17 -28 H17 M-21 5 H21 M-21 22 H21','#5993c9',8)
 }
 c.restore()
}
function hem(c,id){
 const cream='#fff3cd',ink='#391c38';
 if(id%2){
  if([5,9,11,15].includes(id)){
   const color={5:'#387ccd',9:'#f6c541',11:'#ffad84',15:'#c4cfec'}[id];
   const path='M-95 240 Q0 264 95 240 L140 330 Q0 373 -140 330Z';
   panel(c,path,color,238,120);
   mask(c,path,()=>{
    for(let j=-2;j<=2;j++){
     c.save();c.translate(j*39,250);c.rotate(-j*.13);
     shape(c,'M0 0 L-14 107 H7Z','#47173945',null);
     detail(c,'M7 17 L13 82','#fffad084',5);c.restore()
    }
    detail(c,'M-136 313 Q0 357 136 313',cream,8);
    if(id===5)detail(c,'M-136 300 Q0 344 136 300',cream,4)
   });
   if(id===11)blossom(c,73,287);
   if(id===15)for(const x of [-81,0,81])gem(c,x,x?288:301,13,'#ffffff',4)
  }else{
   detail(c,'M-115 314 Q0 343 115 314',id===1?'#fba6ab':cream,5);
   if(id===7)blossom(c,77,286);
   if(id===3||id===13)for(const y of [267,292])dot(c,73,y,7,'#ffdc78',3)
  }
  return
 }
 for(const side of [-1,1]){
  c.save();c.scale(side,1);
  detail(c,'M19 278 L46 288 M95 278 L74 291','#46163155',6);
  if(id===2||id===14){
   panel(c,'M6 302 Q54 311 111 300 V332 Q60 342 6 333Z',id===2?'#89bcdf':'#d64a65',301,36);
   detail(c,'M15 312 Q61 320 102 310',cream,4)
  }else if(id===4||id===6){
   c.translate(-10,-8);
   panel(c,'M43 269 H103 V311 L74 322 L43 311Z',id===4?'#619659':'#a97049',269,55);
   detail(c,'M47 278 L74 289 L99 278',ink,5);dot(c,74,290,5,cream)
  }else if(id===8||id===12){
   detail(c,id===8?'M76 262 L92 320 M59 268 L74 320':'M97 269 L71 309 H20',id===8?'#ffbbdc':'#a8daff',7)
  }else{
   detail(c,'M12 315 Q59 321 101 313',id===10?cream:'#995838',id===10?9:4);
   if(id===10&&side===-1)gem(c,62,287,16,'#ffd05d')
  }
  c.restore()
 }
}
function shoeTrim(c,n,x,formal){
 c.save();c.translate(x,0);c.scale(Math.sign(x),1);
 if(formal){
  detail(c,'M-29 53 Q0 61 30 53','#fff0bb',6);
  shape(c,'M-17 38 H15 V59 H-17Z','#efb654','#4c2737',4);
  detail(c,'M-8 48 H6','#663448',6);
  c.translate(0,-8)
 }
 const ivory='#fff4d6',dark='#432338';
 if(formal){
  if(n===0)detail(c,'M-30 32 Q0 42 29 32','#f7d49e',5);
  if(n===1)for(const x of [-16,0,16])dot(c,x,x?28:18,10,'#b787ee',3);
  if(n===2)detail(c,'M-27 28 Q-13 13 0 28 T27 28','#8ae9fc',7);
  if(n===3||n===4){shape(c,'M0 28 L-32 12 V42 L0 34 L32 43 V11Z',n===3?'#ffe495':'#ff9d83',dark,5);dot(c,0,29,8,ivory,3)}
  if(n===5)shape(c,'M-21 38 Q-28 7 24 11 Q24 38 -21 38Z','#87c571',dark,4);
  if(n===6)gem(c,0,24,18,'#effaff',4);
  c.restore();return
 }
 if(n===0||n===4){
  shape(c,'M-34 16 L-29 -18 H31 L38 23Z',n?'#9570cb':'#d74156',dark,6);
  detail(c,'M-26 -7 H27 M-26 7 H28',ivory,6)
 }else if(n===1||n===5){
  shape(c,'M-35 16 L-8 29 L32 8 V35 L-7 47 L-35 38Z',n===1?'#82e7cc':'#282137',dark,5);
  dot(c,0,31,9,'#ffcc68',3)
 }else if(n===2){
  detail(c,'M-19 14 L-10 46 M3 14 L12 43','#412133',10)
 }else if(n===3){
  shape(c,'M0 28 L-39 10 V48 L0 34 L36 49 V9Z','#ffe495',dark,5);
  dot(c,0,30,10,'#f28b55',4)
 }else{
  for(const u of [-24,0,24])dot(c,u,16,13,'#fff5fe',4)
 }
 c.restore()
}
function bottom(c,i){
 if(i){
  mask(c,'M-99 221 H99 L103 278 L139 310 V339 H-139 V310 L-103 278Z',()=>{
   c.drawImage(atlas,602,980,280,24,-140,221,280,63);
   c.drawImage(atlas,602,1004,280,54,-140,284,280,54)
  })
  if(atlas===sheets[0]||atlas===sheets[2]||atlas===sheets[5]){
   mask(c,'M-96 258 H96 L126 308 Q0 349 -126 308Z',()=>{
    c.fillStyle='#fff2cb66';
    for(let x=-95;x<110;x+=42)c.fillRect(x,257,5,82);
    for(const y of [277,302])c.fillRect(-130,y,260,5)
   })
  }
  return
 }
 shape(c,'M-96 243 H91 L108 301 H-108Z','#c48d69','#371929',7);
 const path='M-92 245 L-33 239 L79 248 L91 282 L115 292 V334 H-118 V284 H-94Z';
 mask(c,path,()=>c.drawImage(atlas,150,941,284,114,-118,221,284,114))
}
// Atlas-space shoulder and cuff anchors. Positive x is screen right.
const sleeves=[
 {left:[-136,236,.32],right:[117,227,-.25],shoulder:[88,105],
  torso:'M-190 0 H125 V95 L85 80 Q53 97 60 166 Q46 218 85 233 V246 L-105 245 L-167 225 H-190Z',
  arm:'M82 77 Q50 92 55 165 Q40 224 79 241 Q115 212 157 228 L190 216 V93 L115 92Z'},
 {left:[-138,236,.36],right:[136,232,-.32],shoulder:[82,104],
  torso:'M-190 0 H105 V75 L77 75 Q48 87 65 178 L68 220 L95 240 V254 L-108 250 L-171 224 H-190Z',
  arm:'M74 75 Q47 82 53 146 L62 200 Q58 229 102 243 Q136 219 174 227 H192 V74Z'}
];
function hand(c,anchor,side,angle,gear,props){
 const [x,y,tilt]=anchor;
 c.save();c.translate(x,y);c.rotate(tilt+angle);c.scale(side,1);
 if(side===1&&props?.weapon){
  c.save();c.rotate(-.56);shape(c,'M-7 -99 H7 V54 H-7Z','#995c35','#391932',5);gem(c,0,-103,37,'#ffcf55');c.restore()
 }
 if(side===-1&&props?.shield){
  shape(c,'M-57 -23 Q0 -52 57 -23 Q63 48 0 86 Q-63 48 -57 -23Z','#426599');
  gem(c,0,14,34,'#ffe48b');c.restore();return
 }
 if(gear){glove(c,gear);c.restore();return}
 const skin=c.createLinearGradient(0,-10,0,53);
 skin.addColorStop(0,'#ffad96');skin.addColorStop(.4,'#ffe2ce');skin.addColorStop(.61,'#ffddc5');skin.addColorStop(.62,'#ffb19d');skin.addColorStop(1,'#f99180');
  shape(c,'M-29 1 Q-4 -10 28 0 Q43 18 28 36 Q9 54 -20 43 Q-39 37 -36 19Z',skin,'#300e21',8);
  c.strokeStyle='#db7466';c.lineWidth=4;c.lineCap='round';c.stroke(new Path2D('M-24 41 Q-16 37 -17 29'))
 c.restore()
}
function upperGarment(c,i,p={},front=false,id=i){
 const {left,right,shoulder:[x,y],torso,arm}=sleeves[i];
 const fabric=()=>c.drawImage(atlas,(i?742:268)-191,720,382,265,-191,0,382,265);
 const raise=p.raise||0, swing=p.swing||0, flight=(p.lift||0)/110, bow=p.bow||0;
 // Hidden fabric exposed by the lifted sleeve.
 if(!front){
  shape(c,'M43 89 Q95 46 96 109 L99 229 Q99 248 75 242 L43 222Z',sheets.indexOf(atlas)>=3?dyes[sheets.indexOf(atlas)][2+i]:atlas===sheets[0]?(i?'#ac76ce':'#216544'):atlas===sheets[1]?(i?'#27ad9f':'#ae561a'):atlas===sheets[2]?(i?'#5585c9':'#9a2543'):i?'#ed7897':'#284db8');
  if(p.gaitBend||p.jumpArms){
   // The original left sleeve is baked into the torso sprite.
   c.save();c.scale(-1,1);
   shape(c,'M43 89 Q95 46 96 109 L99 229 Q99 248 75 242 L43 222Z',c.fillStyle,null);
   c.restore();
   mask(c,'M-92 0 H150 V270 H-90 L-71 200 L-78 143Z',()=>mask(c,torso,fabric))
  }else mask(c,torso,fabric);
  chestEmbroidery(c,id);
  if(!p.gaitBend&&!p.jumpArms)hand(c,left,-1,.19*bow+.25*flight,p.glove,p.props);
  else{
   // Rotate the complete cuff and its hand around the same shoulder.
   const g=armSwing(p,-1);
   c.save();c.translate(-92,102);c.rotate(-g.shoulder);c.translate(92,-102);
   const sleeve=()=>mask(c,'M-191 82 H-110 Q-62 110 -72 166 L-90 219 L-102 245 L-165 226 L-191 222Z',fabric);
   mask(c,'M-195 75 H-55 V183 H-195Z',sleeve);
   c.translate(-119,162);c.rotate(-g.elbow);c.translate(119,-162);
   mask(c,'M-195 142 H-55 V250 H-195Z',sleeve);
   hand(c,left,-1,-g.wrist,p.glove,p.props);c.restore()
  }
 }
 if(front!==!!(raise||p.reach))return;
 const g=armSwing(p,1);
 c.save();c.translate(x,y);c.rotate(g.shoulder-1.58*raise-.23*flight+.78*(p.reach||0));c.translate(-x,-y);
 if(raise||p.gaitBend){
  // Overlap both sleeve sections at the fold so the elbow stays covered.
  mask(c,'M0 0 H195 V184 L54 178Z',()=>mask(c,arm,fabric));
  const elbow=i?111:106;
  c.translate(elbow,165);c.rotate(g.elbow-.55*raise+.22*swing);c.translate(-elbow,-165);
  mask(c,'M40 148 Q120 116 184 150 V255 H40Z',()=>mask(c,arm,fabric))
 }else mask(c,arm,fabric);
 c.save();c.translate(right[0],right[1]-7);c.rotate(right[2]);
 c.beginPath();c.ellipse(0,0,35,15,0,0,Math.PI*2);
 c.fillStyle=sheets.indexOf(atlas)>=3?dyes[sheets.indexOf(atlas)][2+i]:atlas===sheets[0]?(i?'#834fae':'#16633d'):atlas===sheets[1]?(i?'#168c83':'#ab5019'):atlas===sheets[2]?(i?'#416caa':'#8e1936'):i?'#ca5377':'#203b96';c.fill();c.restore();
 hand(c,right,1,g.wrist+swing-.55*raise-.2*bow-.24*flight,p.glove,p.props);
 c.restore()
}
function shoes(c,i){
 piece(c,boxes.shoes[i],i?-121:-118,0,226,99);
 if(atlas!==baseSheet)for(const x of [-52,52])gem(c,x+(i?-13:25),i?45:52,11,['#ffd475','#fef6de','#fff39a'][sheets.indexOf(atlas)%3],4)
}
// The sock sits inside the heel and behind the tongue. Both follow the ankle.
function foot(c,i,ankle,x){
 c.save();c.translate(0,-94);
 shoes(c,i);
 {
  c.save();c.translate(x,0);
  const sock=c.createLinearGradient(-33,0,32,0);
  for(const [stop,color] of [[0,'#d6c9e2'],[.13,'#d6c9e2'],[.14,'#fffaff'],[.65,'#fffaff'],[.66,'#eee8fa'],[.86,'#eee8fa'],[.87,'#c6b6d8']])sock.addColorStop(stop,color);
  c.translate(0,ankle);
  shape(c,'M-32 0 Q0 7 32 0 L31 12 Q29 24 33 40 L-34 40 Q-29 20 -32 0Z',sock,'#300e21',6);
  c.strokeStyle='#927798';c.lineWidth=4;
  c.stroke(new Path2D('M-29 0 Q0 7 29 0 M-29 7 Q0 14 29 7'));
  c.restore()
 }
 mask(c,i?'M-120 30 Q-82 8 -51 18 Q-18 35 -16 21 L0 28 Q28 9 56 20 Q89 35 91 20 L116 26 V100 H-120Z':
 'M-120 32 Q-78 2 -52 13 Q-18 30 -13 14 L0 32 Q27 2 54 13 Q88 30 93 14 L116 27 V100 H-120Z',()=>shoes(c,i));
 c.lineWidth=5;c.strokeStyle='#300e21';c.lineCap='round';
 {
  c.beginPath();c.moveTo(x-30,i?16:21);c.bezierCurveTo(x-4,i?10:1,x+10,i?28:26,x+31,i?24:18);c.stroke()
 }
 if(atlas!==baseSheet)shoeTrim(c,sheets.indexOf(atlas),x,i);
 c.restore()
}
function knee(x,flight,p){
 const side=Math.sign(x);
 if(p.gaitBend){
  // Keep the planted ankle under its hip. The free leg folds outward.
  return -side*Math.max(0,-side*p.stride)*.67;
 }
 return (x<0?.13:-.17)*flight+(p.stride||0)-side*Math.abs(p.stride||0)*.42-side*.46*(p.fold||0)
}
function footwear(c,i,scale,flight,p){
 const ankle=40-57*scale;
 for(const side of [-1,1]){
  const x=52*side;
  const pivot=-54-104*scale;
  c.save();c.translate(x,pivot);c.rotate(knee(x,flight,p));c.translate(-x,-pivot);
  if(p.gaitBend)c.translate(0,-Math.max(0,-side*p.stride)*64);
  c.translate(x,ankle-94);c.rotate(p.gaitBend?side*Math.max(0,-side*p.stride)*.48:-side*flight*.08);c.translate(-x,94-ankle);
  const split=i>=16?0:i?-7:-2;
  c.beginPath();c.rect(side<0?-140:split,-180,side<0?140+split:140,200);c.clip();
  if(i>=16){
   c.translate(x,-94);
   shape(c,'M-31 '+(ankle-4)+' H31 V43 H-31Z','#fff5fa','#33182e',6);
   boot(c,i-16)
  }else foot(c,i,ankle,x);
  c.restore()
 }
}
function seasonalLayer(ctx,gear,front){
 if(!gear)return;
 const palettes=[['#e75e8f','#ffc5db','✿'],['#176bb7','#64f4ef','☀'],['#b74423','#ffbd4d','◆'],['#5342ad','#bdefff','❄']];
 const [base,trim,mark]=palettes[gear.theme-1]||palettes[3];
 ctx.save();
 ctx.lineJoin='round';
 if(!front&&gear.id==='cape'){
  ctx.beginPath();ctx.moveTo(-92,-16);
  ctx.quadraticCurveTo(-160,100,-273,334);
  ctx.lineTo(-185,312);ctx.lineTo(-151,357);ctx.lineTo(0,316);ctx.lineTo(151,357);ctx.lineTo(185,312);
  ctx.lineTo(273,334);ctx.quadraticCurveTo(160,100,92,-16);ctx.closePath();
  ctx.fillStyle=base;ctx.fill();ctx.strokeStyle=trim;ctx.lineWidth=14;ctx.stroke();
  ctx.fillStyle=trim;ctx.textAlign='center';ctx.font='bold 56px sans-serif';
  for(const sign of [-1,1])ctx.fillText(mark,sign*180,285);
 }
 if(front&&gear.id==='crown'){
  ctx.translate(0,-478);ctx.beginPath();ctx.moveTo(-105,0);ctx.lineTo(-126,-91);
  ctx.lineTo(-51,-49);ctx.lineTo(0,-118);ctx.lineTo(51,-49);ctx.lineTo(126,-91);
  ctx.lineTo(105,0);ctx.closePath();ctx.fillStyle='#ffcb45';ctx.fill();
  ctx.lineWidth=12;ctx.strokeStyle='#974620';ctx.stroke();
  ctx.fillStyle='#ba2258';ctx.beginPath();ctx.arc(0,-42,20,0,Math.PI*2);ctx.fill();
 }
 if(front&&gear.id==='orbit'){
  ctx.fillStyle=trim;ctx.strokeStyle=base;ctx.lineWidth=8;ctx.textAlign='center';ctx.font='bold 76px sans-serif';
  for(const [x,y] of [[-267,-220],[254,-350],[278,55],[-224,163]]){
   ctx.strokeText('✦',x,y);ctx.fillText('✦',x,y);
  }
 }
 ctx.restore();
}
// Draw the same seasonal layer alone in a 96px item slot. No atlas or account needed.
function drawSeasonIcon(ctx,gear){
 if(!ctx||!['cape','crown','orbit'].includes(gear?.id))return false;
 ctx.save();
 try{
  ctx.clearRect(0,0,96,96);ctx.translate(48,48);
  if(gear.id==='cape'){ctx.scale(.145,.145);ctx.translate(0,-170)}
  else if(gear.id==='crown'){ctx.scale(.30,.30);ctx.translate(0,538)}
  else{ctx.scale(.125,.125);ctx.translate(0,90)}
  seasonalLayer(ctx,gear,gear.id!=='cape');return true;
 }finally{ctx.restore()}
}
function render(ctx,state,p,shadow=true){
 const [h,f,m,b,l,s]=state;p={...p,glove:state[9]};
 ctx.clearRect(0,0,688,1080);ctx.save();ctx.translate(344,1056);
 if(shadow){ctx.fillStyle='#56372133';ctx.beginPath();ctx.ellipse(0,0,146-p.lift*.4,15,0,0,7);ctx.fill();}
 ctx.translate(0,-p.lift);
 if(p.fall){
  const t=p.fall;
  ctx.translate(0,-495+330*t);ctx.rotate(-Math.PI*t/2);
  const size=1-.44*t-.19*Math.sin(Math.PI*t);
  ctx.scale(size,size);ctx.translate(0,495)
 }
 const neck=-446+p.breath+22*p.bow+14*p.lift/110+(p.drop||0), lean=-18*p.bow+(p.lean||0);
 function drawHead(back){
  ctx.save();ctx.translate(lean,neck+11*p.bow);ctx.rotate(-.12*p.bow+(p.tilt||0));
  // Some games use right-facing body coordinates. Mirror both hair layers and headwear together.
  if(p.mirrorHead)ctx.scale(-1,1);
  if(back){
   // Only the rear locks move. Pin the roots behind the fringe.
   if((h<16&&h%2)||[17,18,21,23].includes(h)){
    ctx.translate(0,-175);
    ctx.transform(1,0,p.hairDrift||0,1+(p.hairStretch||0),0,0);
    ctx.translate(0,175)
   }
   styleHair(ctx,h,true)
  }else{portrait(ctx,h,f,m,p.blink,p.wink,state[6],p.mood,p.look);facewear(ctx,state[7]);fittedHat(ctx,state[6],h)}ctx.restore()
 }
 const backLean=lean*.55;
 ctx.save();ctx.translate(lean,neck);
 if(p.seasonGear?.id==='cape')ctx.transform(1,0,p.capeDrift||0,1-(p.flare||0),0,0);
 seasonalLayer(ctx,p.seasonGear,false);ctx.restore();
 ctx.save();ctx.translate(backLean,neck);wings(ctx,state[8],p);ctx.restore();
 drawHead(true);
 // Front half of the orbit passes over the back hair, behind both arms.
 if(state[8]===15){
  ctx.save();ctx.translate(backLean,neck+94);ctx.rotate(-.23);
  ctx.beginPath();ctx.ellipse(0,0,262,113,0,0,Math.PI);
  ctx.strokeStyle='#ffbd56';ctx.lineWidth=8;ctx.stroke();
  for(const x of [-205,205])gem(ctx,x,70,17,'#fff8bc',4);
  ctx.restore()
 }
 ctx.save();ctx.translate(0,-54);ctx.transform(1,0,lean/(neck+54),1,0,0);ctx.translate(0,54);
 ctx.translate(0,neck-37);ctx.scale(1,(-neck-17)/430);
 baseBody(ctx,p.lift/110,p);dyed(ctx,l,k=>bottom(ctx,k));hem(ctx,l);shirt(ctx,b,p);
 const bodyMatrix=ctx.getTransform();ctx.restore();
 s>=16?footwear(ctx,s,(-neck-17)/430,p.lift/110,p):dyed(ctx,s,k=>footwear(ctx,k,(-neck-17)/430,p.lift/110,p));
 drawHead(false);
 if(p.seasonGear){
  ctx.save();ctx.translate(lean,neck);
  // Seat the crown just above the hair and keep its top inside the jump frame.
  if(p.seasonGear.id==='crown')ctx.translate(0,90);
  seasonalLayer(ctx,p.seasonGear,true);ctx.restore()
 }
 if(p.raise||p.reach){ctx.setTransform(bodyMatrix);shirt(ctx,b,p,true)}
 ctx.restore()
}

const CODE_KEY='kidscade_avatar_v4',VERSION='pixel-v4.3';
function decode(code){
 if(typeof code!=='string')return null;
 if(/^[01]{4}$/.test(code))return [code[0],code[1],0,code[2],code[2],code[3],0,0,0,0].map(Number);
 if(/^[01]{6}$/.test(code))return [...code.split('').map(Number),0,0,0,0];
 if(/^[0-9a-f]{9}$/.test(code))return [...Array.from(code,x=>parseInt(x,16)),0];
 if(/^x[0-9a-n]{10}$/.test(code)){
  const data=Array.from(code.slice(1),x=>parseInt(x,24));
  if(encode(data))return data
 }
 return null;
}
function encode(state){
 if(!Array.isArray(state)||![9,10].includes(state.length))return null;
 const data=Array.from(state);
 if(data.some((v,i)=>!Number.isInteger(v)||v<0||v>=groups[i].length-1))return null;
 if(!data[9]&&data.every(v=>v<16))return data.slice(0,9).map(v=>v.toString(16)).join('');
 return 'x'+data.concat(data.length===9?[0]:[]).map(v=>v.toString(24)).join('')
}
function prepare(image){
 if(loaded)return;
 atlas.width=1024;atlas.height=1536;
 const c=atlas.getContext('2d');c.drawImage(image,0,0);
 const pix=c.getImageData(0,0,1024,1536);for(let i=3;i<pix.data.length;i+=4)if(pix.data[i]<125)pix.data[i]=0;c.putImageData(pix,0,0);
 loaded=true;
}
function loadAtlas(url){
 return new Promise((resolve,reject)=>{
  const image=new Image();
  let settled=false;
  const finish=(error)=>{
   if(settled)return;
   settled=true;clearTimeout(timer);image.onload=image.onerror=null;
   if(error){image.removeAttribute('src');reject(error)}else resolve(true)
  };
  const timer=setTimeout(()=>finish(new Error('V4 avatar atlas timed out')),10000);
  image.onload=()=>{if(settled)return;try{prepare(image);finish()}catch(e){finish(e)}};
  image.onerror=()=>finish(new Error('V4 avatar atlas unavailable'));
  image.src=url;
 });
}
function init(){
 if(loaded)return Promise.resolve(true);
 if(pending)return pending;
 // The deployed build may provide a lossless, smaller WebP; raw source and
 // older browsers retain the original PNG. Both paths have a finite timeout.
 const preferred=hasOptimizedAtlas&&/^https?:/.test(atlasSource)?atlasSource.replace(/\.png$/,'.webp'):atlasSource;
 pending=loadAtlas(preferred).catch(error=>{
  if(preferred===atlasSource)throw error;
  return loadAtlas(atlasSource);
 }).finally(()=>{pending=null});
 return pending;
}
const rest=()=>({raise:0,swing:0,breath:0,bow:0,lift:0,blink:false,wink:false});
// Time is in seconds, with no shared mutable animation clock between avatars.
function idlePose(seconds){
 const p=rest(),t=seconds%12,cycle=t*Math.PI/2;
 const glance=(center,width)=>Math.max(0,1-Math.abs(t-center)/width);
 const ease=x=>x*x*(3-2*x);
 const attention=ease(glance(2.4,1.1))-ease(glance(8.1,1.45));
 p.blink=[1.25,4.5,4.75,9.625].some(start=>t>=start&&t<start+.115);
 p.breath=5*Math.sin(cycle);
 p.look=4*attention;
 p.tilt=.055*attention+.008*Math.sin(cycle);
 p.lean=6*attention+2*Math.sin(cycle);
 p.hairDrift=.018*Math.sin(cycle-.65)-.024*attention;
 p.capeDrift=.023*Math.sin(cycle-.9);
 return p
}
function motionPose(mode,step){
 const p=rest(),phase=step/8,arc=Math.sin(Math.PI*phase);
 if(mode==='idle')return idlePose(phase*4);
 else if(mode==='wave'){
  p.raise=[0,.54,.91,1,.98,.96,.72,.31][step];
  p.swing=[0,-.1,-.32,.32,-.36,.31,-.11,0][step];
  p.tilt=-.048*arc;p.hairDrift=.036*arc
 }
 else if(mode==='walk'||mode==='run'){
  const fast=mode==='run',cycle=phase*2*Math.PI,s=Math.sin(cycle);
  p.stride=(fast ? .46:.29)*s;
  p.gaitBend=fast ? .39 : .16;
  p.lean=(fast?-22:-6)+s*(fast?10:7);
  p.tilt=.018*s;
  p.hairDrift=(fast ? .063:.032)*Math.sin(cycle-.8)+(fast ? .041:.012);
  p.hairStretch=.018*Math.cos(2*cycle-.7);
  p.capeDrift=(fast ? .064:.035)*Math.sin(cycle-1)+(fast ? .044:.015);
  p.flare=(fast ? .1:.04)+.027*Math.sin(cycle*2-.8);
  p.breath=(fast?10:6)*Math.cos(cycle*2);
  p.lift=fast?16*Math.max(0,-Math.cos(cycle*2)):0
 }
 else if(mode==='jump'){
  p.lift=[0,0,50,95,110,90,42,0][step];
  p.fold=[0,.48,.13,.22,.25,.23,.1,.58][step];
  p.drop=[0,31,0,0,0,0,0,37][step];
  p.flare=[0,.02,.03,.055,.09,.16,.18,.06][step];
  p.hairStretch=[0,-.03,.045,.05,.01,-.05,-.08,.035][step];
  p.hairDrift=[0,.01,.036,.052,.04,.005,-.035,-.018][step];
  p.jumpArms=[0,-.08,.12,.3,.38,.28,.14,-.06][step]
 }
 else if(mode==='attack'){
  const hit=[.12,.52,.91,.55,.45,.19,.06,0][step];
  p.raise=hit;p.swing=-.35*hit;p.lean=[0,18,12,-36,-46,-21,-8,0][step];p.tilt=p.lean/360
 }
 else if(mode==='hurt'){p.mood='hurt';p.lean=36*arc;p.tilt=.15*arc;p.blink=step<5;p.drop=17*arc;p.raise=.3*arc}
 else if(mode==='sit'||mode==='pickup'){
  const sit=mode==='sit',bend=sit?Math.min(1,step/3):arc*arc;
  p.drop=(sit?100:74)*bend;p.fold=bend;p.lean=(sit?-5:-20)*bend;
  p.bow=sit?0:bend;p.tilt=sit?0:-.12*bend;p.swing=.4*bend;p.reach=sit?0:bend
 }
 else if(mode==='dead'||mode==='death'){p.fall=Math.min(1,step/5);p.blink=true;p.bow=.35}
 else if(mode==='victory'){p.mood='victory';p.raise=1;p.swing=.44*Math.sin(phase*Math.PI*4);p.lift=67*arc;p.wink=true}
 else if(mode==='bow'){p.bow=arc*arc}
 else if(mode==='wink'){p.wink=step>=2&&step<=5}
 else if(mode==='smile'||mode==='surprise'||mode==='sad'){
  p.mood=mode;
  if(mode==='surprise'){p.lift=24*arc;p.tilt=-.05*arc}
  if(mode==='sad'){p.bow=.35+.12*arc;p.drop=10*arc}
 }

 return p;
}
// Interpolate the same eight game poses for the larger wardrobe canvas.
function previewPose(mode,phase){
 const t=Math.min(8,Math.max(0,phase*8));
 const index=Math.floor(t),mix=t-index;
 const a=motionPose(mode,index%8),b=motionPose(mode,(index+1)%8);
 for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
  if(typeof a[key]==='number'||typeof b[key]==='number'){
   a[key]=(a[key]||0)*(1-mix)+(b[key]||0)*mix
  }
 }
 return a
}
// Let the cloth swing past the resting position as the feet settle.
function stopPose(mode,phase){
 const t=Math.min(1,Math.max(0,phase));
 const p=motionPose(mode,0),weight=(1-t)*(1-t);
 const recoil=Math.sin(t*Math.PI)*(1-t)*(mode==='run'?1:.55);
 for(const key of ['lean','breath','gaitBend','flare','hairStretch','hairDrift','capeDrift'])p[key]*=weight;
 p.hairDrift-=.075*recoil;
 p.capeDrift-=.11*recoil;
 p.tilt=-.034*recoil;
 return p
}
const frameCache=new Map();let scratch=null,output=null;
function frame(code,mode='stand',time=0,options={}){
 const parts=decode(code);if(!loaded||!parts)return '';
 const name=String(mode||'stand'),seconds=Math.max(0,Number(time)||0);
 const actual=['idle','wave','attack','jump','bow','hurt','pickup','sit','wink','smile','surprise','sad','walk','run','dead','death','victory'].includes(name)?name:'stand';
 const held=['dead','death','sit'].includes(actual);
 const durations={attack:.42,hurt:.29,pickup:.46,dead:.6,death:.6,sit:.45};
 const step=actual==='idle'?Math.floor((seconds%12)*8):options?.elapsed&&durations[actual]?Math.min(7,Math.floor(seconds*8/durations[actual])):held?7:Math.floor(seconds*(actual==='run'?12:8))%8;
 const props=options?.combatGear;
 const key=encode(parts)+':'+actual+':'+(actual==='stand'?0:step)+':'+Number(!!props?.weapon)+Number(!!props?.shield);
 if(frameCache.has(key))return frameCache.get(key);
 if(!scratch){scratch=document.createElement('canvas');scratch.width=688;scratch.height=1080;output=document.createElement('canvas');output.width=output.height=128}
 render(scratch.getContext('2d'),parts,{...(actual==='idle'?idlePose(step/8):motionPose(actual,step)),props},false);
 const c=output.getContext('2d');c.clearRect(0,0,128,128);c.imageSmoothingEnabled=true;
 const w=688/1080*128;c.drawImage(scratch,(128-w)/2,0,w,128);
 const src=output.toDataURL('image/png');
 if(frameCache.size>=32)frameCache.delete(frameCache.keys().next().value);
 frameCache.set(key,src);return src;
}
root.KidscadeAvatarV4=Object.freeze({VERSION,CODE_KEY,groups,blank,atlas:baseSheet,boxes,decode,encode,prepare,init,render,frame,motionPose,idlePose,previewPose,stopPose,drawSeasonIcon,styleHair,glove,boot,shirt,dyed,hair,portrait,facewear,hat,fittedHat,wings,upperGarment,bottom,shoes,get ready(){return loaded}});
})(window);
