const test=require('node:test');
const assert=require('node:assert/strict');
const {aim,advance}=require('../games/high_byeokrando_voyage/sea.js');
test('Volley is telegraphed and strikes once on the projected course',()=>{
  const s={speed:10,heading:0};
  aim(s,{x:0,z:0});
  assert.equal(advance(s,{x:0,z:-10},1,true),undefined);
  assert.equal(advance(s,{x:0,z:-18.5},.86,true),'hit');
  assert.equal(advance(s,{x:0,z:-18.5},1,true),undefined);
});
test('Turning or braking avoids a locked volley',()=>{
  const s={speed:10,heading:Math.PI/2};
  for(const p of [{x:18,z:6},{x:10,z:0}]){
    aim(s,{x:0,z:0});
    assert.equal(advance(s,p,2,true),'avoid');
  }
});
test('Defeating pirates cancels incoming damage',()=>{
  const s={speed:0,heading:0},p={x:1,z:4};
  aim(s,p);
  assert.equal(advance(s,p,2,false),undefined);
  assert.equal(s.volley,undefined);
});
