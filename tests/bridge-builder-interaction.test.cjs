const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');

const src=fs.readFileSync(path.join(__dirname,'..','games','high_bridge_builder','bridge-builder.js'),'utf8');
const instrumented=src.replace(/\}\)\(\);\s*$/,'window.__bridgeTest={S,LEVELS,banks,resetLevel,updateRun,rebuildWaypointPreview,buildRoadProfile,startTest};\n})();');
assert.notEqual(instrumented,src,'expected a test-only export inside the game IIFE');

function boot(size={width:1024,height:650}){
  const elements=new Map(),timers=[],results=[],milestones=[];
  function el(id){
    if(elements.has(id))return elements.get(id);
    const handlers={},classes=new Set();
    const result={
      style:{},disabled:false,textContent:'',handlers,
      classList:{
        add(k){classes.add(k)},remove(k){classes.delete(k)},
        toggle(k,val){if(val)classes.add(k);else classes.delete(k)},
        contains(k){return classes.has(k)}
      },
      setAttribute(){},addEventListener(k,f){handlers[k]=f},
      getBoundingClientRect(){return {left:0,top:0,width:1200,height:700}},
      setPointerCapture(){},
      parentElement:{getBoundingClientRect(){return size}}
    };
    elements.set(id,result);
    return result;
  }
  const doc={getElementById:el,addEventListener(){},hidden:false};
  el('game').getContext=()=>({});
  const win={KidscadeResultAwards:{begin:()=> 'test-view-token'},KidscadeGame:{result:d=>results.push(d),milestone:(name,d)=>milestones.push({name,...d})},addEventListener(){}};
  const context={window:win,document:doc,performance:{now:()=>0},
    requestAnimationFrame(){},setTimeout(f){timers.push(f);return timers.length},
    clearTimeout(){}};
  vm.runInNewContext(instrumented,context,{timeout:3000});
  function event(id,type,props={}){
    const fn=el(id).handlers[type];
    assert.equal(typeof fn,'function','missing '+type+' on '+id);
    fn({pointerId:1,clientX:0,clientY:0,cancelable:true,preventDefault(){},...props});
  }
  return {game:win.__bridgeTest,event,el,results,milestones,flush(){for(const fn of timers.splice(0))fn()}};
}

function advance(game){
  for(let i=0;i<600&&game.S.mode==='run';i++)game.updateRun(.02);
}

test('one finger creates an auto-run road; another finger cannot hijack it',()=>{
  const h=boot(),a=h.game,b=a.banks();
  h.event('game','pointerdown',{clientX:b.leftX+10,clientY:b.leftY});
  h.event('game','pointermove',{pointerId:2,clientX:b.rightX-10,clientY:b.rightY});
  assert.equal(a.S.points.length,2);
  h.event('game','pointermove',{clientX:b.rightX-60,clientY:b.rightY});
  h.event('game','pointerup',{clientX:b.rightX-60,clientY:b.rightY});
  assert.equal(a.S.bridgeReady,true);
  assert.ok(a.S.roadProfile.length>50);
  h.flush();advance(a);
  assert.equal(a.S.mode,'end');
  assert.equal(h.results.length,1);
  assert.equal(h.results[0].outcome,'clear');
  assert.equal(h.results[0].resultViewToken,'test-view-token');
  assert.equal(h.milestones[0].resultViewToken,'test-view-token');
  assert.equal(h.el('resultTitle').textContent,'1단계 성공!');
  assert.equal(h.el('resultRating').textContent,'획득 별 '+h.results[0].stars+' / 3');
  assert.equal(h.milestones[0].name,'bridge_crossing');
  assert.equal(h.milestones[0].uniqueKey,'1');
  advance(a);assert.equal(h.results.length,1);
});

test('cancelled tablet gestures do not create an accidental bridge',()=>{
  const h=boot(),a=h.game,b=a.banks();
  h.event('game','pointerdown',{clientX:b.leftX+10,clientY:b.leftY});
  h.event('game','pointercancel',{clientX:b.rightX-70,clientY:b.rightY});
  assert.equal(a.S.drawing,false);
  assert.equal(a.S.points.length,0);
  assert.equal(a.S.bridgeReady,false);
  h.flush();
  assert.equal(a.S.mode,'build');
});

test('tap-to-place points crosses a rock without one long finger swipe',()=>{
  const h=boot(),a=h.game;
  h.event('modeBtn','click');
  a.S.level=1;a.resetLevel();
  const b=a.banks();
  h.event('game','pointerdown',{clientX:(b.leftX+b.rightX)/2,clientY:270});
  assert.equal(a.S.waypoints.length,1);
  h.event('goBtn','click');advance(a);
  assert.equal(a.S.mode,'end');
});

