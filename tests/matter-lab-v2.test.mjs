import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import factory from '../games/matter-playground/vendor/Box2D.js';
import {createLab,limit} from '../games/matter-playground/lab-v2/world.mjs';
const wasmBinary=fs.readFileSync(new URL('../games/matter-playground/vendor/Box2D.wasm',import.meta.url));
const saved=globalThis.process;
let b;
try{globalThis.process=undefined;b=await factory({wasmBinary});}
finally{globalThis.process=saved;}

function experiment(name,run){
  test(name,()=>{
    const lab=createLab(b);
    try{run(lab);}finally{lab.dispose();}
  });
}
experiment('no drive at rest',lab=>{
  for(let i=0;i<180;i++)lab.step();
  assert.equal(lab.wheel.GetAngularVelocity(),0);
  assert.equal(lab.plank.GetAngle(),0);
  assert.equal(lab.count(),0);
});
for(const dir of [-1,1]){
  experiment('water and powder drive both machines '+dir,lab=>{
    for(let i=0;i<120;i++){
      if(i%5===0){
        lab.pour(4+dir*1.3,false);
        lab.pour(11.7-dir*1.7,true);
      }
      lab.step();
    }
    assert.ok(lab.wheel.GetAngularVelocity()*dir>1);
    assert.ok(lab.plank.GetAngle()*-dir>.25);
  });
}
experiment('mixed load stays enclosed and rejects overflow',lab=>{
  let elapsed=0;
  for(let i=0;i<1800;i++){
    if(i<1000&&i%5===0){
      assert.ok(lab.pour(i%10?2.7:5.3,false));
      assert.ok(lab.pour(i%10?10:13.4,true));
    }
    const start=performance.now();
    lab.step();
    if(i>=1000)elapsed+=performance.now()-start;
    if(i===1000)assert.equal(lab.pour(4,false),false);
    assert.equal(lab.count(),Math.min(limit,6*(1+Math.floor(i/5))));
    let grains=0;
    lab.particles((x,y,s)=>{
      assert.ok(x>=0&&x<=16&&y>=0&&y<=10);
      if(s)grains++;
    });
    assert.equal(grains,lab.count()/2);
  }
  console.log('mean full step ms',elapsed/800);
});

experiment('moving a hinge preserves particles and redirects the force',lab=>{
  assert.ok(lab.moveMachine(lab.wheel,5,4));
  assert.ok(lab.moveMachine(lab.plank,12,7));
  for(let i=0;i<120;i++){
    if(i%5===0){lab.pour(6.3,false);lab.pour(10.3,true);}
    lab.step();
  }
  assert.ok(lab.wheel.GetAngularVelocity()>0);
  assert.ok(lab.plank.GetAngle()<-.2);
  assert.equal(lab.wheel.GetPosition().x,5);
  assert.equal(lab.plank.GetPosition().y,7);
  assert.equal(lab.moveMachine(lab.wheel,12,7),false);
  assert.equal(lab.moveMachine(lab.plank,NaN,6),false);
  assert.equal(lab.moveMachine(lab.wheel,1,4),false);
  assert.equal(lab.count(),144);
});
experiment('clear material after swapping sides',lab=>{
  assert.ok(lab.moveMachine(lab.wheel,4,3.3));
  assert.ok(lab.moveMachine(lab.plank,4,7.2));
  assert.ok(lab.moveMachine(lab.wheel,12,5));
  lab.pour(7,true);
  for(let i=0;i<48;i++)lab.step();
  assert.equal(lab.moveMachine(lab.wheel,7,4),false);
  const clean=createLab(b,[[12,5],[4,7.2]]);
  try{
    clean.step();
    assert.equal(clean.count(),0);
    assert.equal(clean.wheel.GetPosition().x,12);
    assert.equal(clean.plank.GetPosition().x,4);
  }finally{clean.dispose();}
});

