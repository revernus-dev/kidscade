const test=require('node:test');
const assert=require('node:assert/strict');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../games/high_seed_volleyball/game.js'),'utf8');
const {pointLabel,actionLabel}=new Function(src.slice(src.indexOf('function pointLabel'),src.indexOf('function syncCourt'))+';return {pointLabel,actionLabel}')();
test('Scoreboard requires a two-point lead to close a set',()=>{
  for(const target of [5,7,11]){
    assert.equal(pointLabel(target-2,0,target),'');
    assert.equal(pointLabel(target-1,0,target),'매치 포인트');
    assert.equal(pointLabel(target,target,target),'듀스');
    assert.equal(pointLabel(target,target+1,target),'매치 포인트');
    assert.equal(pointLabel(target,target+2,target),'경기 종료');
  }
});
test('Action prompts reflect jump, defense, recovery and serve',()=>{
  const me={onGround:true};
  assert.equal(actionLabel(me,false,false),'방향 + 수비');
  assert.equal(actionLabel(me,false,true),'슬라이드');
  assert.equal(actionLabel({...me,onGround:false},false,false),'강타');
  assert.equal(actionLabel({...me,recover:.2},false,true),'회복 중');
  assert.equal(actionLabel(me,true,false),'서브 꾹');
});
