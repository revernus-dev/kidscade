const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');
const profiles = require('../app/features/achievements/game-outcome-profiles.js');

test('achievement gallery is parseable and loaded by the lobby runtime', () => {
  const gallery = read('achievement-gallery.js');
  const bootstrap = read('main-bootstrap.js');
  assert.doesNotThrow(() => new Function(gallery));
  assert.match(bootstrap, /achievement-gallery\.js/);
  assert.match(gallery, /kidscade:achievement-unlocked/);
  assert.match(gallery, /kidscade:achievements-changed/);
  assert.match(gallery, /업적 도감/);
  assert.match(gallery, /비밀 업적/);
});

test('Cube Architect reports achievements only through its result boundary', () => {
  const source = read('games/cube3d/cube-architect.js');
  assert.doesNotThrow(() => new Function(source));
  assert.match(source, /function reportResult\(kind,score,cleared\)/);
  assert.match(source, /cube3d\.first_blueprint/);
  assert.match(source, /cube3d\.perfect_blueprint/);
  assert.match(source, /cube3d\.net_master/);
  assert.match(source, /cube3d\.landmark_restorer/);
  assert.match(source, /cube3d\.survival_complete/);
});

test('Micro Evolution reports generation and stage achievements', () => {
  const source = read('games/high_micro_evolution/game.js');
  assert.doesNotThrow(() => new Function(source));
  assert.match(source, /high_micro_evolution\.first_generation/);
  assert.match(source, /high_micro_evolution\.generations_10/);
  assert.match(source, /high_micro_evolution\.colony/);
  assert.match(source, /high_micro_evolution\.multicellular/);
  assert.match(source, /achievementProgress\?\.\('high_micro_evolution\.generations_10',state\.reproductions\)/);
});

test('Infinite Arithmetic adopts the SDK and reports match achievements', () => {
  const html = read('games/infinite_gugudan/무한 구구단： 무한루.html');
  assert.match(html, /kidscade-game-sdk\.js/);
  assert.match(html, /data-game-id="infinite_gugudan"/);
  assert.match(html, /infinite_gugudan\.first_win/);
  assert.match(html, /infinite_gugudan\.combo_10/);
  assert.match(html, /infinite_gugudan\.combo_20/);
  assert.match(html, /infinite_gugudan\.correct_25/);
  assert.match(html, /infinite_gugudan\.fraction_win/);
  const inlineScripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/gi)]
    .map(match => match[1])
    .filter(code => code.trim());
  assert.ok(inlineScripts.length > 0);
  for (const code of inlineScripts) assert.doesNotThrow(() => new Function(code));
});


