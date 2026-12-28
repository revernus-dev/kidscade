const test=require('node:test');
const assert=require('node:assert/strict');
const street=import('../games/tod_mot_chatgetda_kkwaekkori/street.mjs');

test('street has five distinct roles and a unique answer per clue',async()=>{
 const {residents,deal}=await street;
 for(let seed=1;seed<=50;seed++){
  let state=seed;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  const crowd=residents(random);
  assert.equal(crowd.length,20);
  assert.equal(new Set(crowd.map(p=>p.job)).size,8);
  assert.equal(new Set(crowd.map(p=>p.clue)).size,20);
  const deck=deal(crowd,random);
  assert.equal(deck.length,5);
  assert.equal(new Set(deck.map(p=>p.job)).size,5);
  assert.ok(deck.every(p=>crowd.includes(p)))
 }
});

test('eight directions, pedestrian areas and depth-aware taps',async()=>{
 const {residents,pose,pick}=await street;
 const crowd=residents(()=>0);
 for(const p of crowd){
  const directions=new Set();
  for(let i=0;i<240;i++){
   const a=pose(p,i/10),b=pose(p,(i+1)/10);
   assert.ok(a.x>40&&a.x<1410&&(a.y<610||a.y>765));
   if(a.x!==b.x||a.y!==b.y)directions.add([Math.sign(b.x-a.x),Math.sign(b.y-a.y)].join());
  }
  assert.equal(directions.size,8)
 }
 const back=pose(crowd[0],0),front={...back,y:back.y+10,person:crowd[1]};
 assert.equal(pick([back,front],front.x,front.y-65),front.person);
 assert.equal(pick([back,front],0,0),undefined)
});

test('moving residents remain selectable at the center of their sprite',async()=>{
 const {residents,pose,pick}=await street;
 for(let seed=1;seed<=20;seed++){
  let state=seed;
  const people=residents(()=>((state=state*16807%2147483647)/2147483647));
  for(let tick=0;tick<160;tick++){
   const entries=people.map(p=>pose(p,tick/4)).sort((a,b)=>a.y-b.y);
   for(const e of entries){
    assert.equal(pick(entries,e.x,e.y-80),e.person,'seed '+seed+' tick '+tick+' resident '+e.person.id)
   }
  }
 }
});
