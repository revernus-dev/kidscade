// Fixed pixel canvases, repainted only when furniture changes.
function brush(canvas,w,h){
 canvas.width=w;canvas.height=h;
 const c=canvas.getContext('2d');
 return (x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height)};
}
const ink='#523b40',oak='#aa6244',sand='#ffc47a',cream='#fff3ce',green='#338067';
const colors=['#e46b50','#58afb0','#ffd56a','#8194c6','#e98aa7'];

export function walls(items){
 const r=brush(document.getElementById('wall'),480,80);
 r(0,0,480,80,'#f6da9f');r(0,0,480,3,'#ce9a67');
 r(0,51,480,28,'#81ac92');r(0,50,480,3,'#527e70');
 for(let x=0;x<480;x+=12)r(x,53,1,22,'#659781');
 r(0,75,480,5,ink);r(0,75,480,2,oak);
 // Window, clouds, schoolyard and curtain folds
 r(5,6,86,55,ink);r(7,8,82,51,cream);r(9,10,78,46,'#83cfe7');
 for(const x of [17,49]){r(x,17,23,3,'#fcfff6');r(x+5,14,13,4,'#fcfff6')}
 r(12,35,60,21,'#e1a175');r(11,32,62,4,'#be6052');
 for(let x=16;x<70;x+=9)r(x,39,6,8,'#6294ac');
 for(let x=9;x<87;x+=6){
  const y=44+Math.round(6*Math.sin(x/6));
  r(x,y,6,56-y,'#489574');r(x,y,6,4,'#94c865');
 }
 for(let x=27;x<87;x+=20)r(x,10,2,48,cream);
 r(8,26,79,2,cream);r(3,59,90,4,oak);r(3,58,90,2,sand);
 for(let i=0;i<5;i++){
  const color=i%2?'#389492':'#6bc4b6';
  r(5+i*3,7,3,49-5*i,color);r(88-i*3,7,3,49-5*i,color);
 }
 r(4,43,10,3,'#ffcc64');r(82,43,10,3,'#ffcc64');
 function plant(x,y){
  r(x-5,y-8,11,8,'#c45c3d');r(x-6,y-9,13,3,'#ff9658');
  r(x,y-20,2,11,green);r(x-7,y-17,8,5,green);r(x+1,y-20,8,6,'#439345');r(x-3,y-24,5,7,'#82bf52');
 }
 plant(23,58);
 if(items.some(x=>x.includes('화분')))plant(55,58);
 // Clock and corkboard
 for(const [rad,color] of [[11,ink],[9,cream]]){
  for(let y=-rad;y<=rad;y++){const w=Math.floor(Math.sqrt(rad*rad-y*y));r(378-w,21+y,w*2+1,1,color)}
 }
 r(377,14,2,8,ink);r(377,20,6,2,ink);
 r(394,6,80,36,ink);r(396,8,76,32,'#c98352');
 const gallery=items.some(x=>x.includes('작품판'));
 for(let i=0;i<4;i++){
  const x=400+i*18,y=11+i%2*5;
  r(x,y,14,20,[cream,'#ffdc81','#c5eed5','#f8bcaa'][i]);r(x+6,y,2,2,'#ba4835');
  if(gallery){r(x+2,y+5,10,11,'#87d5e9');r(x+3,y+7,4,4,'#ffe784');r(x+2,y+12,10,5,green)}
  else for(let j=0;j<4;j++)r(x+2,y+5+j*3,10-j,1,'#a57953');
 }
 r(367,46,108,31,ink);r(369,48,104,26,'#91563e');
 for(let j=0;j<6;j++){
  const x=370+j*17;
  if(j<2||items.some(v=>v.includes('학급문고'))){
   for(let k=0;k<4;k++){
    const h=13+(k*7+j)%10;r(x+k*4,73-h,3,h,colors[(j+k)%5]);r(x+k*4,76-h,3,1,cream);
   }
  }else{r(x,49,16,24,'#e79d61');r(x+2,51,12,20,'#ffbb73');r(x+4,54,8,3,cream);r(x+6,62,4,2,ink)}
 }
 plant(384,46);
 if(items.some(v=>v.includes('공 바구니'))){
  r(91,64,19,12,oak);r(93,58,14,10,'#d96a32');r(95,56,10,14,'#ed863f');
  r(99,56,1,13,ink);r(93,61,14,1,ink);r(90,66,21,3,sand);
 }
}

export function desk(canvas,index){
 const r=brush(canvas,80,32);
 r(4,26,72,6,'#71371d45');
 for(const x of [9,65]){r(x,13,6,17,ink);r(x+1,14,3,14,'#658a8a')}
 r(9,7,62,18,ink);r(11,10,58,13,oak);
 r(14,13,52,9,'#ce7c4a');
 for(let j=0;j<5;j++)r(7-j,2+j*2,66+2*j,2,ink);
 r(3,10,74,5,ink);r(5,11,70,2,'#c27840');
 for(let j=0;j<4;j++)r(8-j,3+j*2,64+2*j,2,sand);
 r(6,9,68,1,'#ffda91');
 r(27,1,26,9,ink);r(28,1,24,8,cream);r(39,1,2,8,'#bd9271');
 for(let i=0;i<2;i++){r(30,3+i*3,8,1,'#729dab');r(43,3+i*3,7,1,'#729dab')}
 r(11,5,12,4,ink);r(12,5,10,3,colors[index%5]);r(14,5,1,3,cream);
}
