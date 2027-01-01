'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const source=fs.readFileSync(path.join(__dirname,'../games/high_seed_volleyball/game.js'),'utf8');
function run(body){
 const extract=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
 return new Function(extract('const W=','const DEBUG=')+extract('function clamp(','let mode=')+
 `let difficulty='normal',cpuStyle='mixed',mode='cpu',practice=false,phase='play',hitStop=0,shake=0,rally=0,matchBest=0,particles=[],p,ball,serveSide=1;
 const inputCache=[{},{}],rallyEl={};function sound(){};let seed=1;const Math=Object.create(globalThis.Math);
 Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};`+
 extract('function player(','let p=')+extract('function capBallBody(','function launchServe(')+body)();
}
test('volleyball CPU deterministic first-contact difficulty gradient',()=>{
 const r=run(`
let cases=[];
for(const x of [180,300,410,505,600,740,880])for(const y of [180,260,340])for(const vx of [-180,220,340,460])for(const vy of [-420,-140,180,380]){
 p=[player(0),player(1)];ball={x,y,vx,vy,r:18,speedCap:520,hitLock:0,lastTouch:0};const pred=predictBallLanding();
 if(pred.x>515&&pred.t>.15&&pred.t<2.5)for(const start of [580,710,850])cases.push({x,y,vx,vy,start});
}
let result={cases:cases.length};
for(const level of ['easy','normal','hard','boss']){
 difficulty=level;let saved=0,returnCourt=0;
 for(let i=0;i<cases.length;i++){
 const c=cases[i];seed=12345+i;p=[player(0),player(1)];p[1].x=c.start;ball={x:c.x,y:c.y,vx:c.vx,vy:c.vy,r:18,speedCap:520,hitLock:0,lastTouch:0};
 resetCpuPoint();cpuState.shotMean=720;cpuState.shotCount=0;hitStop=0;particles=[];rally=0;matchBest=0;
 for(let j=0;j<480;j++){const inp=cpuInput(FIXED);updatePlayer(p[1],inp,FIXED);ball.hitLock=Math.max(0,ball.hitLock-FIXED);stepBallBody(ball,FIXED);collidePlayer(p[1],inp);if(ball.lastTouch===1){saved++;if(predictBallLanding().x<480)returnCourt++;break;}if(ball.y+ball.r>=GROUND)break;}
 }
 result[level]={saved,firstTouchPredictedReturn:returnCourt};
}
return result;`);
 assert.equal(r.cases,624);
 assert.ok(r.easy.saved<r.normal.saved && r.normal.saved<r.hard.saved && r.hard.saved<=r.boss.saved,JSON.stringify(r));
 assert.ok(r.boss.saved>=500,JSON.stringify(r));
 assert.ok(r.normal.firstTouchPredictedReturn>r.easy.firstTouchPredictedReturn,JSON.stringify(r));
});
test('CPU stays still during serve and retains shot error until next touch',()=>{
 const r=run(`
 difficulty='easy';p=[player(0),player(1)];ball={x:600,y:180,vx:220,vy:180,r:18,speedCap:520,hitLock:0,lastTouch:0};resetCpuPoint();
 phase='serve';const stationary={...cpuInput(FIXED)};phase='play';cpuInput(FIXED);
 const first=cpuState.shotError,delay=cpuState.reaction;
 for(let i=0;i<50;i++)cpuInput(FIXED);
 const stable=first===cpuState.shotError,ready=cpuState.reaction===0;
 ball.lastTouch=1;cpuInput(FIXED);const ownDelay=cpuState.reaction;
 ball.lastTouch=0;cpuInput(FIXED);const secondDelay=cpuState.reaction;
 return {stationary,delay,stable,ready,ownDelay,secondDelay};`);
 assert.ok(Object.values(r.stationary).every(v=>!v));
 assert.ok(r.delay>.2&&r.stable&&r.ready&&r.ownDelay===0&&r.secondDelay>.2);
});
test('point reset retains match-local observations but clears stale controls',()=>{
 const r=run(`p=[player(0),player(1)];cpuState.shotMean=800;cpuState.shotCount=4;cpuState.jumpTimer=.05;cpuState.attackTimer=.05;cpuState.observedTouch=0;resetCpuPoint();return {...cpuState};`);
 assert.equal(r.shotMean,800);assert.equal(r.shotCount,4);assert.equal(r.jumpTimer,0);assert.equal(r.attackTimer,0);assert.equal(r.observedTouch,null);
});

test('Same difficulty separates offensive pressure from strategic coverage reads',()=>{
 const result=run(`
 p=[player(0),player(1)];ball={r:18};
 difficulty='boss';cpuStyle='predict';cpuState.coverage=-150;cpuState.samples=1;
 const early=coverageBias();cpuState.samples=4;
 const short=chooseCpuServePower();
 cpuStyle='best';const hard=chooseCpuServePower();
 cpuStyle='predict';cpuState.coverage=150;
 return {early,short,hard,deep:chooseCpuServePower(),homes:['safe','mixed','best'].map(homePosition)};`);
 assert.equal(result.early,0);
 assert.ok(result.short<result.deep&&result.hard>result.short);
 assert.deepEqual(result.homes,[746,720,663]);
});
test('All 16 combinations keep skill separate from tactics',()=>{
 const rows=run(`
 const rows=[];
 for(difficulty of ['easy','normal','hard','boss']){
  for(cpuStyle of ['safe','mixed','best','predict']){
   const cfg=cpuConfig();
   rows.push({difficulty,cpuStyle,...cfg});
  }
 }
 return rows;`);
 assert.equal(rows.length,16);
 for(const row of rows){
   assert.equal(row.serveStyle,row.cpuStyle);
   assert.equal(row.attackStyle,row.cpuStyle);
   const ref=rows.find(r=>r.difficulty===row.difficulty);
   for(const key of ['err','reaction','think','jumpLead','attackCheck','slideMargin','shotCooldown']){
     assert.equal(row[key],ref[key]);
   }
   assert.equal(row.serveMax,rows.find(r=>r.cpuStyle===row.cpuStyle).serveMax);
 }
 assert.equal(new Set(rows.map(r=>r.reaction)).size,4);
});
