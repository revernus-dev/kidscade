const test=require('node:test');
const assert=require('node:assert/strict');
const {designs,beamAt,framing}=require('../games/high_byeokrando_voyage/fleet-view.js');
test('Hull closes at bow and stern, four rigging plans',()=>{
  assert.equal(beamAt(-1),0);
  assert.equal(beamAt(1),0);
  assert.equal(beamAt(0),1);
  assert.deepEqual(Object.values(designs).map(d=>d[2].length),[1,2,2,3]);
});
test('Camera leaves room for both ships through a full turn',()=>{
  for(const aspect of [360/768,1024/768,740/360]){
    for(let angle=0;angle<6.3;angle+=.1){
      const distance=framing(90,-40,angle,aspect);
      const x=Math.abs(90*Math.cos(angle)+40*Math.sin(angle))/2;
      const z=Math.abs(90*Math.sin(angle)-40*Math.cos(angle))/2;
      const height=(distance-Math.cos(.68)*z)*Math.tan(43*Math.PI/360);
      assert.ok(x+8<height*aspect);
      assert.ok(z*Math.sin(.68)+7<height);
    }
  }
});
