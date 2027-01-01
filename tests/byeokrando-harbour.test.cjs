const test=require('node:test');
const assert=require('node:assert/strict');
const {berths,narrow,vessel}=require('../games/high_byeokrando_voyage/harbour.js');
test('Port signs have distinct tap centres in compact and landscape layouts',()=>{
  for(const [w,h,layout] of [[360,740,narrow],[740,360,berths],[820,1180,narrow],[1024,768,berths]]){
    const points=Object.values(layout);
    assert.equal(points.length,7);
    for(const [i,[x,y]] of points.entries()){
      for(const [a,b] of points.slice(i+1)){
        assert.ok(Math.abs(x-a)*w/100>=94||Math.abs(y-b)*(h-119)/100>=44);
      }
    }
  }
});
test('Flagship rigging follows the four ship classes, with safe legacy fallback',()=>{
  for(const [type,n] of Object.entries({coastal:1,swift:2,haedong:2,grand:3,unknown:1})){
    assert.equal(vessel(type).match(/M0 0V-83/g).length,n);
  }
  assert.notEqual(vessel('swift'),vessel('haedong'));
});
