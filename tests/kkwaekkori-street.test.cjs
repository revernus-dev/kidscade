const test=require('node:test');
const assert=require('node:assert/strict');
const street=import('../games/tod_mot_chatgetda_kkwaekkori/street.mjs');

test('street has five distinct roles and a unique answer per clue',async()=>{
 const {residents,deal}=await street;
 for(let seed=1;seed<=50;seed++){
  let state=seed;
  const random=()=>((state=state*16807%2147483647)/2147483647);
  const crowd=residents(random);
  assert.equal(crowd.length,36);
  assert.equal(new Set(crowd.map(p=>p.job)).size,12);
  assert.equal(new Set(crowd.map(p=>p.clue)).size,36);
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
  for(let i=0;i<260;i++){
   const a=pose(p,i/10),b=pose(p,(i+1)/10);
   assert.ok(a.x>40&&a.x<2688&&(a.y<610||a.y>765));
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

test('jobs pause at their work stops and the consultation faces inward',async()=>{
 const {residents,pose,district}=await street;
 const crowd=residents(()=>0);
 for(const p of crowd){
  const a=pose(p,0),b=pose(p,.5);
  assert.notEqual(a.action,null);
  assert.notEqual(a.action,b.action);
  assert.equal(a.x,b.x);assert.equal(a.y,b.y);
  assert.equal(pose(p,3).action,null);
  if(p.job===8)assert.match(district(p),/빵집/);
  if(p.job===10||p.job===9&&p.y<755)assert.match(district(p),/학교/);
  if(p.job===9&&p.y>755)assert.equal(district(p),"편의점 건너편");
  if(p.job===11)assert.match(district(p),/편의점/)
 }
 const patient=pose(crowd[2],0),doctor=pose(crowd[3],0);
 assert.equal(patient.left,false);assert.equal(doctor.left,true);
 assert.ok(doctor.x-patient.x<80&&doctor.x>patient.x);
});
