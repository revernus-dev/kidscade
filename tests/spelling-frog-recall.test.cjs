const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const src=require('node:fs').readFileSync(require('node:path').join(__dirname,'../games/spelling_frog/spelling-frog-runtime.js'),'utf8');
function part(a,b){
  const start=src.indexOf(a),end=src.indexOf(b,start+1);
  assert.ok(start>=0&&end>start);
  return src.slice(start,end);
}
test('Practice list and three degrees of recall',()=>{
  const ctx={};
  vm.runInNewContext(part('const rawDict','function pronounce')+
    "let mode='easy',letterIndex=0;this.show=m=>{mode=m;return [...'APPLE'].map((c,i)=>visibleLetter(i)?c:'_').join('')};this.words=practice.map(o=>o.word)",ctx);
  assert.ok(ctx.words.includes('APPLE')&&!ctx.words.includes('KILL'));
  assert.equal(ctx.show('easy'),'APPLE');
  assert.equal(ctx.show('normal'),'A_P_E');
  assert.equal(ctx.show('hard'),'_____');
});
test('Checkpoints every three rows have a grass approach',()=>{
  const ctx={world:new Map()};
  vm.runInNewContext(src.match(/const COLS=.*?;/)[0]+part('function laneType','function ensureRows'),ctx);
  for(let row=3;row<=60;row+=3){
    assert.equal(ctx.laneType(row-1),'grass');
    assert.equal(ctx.laneType(row),'letter');
  }
});
test('One award per checkpoint even for adjacent identical letters and no life loss on error',()=>{
  const noop=()=>{};
  const tile={userData:{letter:'P'},material:{color:{setHex:noop}},scale:{set:noop}};
  const ctx={world:new Map([[3,{type:'letter',letterTiles:[tile]}],[2,{type:'grass'}]]),
    checkpoint:{row:0,col:4},frogRow:3,frogCol:4,letterIndex:1,score:0,combo:1,lives:3,
    deathLock:false,running:true,current:{word:'APPLE'},missed:new Map(),hintShown:false,
    targetLetter:()=>'P',choiceCols:()=>[4],prepareLetterRow:noop,collectFly:noop,toast:noop,
    updateUI:noop,refreshFutureLetters:noop,prepareUpcomingLetterRow:noop,sound:noop,
    bounceTo:row=>ctx.frogRow=row};
  vm.runInNewContext(part('function afterLand','function bounceTo'),ctx);
  ctx.afterLand(2,4);ctx.afterLand(2,4);
  assert.equal(ctx.letterIndex,2);assert.equal(ctx.score,68);
  ctx.checkpoint.row=0;tile.userData.letter='A';ctx.afterLand(2,4);
  assert.equal(ctx.frogRow,2);assert.equal(ctx.lives,3);assert.ok(ctx.missed.has('APPLE'));
  assert.equal(ctx.combo,0);assert.equal(ctx.hintShown,true);
});
test('Districts change every 75 metres and cycle',()=>{
  const ctx={};
  vm.runInNewContext(part('const zones=','function edgeHouse'),ctx);
  assert.deepEqual([0,14,15,30,45].map(r=>ctx.zoneAt(r).name),
    ['민들레 들판','민들레 들판','솔바람 숲','노을 마을','민들레 들판']);
});
test('A late tap can queue one hop but cannot skip the spelling decision',()=>{
  const ctx={LETTER_GAP:3};
  vm.runInNewContext(part('function bufferAllowed','function move(dx'),ctx);
  assert.equal(ctx.bufferAllowed(1,.3),false);
  assert.equal(ctx.bufferAllowed(1,.8),true);
  assert.equal(ctx.bufferAllowed(2,.8),false);
  assert.equal(ctx.bufferAllowed(3,.8),false);
});