for(const ratio of [1,2])for(const dir of [-1,0,1]){
  test('conveyor ratio '+ratio+' water side '+dir,()=>{
    const lab=createLab(b,undefined,ratio);
    try{
      for(let i=0;i<400;i++){
        if(dir&&i%5===0&&i<250)lab.pour(4+dir*1.3,false);
        if(i%5===0&&i>=50&&i<90)lab.pour(11,true);
        lab.step();
      }
      const rpm=lab.wheel.GetAngularVelocity();
      assert.ok(Math.abs(lab.rollers[0].GetAngularVelocity()+rpm*ratio)<.025);
      assert.equal(lab.count(),dir?174:24);
      let sum=0,n=0;
      lab.particles((x,y,sand)=>{
        assert.ok(x>=0&&x<=16&&y>=0&&y<=10);
        if(sand){sum+=x;n++;}
      });
      assert.equal(n,24);
      assert.ok(dir?(11-sum/n)*dir>.5:Math.abs(sum/n-11)<.1);
      assert.equal(lab.moveMachine(lab.wheel,4,5),false);
    }finally{lab.dispose();}
  });
}

for(const [x,y] of [[11,6],[10.4,3],[12,8]]){
  test('sand sensor opens and closes the inlet at '+x+','+y,()=>{
    const lab=createLab(b,undefined,1,x,y);
    try{
      lab.setAutomatic(true);
      for(let i=0;i<900;i++){
        if(i%5===0&&i<40)lab.pour(x,true);
        lab.step();
        if(i===10)assert.equal(lab.sensor().water,0);
        if(i===199)assert.ok(lab.sensor().open);
      }
      const state=lab.sensor();
      assert.equal(state.detected,0);
      assert.equal(state.open,false);
      assert.ok(state.water>0&&state.water<450);
      assert.equal(lab.count(),24+state.water);
    }finally{lab.dispose();}
  });
}
test('water does not trigger the sensor, manual shutoff stops inflow',()=>{
  const lab=createLab(b,undefined,2);
  try{
    lab.setAutomatic(true);
    lab.pour(11,false);
    for(let i=0;i<150;i++)lab.step();
    assert.equal(lab.sensor().water,0);
    lab.pour(11,true);
    for(let i=0;i<90;i++)lab.step();
    assert.ok(lab.sensor().water>0);
    lab.setAutomatic(false);
    const n=lab.count();
    for(let i=0;i<90;i++)lab.step();
    assert.equal(lab.count(),n);
    assert.equal(lab.sensor().open,false);
  }finally{lab.dispose();}
});
test('reject invalid belt positions',()=>{
  for(const x of [NaN,13,9])assert.throws(()=>createLab(b,undefined,1,x,6),RangeError);
});

for(const sand of [false,true])test('wheel impulse changes '+(sand?'sand':'water')+' travel',()=>{
  function measure(dir){
    const lab=createLab(b);
    try{
      for(let i=0;i<120;i++){
        if(i<30&&i%5===0)lab.pour(5.2,sand);
        if(i===49&&dir)assert.ok(lab.push(lab.wheel,dir));
        lab.step();
      }
      assert.equal(lab.count(),18);
      let sum=0;
      lab.particles(x=>sum+=x);
      return sum/18;
    }finally{lab.dispose();}
  }
  assert.ok(measure(0)-measure(-1)>1);
});
test('equal-size blocks settle together dry and separate in water',()=>{
  for(const wet of [false,true]){
    const lab=createLab(b);
    try{
      for(let i=0;i<900;i++){
        if(wet&&i<300&&i%5===0)for(const x of [1,5.6,7.7,10,15])lab.pour(x,false);
        if(i===320){
          assert.ok(lab.dropBlock(7.1,false));
          assert.ok(!lab.dropBlock(7.1,true));
          assert.ok(lab.dropBlock(8.4,true));
        }
        lab.step();
      }
      const [light,heavy]=lab.blocks.map(o=>o.body.GetPosition().y);
      assert.equal(lab.count(),wet?900:0);
      assert.ok(wet?heavy-light>.35:Math.abs(heavy-light)<.1);
    }finally{lab.dispose();}
  }
});
experiment('bounded hand input and block cap',lab=>{
  assert.equal(lab.push(lab.wheel,NaN),false);
  for(let i=0;i<20;i++)lab.push(lab.wheel,1);
  assert.ok(lab.wheel.GetAngularVelocity()<=4.01);
  for(let x=1;x<=6;x++)assert.ok(lab.dropBlock(x*2,false));
  assert.equal(lab.dropBlock(14,true),false);
});

