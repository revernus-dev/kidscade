import {front} from './v5-front.mjs';
export const names=['정면','왼쪽 앞','왼쪽','왼쪽 뒤','뒷면','오른쪽 뒤','오른쪽','오른쪽 앞'];
// Original artwork is registered to a 344 x 540 drawing space.
export function turn(c,v4,id,dir,source){
 if(!Number.isInteger(dir)||dir<0||dir>7)throw RangeError('direction');
 if(!dir)return front(c,v4,id);
 const girl=id===1, right=dir>4, view=Math.min(dir,8-dir);
 const side=view===2,rear=view>=3,straight=view===4;
 const ink='#351426',cream='#fff0c9',brown='#7c372f';
 c.clearRect(0,0,688,1080);c.save();c.scale(2,2);
 if(right){c.translate(344,0);c.scale(-1,1)}
 c.lineJoin=c.lineCap='round';
 function path(d,fill,edge=ink,w=3.6){
  const shape=new Path2D(d);
  if(fill){c.fillStyle=fill;c.fill(shape)}
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke(shape)}
 }
 function line(d,col,w){path(d,null,col,w)}
 function dot(x,y,a,b,col,edge=ink,w=3){
  c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=col;c.fill();
  if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function tint(y,end,...colors){
  const g=c.createLinearGradient(0,y,0,end);
  colors.forEach((col,i)=>g.addColorStop(i/(colors.length-1),col));return g
 }
 function cut(d,x,y,w,h,tx=x,ty=y,tw=w,th=h){
  c.save();c.clip(new Path2D(d));
  c.drawImage(source,x*2,y*2,w*2,h*2,tx,ty,tw,th);c.restore()
 }
 const cloth=girl?tint(330,418,'#b74b62','#ff94ab','#e65881','#983055'):tint(325,419,'#086778','#20a2ae','#11778c','#0a415c');
 const skin=tint(234,303,'#ffb38f','#ffdfc8','#ffe4cf');
 const hair=girl?['#492032','#753444','#b4685b','#ffb599']:['#51202c','#8d3932','#c26343','#ffb577'];
 function lock(d,y,end){
  path(d,tint(y,end,hair[0],hair[1],hair[2],hair[1],hair[0]))
 }
 function curls(){
  for(const m of [-1,1]){
   c.save();c.translate(175+(straight?0:15),0);c.scale(m,1);
   lock('M45 188 C130 190 88 249 118 268 C166 308 89 318 116 352 Q139 376 96 390 Q110 366 79 362 C21 352 92 283 45 264Z',190,385);
   lock('M20 211 C109 214 59 272 91 294 C132 322 69 345 97 376 Q67 387 43 372 Q8 365 20 324Z',214,387);
   line('M91 253 Q88 277 111 290 M84 310 Q95 318 84 328',hair[3],5);
   c.restore()
  }
 }
 const diagonal=view===1;
 if(girl)curls();
 dot(172,528,73,7,'#56372133',null);
 // The far foot recedes on every oblique view.
 {
  const spread=side?14:straight?27:25;
  for(const m of [-1,1]){
   c.save();c.translate(172+spread*m,!straight&&m<0?-7:0);

   path('M-15 426 H15 L14 483 H-14Z','#ffceb5');
   path('M-16 472 Q0 476 16 472 L16 506 H-16Z',girl?'#ffc3ac':'#fff6ed');
   if(!girl)line('M-14 478 Q0 481 14 478','#b9a3bc',2);
   if(straight)c.scale(m,1);
   if(!straight&&m===-1)c.scale(.91,1);
   const toe=straight?21:side?40:36;
   const shoe=girl?tint(491,524,'#bc6644','#763837','#492132'):tint(491,521,'#699cfd','#2454b0','#182b65');
   path('M-14 490 Q0 495 14 489 Q22 492 19 518 Q18 525 -'+toe+' 523 Q-'+(toe+6)+' 503 -17 499Z',shoe);
   line('M-'+(toe-2)+' 517 Q-8 521 16 515',girl?'#bc7955':'#f9f7ef',5);
   line('M-11 496 Q0 499 11 496',girl?'#e29d69':'#d6edff',3);
   if(!straight&&!girl)path('M-'+toe+' 516 Q-'+toe+' 501 -18 505 L-13 514Z','#f5f4ff','#233973',1.5);
   if(!straight&&!girl)line('M-24 507 l9 -2 M-19 501 l9 -2','#fff4e2',3);
   if(girl){
    line('M-14 503 Q-6 509 6 503','#56232b',4);
    line('M-14 501 Q-6 507 6 501','#ef9369',2);
    dot(7,502,2.7,2.7,'#ffca58',ink,1);
    line('M-10 511 Q0 513 12 510','#a95745',2)
   }else{
    path('M-5 504 Q1 508 12 502 L8 509 L-5 510Z','#f1effb','#142f72',1.2);
    line('M-13 482 H13 M-13 486 H13','#5375b4',1.5)
   }
   c.restore()
  }
  c.save();c.translate(172,0);c.scale(side?.74:straight?1:.93,1);
  if(girl){
   path('M-49 395 H48 L67 444 Q0 471 -67 444Z',cream);
   path('M-48 397 H48 L66 439 Q0 464 -66 439Z',tint(406,450,'#841e3d','#e4445b'));
   for(let i=-2;i<=2;i++)line('M'+i*18+' 412 l'+i*5+' 30','#902440',3);
   line('M-58 437 Q0 455 58 437','#ffcb77',2)
  }else{
   path('M-48 394 H48 L55 446 Q29 454 3 449 L0 433 L-2 449 Q-28 453 -55 447Z',tint(398,451,'#965340','#efc78e','#c48757'));
   line('M-52 440 Q-28 445 -6 442 M5 442 Q29 445 51 440','#925540',2);
   if(rear)path('M8 414 H39 L38 431 L23 436 L9 431Z','#ce925d','#82432d',2)
  }
  path('M-48 323 Q0 281 48 323 Q62 366 54 409 Q0 422 -54 409 Q-61 371 -48 323Z',cloth);
  line('M-52 400 Q0 411 52 400',girl?'#ab345a':'#07475f',3);
  if(girl){
   for(let x=-35;x<=35;x+=14){
    line('M'+x+' 375 q9 6 0 13 t0 14','#a83157',2);
    line('M'+(x+4)+' 375 q9 6 0 13 t0 14','#ffbdc5',2)
   }
  }
  if(diagonal&&!girl){
   path('M-49 365 Q-44 355 -15 360 L-4 381 Q-20 387 -52 383Z',cloth);
   line(right?'M10 312 L-48 383':'M-49 327 L27 386',ink,12);
   line(right?'M10 312 L-48 383':'M-49 327 L27 386','#c97738',7);
   path('M-55 305 Q-23 330 31 301 Q54 319 26 325 Q-3 329 -31 344 L-54 325Z',tint(302,343,'#ffea89','#ffa720','#d5611c'));
   line('M-48 315 Q-27 334 21 313',cream,3);
   dot(-32,334,8,9,'#ffb537');
  }else if(!girl){
   const strap=side?'M-30 315 L53 380':right?'M-37 322 L48 391':'M42 324 L-42 391';
   line(strap,ink,12);line(strap,'#b86130',7);line(strap,'#ffbc63',1.4);
   path('M-51 308 Q-65 341 -13 367 Q23 379 55 317 L34 293Z',cloth);
   line('M-41 333 Q-18 355 9 357','#66c4bd',3);
   path('M-48 305 Q0 326 49 309 L43 322 Q-9 344 -48 320Z','#ef9620');
   line('M-37 313 Q0 329 39 317','#ffdf78',4)
  }
  c.restore();
  for(const m of side?[1]:[-1,1]){
   if(girl&&!rear&&m===1)continue;
   c.save();c.translate((side?183:diagonal?165+m*53:172+m*61),0);c.scale(m,1);
   dot(7,411,15,17,'#ffceb1');line('M-2 422 l1 -7','#df826e',2);
   path('M-15 330 Q13 319 28 381 Q33 394 22 406 Q5 400 -9 408 Q-22 388 -15 330Z',cloth);
   path('M-12 392 Q3 383 26 392 L22 405 Q7 399 -9 407Z',girl?'#cb4565':'#16566f',ink,2);
   for(let j=0;j<4;j++)line('M'+(-6+8*j)+' 394 l-1 6','#ffedca66',1.6);
   line('M-10 395 Q4 388 24 395',girl?'#a9355d':'#0b415c',3);
   line('M-4 346 Q12 362 13 379',girl?'#ffbbbd':'#57cad0',5);
   if(girl)for(let j=0;j<3;j++)line('M'+(-11+7*j)+' 360 l6 26','#b53d5e',2);
   c.restore()
  }
  if(girl){
   path('M108 312 Q169 284 233 315 L257 363 Q176 391 89 363Z',tint(305,378,'#ffcd91','#fff6d6','#ffdea8'));
   line('M95 359 Q176 385 249 359','#c83952',3)
   line('M115 362 Q122 344 137 338 M229 359 Q210 343 201 327','#e1ae75',2.5);
   if(diagonal){
    path('M112 307 Q135 317 171 306 L172 322 Q145 334 111 322Z',tint(306,327,'#da4a68','#ff9fac','#c7365d'));
    for(let j=0;j<6;j++)line('M'+(117+j*10)+' 314 v8','#ffe4c888',2);
    c.save();c.translate(140,340);
    for(const sign of [-1,1]){
     c.save();c.scale(sign,1);
     path('M1 3 L8 32 L15 25 L25 27 L6 -2Z',tint(0,31,'#b72748','#e74854'),ink,2);
     path('M0 -5 Q29 -24 24 1 Q27 15 0 5Z',tint(-12,11,'#ff9a9c','#ea4056','#ad1c3c'),ink,2);
     line('M6 0 L16 -3','#a91d3d',2);c.restore()
    }
    for(let k=0;k<5;k++){dot(0,-5,3.8,5,cream,'#8f2436',1);c.rotate(Math.PI*.4)}
    dot(0,0,3.5,3.5,'#ffcb55',brown,1);c.restore()
   }
   if(side){
    path('M98 331 L110 320 Q122 336 112 345 L104 341 L99 357 L91 353Z','#cd3354');
    dot(105,334,4,5,cream,ink,1.5)
   }
  }else{
   // Fixed to the wearer's left hip, disappearing behind the far arm.
   const places=[0,188,206,144,130,0,0,118];
   if(dir===2){
    line('M153 327 Q175 343 203 380',ink,10);
    line('M153 327 Q175 343 203 380','#ca703a',6)
   }
   if(places[dir]){
    c.save();c.translate(places[dir],385);c.rotate(side?.14:-.04);c.scale(right?.66:rear?.74:1,.97);
    path('M-25 -11 Q-25 -21 -16 -21 H18 Q26 -21 26 -10 L24 14 Q24 21 15 21 H-17 Q-25 21 -25 13Z',tint(-20,21,'#f49c44','#a54c23','#76301f'));
    if(!rear){
     path('M-25 -14 Q-25 -21 -16 -21 H18 Q26 -21 26 -10 L23 0 Q3 12 -24 1Z',tint(-21,5,'#ffcb61','#e57423'));
     line('M-19 -3 Q0 6 18 -3','#ffe8a3',1.8);
     path('M-5 -4 H5 V10 Q0 14 -5 10Z','#a33320',ink,2);
     dot(0,5,3,3,'#ffda52',ink,1)
    }else line('M-18 -12 H18 V13 H-18Z','#efac62',2);
    c.restore()
   }
  }
 }
 // Face and hair.
 {
  const shift=straight?0:side?11:5;
  c.save();c.translate(shift,0);
  const cap='M70 239 Q59 173 137 151 Q221 124 264 198 Q296 264 232 294 Q178 322 104 290 Q69 279 70 239Z';
  lock(cap,138,310);
  if(diagonal){
   path('M88 210 Q69 232 78 275 Q83 311 138 305 Q178 305 203 273 L195 197Z',skin);
   for(const [x,w] of [[91,7],[137,11]]){
    const blush=c.createRadialGradient(x+3,280,1,x+3,280,12);
    blush.addColorStop(0,'#ff8279');blush.addColorStop(1,'#ffaaa000');
    dot(x+3,280,12,9,blush,null);
    if(girl)line('M'+(x-w)+' 265 q'+w+' -14 '+2*w+' 0',ink,4);
    else{
     dot(x,262,w,15,tint(246,276,'#291121','#642537','#ae6651'));
     dot(x-2,257,3,4,'#fff',null);dot(x+3,270,2,2,cream,null);
     line('M'+(x-w)+' 251 q'+w+' -10 '+(2*w+4)+' 2',ink,3)
    }
    line('M'+(x-w)+' 238 q'+w+' -6 '+(2*w)+' -2','#78312a',2.5)
   }
   line('M103 286 q6 6 12 -1','#a43444',2.7)
  }else if(side){
   path('M94 202 Q69 213 75 255 L68 267 L76 271 Q76 307 129 304 Q163 305 181 277 L188 206Z',skin);
   dot(101,278,12,6,'#ffab92',null);
   if(girl)line('M84 265 Q91 251 101 265',ink,4);
   else{
    dot(92,262,8,15,tint(248,275,ink,'#571d2a','#974e3e'));
    dot(89,256,3,4,'#fff',null);dot(94,269,2,2,'#ffda9b',null)
   }
   line('M77 284 q6 2 9 -3','#a93640',2);
   line('M84 240 q7 -5 15 0','#802f27',2)
  }
  if(!girl){
   for(const m of [-1,1]){
    if(!rear&&m<0)continue;
    c.save();c.translate(170,0);c.scale(m,1);
    lock('M0 150 Q61 135 84 184 Q103 209 119 190 Q119 219 94 220 Q111 243 112 221 Q121 246 94 257 L99 271 Q76 272 63 245 Q67 268 46 288 Q48 251 5 238Z',140,280);
    line('M35 164 Q74 170 85 199 M57 177 L70 188',hair[3],6);
    c.restore()
   }
  }
  if(rear&&!girl){
   for(let j=-2;j<=2;j++){
    c.save();c.translate(163+j*27,Math.abs(j)*-7);c.rotate(j*.04);
    lock('M-19 192 Q-36 247 -5 283 L-4 270 Q6 294 21 296 Q10 270 23 230 L18 183Z',174,295);
    c.restore()
   }
  }
  lock(!rear?'M163 149 Q57 157 60 239 Q79 238 101 205 Q105 234 133 245 L127 228 Q139 254 174 260 Q182 231 201 219 Q219 236 260 234 Q248 139 163 149Z':'M76 220 Q94 139 170 145 Q244 144 265 217 Q235 266 184 242 L193 255 Q158 254 139 238 Q132 256 93 257 L101 238 L78 250Z',137,258);
  for(let j=-2;j<=2;j++){
   c.save();c.translate(160+j*31,166+j*j*5);c.rotate(-j*.29);
   line('M-10 13 l6 -6 l-2 10 l10 -9 l-4 7 l10 -6',hair[3],3);c.restore()
  }
  if(!girl){
   // Reuse the original crown, then articulate the lower locks.
   cut('M40 104 H305 V214 L287 221 L251 207 Q214 202 192 188 Q176 219 162 209 Q128 193 119 212 L91 214 Q64 233 46 210Z',0,90,320,150);
   for(const [u,v,r] of (!rear?[[142,175,-.24],[192,172,-.42],[226,181,-.45]]:[[113,174,.28],[158,164,.04],[206,170,-.38]])){
    c.save();c.translate(u,v);c.rotate(r);
    lock('M0 0 Q-32 39 9 69 Q2 55 8 52 Q19 72 38 69 Q20 56 20 30 Q20 7 0 0Z',0,70);
    path('M-5 14 L1 6 L3 12 L8 10 L2 24 L0 18 L-6 26Z',hair[3],null);
    line('M-4 32 Q-3 47 4 56 M13 29 Q16 46 24 53',hair[0]+'88',2);
    c.restore()
   }
  }
  if(!girl&&!rear&&!right){
   for(const [x,y,r] of [[162,220,9],[177,213,6]]){
    c.save();c.translate(x,y);c.scale(r/9,r/9);
    path('M0 -9 L3 -3 L9 -2 L4 2 L5 8 L0 5 L-6 8 L-5 2 L-9 -2 L-3 -3Z','#ffce59',brown,1.5);c.restore()
   }
  }
  if(!straight){
   const ex=diagonal?181:side?155:90;
   dot(ex,269,17,20,'#ffd6bc');line('M'+(ex-7)+' 269 q16 -14 10 5','#ed886f',5)
  }
  c.restore();
  if(girl){
   lock('M165 144 C284 123 256 238 284 266 Q323 309 276 326 Q257 341 285 368 Q237 378 231 340 Q228 367 204 376 Q217 332 198 316 Q174 292 190 258 Q222 190 165 144Z',143,375);
   lock('M206 156 Q248 161 262 223 Q270 260 295 287 Q264 279 251 245 Q239 214 235 214 Q241 232 230 259 Q227 233 214 216 Q194 191 206 156Z',150,270);
   line('M227 178 Q249 202 251 234 M236 195 l5 -3 l-1 11 l6 -6',hair[3],4);
   line('M202 182 Q233 199 227 243 Q224 266 254 287 Q267 302 239 317 Q224 333 244 355',hair[0],3);
   line('M227 180 Q246 209 245 231 M229 249 Q238 268 251 275 M244 340 Q248 357 261 360',hair[1],5);
   line('M213 168 Q242 185 242 216 M247 246 Q246 269 266 284 M261 311 Q246 318 247 334',hair[3],5)
  }
  if(girl&&!rear){
   lock('M170 152 Q126 153 100 194 Q98 225 140 244 Q121 216 140 193 Q133 236 185 252 Q166 222 173 193 Q190 226 217 236 Q194 163 170 152Z',142,248);
   line('M114 187 l8 -8 l-3 12 l9 -9 M146 174 l10 -7 l-2 13 l10 -6 M166 173 l8 10',hair[3],4);
   line('M118 200 Q109 211 128 232 M163 192 Q147 220 171 239',hair[0],2)
  }
  if(girl&&(side||diagonal)){
   // The near arm and sleeve sit in front of the long hair.
   c.save();c.translate(diagonal?34:0,0);
   dot(186,411,15,17,'#ffccb0');line('M178 423 l1 -7','#df826e',2);
   path('M169 361 Q189 347 203 366 Q218 392 202 405 Q188 397 170 406 Q160 390 169 361Z',cloth);
   for(let j=0;j<4;j++)line('M'+(173+j*8)+' 365 q-4 13 1 25','#be4763',2);
   line('M169 395 Q187 387 204 395','#982c48',4);c.restore()
  }
  if(girl&&rear){
   const x=straight?0:30;
   c.save();c.translate(x,0);
   lock('M170 147 C106 145 96 215 119 253 C144 301 87 313 122 356 Q141 378 164 366 Q142 347 168 329 Q167 382 219 379 C196 356 240 340 216 307 C197 272 233 250 222 198 Q210 146 170 147Z',145,369);
   line('M161 163 Q129 198 148 239 Q161 269 142 303 M185 169 Q211 197 193 248 Q182 280 206 316 Q214 329 201 345',hair[0],3);
   line('M133 193 l4 -8 l-1 12 l10 -10 M158 186 L166 179 L163 194 L179 182 M194 185 l6 7 M133 305 Q121 322 132 339 M187 315 Q194 329 185 338',hair[3],5);
   c.restore()
  }
  if(girl&&straight){
   c.save();c.translate(345,0);c.scale(-1,1);
   lock('M173 146 C287 133 246 230 285 265 Q323 310 275 326 Q257 341 285 368 Q237 378 231 340 Q228 367 209 375 Q237 331 215 309 Q197 292 210 241 Q227 184 173 146Z',144,380);
   line('M246 239 Q246 269 266 284 M261 311 Q246 318 247 334',hair[3],5);
   c.restore()
  }
  if(girl&&rear){
   // Short S curls break the continuous highlight across the back.
   c.save();c.translate(straight?0:27,0);
   for(const m of [-1,1]){
    c.save();c.translate(172,0);c.scale(m,1);
    lock('M3 147 Q64 151 71 208 C78 249 39 257 57 291 Q33 269 43 236 Q25 254 37 279 Q2 248 25 213 Q31 178 3 147Z',141,274);
    line('M31 168 Q63 200 46 228',hair[1],3);
    path('M34 192 L40 184 L41 194 L48 189 L46 205 L43 199 L39 206Z',hair[3],null);
    lock('M61 257 Q53 281 74 295 C103 332 59 339 84 364 Q45 356 63 327 Q76 311 57 294 Q48 274 61 257Z',248,351);
    line('M73 303 Q84 314 76 326',hair[3],3);
    c.restore()
   }
   c.restore()
  }
  // The sprout and bow are positioned separately from the head.
  if(girl){
   cut('M150 110 H224 V139 L188 139 L186 152 H178 L178 138 H150Z',150,110,74,44);
   if(!right&&!straight){
    const x=diagonal?178:side?155:77;
    c.save();c.translate(x,176);
    path('M50 24 Q70 -4 84 1 Q98 5 94 41 L82 48 L101 65 L74 79 L51 46 L39 79 L9 65 L24 46 Q-1 45 3 16 Q7 -10 50 24Z',cream);
    cut('M50 24 Q70 -4 84 1 Q98 5 94 41 L82 48 L101 65 L74 79 L51 46 L39 79 L9 65 L24 46 Q-1 45 3 16 Q7 -10 50 24Z',188,168,104,83,0,0,104,83);
    c.restore()
   }
  }
 }
 c.restore()
}
