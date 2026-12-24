const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const source = require('node:fs').readFileSync(require.resolve('../account-client.js'),'utf8')
  .replace('  window.KidscadeAccount =',`  window.hooks = {identity,logout,current:()=>account,mergeStudentState,checkpoint,syncNow,collectState,
    start(a,state){account=a; return resumeStudent({state});}};
  window.KidscadeAccount =`);
const student = {role:'student',loginId:'A',classCode:'X',revision:4};
const storage = () => {
  const map=new Map();
  return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k),map};
};
function setup(sessionStorage=storage()) {
  const data={}, requests=[], responses=[],timers=[];
  const alerts=[];
  const window={alert:message=>alerts.push(message),KidscadeStorage:{
    getInt:k=>Number(data[k]),getRaw:k=>data[k],getJson:k=>data[k],
    setRaw:(k,v)=>data[k]=v,setJson:(k,v)=>data[k]=v,remove:k=>delete data[k]
  }};
  vm.runInNewContext(source,{window,document:{readyState:'loading',addEventListener(){},getElementById(){},
    createElement:()=>({setAttribute(){},style:{},append(){}}),body:{append(){}}},
    navigator:{locks:{request:(k,o,fn)=>fn()}},sessionStorage,localStorage:storage(),crypto:require('node:crypto'),
    setTimeout:(f,ms)=>timers.push([f,ms]),clearTimeout(){},
    async fetch(path,o){
      requests.push([path,o.body&&JSON.parse(o.body)]);
      const reply=responses.shift();
      if (!reply) throw Error('offline');
      const [status,body]=reply;
      return {status,ok:status===200,json:async()=>body};
    }});
  return {...window.hooks,alerts,sessionStorage,data,requests,responses,timers};
}
const reply=(revision,state,loginId='A')=>[200,{ok:true,state,account:{...student,loginId,revision}}];
const conflict=[409,{error:'state_conflict'}];

test('unions goals and independent games, refuses conflicting growth values and game counters',()=>{
  const {mergeStudentState:merge}=setup();
  const base={sproutPower:10,wardrobeGoals:['a']};
  const a={...base,sproutPower:7,wardrobeGoals:['a','b'],playHistory:{games:{one:{plays:1}}}};
  const b={...base,wardrobeGoals:['a','c'],playHistory:{games:{two:{plays:2}}}};
  const result=merge(base,a,b);
  assert.deepEqual([...result.wardrobeGoals],['a','b','c']);
  assert.deepEqual(Object.keys(result.playHistory.games).sort(),['one','two']);
  assert.equal(result.sproutPower,7);
  assert.equal(merge(base,a,{...b,sproutPower:4}),null);
  assert.equal('inventory' in merge(base,a,{...b,inventory:{item:1}}),false);
  assert.equal(merge(base,a,{...b,playHistory:{games:{one:{plays:2}}}}),null);
});

test('rebase once against latest revision while preserving remote growth',async()=>{
  const h=setup();
  await h.start(student,{});
  h.data.sproutPower=10;
  const base=h.collectState();
  await h.start(student,base);
  h.data.avatarV4='000000001';
  const remote={...base,sproutPower:3};
  h.responses.push(conflict,reply(5,remote),reply(6,{...remote,avatarV4:h.data.avatarV4}));
  assert.equal(await h.syncNow(),true);
  assert.equal(h.requests.length,3);
  assert.equal(h.requests[2][1].baseRevision,5);
  assert.equal(h.requests[2][1].state.sproutPower,3);
  assert.equal(h.requests[2][1].state.avatarV4,'000000001');
  assert.equal(h.data.sproutPower,3);
});

test('network failure survives reload in tab, isolated by student and class',async()=>{
  const h=setup();
  await h.start(student,{});
  h.data.sproutPower=4;
  assert.equal(await h.syncNow(),false);
  assert.equal(h.timers[0][1],3000);
  const next=setup(h.sessionStorage);
  for (const changed of [{loginId:'B'},{classCode:'Y'}])
    assert.equal(await next.start({...student,...changed},{}),false);
  assert.equal(next.requests.length,0);
  next.responses.push(reply(5,h.collectState()));
  assert.equal(await next.start(student,{}),true);
  assert.equal(next.requests[0][1].state.sproutPower,4);
  assert.equal(next.requests.length,1);
  assert.equal([...h.sessionStorage.map.keys()].some(k=>k.startsWith('kc_pending')),false);
});

test('different session or a second race stops retries',async()=>{
  for(const id of ['A','B']){
    const h=setup();
    await h.start(student,{});
    h.responses.push(conflict,reply(5,{},id),conflict);
    assert.equal(await h.syncNow(),false);
    assert.equal(await h.syncNow(),false);
    assert.equal(h.requests.length,id==='A'?3:2);
    assert.equal(h.timers.length,0);
  }
});