test('workspace controls step once, stay paused and resume at quarter speed',async()=>{
  const {runInNewContext}=await import('node:vm');
  const read=name=>fs.readFileSync(new URL('../games/matter-playground/lab-v2/'+name,import.meta.url),'utf8');
  const nodes=new Map();
  const canvas={getContext:()=>new Proxy({},{get:()=>()=>{}})};
  for(const [,id] of read('index.html').matchAll(/ id="([^"]+)"/g)){
    assert.ok(!nodes.has(id));
    nodes.set(id,{setAttribute(){}});
  }
  let frame;
  const node=id=>nodes.get(id);
  const code=read('play.mjs').replace(/^import .*;$/gm,'').replaceAll('import.meta.url',"'https://example.org/'");
  await runInNewContext(code,{
    document:{getElementById:node,querySelector:()=>canvas},
    factory:async()=>b,createLab,limit,performance:{now:()=>0},
    requestAnimationFrame:fn=>{frame=fn;}
  });
  const click=id=>node(id).onclick();
  click('demo');frame(20);click('clear');click('slow');click('demo');click('single');
  assert.equal(node('count').textContent,'6 / 1200');
  for(let i=2;i<=21;i++)frame(i*20);
  assert.equal(node('count').textContent,'6 / 1200');
  click('pause');
  for(let i=22;i<=41;i++)frame(i*20);
  assert.equal(node('count').textContent,'12 / 1200');
  click('factory');
  assert.equal(node('mode').textContent,'수력 공장');
  assert.equal(node('forces').hidden,true);
  click('factory');
  assert.equal(node('mode').textContent,'자유 실험');
});

experiment('heated water rises, condenses and retains all particles',lab=>{
  lab.climate(true,true);
  let rose=false;
  for(let i=0;i<900;i++){
    if(i<60&&i%5===0)lab.pour(7.7,false);
    lab.step();
    lab.particles((x,y,s,kind,temp)=>{
      assert.ok(x>=0&&x<=16&&y>=0&&y<=10&&temp>=15&&temp<=110);
      if(kind==='steam'&&y<2)rose=true;
    });
  }
  const {evaporated,condensed}=lab.stats();
  let vapor=0;
  lab.particles((x,y,s,kind)=>{if(kind==='steam')vapor++;});
  assert.ok(rose&&condensed>0);
  assert.equal(evaporated-condensed,vapor);
  assert.equal(lab.count(),36);
});
experiment('salt dissolves after water contact, not in dry sand',lab=>{
  for(let i=0;i<400;i++){
    if(i<60&&i%5===0)lab.pour(7.7,'salt');
    if(i===60)lab.pour(7.7,true);
    if(i===80)assert.equal(lab.stats().dissolved,0);
    if(i>=80&&i<160&&i%5===0)lab.pour(7.7,false);
    lab.step();
  }
  assert.ok(lab.stats().dissolved>0);
  assert.equal(lab.count(),87);
});
experiment('viscous particles turn the wheel without triggering sand flags',lab=>{
  for(let i=0;i<120;i++){
    if(i%5===0)lab.pour(5.3,'honey');
    lab.step();
  }
  assert.ok(lab.wheel.GetAngularVelocity()>.1);
  lab.particles((x,y,s,kind)=>{assert.equal(s,false);assert.equal(kind,'honey');});
});
test('factory stays isolated from thermal controls',()=>{
  const lab=createLab(b,undefined,1);
  try{
    lab.climate(true,true);
    assert.equal(lab.stats().heater,false);
    assert.equal(lab.pour(11,'salt'),false);
    assert.equal(lab.pour(11,'honey'),false);
  }finally{lab.dispose();}
});

