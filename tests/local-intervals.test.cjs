const test=require('node:test'),assert=require('node:assert/strict'),factory=require('../app/platform/local-intervals.js');
test('intervals split at game, visibility and student changes',()=>{
 const m=new Map(),storage=()=>({getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)});
 let t=100;
 const a=factory(storage,()=>t);
 a.switchTo('a','home');t+=30;a.flush();t+=30;a.switchTo('a','game','퍼즐');
 t+=50;a.switchTo('a','away');t+=20;a.switchTo('b','home');
 assert.deepEqual(a.rows('a').map(x=>[x.kind,x.end-x.start]),[['home',60],['game',50],['away',20]]);
 assert.equal(a.rows('b').length,1);
 a.clear('b');assert.equal(a.rows('b').length,0);
 t+=31*86400000;assert.deepEqual(a.rows('a'),[]);
});
test('blocked storage never breaks play',()=>{
 const a=factory(()=>{throw Error('blocked')},Date.now);a.switchTo('x','home');a.flush();a.switchTo('');assert.deepEqual(a.rows('x'),[]);
});