test('a new student does not import the previous profile, currency or avatar',async()=>{
  const h=setup();
  Object.assign(h.data,{sproutPower:20,avatarV4:'000000001',profile:{nickname:'Old'},playHistory:{games:{old:{plays:9}}}});
  await h.start({...student,revision:0,nickname:'New'},{});
  assert.equal(h.data.sproutPower,0);
  assert.equal(h.data.avatarV4,undefined);
  assert.equal(h.data.profile.nickname,'New');
  assert.equal(Object.keys(h.data.playHistory.games).length,0);
  assert.equal(h.requests.length,0);
});

test('a change during a pending acknowledgement is checkpointed under the new revision',async()=>{
  const h=setup();
  await h.start(student,{});
  const original=h.collectState();
  h.responses.push(reply(5,original));
  const pending=h.syncNow();
  h.data.sproutPower=8;
  assert.equal(await pending,false);
  const entry=[...h.sessionStorage.map.entries()].find(([k])=>k.startsWith('kc_pending'));
  const draft=JSON.parse(entry[1]);
  assert.equal(draft.revision,5);
  assert.equal(draft.state.sproutPower,8);
});

test('one game changed on both devices keeps the draft and blocks a blind replay',async()=>{
  const h=setup();
  await h.start(student,{});
  h.data.playHistory={games:{g:{plays:2}}};
  h.responses.push(conflict,reply(5,{playHistory:{games:{g:{plays:4}}}}));
  assert.equal(await h.syncNow(),false);
  const after=setup(h.sessionStorage);
  assert.equal(await after.start({...student,revision:5},{playHistory:{games:{g:{plays:4}}}}),true);
  assert.equal(after.requests.length,0);
  assert.equal(after.data.playHistory.games.g.plays,4);
  assert.equal([...h.sessionStorage.map.keys()].some(k=>k.startsWith('kc_pending')),true);
});

test('client restores dated goals and partial progress across isolated student stores',async()=>{
  function device(){
    const window={KidscadeCatalog:require('../data/games.json')};
    const context=vm.createContext({window,document:{readyState:'loading',addEventListener(){},
      dispatchEvent(){}},CustomEvent:class {},crypto:require('node:crypto'),
      localStorage:storage(),sessionStorage:storage(),clearTimeout(){},setTimeout(){}});
    for(const path of ['achievement-state.js','app/features/achievements/game-outcome-profiles.js',
      'app/features/avatar/avatar-achievement-rewards.js','achievement-catalog.js'])
      vm.runInContext(require('node:fs').readFileSync(path,'utf8'),context);
    window.KidscadeAchievementCatalog.register();
    vm.runInContext(source.replace('window.hooks = {','window.hooks = {restoreWardrobe,'),context);
    return {...window.hooks,api:window.KidscadeAchievements};
  }
  const a=device(),b=device();
  await a.start(student,{});
  await b.start(student,{});
  const id='kidscade.explorer_5', earned='kidscade.first_result';
  a.api.saveAchievementState({unlocked:{[earned]:{unlockedAt:1700000000000}},progress:{[id]:3}});
  b.api.saveAchievementState({unlocked:{[earned]:{unlockedAt:1710000000000}},progress:{[id]:2}});
  const merged=b.mergeStudentState({},b.collectState(),a.collectState());
  b.restoreWardrobe({state:merged});
  assert.equal(b.api.loadAchievementState().unlocked[earned].unlockedAt,1700000000000);
  assert.equal(b.api.loadAchievementState().progress[id],3);
  // Different devices find different reactions; restoring their union must award
  // the five-discovery milestone without requiring another experiment.
  const recipes=['boil','freeze','melt','condense','brine_dissolve','brine_evap'];
  for(const [i,recipe] of recipes.entries()){
    (i<3?a:b).api.handleGameEvent({event:'milestone',gameId:'matter_playground',name:'reaction_discovered',uniqueKey:recipe});
  }
  const discoveries=b.mergeStudentState({},b.collectState(),a.collectState());
  b.restoreWardrobe({state:discoveries});
  assert.ok(b.api.loadAchievementState().unlocked['matter_playground.milestones_5']);
  assert.equal(b.api.getGameProgress('matter_playground').items.filter(item=>item.unlocked&&item.id.startsWith('matter_playground.discovery_')).length,6);
  await b.start({...student,loginId:'B'},{});
  assert.equal(b.api.loadAchievementState().progress[id],undefined);
  assert.equal(b.api.getGameProgress('matter_playground').unlocked,0);
});