test('all active catalog games that support achievements have a plan or pilot set', () => {
  const catalogSource = read('achievement-catalog.js');
  const raw = JSON.parse(read('data/games.json'));
  const games = (Array.isArray(raw) ? raw : raw.games || []).filter(game => !game.disabled);
  const eligible = games.filter(game => game.achievements !== false);
  assert.deepEqual(games.filter(game => game.achievements === false).map(game => game.id), ['ink_bloom', 'potato_packing', 'lotto_simulator', 'clap_369', 'click_to_best']);
  const pilotIds = new Set(['cube3d','high_micro_evolution','infinite_gugudan']);
  const planIds = new Set([...catalogSource.matchAll(/^\s{4}"([^"]+)":\[/gm)].map(match => match[1]));
  assert.ok(games.length > 0);
  assert.equal(new Set(games.map(game => game.id)).size, games.length);
  const legacyIds = new Set(['squid_survival_versus','squid_redlight','squid_tug','squid_marbles','squid_final','squid_memory_bridge','dalgona_trace']);
  assert.equal([...planIds].filter(id => !legacyIds.has(id)).length, eligible.length - pilotIds.size);
  for (const id of planIds) assert.ok(eligible.some(game => game.id === id) || legacyIds.has(id), 'unknown achievement plan: ' + id);
  for (const game of eligible) {
    if (pilotIds.has(game.id)) continue;
    assert.equal(planIds.has(game.id), true, 'missing achievement plan: ' + game.id);
  }
  assert.match(catalogSource, /trigger:'metric'/);
  assert.match(catalogSource, /metric:item\.metric/);
  assert.doesNotMatch(catalogSource, /completion_count/);
  assert.doesNotMatch(catalogSource, /first_play/);
  for (const game of eligible) assert.ok(profiles.getProfile(game.id), 'missing outcome profile: ' + game.id);
});

test('achievement catalog registers planned definitions without exposing unfinished ones', () => {
  const catalogSource = read('achievement-catalog.js');
  const raw = JSON.parse(read('data/games.json'));
  const games = (Array.isArray(raw) ? raw : raw.games || []).filter(game => !game.disabled);
  const registered = [];
  const events = [];
  const fakeDocument = {
    readyState:'complete',
    addEventListener(){},
    dispatchEvent(event){ events.push(event); return true; }
  };
  const fakeWindow = {
    KidscadeCatalog:{ games },
    KidscadeGameProfiles:profiles,
    KidscadeAchievements:{ registerDefinitions(defs){ registered.push(...defs); return defs.length; } }
  };
  function FakeCustomEvent(type, init = {}) { this.type = type; this.detail = init.detail; }
  const run = new Function('window','document','CustomEvent','setInterval','clearInterval', catalogSource);
  run(fakeWindow, fakeDocument, FakeCustomEvent, () => 0, () => {});
  const plannedGames = games.filter(game => game.achievements !== false && !['cube3d','high_micro_evolution','infinite_gugudan'].includes(game.id));
  const expectedBaseline = plannedGames.reduce((total, game) => total + profiles.getProfile(game.id).baseline.length, 0);
  const extras = fakeWindow.KidscadeAchievementCatalog.extraLive;
  const expectedExtras = plannedGames.reduce((total, game) => total + (extras[game.id] || []).length, 0);
  assert.equal(registered.length, expectedBaseline + plannedGames.length * 3 + expectedExtras);
  const expectedExtraMetrics=plannedGames.reduce((total,game)=>total+(extras[game.id]||[]).filter(item=>item.metric).length,0);
  assert.equal(registered.filter(def => def.trigger === 'metric').length, expectedBaseline + expectedExtraMetrics);
  for (const game of plannedGames) {
    assert.equal(registered.filter(def => def.gameId === game.id && def.id.endsWith('.planned_first') && def.enabled === false).length, 1);
    for (const item of profiles.getProfile(game.id).baseline) {
      const definition = registered.find(def => def.id === game.id + '.' + item.slot);
      assert.equal(definition.enabled, true);
      assert.equal(definition.metric, item.metric);
      assert.equal(definition.target, item.target);
    }
  }
  assert.equal(registered.filter(def => def.trigger === 'completion_count').length, 0);
  assert.equal(registered.find(def => def.id === 'high_seed_baseball.first_win').metric, 'wins');
  assert.equal(registered.find(def => def.id === 'low_wordris.runs_10').target, 10);
  assert.equal(registered.find(def => def.id === 'pixel_editor.creations_5').metric, 'creationsSaved');
  assert.equal(registered.find(def => def.id === 'high_little_world.milestones_5').metric, 'uniqueMilestones');
  assert.equal(registered.find(def => def.id === 'low_perfect_pitch.mastery').enabled, true);
  assert.equal(registered.find(def => def.id === 'low_perfect_pitch.secret').enabled, true);
  assert.equal(registered.find(def => def.id === 'high_twelve_island.mastery').enabled, false);
  assert.equal(registered.find(def => def.id === 'high_seed_baseball.home_run').enabled, true);
  assert.equal(registered.find(def => def.id === 'high_human_history_cards.iron_age').enabled, true);
  assert.equal(registered.find(def => def.id === 'high_factory_tycoon.zero_waste_30').enabled, true);
  assert.equal(registered.find(def => def.id === 'job_scuba_diver.hadal_mission').hidden, true);
  assert.equal(registered.find(def => def.id === 'high_little_world.roads').enabled, true);
  assert.equal(events.some(event => event.type === 'kidscade:achievement-catalog-ready'), true);
  const freePlay = games.find(game => game.id === 'matter_playground');
  assert.ok(freePlay && !freePlay.disabled);
  assert.equal(freePlay.achievements, true);
  assert.equal(profiles.getProfile(freePlay.id).model, 'sandbox');
  assert.equal(Object.hasOwn(fakeWindow.KidscadeAchievementCatalog.plans, freePlay.id), true);
  assert.equal(registered.filter(def => def.gameId === freePlay.id && def.enabled).length, 25);

  // The runtime must respect the opt-out even if a plan already exists.
  const withPlan = games.find(game => game.id === 'pixel_editor');
  fakeWindow.KidscadeCatalog.games = [{ ...withPlan, achievements:false }];
  registered.length = 0;
  run(fakeWindow, fakeDocument, FakeCustomEvent, () => 0, () => {});
  assert.equal(registered.length, 0);
});

test('common launcher records visits for analytics without first-play achievements', () => {
  const launcher = read('game-launcher.js');
  const catalog = read('achievement-catalog.js');
  assert.match(launcher, /KidscadeAchievements\?\.recordPlayedGame\?\.\(gameId, startedAt\)/);
  assert.doesNotMatch(catalog, /first_play/);
  const bootstrap = read('main-bootstrap.js');
  assert.match(bootstrap, /'app\/features\/achievements\/game-outcome-profiles\.js',[\s\S]*'achievement-catalog\.js',\s*'achievement-gallery\.js'/);
});


test('V4 reward candidates use actual catalog, item IDs and enabled achievement definitions', () => {
  const rewards = require('../app/features/avatar/avatar-achievement-rewards.js');
  const achievements = require('../achievement-state.js');
  const games = JSON.parse(read('data/games.json')).games;
  const fakeWindow = { KidscadeCatalog:{games}, KidscadeGameProfiles:profiles, KidscadeAchievements:achievements };
  const fakeDocument = { readyState:'complete', dispatchEvent(){ return true; } };
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    fakeWindow, fakeDocument, function(){}, ()=>0, ()=>{}
  );
  const renderer = {};
  // Only load the option metadata; no Canvas drawing or browser test is claimed.
  new Function('window','document','URL',read('app/features/avatar/avatar-v4-runtime.js'))(
    renderer, { currentScript:{src:'https://example.test/app/features/avatar/avatar-v4-runtime.js'}, baseURI:'https://example.test/', createElement:()=>({}) }, URL
  );
  const groups = renderer.KidscadeAvatarV4.groups;
  assert.equal(rewards.rewards.length,168);
  assert.deepEqual(rewards.SLOT_COUNTS, groups.map(row=>row.length-1));
  assert.equal(rewards.SLOT_COUNTS.reduce((n,count)=>n+count,0),184);
  assert.equal(groups.reduce((n,row,slot)=>n+row.slice(1).filter((_,option)=>rewards.isBasic(slot,option)).length,0),16);
  assert.equal(new Set(rewards.rewards.map(r=>r.gameId)).size,rewards.rewards.length);
  assert.equal(new Set(rewards.rewards.map(r=>r.slot+':'+r.option)).size,rewards.rewards.length);
  const definitionFor = id=>achievements.getDefinition(id);
  for(const r of rewards.rewards){
    assert.ok(games.some(game=>game.id===r.gameId && game.achievements!==false && !game.disabled));
    assert.equal(groups[r.slot][r.option+1],r.label);
    assert.equal(rewards.isBasic(r.slot,r.option),false);
    assert.equal(rewards.getGameReward(r.gameId),r);
    assert.equal(rewards.getReward(r.slot,r.option),r);
    const state={unlocked:{}};
    assert.equal(rewards.inspect(r.slot,r.option,{achievementState:state,definitionFor}).status,'incomplete');
    for(const id of r.achievementIds){
      assert.equal(definitionFor(id).enabled,true);
      assert.equal(definitionFor(id).gameId,r.gameId);
      state.unlocked[id]={unlockedAt:123};
    }
    assert.equal(rewards.inspect(r.slot,r.option,{achievementState:state,definitionFor}).status,'candidate');
    assert.equal(rewards.inspect(r.slot,r.option,{achievementState:state}).status,'unavailable');
    assert.equal(rewards.inspect(r.slot,r.option,{achievementState:state,definitionFor:id=>({...definitionFor(id),enabled:false})}).status,'unavailable');
  }
  assert.equal(rewards.inspect(0,0).status,'basic');
  assert.equal(rewards.inspect(0,1).status,'basic');
  assert.equal(rewards.inspect(6,0).status,'basic');
  const unassigned=rewards.SLOT_COUNTS.flatMap((count,slot)=>Array.from({length:count},(_,option)=>[slot,option])).find(([slot,option])=>!rewards.isBasic(slot,option)&&!rewards.getReward(slot,option));
  if(unassigned)assert.equal(rewards.inspect(...unassigned).status,'unassigned');
  assert.equal(rewards.inspect(0,24).status,'invalid');
  assert.equal(rewards.inspect('0',2).status,'invalid');
  const arithmetic=rewards.getGameReward('infinite_gugudan');
  const [first,second]=arithmetic.achievementIds;
  const state={unlocked:{[first]:{unlockedAt:123},[second]:true}};
  assert.equal(rewards.inspect(arithmetic.slot,arithmetic.option,{achievementState:state,definitionFor}).status,'incomplete');
  state.unlocked[second]={unlockedAt:456};
  assert.equal(rewards.inspect(arithmetic.slot,arithmetic.option,{achievementState:state,definitionFor}).status,'candidate');
  assert.equal(rewards.inspect(arithmetic.slot,arithmetic.option,{achievementState:{unlocked:{}},definitionFor}).status,'incomplete');
});