test('wide tablet view is enlarged, retaining intrinsic canvas aspect',()=>{
  const h=boot({width:900,height:360});
  const width=parseInt(h.el('game').style.width,10);
  const height=parseInt(h.el('game').style.height,10);
  assert.ok(width>=800,'expected larger landscape drawing frame');
  assert.ok(Math.abs(width/height-1200/700)<0.01,'aspect remains 12:7');
});

test('all 40 stages have at least one automatically drivable drawn route',()=>{
  const h=boot(),a=h.game;
  assert.equal(a.LEVELS.length,40);
  for(let idx=0;idx<a.LEVELS.length;idx++){
    a.S.level=idx;a.resetLevel();a.S.pointMode=true;
    const b=a.banks(),groups=new Map();
    for(const o of a.LEVELS[idx].obstacles){
      if(!groups.has(o.at))groups.set(o.at,[]);
      groups.get(o.at).push(o);
    }
    const nodes=[];
    for(const [at,obstacles] of [...groups.entries()].sort((x,y)=>x[0]-y[0])){
      const tops=obstacles.filter(o=>o.type==='up').map(o=>o.top);
      const bottoms=obstacles.filter(o=>o.type==='down').map(o=>o.bottom);
      const top=tops.length?Math.min(...tops):999;
      const bottom=bottoms.length?Math.max(...bottoms):0;
      let y;
      if(top<999&&bottom>0)y=(top-25+bottom+85)/2;
      else if(top<999)y=top-80;
      else y=bottom+95;
      const halfWidth=Math.max(...obstacles.map(o=>o.w))/2+55;
      const center=b.leftX+(b.rightX-b.leftX)*at;
      const entry=Math.max(b.leftX+5,center-halfWidth);
      const leave=Math.min(b.rightX-5,center+halfWidth);
      nodes.push({x:nodes.length?Math.max(nodes[nodes.length-1].x+2,entry):entry,y});
      nodes.push({x:Math.max(nodes[nodes.length-1].x+2,leave),y});
    }
    assert.ok(nodes.length<=14,'point-mode limit at stage '+(idx+1));
    a.S.waypoints=nodes;
    a.rebuildWaypointPreview();
    a.S.roadProfile=a.buildRoadProfile();
    assert.ok(a.S.roadProfile,'road at stage '+(idx+1));
    a.S.bridgeReady=true;a.startTest();advance(a);
    assert.equal(a.S.mode,'end','car must reach goal on stage '+(idx+1));
  }
});

test('point mode accepts tightly spaced ascending points between obstacles',()=>{
  const h=boot(),a=h.game;
  h.event('modeBtn','click');
  a.S.level=7;a.resetLevel();
  const b=a.banks();
  h.event('game','pointerdown',{clientX:b.leftX+150,clientY:320});
  h.event('game','pointerdown',{clientX:b.leftX+154,clientY:380});
  assert.equal(a.S.waypoints.length,2,'ascending points 4px apart must be preserved');
  h.event('game','pointerdown',{clientX:b.leftX+153,clientY:360});
  assert.equal(a.S.waypoints.length,2,'backward point must still be ignored');
});

test('a failed crossing marks its location and clears the mark on retry',()=>{
  const h=boot(),a=h.game;
  a.S.level=1;a.resetLevel();h.event('modeBtn','click');
  h.event('goBtn','click');advance(a);
  assert.equal(a.S.mode,'build');
  assert.ok(a.S.failure);
  assert.ok(a.S.failure.x>a.banks().leftX);
  assert.match(h.el('hint').textContent,/장애물/);
  assert.equal(h.results.length,0);
  h.event('resetBtn','click');
  assert.equal(a.S.failure,null);
});

test('stage picker jumps directly and cannot switch during a crossing',()=>{
  const h=boot(),a=h.game;
  h.el('stageSelect').value='39';h.event('stageSelect','change');
  assert.equal(a.S.level,39);
  assert.equal(h.el('stageSelect').value,'39');
  h.el('stageSelect').value='0';h.event('stageSelect','change');
  assert.equal(a.S.level,0);
  h.event('modeBtn','click');h.event('goBtn','click');
  assert.equal(a.S.mode,'run');
  assert.equal(h.el('stageSelect').disabled,true);
  h.el('stageSelect').value='20';h.event('stageSelect','change');
  assert.equal(a.S.level,0);
  assert.equal(h.el('stageSelect').value,'0');
  advance(a);
  assert.equal(a.S.mode,'end');
  assert.equal(h.el('stageSelect').disabled,false);
  assert.equal(h.results.length,1);
});