test('conflict replay merges two equal-duration plays through the real history module',()=>{
  const profile=require('../profile-history.js');
  const window={KidscadeProfileHistory:profile};
  vm.runInNewContext(source,{window,document:{readyState:'loading',addEventListener(){}},crypto:require('node:crypto')});
  const base={playHistory:profile.emptyHistory()};
  const device=eventId=>({playHistory:profile.recordSessionState(base.playHistory,{id:'g',seconds:30,eventId},1700000000000)});
  const a=device('tablet-play-01'), b=device('desktop-play-1');
  const combined=window.hooks.mergeStudentState(base,a,b);
  assert.equal(combined.playHistory.games.g.plays,2);
  assert.equal(combined.playHistory.games.g.seconds,60);
  assert.equal(combined.playHistory.recent.length,2);
  const retry=window.hooks.mergeStudentState(base,a,combined);
  assert.equal(retry.playHistory.games.g.plays,2);
  assert.equal(retry.playHistory.recent.length,2);
});

test('favourite removals survive stale lists, new recents win and daily flags do not regress',()=>{
  const h=setup();
  const base={extras:{favorites:['a','b'],recents:['a','b','c','d']}};
  const local={extras:{favorites:['a','c'],recents:['c','a','b','d'],attendance:['2026-01-03'],
    daily:{date:'2026-01-03',progress:[1,0,1]}}};
  const remote={extras:{favorites:['b','d'],recents:['e','a','b','c'],attendance:['2026-01-01'],
    claimed:'2026-01-03',daily:{date:'2026-01-03',progress:[1,1,2]}}};
  const result=h.mergeStudentState(base,local,remote).extras;
  assert.deepEqual([...result.favorites],['d','c']);
  assert.deepEqual([...result.recents],['c','e','a','b']);
  assert.deepEqual([...result.attendance],['2026-01-01','2026-01-03']);
  assert.deepEqual([...result.daily.progress],[1,1,2]);
  assert.equal(result.claimed,undefined);
});

test('restoring daily state does not call a reward action or share flags with the next student',async()=>{
  const window={KidscadeDaily:require('../daily-progress.js').create()};
  const data={};
  window.KidscadeStorage={getInt:()=>0,getRaw:k=>data[k],getJson:k=>data[k],
    setRaw:(k,v)=>data[k]=v,setJson:(k,v)=>data[k]=v,remove:k=>delete data[k]};
  vm.runInNewContext(source.replace('window.hooks = {','window.hooks = {applyCloudState,'),{
    window,document:{readyState:'loading',addEventListener(){}},crypto:require('node:crypto'),
    localStorage:storage(),sessionStorage:storage(),clearTimeout(){},setTimeout(){}});
  const h=window.hooks;
  await h.start(student,{});
  const today=new Date().toLocaleDateString('sv-SE');
  h.applyCloudState({sproutPower:24,extras:{daily:{date:today,progress:[1,1,2]},attendance:[today],
    claimed:today,favorites:['game'],recents:['other']}});
  assert.equal(data.sproutPower,24);
  assert.ok(data.dailyMissions.missions.every(m=>m.claimed));
  assert.equal(h.collectState().extras.claimed,undefined);
  await h.start({...student,loginId:'B',revision:0},{});
  assert.equal(data.dailyMissions,undefined);
  assert.equal(data.attendance,undefined);
  assert.equal(data.dailyRewardClaimed,undefined);
  assert.equal(data.favorites.length,0);
});

test('logout requires server confirmation and coalesces repeated taps',async()=>{
  for(const failed of [null,[500,{ok:false}],[200,{}]]){
    const h=setup();
    await h.start(student,{});
    await h.start(student,h.collectState());
    if(failed)h.responses.push(failed);
    await Promise.all([h.logout(),h.logout()]);
    assert.deepEqual(h.requests.map(r=>r[0]),['/api/account/logout']);
    assert.equal(h.current().loginId,'A');
    assert.match(h.alerts[0],/로그아웃을 확인하지/);
  }
});

test('personal account owner key remains the same after classroom enrollment',()=>{
  const {identity}=setup();
  const personal={role:'student',loginId:'KC-P0123456789ABCDEF01234567',classCode:'P-PRIVATE',personal:true,revision:2};
  assert.equal(identity(personal),identity({...personal,classCode:'ABC',personal:false,revision:3}));
  assert.notEqual(identity(personal),identity({...personal,loginId:'KC-P0123456789ABCDEF01234568'}));
  assert.notEqual(identity(student),identity({...student,classCode:'Y'}));
});