test('completion-linked reward rules reject failed, abandoned and wrong-scope results', () => {
  const achievements = require('../achievement-state.js');
  const games = JSON.parse(read('data/games.json')).games;
  const fakeWindow = { KidscadeCatalog:{games}, KidscadeGameProfiles:profiles, KidscadeAchievements:achievements };
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    fakeWindow, {readyState:'complete',dispatchEvent(){}}, function(){}, ()=>0, ()=>{}
  );
  const cases=[
    ['low_parabola_battle','campaign'],
    ['language_word_siege','run']
  ];
  const previous=global.localStorage;
  try {
    for(const [gameId,scope] of cases){
      const memory=new Map();
      global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
      const id=gameId+'.mastery';
      const emit=detail=>achievements.handleGameEvent({event:'result',gameId,...detail});
      const reward=require('../app/features/avatar/avatar-achievement-rewards.js').getGameReward(gameId);
      const status=()=>require('../app/features/avatar/avatar-achievement-rewards.js').inspect(reward.slot,reward.option,{
        achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition
      }).status;
      for(const detail of [
        {scope,status:'abandoned',outcome:'clear'},
        {scope,status:'completed',outcome:'fail'},
        {scope:'stage',status:'completed',outcome:'clear'},
        {scope,outcome:'clear'}
      ]){
        emit(detail);
        assert.equal(achievements.loadAchievementState().unlocked[id],undefined);
        assert.equal(status(),'incomplete');
      }
      emit({scope,status:'completed',outcome:'clear'});
      assert.equal(status(),'candidate');
      const first=achievements.loadAchievementState().unlocked[id].unlockedAt;
      emit({scope,status:'completed',outcome:'clear'});
      assert.equal(achievements.loadAchievementState().unlocked[id].unlockedAt,first);
    }
  } finally {
    if(previous===undefined)delete global.localStorage;else global.localStorage=previous;
  }
});


test('phase 3 rewards require CPU victory, top division title, first answers or distinct bridges', () => {
  const achievements=require('../achievement-state.js');
  const rewards=require('../app/features/avatar/avatar-achievement-rewards.js');
  const games=JSON.parse(read('data/games.json')).games;
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    {KidscadeCatalog:{games},KidscadeGameProfiles:profiles,KidscadeAchievements:achievements},
    {readyState:'complete',dispatchEvent(){}},function(){},()=>0,()=>{}
  );
  const previous=global.localStorage;
  let memory=new Map();
  global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
  const emit=(gameId,detail)=>achievements.handleGameEvent({event:'result',gameId,...detail});
  const status=gameId=>{
    const r=rewards.getGameReward(gameId);
    return rewards.inspect(r.slot,r.option,{achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition}).status;
  };
  try {
    const cases=[
      ['high_seed_volleyball',{scope:'match',status:'completed',outcome:'win',mode:'cpu',winner:0,target:7},
        [{mode:'practice'},{mode:'2p'},{target:5},{outcome:'loss'},{winner:1},{status:'abandoned'}]],
      ['high_seed_fc_manager',{scope:'campaign',status:'completed',outcome:'win',division:1,rank:1},
        [{division:2},{division:0},{rank:2},{scope:'match'},{status:'abandoned'}]],
      ['swipe_spelling',{scope:'session',status:'completed',mode:'standard',correct:18,total:20,accuracy:90},
        [{mode:'review'},{correct:17},{total:19},{status:'abandoned'}]]
    ];
    for(const [id,good,bad] of cases){
      for(const patch of bad){emit(id,{...good,...patch});assert.equal(status(id),'incomplete');}
      emit(id,good);assert.equal(status(id),'candidate');
    }
    const id='high_bridge_builder';
    const crossing=stage=>achievements.handleGameEvent({event:'milestone',gameId:id,name:'bridge_crossing',uniqueKey:String(stage)});
    for(let n=0;n<25;n++)crossing(1);
    assert.equal(status(id),'incomplete');
    for(const stage of [0,41,100,'01','x'])crossing(stage);
    achievements.handleGameEvent({event:'milestone',gameId:id,name:'unrelated',uniqueKey:'40'});
    for(let stage=2;stage<=19;stage++)crossing(stage);
    assert.equal(status(id),'incomplete');
    crossing(20);assert.equal(status(id),'candidate');
    memory=new Map();assert.equal(status(id),'incomplete');
  }finally{if(previous===undefined)delete global.localStorage;else global.localStorage=previous;}
});


