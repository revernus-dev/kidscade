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
test('Court poses follow jump velocity and recover to an upright stance',()=>{
 const {poseFor,courtPose}=new Function("const kit={motionPose:()=>({})},simTime=1,phaseTimer=.4,NETX=480,clamp=(x,a,b)=>Math.min(b,Math.max(x,a));"+src.slice(src.indexOf('function poseFor'),src.indexOf('class VolleyAvatarActor'))+';return {poseFor,courtPose}')();
 const jump=vy=>courtPose(...poseFor({x:200,vy,onGround:false}));
 assert.ok(jump(0).raise>jump(-620).raise);
 assert.ok(jump(0).fold>jump(500).fold);
 assert.equal(poseFor({onGround:true,land:.08})[0],'land');
 assert.equal(poseFor({onGround:true,cheer:true})[0],'victory');
 assert.equal(poseFor({state:'SLIDE',slideTimer:.03})[1],5);
 assert.equal(poseFor({recover:.01})[1],0);
});
