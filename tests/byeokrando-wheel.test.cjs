const test=require('node:test');
const assert=require('node:assert/strict');
const {axis,readiness}=require('../games/high_byeokrando_voyage/wheel.js');
test('Wheel ignores small drift and limits off-pad drags',()=>{
  for(const x of [-.16,0,.13])assert.equal(axis(x),0);
  assert.equal(axis(-2),-1);
  assert.equal(axis(1),1);
  assert.ok(axis(.4)>0&&axis(.4)<axis(.7));
  assert.equal(axis(.4),-axis(-.4));
});
test('Action cues follow actual range, speed and cooldown boundaries',()=>{
  assert.deepEqual(readiness(18,9,650,1800),['불화살','충각','백병전']);
  assert.deepEqual(readiness(24,7,649,1799),['장전 중','회복 중','18m 이내']);
  assert.deepEqual(readiness(25,8,700,2000),['불화살','24m 이내','18m 이내']);
  assert.equal(readiness(17,6,800,2000)[1],'가속 필요');
  assert.equal(readiness(17,10,800,2000)[2],'감속 필요');
});