test('sports report results only at actual match and title boundaries',()=>{
  const volley=read('games/high_seed_volleyball/game.js').match(/^function finish\(winner\)\{[\s\S]*?(?=^function )/m)[0];
  const futsal=read('games/high_seed_fc_manager/game.js').match(/^function finishRound\(f,hg,ag,replayData,resultViewToken\)\{[\s\S]*?^\}/m)[0];
  const events=[], win={KidscadeGame:{result:d=>events.push(d)}};
  const el={classList:{remove(){}},textContent:''};
  const boot=new Function('window','document','serveText','result','sound',
    "let playing=true,renderDirty=false,score=[7,3],mode='cpu',difficulty='normal',target=7,matchBest=8;"+volley+";return finish;");
  let finish=boot(win,{getElementById:()=>el},el,el,()=>{});
  finish(0);finish(0);
  assert.equal(events.length,1);
  assert.equal(events[0].outcome,'win');
  finish=boot(win,{getElementById:()=>el},el,el,()=>{});
  finish(1);assert.equal(events.length,2);assert.equal(events[1].outcome,'loss');
  const run=new Function('window','division','round','ranking',
    "const f={home:'my',away:'other'},state={clubId:'my',table:{my:{pts:10}},round,schedule:[[],[]],pyramid:division?{division}:null,matchHistory:[],season:2,roster:[],budget:0};const resultToTable=()=>{},currentFixtures=()=>[f],opponent=()=>({id:'other'}),leagueLabel=()=>'',clone=x=>x,settlePlayerCondition=()=>{},save=()=>{},updateTop=()=>{},sdkScore=()=>{},rank=()=>ranking;"+futsal+";finishRound(f,1,0,null,'round-test');");
  for(const args of [[1,0,1],[2,1,1],[0,1,1],[1,1,2]])run(win,...args);
  assert.equal(events.length,2);
  run(win,1,1,1);assert.equal(events.length,3);
  assert.equal(events[2].division,1);assert.equal(events[2].rank,1);assert.equal(events[2].resultViewToken,'round-test');
});


test('adventure reward candidates require real success and reject partial or failed runs',()=>{
  const achievements=require('../achievement-state.js');
  const rewards=require('../app/features/avatar/avatar-achievement-rewards.js');
  const games=JSON.parse(read('data/games.json')).games;
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    {KidscadeCatalog:{games},KidscadeGameProfiles:profiles,KidscadeAchievements:achievements},
    {readyState:'complete',dispatchEvent(){}},function(){},()=>0,()=>{}
  );
  const previous=global.localStorage,memory=new Map();
  global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
  const status=gameId=>{
    const r=rewards.getGameReward(gameId);
    return rewards.inspect(r.slot,r.option,{achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition}).status;
  };
  try{
    const cases=[
      ['hell_departure',{scope:'stage',status:'completed',outcome:'clear',stage:30,mode:'normal'},[{stage:29},{mode:'practice'},{mode:'fly'}]],
      ['high_corn_maze',{scope:'run',status:'completed',outcome:'clear',cleared:true},[{cleared:false}]],
      ['yi_sun_sin',{scope:'run',status:'completed',outcome:'win'},[{outcome:'loss'}]],
      ['squid_survival',{scope:'run',status:'completed',outcome:'win',roundsCleared:6,roundsTotal:6},[{roundsCleared:5},{roundsTotal:5}]],
      ['high_ota_typographic_horror',{scope:'stage',status:'completed',outcome:'clear'},[]],
      ['high_midnight_diner',{scope:'run',status:'completed',outcome:'win',safeBites:10},[{safeBites:9}]],
      ['high_folklore_night_guard',{scope:'shift',status:'completed',outcome:'clear',mode:'full'},[{mode:'practice'},{mode:'night5'}]],
      ['high_haunted_school_exorcist',{scope:'mission',status:'completed',outcome:'clear',seals:8},[{seals:7},{seals:undefined}]],
      ['trivia_drift_survival',{scope:'campaign',status:'completed',outcome:'clear',ending:'radio'},[{ending:'failed'},{ending:undefined}]],
      ['high_code_quest',{scope:'stage',status:'completed',outcome:'clear',allCleared:true},[{allCleared:false},{allCleared:'true'}]]
    ];
    for(const [gameId,good,bad] of cases){
      const emit=detail=>achievements.handleGameEvent({event:'result',gameId,...detail});
      for(const patch of [...bad,{status:'abandoned'},{status:'failed'},{scope:'creation'},{outcome:'fail'}]){
        emit({...good,...patch});assert.equal(status(gameId),'incomplete',gameId);
      }
      emit(good);assert.equal(status(gameId),'candidate',gameId);
    }
    const caught=id=>achievements.handleGameEvent({event:'milestone',gameId:'openmon_expedition',name:'monster_caught',uniqueKey:'caught:'+id,id});
    for(let i=0;i<10;i++)caught('a');
    assert.equal(status('openmon_expedition'),'incomplete');
    for(const id of ['b','c','d'])caught(id);
    assert.equal(status('openmon_expedition'),'incomplete');
    caught('e');assert.equal(status('openmon_expedition'),'candidate');
  }finally{if(previous===undefined)delete global.localStorage;else global.localStorage=previous;}
});


