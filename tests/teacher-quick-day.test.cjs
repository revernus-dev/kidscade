const test=require('node:test');
const assert=require('node:assert/strict');
const game=import('../games/teacher-classroom-sim-prototype/quick-day.mjs');
test('담임 도전 구성과 최대 활동 시간',async()=>{
 const {plan,seconds}=await game;
 assert.deepEqual(['업무','순발력','선택','관찰','꾸미기'].map(k=>plan.filter(([kind])=>k===kind).length),[7,5,4,2,2]);
 assert.equal(plan.reduce((n,[k])=>n+seconds[k],0),240);
});
test('지표는 범위 안에서 유지하고 교사 체력과 강점을 결산에 반영',async()=>{
 const {adjust,ending}=await game;
 assert.deepEqual(adjust([98,1,2,3],[6,-5,0,2]),[100,0,2,5]);
 assert.equal(ending([88,90,85,20]),'오늘은 푹 쉬어요');
 assert.equal(ending([88,90,85,65]),'전설의 담임');
 assert.equal(ending([45,90,47,65]),'웃음 가득한 교실');
});