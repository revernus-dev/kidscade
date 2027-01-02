// Original adaptive score. One pulse keeps short classroom scenes in time.
export const sceneFor = {
 '출석 확인':'class','첫 수업':'class','발표 기회':'class','마지막 교시':'class',
 '숙제 채점':'pencil','수학 채점':'pencil','알림장 검사':'pencil',
 '종이비행기':'chase','칠판 지우기':'chase','우유 배달':'chase',
 '시험 감독':'sneak','분실물 찾기':'sneak','졸음 퇴치':'sleep',
 '짝꿍 정하기':'play','쉬는 시간':'play','교실 한쪽':'play',
 '급식 배식':'lunch','점심시간':'lunch','하교 준비':'home','종례 선물':'home'
};
const pulse=60/108/2;
// Scale degrees relative to D, rests marked with a dot. Two bars per phrase.
const parts={
 class: ['keys',  '2.4.65.3','1.2.4..0', '10001000'],
 pencil:['pluck', '2.120.4.','3.2..10.', '10101010'],
 chase: ['pluck', '024.6542','134.3214', '10110110'],
 sneak: ['wood',  '0..2..1.','...43.1.', '10010010'],
 sleep: ['soft',  '4...3.2.','1...0...', '10000000'],
 play:  ['bell',  '4.6.5..2','3..1.24.', '10010100'],
 lunch: ['wood',  '2..42.0.','1.3..21.', '10100100'],
 home:  ['keys',  '6.54.2.4','3.1.20..', '10101000'],
 end:   ['bell',  '024.6.54','2.1.0...', '10001000']
};
const scale=[62,64,66,67,69,71,73];
const harmony=[[38,54,57],[35,50,54],[31,47,54],[33,49,55]];
const voices={
 keys:['sine',.40,.020,.18],pluck:['triangle',.17,.006,.09],
 wood:['sine',.13,.006,.34],soft:['sine',.76,.085,0],
 bell:['sine',.59,.008,.23],bass:['triangle',.28,.016,0]
};
function note(ctx,out,t,midi,voice,level){
 const [type,length,attack,bright]=voices[voice];
 const hz=440*2**((midi-69)/12);
 for(const partial of bright?[1,2]:[1]){
  const osc=ctx.createOscillator(),env=ctx.createGain();
  osc.type=partial===1?type:'sine';
  osc.frequency.value=hz*(partial===1?1:voice==='bell'?3.01:2);
  env.gain.setValueAtTime(0,t);
  env.gain.linearRampToValueAtTime(level*(partial===1?1:bright),t+attack);
  env.gain.exponentialRampToValueAtTime(.0001,t+length);
  osc.connect(env).connect(out);osc.start(t);osc.stop(t+length+.015);
 }
}
export function playBeat(ctx,out,scene,beat,t){
 const [voice,a,b,rhythm]=parts[scene],slot=beat%8,bar=Math.floor(beat/8);
 const chord=scene==='end'?(bar?0:3):bar%4;
 const [root,third,fifth]=harmony[chord];
 const phrase=bar%2?b:a;
 if(rhythm[slot]==='1'){
  note(ctx,out,t,root+(slot===4?7:0),'bass',.135);
  if(scene!=='sleep'&&scene!=='end')note(ctx,out,t,slot%4?76:64,'wood',.023);
 }
 if(slot===0||slot===4){
  const offset=scene==='lunch'?.125:0;
  note(ctx,out,t+offset,third,'soft',.067);
  note(ctx,out,t+offset+.027,fifth,'soft',.052);
 }
 if(phrase[slot]!=='.'){
  const pitch=scale[+phrase[slot]]+(scene==='sleep'?-12:0);
  note(ctx,out,t+((slot%2&&scene==='lunch')?.045:0),pitch,voice,.142);
 }
}
export function classroomMusic(){
 const key='teacher_classroom_volume_v1';
 let ctx,master,bus,scene='',timer=null,beat=0,at=0,level=42;
 let muted=!!window.KidscadeGame?.state?.().muted;
 const rest=document.getElementById('rest'),slider=document.getElementById('musicVolume');
 try{
  const raw=localStorage.getItem(key);
  if(raw!==null&&Number.isFinite(+raw))level=Math.min(100,Math.max(0,+raw));
 }catch{}
 function allowed(){return scene&&!muted&&level>0&&!rest.open&&!document.hidden}
 function disconnect(){
  clearInterval(timer);timer=null;
  if(!bus)return;
  const old=bus;bus=null;
  old.gain.setTargetAtTime(0,ctx.currentTime,.035);
  setTimeout(()=>old.disconnect(),220);
 }
 function schedule(){
  if(!bus||ctx.state!=='running')return;
  const now=ctx.currentTime;
  if(at<now)at=now+.015;
  while(at<now+.14){
   if(scene==='end'&&beat>=16){clearInterval(timer);timer=null;return}
   playBeat(ctx,bus,scene,beat++,at);at+=pulse;
  }
 }
 function sync(){
  if(!allowed()){disconnect();return}
  try{
   if(!ctx){
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    ctx=new Audio();master=ctx.createGain();master.gain.value=0;master.connect(ctx.destination);
   }
   if(ctx.state!=='running')ctx.resume().catch(()=>{});
   master.gain.setTargetAtTime(level/100,ctx.currentTime,.03);
   if(bus||scene==='end'&&beat>=16)return;
   bus=ctx.createGain();bus.gain.value=0;bus.connect(master);
   bus.gain.setTargetAtTime(1,ctx.currentTime,.035);
   at=ctx.currentTime+.018;
   schedule();timer=setInterval(schedule,55);
  }catch{disconnect()}
 }
 function volume(){
  slider.value=level;
  document.getElementById('musicValue').textContent=level?level+'%':'꺼짐';
 }
 volume();
 slider.oninput=()=>{
  level=Number(slider.value);volume();
  try{localStorage.setItem(key,String(level))}catch{}
  sync();
 };
 document.addEventListener('kidscade:mute-changed',e=>{muted=!!e.detail.muted;sync()});
 document.addEventListener('visibilitychange',sync);
 rest.addEventListener('close',sync);
 window.addEventListener('pagehide',disconnect);
 window.addEventListener('pageshow',sync);
 return {
  scene(name){
   if(scene!==name){
    disconnect();scene=name;beat=0;
   }
   sync();
  },
  sync,
  feedback(ok){
   if(!allowed()||!bus)return;
   const t=ctx.currentTime+.01;
   if(ok){note(ctx,bus,t,74,'bell',.11);note(ctx,bus,t+.096,81,'bell',.085)}
   else{note(ctx,bus,t,59,'keys',.10);note(ctx,bus,t+.14,57,'keys',.09)}
  }
 };
}