test('job and management rewards reject unsuccessful shifts, repeat missions and tutorial missions',()=>{
  const achievements=require('../achievement-state.js');
  const rewards=require('../app/features/avatar/avatar-achievement-rewards.js');
  const games=JSON.parse(read('data/games.json')).games;
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    {KidscadeCatalog:{games},KidscadeGameProfiles:profiles,KidscadeAchievements:achievements},
    {readyState:'complete',dispatchEvent(){}},function(){},()=>0,()=>{}
  );
  const previous=global.localStorage,memory=new Map();
  global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
  const status=gameId=>{
    const r=rewards.getGameReward(gameId);
    return rewards.inspect(r.slot,r.option,{achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition}).status;
  };
  try{
    const cases=[
      ['high_air_traffic_control',{scope:'shift',status:'completed',outcome:'clear',flights:6,incidents:0},[{flights:5},{incidents:1}]],
      ['sim_tidy_king',{scope:'mission',status:'completed',outcome:'clear',level:2},[{level:1}]],
      ['low_juice_maker',{scope:'run',status:'completed',outcome:'clear',orders:5},[{orders:4}]],
      ['job_internal_medicine',{scope:'shift',status:'completed',patients:6,successful:5},[{patients:5},{successful:4}]],
      ['job_teacher_classroom',{scope:'shift',status:'completed',outcome:'clear',successful:18,activities:20},[{successful:17},{activities:19}]],
      ['math_stationery_boss',{scope:'shift',status:'completed',outcome:'clear',accuracy:90},[{accuracy:89}]],
      ['math_icecream_division',{scope:'shift',status:'completed',outcome:'clear',orders:10},[{orders:9}]],
      ['alien_sandwich',{scope:'shift',status:'completed',outcome:'clear',orders:8},[{orders:7}]]
    ];
    for(const [gameId,good,bad] of cases){
      const emit=detail=>achievements.handleGameEvent({event:'result',gameId,...detail});
      for(const patch of [...bad,{status:'abandoned'},{status:'failed'},{scope:'creation'},...(good.outcome?[{outcome:'fail'}]:[])]){
        emit({...good,...patch});assert.equal(status(gameId),'incomplete',gameId);
      }
      emit(good);assert.equal(status(gameId),'candidate',gameId);
    }
    const milestone=(gameId,name,detail)=>achievements.handleGameEvent({event:'milestone',gameId,name,...detail});
    milestone('korean_farm','first_harvest',{});assert.equal(status('korean_farm'),'incomplete');
    milestone('korean_farm','first_crop_sale',{});assert.equal(status('korean_farm'),'candidate');
    milestone('job_nail_artist','quality_streak',{combo:2});assert.equal(status('job_nail_artist'),'incomplete');
    milestone('job_nail_artist','quality_streak',{combo:3});assert.equal(status('job_nail_artist'),'candidate');
    milestone('high_ecopolis','ecosystem_restored',{restored:89});assert.equal(status('high_ecopolis'),'incomplete');
    milestone('high_ecopolis','ecosystem_restored',{restored:90});assert.equal(status('high_ecopolis'),'candidate');
    for(const slot of ['autonomous_village','trust_90']){
      achievements.handleGameEvent({event:'achievement',gameId:'high_twelve_island',achievementId:'high_twelve_island.'+slot});
      assert.equal(status('high_twelve_island'),slot==='trust_90'?'candidate':'incomplete');
    }
    for(const [gameId,name,keys] of [
      ['job_police_car','patrol_success',['pursuit','accident','traffic']],
      ['job_drone_pilot','drone_success',['photo','delivery','course']]
    ]){
      for(let i=0;i<10;i++)milestone(gameId,name,{uniqueKey:keys[0]});
      milestone(gameId,name,{uniqueKey:'tutorial'});
      milestone(gameId,name,{uniqueKey:'invalid'});
      milestone(gameId,'unrelated',{uniqueKey:keys[2]});
      assert.equal(status(gameId),'incomplete');
      milestone(gameId,name,{uniqueKey:keys[1]});assert.equal(status(gameId),'incomplete');
      milestone(gameId,name,{uniqueKey:keys[2]});assert.equal(status(gameId),'candidate');
    }
  }finally{if(previous===undefined)delete global.localStorage;else global.localStorage=previous;}
});


test('strategy, challenge and management rewards require successful thresholds, not practice or incomplete runs',()=>{
  const achievements=require('../achievement-state.js');
  const rewards=require('../app/features/avatar/avatar-achievement-rewards.js');
  const games=JSON.parse(read('data/games.json')).games;
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    {KidscadeCatalog:{games},KidscadeGameProfiles:profiles,KidscadeAchievements:achievements},
    {readyState:'complete',dispatchEvent(){}},function(){},()=>0,()=>{}
  );
  const previous=global.localStorage,memory=new Map();
  global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
  const status=gameId=>{
    const r=rewards.getGameReward(gameId);
    return rewards.inspect(r.slot,r.option,{achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition}).status;
  };
  try{
    const cases=[
      ["high_quarantine_17",{"event":"milestone","name":"q17_trust","accuracy":88,"final":true},[{"accuracy":87},{"event":"result"},{"name":"other"},{"final":false}]],
      ["high_byeokrando_voyage",{"event":"milestone","name":"merchant_rank","rank":2},[{"rank":1},{"event":"result"},{"name":"other"}]],
      ["high_outbreak_korea",{"event":"milestone","name":"korea_recovery","control":140,"won":true},[{"control":139},{"event":"result"},{"name":"other"},{"won":false}]],
      ["another_earth",{"event":"milestone","name":"history_compare","years":10},[{"years":9},{"event":"result"},{"name":"other"}]],
      ["probability_dice_survival",{"event":"milestone","name":"dice_streak","streak":5,"mode":"solo"},[{"streak":4},{"event":"result"},{"name":"other"},{"mode":false}]],
      ["tod_mot_chatgetda_kkwaekkori",{"event":"milestone","name":"challenge_clear","level":3,"mode":"challenge"},[{"level":2},{"event":"result"},{"name":"other"},{"mode":false}]],
      ['job_takoyaki_simulator',{event:'result',scope:'shift',status:'completed',outcome:'clear',holes:12,orders:1},[{holes:11},{status:'failed'},{outcome:'fail'},{scope:'run'}]],
      ['job_steak_master',{event:'result',scope:'shift',status:'completed',rounds:5,score:360,mode:'normal'},[{rounds:4},{score:359},{mode:'practice'},{status:'abandoned'},{scope:'run'}]],
      ['job_bogle_bunsik',{event:'result',scope:'shift',status:'completed',outcome:'clear',revenue:5200},[{revenue:5199},{status:'failed'},{outcome:'fail'},{scope:'run'}]],
      ['alien_pizza',{event:'milestone',name:'pizza_combo',combo:5},[{combo:4},{name:'unrelated'},{event:'result'}]],
      ['burger_master',{event:'milestone',name:'burger_combo',combo:5},[{combo:4},{name:'unrelated'},{event:'result'}]],
      ['high_metro_planner',{event:'milestone',name:'metro_month',cities:5,profit:1,profitable:true},[{cities:4},{profitable:false},{name:'unrelated'},{event:'result'}]],
      ['math_base10_blocks',{event:'result',scope:'campaign',status:'completed',outcome:'clear',cooked:3},[{cooked:2},{status:'abandoned'},{outcome:'fail'},{scope:'shift'}]]
    ];
    for(const [gameId,good,bad] of cases){
      for(const patch of bad){achievements.handleGameEvent({gameId,...good,...patch});assert.equal(status(gameId),'incomplete',gameId);}
      achievements.handleGameEvent({gameId,...good});assert.equal(status(gameId),'candidate',gameId);
    }
  }finally{if(previous===undefined)delete global.localStorage;else global.localStorage=previous;}
});

