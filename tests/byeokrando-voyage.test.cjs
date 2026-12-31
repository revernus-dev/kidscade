const test=require('node:test');
const assert=require('node:assert/strict');
const {settle}=require('../games/high_byeokrando_voyage/voyage.js');
test('No payment for passing or leaving a voyage',()=>{
  const s={mode:'sail',money:20};
  assert.equal(settle(s,{}),undefined);
  s.mode='port';
  assert.equal(settle(s,{pledge:1}),undefined);
  assert.equal(s.money,20);
});
test('Each encounter settles once with fatigue capped',()=>{
  for(const [pledge,renown,money] of [[0,4,0],[1,0,75],[2,2,90]]){
    const s={mode:'sail',money:0,renown:0,fatigue:98},trip={pledge};
    assert.ok(settle(s,trip));
    assert.equal(settle(s,trip),undefined);
    assert.deepEqual(s,{mode:'sail',money,renown,fatigue:100});
  }
});