experiment('cold floor freezes water and heating restores liquid without loss',lab=>{
  for(let i=0;i<795;i++){
    if(i<540&&i%3===0)lab.pour(8,false);
    if(i===550)lab.climate(false,false,true);
    if(i===750){
      assert.equal(lab.stats().ice,540);
      lab.climate(true,false);
    }
    lab.step();
  }
  assert.equal(lab.stats().ice,0);
  assert.equal(lab.count(),540);
  lab.particles((x,y,s,k)=>assert.equal(k,'water'));
});
for(const material of ['soil','oil'])experiment(material+' followed by water',lab=>{
  for(let i=0;i<900;i++){
    if(i<500&&i%5===0)for(const x of [4,8,12])lab.pour(x,i<150?material:false);
    lab.step();
    if(i===149)assert.equal(lab.stats().mud,0);
  }
  let waterY=0,oilY=0,wet=0;
  lab.particles((x,y,s,k)=>{
    assert.ok(x>=0&&x<=16&&y>=0&&y<=10);
    if(k==='water')waterY+=y;
    if(k==='oil')oilY+=y;
    if(k==='mud')wet++;
  });
  assert.equal(lab.count(),900);
  if(material==='oil')assert.ok(waterY/630-oilY/270>.15);
  else {assert.ok(wet>0&&wet<270);assert.equal(wet,lab.stats().mud);}
});
test('factory rejects soil, oil and floor freezing',()=>{
  const lab=createLab(b,undefined,1);
  try{
    lab.climate(false,false,true);
    assert.equal(lab.stats().freezer,false);
    for(const kind of ['soil','oil'])assert.equal(lab.pour(11,kind),false);
  }finally{lab.dispose();}
});

for(const condition of ['dry','dark','sun','cold']){
  experiment('growth responds to '+condition,lab=>{
    lab.setSun(condition!=='dark');
    if(condition==='cold')lab.climate(false,false,true);
    for(let i=0;i<650;i++){
      if(i%5===0&&i<120)lab.pour(8,'soil');
      if(condition!=='dry'&&i%5===0&&i>=120&&i<190)lab.pour(8,false);
      if(i===220||i===235)lab.pour(8,'seed');
      lab.step();
    }
    const count=kind=>{
      let total=0;
      lab.particles((x,y,s,k)=>{if(k===kind)total++;});
      return total;
    };
    assert.equal(count(condition==='dark'?'sprout':condition==='sun'?'plant':'seed'),6);
    assert.equal(lab.count(),condition==='dry'?78:120);
    if(condition==='dark'){
      lab.setSun(true);
      for(let i=0;i<250;i++)lab.step();
      assert.equal(count('plant'),6);
    }
  });
}
experiment('lava cools into rock while transferring heat to water',lab=>{
  for(let i=0;i<650;i++){
    if(i%5===0&&i<120)lab.pour(8,false);
    if(i===220||i===235)lab.pour(8,'lava');
    lab.step();
  }
  let rocks=0;
  lab.particles((x,y,s,k,t)=>{
    assert.ok(Number.isFinite(t)&&t<=1150);
    if(k==='rock')rocks++;
  });
  assert.equal(rocks,6);
  assert.equal(lab.stats().solidified,6);
  assert.ok(lab.stats().evaporated>0);
  assert.equal(lab.count(),78);
});

experiment('isolated lava solidifies and its rock keeps cooling below 110°C',lab=>{
  lab.pour(8,'lava');
  for(let i=0;i<1800;i++)lab.step();
  let rocks=0;
  lab.particles((x,y,s,k,t)=>{
    assert.equal(k,'rock');
    assert.ok(t>=22&&t<60);
    rocks++;
  });
  assert.equal(rocks,3);
});