test('phase 7 game boundaries emit only on successful play',()=>{
  const events=[];
  const sdk={milestone(name,payload){events.push({name,...payload});return true;}};
  const win={KidscadeGame:sdk,parent:{KidscadeGame:sdk}};
  const part=(file,start,end)=>{
    const s=read(file),a=s.indexOf(start),b=s.indexOf(end,a+start.length);
    assert.ok(a>=0&&b>a,file);return s.slice(a,b);
  };
  const check=(name,run,good,...bad)=>{
    events.length=0;
    for(const args of bad)run(win,...args);
    assert.equal(events.length,0,name);
    run(win,...good);
    assert.deepEqual(events.map(e=>e.name),[name]);
  };
  const q='games/high_quarantine_17/game-v2.js';
  check('q17_trust',new Function('window','weekIndex','totalCorrect','trust','infection',
    'const weeks=Array(8),state={weekIndex,totalCases:100,totalCorrect,trust,infection};'+
    part(q,'const MISSION_TARGETS=','function missionStatus(')+part(q,'function endingData()','let best=state.score;')+'}finalText();'),
    [7,88,72,8],[6,100,100,0],[7,87,72,8],[7,88,71,8],[7,88,72,9]);
  const promote=part('games/high_byeokrando_voyage/벽란도 상행기-launch.html','const promotion=','const baseHref=');
  const original='if(idx>State.rankSeen){State.rankSeen=idx;showRankUp(idx)}';
  assert.ok(read('games/high_byeokrando_voyage/벽란도 상행기.html').includes(original));
  const patched=new Function('html',promote+'return html;')(original);
  check('merchant_rank',new Function('window','idx','rankSeen','const State={rankSeen},showRankUp=()=>{};'+patched),
    [2,1],[1,0],[2,2]);
  check('korea_recovery',new Function('window','win','controlTicks','done',
    'const state={controlTicks,done};'+part('games/high_outbreak_korea/OUTBREAK KOREA.html','function finishGame(win)','state.speed=0;')+'}finishGame(win);'),
    [true,140,false],[false,140,false],[true,139,false],[true,140,true]);
  check('history_compare',new Function('window','baseline','chosenYear','comparedHistory','forkKind',
    'const forkYear=15;'+part('games/another-earth/app.mjs','if(baseline && forkKind','calendar();')),
    [true,25,false,'trade'],[true,24,false,'trade'],[false,25,false,'trade'],[true,25,true,'trade'],
    ...['peace','shield','harvest'].map(kind=>[true,25,false,kind]));
  check('dice_streak',new Function('window','mode','streak','alive',
    'const state={mode,players:[{streak}]},outcomes=[{alive}];'+part('games/probability_dice_survival/game.js','const survived=outcomes[0].alive;','el.overlay.textContent=')),
    ['solo',5,true],['duel',5,true],['solo',4,true],['solo',5,false]);
  check('challenge_clear',new Function('window','mode','challengeLevel','timeRemaining','count',
    'const found=Array(count),town={order:Array(3)};'+part('games/tod_mot_chatgetda_kkwaekkori/game.js','function completeChallengeStage(){','challengeBest=Math.max')+'}completeChallengeStage();'),
    ['challenge',3,1,3],['challenge',2,1,3],['challenge',3,0,3],['challenge',3,1,2],['explore',3,1,3]);
});

