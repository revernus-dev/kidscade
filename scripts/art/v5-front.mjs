// Static front outfit studies, registered to the two original 688 x 1080 poses.
export const codes=['000000000','110111000'];
const ink='#361928',gold='#ffce59',ivory='#fff4cb';
export function front(c,v4,index,study=true){
 if(!v4.ready || ![0,1].includes(index))throw Error('V4 기본형을 준비해 주세요');
 v4.render(c,v4.decode(codes[index]),v4.motionPose('stand',0));
 if(!study)return;
 if(!index){
  // Retain the existing fabric shading and isolate the blue dye.
  const pixels=c.getImageData(150,590,380,240),a=pixels.data;
  for(let i=0;i<a.length;i+=4){
   const blue=a[i+2]-Math.max(a[i],a[i+1]);
   if(blue<18)continue;
   a[i+1]+=blue*.53;a[i+2]-=blue*.24;
  }
  c.putImageData(pixels,150,590)
 }
 c.save();c.scale(2,2);c.lineJoin='round';c.lineCap='round';
 function paint(d,fill,edge=ink,w=2.3){
  const p=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(p)}
 }
 function line(d,color,w=1.5){paint(d,null,color,w)}
 function oval(x,y,r,h,color,stroke=ink,w=1.7){
  c.beginPath();c.ellipse(x,y,r,h,0,0,Math.PI*2);
  c.fillStyle=color;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke()}
 }
 function shade(y,end,...colors){
  const g=c.createLinearGradient(0,y,0,end);
  colors.forEach((k,i)=>g.addColorStop(i/(colors.length-1),k));return g
 }
 function star(x,y,s){
  c.save();c.translate(x,y);c.scale(s,s);
  paint('M0 -9 L3 -3 L9 -2 L4 2 L5 8 L0 5 L-6 8 L-5 2 L-9 -2 L-3 -3Z',gold,'#6e3026',1.5);
  line('M-5 -1 L-2 -2 L0 -6',ivory);c.restore()
 }
 function flower(x,y,size){
  c.save();c.translate(x,y);c.scale(size,size);
  for(let j=0;j<5;j++){
   oval(0,-5,3.6,4.6,ivory,'#943e4d',1.15);c.rotate(Math.PI*2/5)
  }
  oval(0,0,3.8,3.8,gold,'#963935',1);c.restore()
 }
 if(!index){
  // Cross-body field pouch. Twin piping, folded flap and brass snap.
  line('M126 328 Q156 356 194 373',ink,13);
  line('M126 328 Q156 356 194 373','#ba5732',9);
  line('M125 325 Q158 354 195 370','#f6b45d',2);
  c.save();c.translate(194,385);c.scale(.9,.9);c.rotate(.13);
  paint('M-26 -16 Q-25 -23 -13 -23 H16 Q29 -22 29 -9 L28 11 Q28 23 15 24 H-15 Q-28 23 -28 12Z',shade(-20,24,'#8b3830','#cb6330','#8b3528'));
  paint('M-28 -14 Q-28 -22 -17 -22 H18 Q29 -22 29 -14 L26 -1 Q23 6 0 8 Q-24 6 -26 -1Z',shade(-22,8,'#ffcf69','#f49d39','#dc6826'));
  c.setLineDash([2,3]);line('M-23 -8 Q-24 2 0 4 Q23 1 24 -7','#fff1a9');c.setLineDash([]);
  paint('M-6 -4 H6 V10 Q0 17 -6 10Z','#9e4232');
  oval(0,6,3.5,3.5,gold);oval(-1,5,1,1,ivory,null);
  line('M-19 17 Q-14 20 13 18','#f59242',2);c.restore();
  // Ochre neckerchief.
  paint('M159 324 Q142 339 133 357 L146 355 L153 362 L165 327Z','#ee8527');
  paint('M124 314 Q148 326 165 320 Q189 302 215 310 L208 324 Q181 329 163 341 Q134 337 124 326Z',shade(310,341,'#ffe881','#ffb52d','#d56a26'));
  line('M131 320 Q149 330 161 326 M174 325 Q192 314 207 314',ivory,2.6);
  oval(163,330,9,10,'#e17c20');star(163,329,.85);
  star(223,219,1.05);star(237,211,.62);
 }else{
  // Strawberry walking cape over the cable knit.
  c.translate(-344,0);
  paint('M459 407 Q489 420 568 409 L580 441 Q569 458 509 458 Q470 457 447 444Z',ivory,ink,2);
  paint('M465 405 Q502 411 560 406 Q567 428 582 441 Q558 454 509 451 Q467 449 449 439 Q461 421 465 405Z',shade(406,450,'#782337','#be364f','#e3505f'));
  for(const x of [475,493,516,541,556]){
   const d=(x-515)*.22;line('M'+x+' 414 l'+d+' 29','#842839',3)
  }
  line('M456 436 Q509 453 574 439','#ffbd71',2.5);
  const cape='M476 319 Q450 327 435 360 Q449 375 473 374 Q495 374 511 348 Q536 387 589 363 Q578 329 551 320 Q511 344 476 319Z';
  paint(cape,shade(320,378,'#ffedbf','#fffbdf','#f5c588'));
  line('M441 357 Q474 384 508 343 M516 343 Q535 375 583 360','#d34a4c',2.5);
  line('M458 356 Q463 348 475 340 M562 353 Q552 343 545 340','#e8ac7a',2);
  paint('M508 341 L488 376 L500 372 L507 379 L513 345 L520 379 L528 371 L538 374 L518 339Z','#ba2648');
  for(const m of [-1,1]){
   c.save();c.translate(512,341);c.scale(m,1);
   paint('M2 -4 Q29 -24 25 1 Q28 19 0 6Z',shade(-12,11,'#ff9295','#e63c59','#ab233e'));
   line('M6 1 L16 -2','#9b1935',2);c.restore()
  }
  flower(512,342,1.15);flower(563,185,1);flower(615,197,.75);
  flower(558,429,.67);flower(547,434,.43);
 }
 c.restore()
}
