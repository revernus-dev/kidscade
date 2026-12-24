import factory from '../vendor/Box2D.js';
import {createLab,limit} from './world.mjs';
const $=id=>document.getElementById(id);
const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d');
const hint=$('hint');
async function launch(){
  const b=await factory({locateFile:f=>new URL('../vendor/'+f,import.meta.url).href});
  let lab=createLab(b),free=lab,drive=0;
  let beltX=11,beltY=6,automatic=false;
  function configure(){
    lab.setAutomatic(automatic);
    $('auto').textContent=automatic?'자동 급수 끄기':'자동 급수 켜기';
    $('auto').setAttribute('aria-pressed',String(automatic));
    $('demo').disabled=automatic;
    $('demo').textContent=automatic?'센서 실험 중':(drive?'▶ 물과 모래 자동 투입':'두 장치 함께 실험');
  }
  $('auto').onclick=()=>{
    automatic=!automatic;
    bursts=[];
    configure();
    if(automatic)choose(true);
    hint.textContent=automatic?'모래 24개를 투입해 보세요. 벨트가 비면 물이 멈춰요.':'직접 물을 부어 보세요.';
    draw();
  };
  $('feed').onclick=()=>{
    resume();
    next=0;
    bursts=[{...burst(beltX,true),remaining:8}];
  };
  function relocate(){
    if(!drive||lab.count())return;
    beltX=Number($('horizontal').value);
    beltY=11-Number($('height').value);
    switchMode(drive);
  }
  $('horizontal').onchange=$('height').onchange=relocate;
  const lesson=$('lesson').textContent;
  let rate=1;
  let material=false,plank=false,paused=false,pointer=null,x=5.3,bursts=[];
  const guide='실험판을 누르거나 손가락으로 움직여 봐요. 바로 위에서 재료가 떨어져요.';
  hint.textContent=guide;
  function choose(value){
    material=value;
    for(const id of ['salt','honey','soil','oil','rock','lava','seed'])$(id).setAttribute('aria-pressed',String(value===id));
    $('water').setAttribute('aria-pressed',String(value===false));
    $('sand').setAttribute('aria-pressed',String(value===true));
  }
  $('water').onclick=()=>choose(false);
  $('sand').onclick=()=>choose(true);
  $('salt').onclick=()=>choose('salt');
  $('honey').onclick=()=>choose('honey');
  $('soil').onclick=()=>choose('soil');
  $('oil').onclick=()=>choose('oil');
  for(const id of ['rock','lava','seed'])$(id).onclick=()=>choose(id);
  function displaySun(){
    const on=lab.stats().sunlight;
    $('sun').textContent=on?'☀ 햇빛 켜짐':'☾ 햇빛 꺼짐';
    $('sun').setAttribute('aria-pressed',String(on));
  }
  $('sun').onclick=()=>{
    lab.setSun(!lab.stats().sunlight);
    displaySun();
    draw();
  };
  function example(garden){
    if(lab.count()||lab.blocks.length){
      hint.textContent='재료를 비운 뒤 시작해 주세요.';
      return;
    }
    next=0;
    const add=(kind,delay,remaining)=>({...burst(8,kind),delay,remaining});
    bursts=[add(garden?'soil':false,0,24),add(garden?'seed':'lava',44,1),add(garden?'seed':'lava',47,1)];
    if(garden)bursts.push(add(false,24,14));
    choose(garden?'seed':'lava');
    climate(false,false);
    hint.textContent=garden?'흙과 물을 넣은 뒤 씨앗 6개를 심어요. 싹이 나면 햇빛을 바꿔 보세요.':'용암 6개가 식으면 회색 돌이 돼요. 물의 온도도 살펴보세요.';
  }
  $('volcano').onclick=()=>example(false);
  $('sprouting').onclick=()=>example(true);
  function climate(hot,cold,freeze=false){
    lab.climate(hot,cold,freeze);
    $('freeze').setAttribute('aria-pressed',String(freeze));
    $('heat').setAttribute('aria-pressed',String(hot));
    $('cool').setAttribute('aria-pressed',String(cold));
    draw();
  }
  $('heat').onclick=()=>climate(!lab.stats().heater,lab.stats().cooler);
  $('cool').onclick=()=>climate(lab.stats().heater,!lab.stats().cooler,lab.stats().freezer);
  $('freeze').onclick=()=>climate(false,lab.stats().cooler,!lab.stats().freezer);
  function mix(kind){
    if(lab.count()||lab.blocks.length){
      hint.textContent='재료 비우기를 누른 뒤 시작해 주세요.';
      return;
    }
    next=0;
    choose(false);
    bursts=[4,8,12].flatMap(at=>[
      {...burst(at,kind),remaining:30},
      {...burst(at,false),remaining:70,delay:30}
    ]);
    climate(false,false);
    hint.textContent=kind==='oil'?'노란 기름 위에 물을 부었어요. 어느 쪽이 더 높이 모이나요?':'흙에 물을 부었어요. 물에 닿은 흙이 짙은 진흙으로 바뀌는지 살펴보세요.';
  }
  $('layers').onclick=()=>mix('oil');
  $('garden').onclick=()=>mix('soil');
  $('cycle').onclick=()=>{
    if(lab.count()||lab.blocks.length){
      hint.textContent='재료를 비운 뒤 물 순환 실험을 시작해 주세요.';
      return;
    }
    choose(false);
    next=0;
    bursts=[{...burst(7.7,false),remaining:12}];
    climate(true,true);
    hint.textContent='주황색 바닥에서 물이 기화하고 파란 천장에서 다시 물방울이 돼요.';
  };
  $('target').onclick=()=>{
    plank=!plank;
    if(placing)startPlacement();else draw();
    $('target').textContent='조작 대상 · '+(plank?'시소':'물레방아');
  };
  let placing=false,preview=null;
  const selected=()=>plank?lab.plank:lab.wheel;
  function cancelPlacement(){
    placing=false;
    $('single').disabled=false;
    preview=null;
    pointer=null;
    $('place').setAttribute('aria-pressed','false');
    $('place').textContent='장치 옮기기';
    hint.textContent=guide;
  }
  function startPlacement(){
    paused=true;
    pointer=null;
    bursts=[];
    placing=true;
    $('single').disabled=true;
    const p=selected().GetPosition();
    preview={x:p.x,y:p.y};
    $('pause').textContent='계속하기';
    $('place').setAttribute('aria-pressed','true');
    $('place').textContent='배치 취소';
    hint.textContent='놓을 곳을 누르거나 끌어 봐요. 방향키와 Enter도 쓸 수 있어요.';
    canvas.focus({preventScroll:true});
    draw();
  }
  function commit(){
    const {x,y}=preview;
    const reason=lab.placementError(selected(),x,y);
    if(reason){hint.textContent=reason;draw();return;}
    lab.moveMachine(selected(),x,y);
    resume();
    draw();
  }
  $('place').onclick=()=>placing?resume():startPlacement();
  canvas.onkeydown=e=>{
    if(!placing)return;
    const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
    if(e.key==='Escape')return resume();
    if(e.key==='Enter')return commit();
    if(!delta)return;
    e.preventDefault();
    preview.x=Math.min(16,Math.max(0,preview.x+delta[0]*.25));
    preview.y=Math.min(10,Math.max(0,preview.y+delta[1]*.25));
    draw();
  };
  function switchMode(value){
    if(placing)cancelPlacement();
    if(drive)lab.dispose();
    drive=value;
    lab=drive?createLab(b,undefined,drive,beltX,beltY):free;
    if(!drive)automatic=false;
    $('controls').hidden=!drive;
    $('mode').textContent=drive?'수력 공장':'자유 실험';
    $('gauge').textContent=drive?'드럼 회전':'시소 기울기';
    $('forces').hidden=!!drive;
    $('elements').hidden=$('thermal').hidden=!!drive;
    climate(lab.stats().heater,lab.stats().cooler,lab.stats().freezer);
    $('horizontal').value=beltX;
    $('height').value=11-beltY;
    bursts=[];pointer=null;plank=false;next=0;
    resume();choose(automatic);
    $('factory').textContent=drive?'자유 실험 복귀 · 공장 비움':'⚙ 수력 공장 열기';
    $('factory').setAttribute('aria-pressed',String(!!drive));
    $('ratio').hidden=!drive;
    $('ratio').textContent='기어 '+drive+'배 · 변경 시 비움';
    $('place').hidden=$('target').hidden=!!drive;
    $('target').textContent='조작 대상 · 물레방아';
    configure();
    $('lesson').textContent=drive?'물레방아와 드럼은 반대로 돌아요. 기어를 2배로 바꾸면 드럼이 두 배 빠르게 돌아요. 모래도 두 배 멀리 갈까요?':lesson;
    hint.textContent=automatic?'모래 24개를 투입해 보세요.':drive?'자동 투입을 누른 뒤 물을 반대편에 부어 보세요. 모래는 벨트 위에 직접 뿌릴 수 있어요.':guide;
    draw();
  }
  $('factory').onclick=()=>switchMode(drive?0:1);
  $('ratio').onclick=()=>switchMode(drive===1?2:1);
  $('clear').onclick=()=>{
    if(drive)return switchMode(drive);
    const positions=[lab.wheel,lab.plank].map(body=>{
      const p=body.GetPosition();
      return [p.x,p.y];
    });
    const sunny=lab.stats().sunlight;
    lab.dispose();
    hint.textContent=guide;
    free=lab=createLab(b,positions);
    lab.setSun(sunny);
    displaySun();
    climate(false,false);
    next=0;
    pointer=null;
    bursts=[];
    resume();
    draw();
  };
  function resume(){
    if(placing)cancelPlacement();
    paused=false;
    $('pause').textContent='일시 정지';
  }
  $('pause').onclick=()=>{
    if(paused)return resume();
    paused=true;
    pointer=null;
    $('pause').textContent='계속하기';
  };
  $('slow').onclick=()=>{
    rate=rate===1 ? .25 : 1;
    $('slow').setAttribute('aria-pressed',String(rate!==1));
    $('slow').textContent=rate===1?'느리게':'¼배속';
  };
  $('single').onclick=()=>{
    if(placing)return;
    paused=true;
    pointer=null;
    $('pause').textContent='계속하기';
    tick();
    draw();
  };
  $('reset').onclick=()=>location.reload();
  function burst(at,grain){
    resume();
    return {at,grain,remaining:25};
  }
  $('demo').onclick=()=>{
    if(drive){
      next=0;
      bursts=[{...burst(2.7,false),remaining:50},{...burst(beltX,true),delay:10,remaining:8}];
      return;
    }
    next=0;
    bursts=[burst(lab.wheel.GetPosition().x+1.3,false),burst(lab.plank.GetPosition().x-1.7,true)];};
  function push(dir){
    resume();
    lab.push(selected(),dir);
    hint.textContent=(plank?'시소':'물레방아')+'를 밀었어요. 주변의 물과 모래가 어디로 움직이나요?';
  }
  $('ccw').onclick=()=>push(-1);
  $('cw').onclick=()=>push(1);
  $('pool').onclick=()=>{
    if(lab.count()||lab.blocks.length){
      hint.textContent='재료 비우기를 누른 뒤 물을 채워 주세요.';
      return;
    }
    next=0;
    bursts=[1,5.6,7.7,10,15].map(at=>({...burst(at,false),remaining:60}));
    hint.textContent='물을 채우는 중이에요. 입자 900개가 되면 블록을 넣어 보세요.';
  };
  function block(heavy){
    resume();
    const ok=lab.dropBlock(heavy?8.4:7.1,heavy);
    hint.textContent=ok?'물속에서 블록이 멈추는 높이를 비교해 보세요.':
      lab.blocks.length>=6?'블록은 6개까지예요. 재료를 비워 주세요.':'블록이 내려갈 자리가 생기면 다시 눌러 주세요.';
  }
  $('light').onclick=()=>block(false);
  $('heavy').onclick=()=>block(true);
  function side(dir){bursts=[burst(selected().GetPosition().x+dir*(plank?1.7:1.3),material)];}
  $('left').onclick=()=>side(-1);
  $('right').onclick=()=>side(1);
  function move(e){
    if(e.pointerId!==pointer)return;
    const rect=canvas.getBoundingClientRect();
    if(placing){
      preview={x:(e.clientX-rect.left)*16/rect.width,y:(e.clientY-rect.top)*10/rect.height};
      draw();
      return;
    }
    x=Math.max(.65,Math.min(15.35,(e.clientX-rect.left)*16/rect.width));
  }
  canvas.onpointerdown=e=>{
    if(pointer!==null)return;
    if(!placing)resume();
    bursts=[];
    pointer=e.pointerId;
    canvas.setPointerCapture(pointer);
    move(e);
    if(placing)return;
    pour(x,material);
    next=5;
  };
  canvas.onpointermove=move;
  canvas.onlostpointercapture=canvas.onpointercancel=canvas.onpointerup=e=>{
    if(pointer!==e.pointerId)return;
    if(placing&&e.type==='pointerup'){move(e);commit();}
    pointer=null;
  };
  function pour(at,grain){
    if(!lab.pour(at,grain))hint.textContent=lab.count()<limit?'블록 옆의 빈 곳에 부어 주세요.':'실험판이 가득 찼어요. 초기화하면 다시 시작할 수 있어요.';
  }
  let next=0;
  function tick(){
    if(--next<=0){
      next=5;
      if(pointer!==null)pour(x,material);
      bursts=bursts.filter(r=>{if(r.delay>0){r.delay--;return true;}pour(r.at,r.grain);return --r.remaining>0;});
    }
    lab.step();
  }
  const c=ctx;
  c.scale(80,80);
  function circle(x,y,r,color){
    c.fillStyle=color;
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  }
  function machine(body,w,rotor){
    const {x,y}=body.GetPosition();
    c.save();c.translate(x,y);
    c.fillStyle='#34556d';
    c.fillRect(-.78,9.61-y,1.56,.14);
    c.beginPath();c.moveTo(-.64,9.75-y);c.lineTo(0,-.2);c.lineTo(.64,9.75-y);c.fill();
    c.rotate(body.GetAngle());
    for(let i=0;i<(rotor?2:1);i++){
      c.fillStyle=rotor?'#64e4c6':'#ffa775';
      c.fillRect(-w,-.11,2*w,.22);
      c.fillStyle=rotor?'#b5fff1':'#ffdbb1';
      c.fillRect(-w,-.11,2*w,.045);
      c.fillStyle='#123044';
      for(let j=-w+.15;j<w;j+=.3)c.fillRect(j,-.1,.025,.07);
      c.rotate(Math.PI/2);
    }
    circle(0,0,.31,'#c4e2eb');circle(0,0,.2,'#24445c');circle(0,0,.085,'white');
    c.restore();
  }
  function conveyor(){
    const drum=lab.rollers[0],angle=drum.GetAngle();
    c.fillStyle='#486781';c.fillRect(6.6,2.25,.2,7.5);
    const state=lab.sensor();
    $('horizontal').disabled=$('height').disabled=lab.count()>0;
    const status=state.water>=450?'급수 소진':lab.count()>=1200?'실험판 가득 참':state.open?'열림':'닫힘';
    const message=automatic?'모래 '+state.detected+'개 감지 · 밸브 '+status+' · 급수 '+state.water+'/450':'수동 급수 · 자동 급수를 켜고 모래를 넣어 보세요.';
    if($('reading').textContent!==message)$('reading').textContent=message;
    c.strokeStyle='#88b6cd';c.lineWidth=.06;
    c.beginPath();c.moveTo(4,5.6);c.lineTo(beltX-2.72,beltY);c.stroke();
    c.fillStyle='#bde3f1';
    c.fillText('물 ↓',2.7,1.6);c.fillText('모래 ↓',beltX,1.6);
    circle(2.7,.55,.22,state.open?'#53f8b4':'#8697aa');
    c.save();c.translate(beltX-11,beltY-6);
    if(automatic){
      c.fillStyle=state.detected?'#63fadd66':'#ffa84035';
      c.fillRect(7.94,5.3,6.12,.36);
    }
    c.fillStyle='#33536e';c.fillRect(7.94,5.66,6.12,.68);
    c.fillStyle='#ffc778';
    const offset=((angle*.34)%.4+.4)%.4;
    for(let i=8+offset;i<13.96;i+=.4)c.fillRect(i,5.66,.12,.1);
    for(const x of [8.28,13.72]){
      circle(x,6,.32,'#ffc778');circle(x,6,.22,'#14283c');
      circle(x+.15*Math.cos(angle),6+.15*Math.sin(angle),.06,'white');
    }
    c.fillStyle='#bde3f1';

    c.fillText('기어 ×'+drive,8.55,7.25);
    c.fillText(Math.abs(drum.GetAngularVelocity())<.05?'정지':drum.GetAngularVelocity()>0?'운반 →':'← 운반',11.8,7.25);
    c.restore();
  }
  function draw(){
    c.clearRect(0,0,16,10);
    c.strokeStyle='#284256';c.lineWidth=.015;
    c.beginPath();
    for(let i=1;i<16;i++){c.moveTo(i,0);c.lineTo(i,10);c.moveTo(0,i);c.lineTo(16,i);}
    c.stroke();
    c.strokeStyle='#29465e';c.lineWidth=.5;c.strokeRect(0,0,16,10);
    c.font='bold .5px system-ui';c.textAlign='center';
    if(!drive&&!placing){
      const pivot=selected().GetPosition();
      const arm=plank?1.7:1.3;
      c.fillStyle=material==='oil'?'#faff39':material==='soil'?'#ce925e':material===true?'#ffce76':material==='salt'?'white':material==='honey'?'#ff952c':'#76d9ff';
      for(const dir of [-1,1]){
        const dx=pivot.x+arm*dir;
        c.beginPath();c.moveTo(dx-.16,.39);c.lineTo(dx+.16,.39);
        c.lineTo(dx,.64);c.fill();
      }
    }
    const state=lab.stats();
    if(!drive&&!state.sunlight){c.fillStyle='#080e2855';c.fillRect(.25,.25,15.5,9.5);}
    if(state.freezer){c.fillStyle='#88daff55';c.fillRect(.25,8.55,15.5,1.2);}
    if(state.heater){c.fillStyle='#ff733353';c.fillRect(.25,8.55,15.5,1.2);}
    if(state.cooler){c.fillStyle='#55bbff44';c.fillRect(.25,.25,15.5,1.4);}
    machine(lab.wheel,1.9,true);
    if(drive)conveyor();else machine(lab.plank,2.7,false);
    const p=selected().GetPosition();
    c.strokeStyle='#fff';c.lineWidth=.04;
    c.beginPath();c.arc(p.x,p.y,.45,0,Math.PI*2);c.stroke();
    if(placing){
      const {x,y}=preview;
      const error=lab.placementError(selected(),x,y);
      const w=plank?2.7:1.9;
      c.fillStyle=error?'#ff7184aa':'#6affbdaa';
      c.fillRect(x-w,y-.15,w*2,.3);
      if(!plank)c.fillRect(x-.15,y-w,.3,w*2);
      circle(x,y,.23,'white');
    }
    let maxTemp=-Infinity,minTemp=Infinity,vapor=0;
    let oils=0,waters=0,oilY=0,waterY=0;
    let seeds=0,sprouts=0,plants=0,lava=0;
    const colors={seed:'#f1be80',rock:'#91a6bf',lava:'#ff5627',ice:'#beffff',soil:'#cf9260',mud:'#875131',oil:'#faff39',water:'#52c8ff',sand:'#ffd371',salt:'#efe5ff',solute:'#ff83c8',steam:'#ffffffaa',honey:'#ef8b23'};
    lab.particles((px,py,s,kind,temp)=>{
      minTemp=Math.min(minTemp,temp);maxTemp=Math.max(maxTemp,temp);
      if(kind==='steam')vapor++;
      if(kind==='oil'){oils++;oilY+=py;}
      if(kind==='water'){waters++;waterY+=py;}
      if(kind==='seed')seeds++;
      if(kind==='lava'){
        lava++;
        circle(px,py,.19,'#ff612537');
        circle(px,py,.105,'#ff5325');
        circle(px,py,.054,'#ffdf70');
        return;
      }
      if(kind==='sprout'||kind==='plant'){
        const grown=kind==='plant';
        if(grown)plants++;else sprouts++;
        const stem=grown?1.05:.42;
        c.fillStyle='#73df94';c.fillRect(px-.028,py-stem,.056,stem);
        for(const dir of [-1,1]){
          c.save();c.translate(px,py-stem+(dir===1?.1:0));c.rotate(dir*.62);
          c.fillStyle=dir===1?'#56d590':'#a4ef74';
          c.beginPath();c.ellipse(dir*(grown?.19:.1),0,grown?.23:.12,grown?.11:.065,0,0,Math.PI*2);c.fill();c.restore();
        }
        circle(px,py,.075,'#a8cd65');
        return;
      }
      if(kind==='ice'){
        c.fillStyle=colors.ice;c.fillRect(px-.077,py-.077,.154,.154);
        return;
      }
      circle(px,py,kind==='steam'?.115:s?.082:.096,colors[kind]);
    });
    let detail=Number.isFinite(maxTemp)?
      '입자 온도 '+Math.round(minTemp)+'~'+Math.round(maxTemp)+' °C · 수증기 '+vapor+'개 · 응결 '+state.condensed+'회 · 녹은 소금 '+state.dissolved+'개':'';
    if(seeds+sprouts+plants)detail+=' · 씨앗 '+seeds+' / 새싹 '+sprouts+' / 잎이 난 식물 '+plants;
    if(lava||state.solidified)detail+=' · 용암 '+lava+' / 굳은 돌 '+state.solidified;
    if(state.ice||state.freezer)detail+=' · 얼음 '+state.ice+'개';
    if(state.mud)detail+=' · 진흙 '+state.mud+'개';
    if(oils&&waters)detail+=' · 바닥 위 평균 높이(칸) 기름 '+(9.75-oilY/oils).toFixed(2)+' / 물 '+(9.75-waterY/waters).toFixed(2);
    if($('thermal').textContent!==detail)$('thermal').textContent=detail;
    for(const {body,heavy} of lab.blocks){
      const p=body.GetPosition();
      c.save();c.translate(p.x,p.y);c.rotate(body.GetAngle());
      c.fillStyle=heavy?'#ac9aff':'#ffe69e';
      c.fillRect(-.44,-.26,.88,.52);
      c.fillStyle='#162139';
      c.font='bold .3px system-ui';
      c.fillText(heavy?'무거움':'가벼움',0,.1,.8);
      c.restore();
    }
    if(!drive&&lab.count()===900&&hint.textContent.startsWith('물을 채우는'))hint.textContent='두 블록을 차례로 넣어 보세요.';
    $('speed').textContent=(lab.wheel.GetAngularVelocity()*30/Math.PI).toFixed(1)+' rpm';
    $('angle').textContent=drive?(lab.rollers[0].GetAngularVelocity()*30/Math.PI).toFixed(1)+' rpm':Math.round(lab.plank.GetAngle()*180/Math.PI)+'°';
    $('count').textContent=lab.count()+' / '+limit;
  }
  let last=performance.now(),time=0;
  function frame(now){
    time+=rate*Math.min(80,now-last);last=now;
    while(time>=1000/60){if(!paused)tick();time-=1000/60;}
    if(!paused)draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
launch().catch(()=>{hint.textContent='물리 엔진을 열지 못했어요. 새로고침해 주세요.';});