test('phases 8–11 reject missed goals and map all 95 successful events',()=>{
  const achievements=require('../achievement-state.js');
  const rewards=require('../app/features/avatar/avatar-achievement-rewards.js');
  const games=JSON.parse(read('data/games.json')).games;
  new Function('window','document','CustomEvent','setInterval','clearInterval',read('achievement-catalog.js'))(
    {KidscadeCatalog:{games},KidscadeGameProfiles:profiles,KidscadeAchievements:achievements},
    {readyState:'complete',dispatchEvent(){}},function(){},()=>0,()=>{}
  );
  const previous=global.localStorage,memory=new Map();
  global.localStorage={getItem:key=>memory.get(key)??null,setItem:(key,value)=>memory.set(key,String(value))};
  const status=gameId=>{
    const r=rewards.getGameReward(gameId);
    return rewards.inspect(r.slot,r.option,{achievementState:achievements.loadAchievementState(),definitionFor:achievements.getDefinition}).status;
  };
  try{
    const cases=[
      ["doodle_aquarium",{"event":"result","scope":"creation","status":"completed","outcome":"clear"},[{"status":"abandoned"}]],
      ["physics_lab",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["western_quickdraw",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["dialect_tour",{"event":"result","scope":"run","status":"completed","outcome":"clear"},[{"outcome":"loss"}]],
      ["molecule_workshop",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["kor_hand_twist_typing",{"event":"result","scope":"session","status":"completed","outcome":"clear","score":30},[{"score":29}]],
      ["high_story_builder",{"event":"result","scope":"creation","status":"completed","outcome":"clear"},[{"status":"abandoned"}]],
      ["low_math_number_tower",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_classroom_war_3d",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_pass_mafia",{"event":"result","scope":"match","status":"completed","outcome":"win"},[{"outcome":"loss"}]],
      ["math_timing_lcd",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_math_dog_runner",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["music_neon_rift",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_sand_art_studio",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_melody_workshop",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_top_king",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_kite_wind_rider",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["trivia_school_survival",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["trivia_zoolympic",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["sim_mosquito",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["kor_handwriting_party",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_muk_jji_ppa",{"event":"result","scope":"match","status":"completed","outcome":"win"},[{"outcome":"loss"}]],
      ["toddler_photo_coloring",{"event":"result","scope":"creation","status":"completed","outcome":"clear","score":100},[{"score":99}]],
      ["tod_shape_color",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["kor_sentence_train",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_hidden_emoji",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_heaven_stairs",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["chosung_bomb",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_order_pang",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_big_puzzle_time",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["hero_english",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_chick_shell",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_symbol_duel",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_antarctic_exploration",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_emoji_minesweeper",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_nyam_universe",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["triangle_compare",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["lab_water_sort",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_rubiks_cube",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_3d_block_painter",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_little_sculptor",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["geo_exorcist",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_history_match",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["magic_scale",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["hanja_survivors_8",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_rhythm_dash",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["korea_puzzle",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["laser_angle",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["kor_typing_tadak",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["math_quiz",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["fraction_quiz",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["snake_math",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["threes",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["math_tower_defense",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_gugudan_stairs",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["joseon_janggu",{"event":"result","scope":"run","status":"completed","outcome":"clear","accuracy":80},[{"accuracy":79}]],
      ["trash_runner",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_cleanup_squad",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["code_breaker",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["alkkagi_janggi",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["word_snake",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["sudoku",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_fraction_smith",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["polygon_area",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["patience_tower",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["math_corner_clash",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["jineung_bird",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["triangle_situation",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["korean_vocab",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["language_arcade",{"event":"result","scope":"session","status":"completed","outcome":"clear"},[{"outcome":"loss"}]],
      ["math_rune_forest",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["spelling_frog",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_puzzle_time",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["hanja_test",{"event":"result","scope":"campaign","status":"completed","outcome":"win"},[{"outcome":"loss"}]],
      ["piano_studio",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["school_tower",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["pixel_editor",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_emoji_pang",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["tod_puzzle_bobble",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_omok_arena",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_star_hoppers",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_monkey_vines",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_penguin_ice_pop",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_color_stack",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_traditional_play_yard",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["toddler_three_friends_set",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["low_wordchain_arena",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_body_muscle_lab",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_disaster_city",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_emergency_escape",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["high_history_map",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["gigacity_lite",{"event":"milestone","name":"sky_explorer"},[{"name":"other"}]],
      ["high_one_life",{"event":"result","scope":"run","status":"completed","outcome":"clear"},[{"outcome":"loss"}]],
      ["high_road_weaver",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]],
      ["zombie_rescue",{"event":"milestone","name":"wardrobe_goal","completed":true},[{"completed":false}]]
    ];
    for(const [gameId,good,bad] of cases){
      for(const patch of bad){achievements.handleGameEvent({gameId,...good,...patch});assert.equal(status(gameId),'incomplete',gameId);}
      achievements.handleGameEvent({gameId,...good});assert.equal(status(gameId),'candidate',gameId);
    }
  }finally{if(previous===undefined)delete global.localStorage;else global.localStorage=previous;}
});


test('linked reward labels stay private for undiscovered secret achievements',()=>{
  const bootstrap=read('main-bootstrap.js'), gallery=read('achievement-gallery.js');
  assert.ok(bootstrap.includes('app/features/avatar/avatar-achievement-rewards.js'));
  const api=require('../app/features/avatar/avatar-achievement-rewards.js');
  const markup=new Function('window','escapeHtml','TYPE_LABELS','clamp',
    gallery.slice(gallery.indexOf('function achievementMarkup'),gallery.indexOf('function renderOverlay'))+'return achievementMarkup;'
  )({KidscadeAvatarRewards:api},String,{},Math.min);
  for(const reward of api.rewards){
    const item={gameId:reward.gameId,id:reward.achievementIds[0],title:'목표',description:'설명',target:1};
    assert.ok(markup(item).includes('연결 아이템 · '+reward.label));
    assert.ok(!markup({...item,hidden:true}).includes('연결 아이템'));
    assert.ok(!markup({...item,id:'other'}).includes('연결 아이템'));
  }
});

test('Emergency City reports six resolved events only to its same-origin parent',()=>{
  const source=read('games/high_disaster_city/ui.js');
  const report=new Function('window','s',source.slice(source.indexOf('// Keep the standalone canvas'),source.indexOf("$('resultTime').textContent")));
  const messages=[],win={location:{origin:'https://example.test'},parent:{postMessage:(data,target)=>messages.push([data,target])}};
  report(win,{stats:{resolved:5}});
  report(win,{stats:{resolved:6}});
  win.parent=win;
  report(win,{stats:{resolved:7}});
  assert.equal(messages.length,1);
  assert.equal(messages[0][1],win.location.origin);
  assert.deepEqual(messages[0][0].detail,{gameId:'high_disaster_city',event:'milestone',name:'wardrobe_goal',completed:true});
});


test('achievement album keeps real progress, subject filters and hidden reward conditions',()=>{
  const gallery=read('achievement-gallery.js');
  const helpers=gallery.slice(gallery.indexOf('  function albumGroups('),gallery.indexOf('  function renderOverlay('));
  const items=[{id:'g.a',gameId:'g',title:'공개 목표',description:'정답',target:3,progress:2,unlocked:false},{id:'g.b',gameId:'g',title:'비밀 이름',description:'비밀 조건',target:99,progress:98,hidden:true,unlocked:false}];
  const other=[{id:'h.a',gameId:'h',title:'도전',unlocked:true}];
  const games=[{id:'g',title:'수학 게임',subject:'math',cover:'assets/g.png'},{id:'h',title:'과학 게임',subject:'science',cover:'javascript:alert(1)'}];
  const snapshot={fixture:true};
  const achievements={getDefinitions:()=>[...items,...other],loadAchievementState:()=>snapshot,getGameProgress:(id,state)=>{assert.equal(state,snapshot);const list=id==='g'?items:other;const unlocked=list.filter(i=>i.unlocked).length;return {items:list,total:list.length,unlocked,percent:unlocked/list.length*100}}};
  const window={KidscadeCatalog:{games},KidscadeAvatarRewards:{getGameReward:id=>id==='g'?{label:'비밀 모자',condition:'비밀 조건',achievementIds:['g.b']}:null}};
  const escape=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
  const {albumGroups,albumCard}=new Function('window','SUBJECTS','escapeHtml','clamp',helpers+';return {albumGroups,albumCard}')(window,{math:'수학',science:'과학',other:'기타'},escape,(x,a,b)=>Math.max(a,Math.min(b,x)));
  const all=albumGroups(achievements,'','all','all');assert.equal(all.length,2);assert.equal(all[0].gameId,'h');
  assert.ok(!albumCard(all[0]).includes('javascript:'));
  const math=albumGroups(achievements,'','all','math');assert.equal(math.length,1);assert.equal(math[0].reward,null);assert.ok(albumCard(math[0]).includes('assets/g.png'));assert.ok(!albumCard(math[0]).includes('비밀 모자'));
  assert.equal(albumGroups(achievements,'비밀 이름','all','all').length,0);
  assert.equal(albumGroups(achievements,'','gear','all').length,0);
  assert.equal(albumGroups(achievements,'','earned','all')[0].gameId,'h');
  assert.equal(albumGroups(achievements,'','secret','all')[0].items.length,1);
  window.KidscadeAvatarRewards.getGameReward=id=>id==='g'?{label:'비밀 모자',condition:'비밀 조건',achievementIds:['g.a','g.b']}:null;
  assert.equal(albumGroups(achievements,'비밀 모자','all','all').length,0);
  assert.equal(albumGroups(achievements,'','gear','all').length,0);
  items[1].unlocked=true;
  const unlocked=albumGroups(achievements,'비밀 모자','gear','all')[0];
  assert.equal(unlocked.reward.complete,false);assert.equal(unlocked.group.percent,50);assert.ok(albumCard(unlocked).includes('비밀 모자'));
  const markup=new Function('window','escapeHtml','TYPE_LABELS','clamp',gallery.slice(gallery.indexOf('function achievementMarkup'),gallery.indexOf('function albumGroups'))+'return achievementMarkup;')(window,escape,{},Math.min);
  const hidden=markup({...items[1],unlocked:false});
  assert.ok(!markup(items[0],false).includes('비밀 모자'));
  assert.ok(!hidden.includes('비밀 이름'));assert.ok(!hidden.includes('비밀 조건'));assert.ok(!hidden.includes('98 / 99'));
});


test('achievement album opens one game at a time and caps initial cards',()=>{
  const gallery=read('achievement-gallery.js');
  const helpers=gallery.slice(gallery.indexOf('  function albumGroups('),gallery.indexOf('  function render()'));
  const games=Array.from({length:30},(_,i)=>({id:'game'+i,title:'게임 '+String(i).padStart(2,'0'),subject:'math',disabled:i===1}));
  const items=games.map(g=>({id:g.id+'.a',gameId:g.id,title:'목표 '+g.id,description:'완료 조건',target:1,unlocked:false}));
  const apiState={getDefinitions:()=>items,getSummary:()=>({unlocked:0,total:30,percent:0}),getGameProgress:id=>({total:1,unlocked:0,percent:0,items:items.filter(i=>i.gameId===id)})};
  const body={innerHTML:''},summary={innerHTML:''},query={value:''},mode={value:'all'},subject={value:'all'};
  const nodes={'.kca-body':body,'.kca-summary':summary,input:query,'[data-album-mode]':mode,'[data-album-subject]':subject};
  const document={getElementById:()=>({querySelector:k=>nodes[k]})};
  const window={KidscadeCatalog:{games},KidscadePlay:{open(){}}};
  const render=new Function('window','document','api','SUBJECTS','escapeHtml','clamp','badgeCard',
    "const OVERLAY_ID='fixture';let selectedGame='',shown=24;"+helpers+";return {render:renderOverlay,select:id=>selectedGame=id,more:()=>shown+=24};"
  )(window,document,()=>apiState,{math:'수학',other:'기타'},String,(x,a,b)=>Math.max(a,Math.min(b,x)),i=>'<article>'+i.title+'</article>');
  render.render();
  assert.equal((body.innerHTML.match(/data-album-game=/g)||[]).length,24);
  assert.ok(body.innerHTML.includes('게임 더 보기 (24 / 30)'));
  assert.ok(!body.innerHTML.includes('<article>'));
  render.more();render.render();
  assert.equal((body.innerHTML.match(/data-album-game=/g)||[]).length,30);
  render.select('game0');render.render();
  assert.ok(body.innerHTML.includes('data-album-back'));
  assert.ok(body.innerHTML.includes('data-achievement-game="game0"'));
  assert.equal((body.innerHTML.match(/<article>/g)||[]).length,1);
  render.select('game1');render.render();
  assert.ok(!body.innerHTML.includes('data-achievement-game='));
  query.value='no matches';render.render();
  assert.ok(body.innerHTML.includes('해당하는 업적이 없어요.'));
});
