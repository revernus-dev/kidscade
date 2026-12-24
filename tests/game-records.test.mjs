import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { computeClassroomWarScore, normalizeExact10Details, rankGameRecordRows } from '../worker/game-records.mjs';

const root = path.resolve(import.meta.dirname, '..');

test('Classroom War score is recomputed from bounded run details', () => {
  const score = computeClassroomWarScore({
    survivalTenths: 1234,
    kills: 10,
    bossKills: 1,
    hazardsDestroyed: 2,
    maxArmy: 100
  });
  assert.equal(score, 1829);
  assert.equal(computeClassroomWarScore({ survivalTenths: 10, kills: 1, bossKills: 2, hazardsDestroyed: 0, maxArmy: 1 }), null);
});

test('exact 10 second records only accept a literal 10.00 classic result', () => {
  assert.deepEqual(normalizeExact10Details({ targetHundredths: 1000, elapsedHundredths: 1000 }), {
    targetHundredths: 1000,
    elapsedHundredths: 1000
  });
  assert.equal(normalizeExact10Details({ targetHundredths: 1000, elapsedHundredths: 999 }), null);
  assert.equal(normalizeExact10Details({ targetHundredths: 900, elapsedHundredths: 1000 }), null);
});

test('class game records rank high scores and mark the current student', () => {
  const rows = rankGameRecordRows([
    { student_id:'s2', nickname:'감자왕', value:800, details_json:'{"survivalTenths":300}', achieved_at:'2026-09-16T00:02:00.000Z' },
    { student_id:'s1', nickname:'번개토끼', value:1000, details_json:'{"survivalTenths":420}', achieved_at:'2026-09-16T00:03:00.000Z' },
    { student_id:'s3', nickname:'푸른용', value:1000, details_json:'{"survivalTenths":400}', achieved_at:'2026-09-16T00:01:00.000Z' }
  ], 's1');
  assert.equal(rows[0].nickname, '푸른용');
  assert.equal(rows[0].rank, 1);
  assert.equal(rows[1].nickname, '번개토끼');
  assert.equal(rows[1].self, true);
  assert.equal(rows[2].value, 800);
});

test('game record migration and game integrations are included in the Cloudflare artifact', () => {
  const migration = fs.readFileSync(path.join(root, 'migrations/0004_game_records.sql'), 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS game_records/);

  const builtClassroomWar = fs.readFileSync(path.join(root, 'dist/games/high_classroom_war_3d/교실전쟁 3D.html'), 'utf8');
  assert.match(builtClassroomWar, /classroom-war-records\.js\?v=20261216-1/);
  assert.match(builtClassroomWar, /classroom-war-records-observer\.js\?v=20260916-1/);
  assert.ok(fs.existsSync(path.join(root, 'dist/classroom-war-records.js')));
  assert.ok(fs.existsSync(path.join(root, 'dist/classroom-war-records-observer.js')));

  const builtTiming = fs.readFileSync(path.join(root, 'dist/딱! 타임 LCD.html'), 'utf8');
  assert.match(builtTiming, /timing-exact10-records\.js\?v=20261215-1/);
  assert.ok(fs.existsSync(path.join(root, 'dist/timing-exact10-records.js')));
});

test('timing client records only classic 10.00 results and uses cumulative metric', () => {
  const client = fs.readFileSync(path.join(root, 'timing-exact10-records.js'), 'utf8');
  assert.match(client, /exact_10_hits/);
  assert.match(client, /activeMode !== 'classic'/);
  assert.match(client, /match\[1\] !== '10\.00'/);
  assert.match(client, /elapsedHundredths: 1000/);

  const worker = fs.readFileSync(path.join(root, 'worker/game-records.mjs'), 'utf8');
  assert.match(worker, /strategy: 'sum'/);
  assert.match(worker, /game_records\.value \+ excluded\.value/);
  assert.match(worker, /TIMING_EXACT_COOLDOWN_MS = 8000/);
});

import {skillFor,piDetails} from '../worker/skill-ranks.mjs';
import {handleGameRecordRequest} from '../worker/game-records.mjs';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import vm from 'node:vm';

test('catalog coverage, unplaced and noncompetitive records',()=>{
  const catalog=JSON.parse(fs.readFileSync('data/games.json'));
  const rows=fs.readFileSync('docs/skill-rank-catalog.md','utf8').split('\n').filter(s=>s.startsWith('| ')).slice(1);
  assert.deepEqual(rows.map(r=>r.split('|')[1].trim()).sort(),(catalog.games||catalog).filter(g=>!g.disabled).map(g=>g.id).sort());
  assert.equal(skillFor('math_timing_lcd',300),null);
  assert.equal(skillFor('math_pi_memory',null).tier,'배치 전');
});

test('each skill scale is monotonic, reaches every tier exactly and caps at legend',()=>{
  for(const [id,marks] of [['math_pi_memory',[0,5,10,20,30,50,100]],['high_classroom_war_3d',[0,1000,2500,5000,8000,12000,20000]]]){
    assert.deepEqual(marks.map(n=>skillFor(id,n).points),[0,200,400,600,750,900,1000]);
    for(let n=1;n<=marks.at(-1)+1;n++){
      const skill=skillFor(id,n);
      assert.ok(skill.points>=skillFor(id,n-1).points && skill.points<=1000);
      if(skill.next)assert.ok(skill.next.target>n);
    }
  }
});

test('server checks full capped challenge against actual game digits',()=>{
  const html=fs.readFileSync('games/math_pi_memory/index.html','utf8');
  const code=html.slice(html.indexOf('function computePiDigits'),html.indexOf('function ensurePi'));
  const digits=vm.runInNewContext(code+';computePiDigits(1200)');
  assert.deepEqual(piDetails({digits:digits.slice(0,1000)}),{count:1000});
  assert.equal(piDetails({digits}),null);
  assert.equal(piDetails({digits:'14159x'}),null);
  for(const [,script] of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(script);
});

test('SQLite: isolated personal best, replay, forged results, class skill and privacy',async t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const name of ['0002_student_accounts','0004_game_records','0012_class_teacher_accounts','0013_teacher_main_profile','0021_class_ranking','0022_season_bests','0024_season_class_scores','0025_game_season_leaderboards'])db.exec(fs.readFileSync('migrations/'+name+'.sql','utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES('c','C','class','2026')");
  for(const id of ['a','b']){
    db.prepare("INSERT INTO student_accounts(id,login_id,class_id,pin_hash,created_at,updated_at) VALUES(?,?,'c','x','2026','2026')").run(id,id);
    db.prepare("INSERT INTO student_sessions VALUES(?,?,'2026','2099-01-01')").run(createHash('sha256').update(id.repeat(64)).digest('hex'),id);
  }
  const DB={async batch(items){
    db.exec('BEGIN');
    try{const results=[];for(const q of items)results.push(await q.run());db.exec('COMMIT');return results;}
    catch(e){db.exec('ROLLBACK');throw e;}
  },prepare:sql=>({bind:(...args)=>({
    first:()=>db.prepare(sql).get(...args),all:()=>({results:db.prepare(sql).all(...args)}),
    run:()=>/^\s*(SELECT|WITH)\b/i.test(sql)?{results:db.prepare(sql).all(...args)}:{meta:db.prepare(sql).run(...args)}
  })})};
  const pilot=gameId=>({gameId,metric:'performance',mode:'pilot_v1'});
  const bridge=pilot('high_bridge_builder');
  const clear=(stage,stars)=>call('a',bridge,{loginId:'a',details:{stage,stars},value:99999});
  const first=await clear(40,2);
  assert.equal(first.best,2);assert.equal(first.previousBest,null);assert.equal(first.previousSkill.tier,'배치 전');assert.equal(first.seasonSP,20);assert.equal(first.earnedSP,20);assert.equal(first.seasonRank,null);
  const repeat=await clear(40,1);
  assert.equal(repeat.best,2);assert.equal(repeat.previousBest,2);
  assert.equal((await clear(40,3)).best,3);
  const nextStage=await clear(1,3);
  assert.equal(nextStage.best,6);assert.equal(nextStage.previousBest,3);
  assert.equal((await clear(41,3)).error,'invalid_record_details');
  assert.equal((await call('b',bridge)).best,null);
  assert.equal((await call('a',bridge)).best,6);
  const league=pilot('high_seed_fc_manager');
  const a=await call('a',league),b=await call('b',league);
  assert.ok(a.owner && a.owner!==b.owner);
  const quiz=pilot('swipe_spelling');
  const answer=mode=>call('a',quiz,{loginId:'a',details:{mode,total:20,correct:18},value:20});
  assert.equal((await answer('review')).error,'invalid_record_details');
  const answered=await answer('standard');
  assert.equal(answered.best,18);assert.equal(answered.previousBest,null);assert.equal(answered.skill.tier,'다이아몬드');
  assert.equal(answered.seasonSP,480);assert.equal(answered.earnedSP,480);assert.equal(answered.seasonRank,null);
  const repeated=await answer('standard');assert.equal(repeated.previousBest,18);assert.equal(repeated.seasonSP,480);assert.equal(repeated.earnedSP,0);
  const pi={gameId:'math_pi_memory',metric:'digits',mode:'challenge_v1'};
  const war={gameId:'high_classroom_war_3d',metric:'score',mode:'v4'};
  async function call(id,key,body){
    const headers={'content-type':'application/json',cookie:'kc_session='+id.repeat(64),'x-kidscade-login':id};
    const endpoint=body?'submit':'ranking?'+new URLSearchParams(key);
    const req=new Request('https://test.invalid/api/account/game-records/'+endpoint,
      {headers,method:body?'POST':'GET',body:body?JSON.stringify({...key,...body}):undefined});
    return (await handleGameRecordRequest(req,{DB})).json();
  }
  const run={loginId:'a',value:5,details:{digits:'14159'}};
  assert.equal((await call('b',pi,run)).error,'account_changed');
  assert.equal((await call('a',pi,{...run,value:999})).error,'record_value_mismatch');
  const piReceipt=await call('a',pi,{...run,resultReceipt:true});
  assert.ok(piReceipt.improved);assert.equal(piReceipt.earnedSP,100);assert.equal(piReceipt.seasonRank,null);
  assert.equal((await call('a',pi,run)).improved,false);
  assert.equal((await call('a',pi,{loginId:'a',value:1,details:{digits:'1'}})).best,5);
  assert.equal((await call('a',pi)).skill.tier,'실버');
  assert.equal((await call('b',pi)).best,null);
  assert.equal(db.prepare('SELECT details_json FROM game_records WHERE game_id=\'math_pi_memory\'').get().details_json,'{"count":5}');
  const details={survivalTenths:1200,kills:15,bossKills:1,hazardsDestroyed:2,maxArmy:20};
  const impossible={...details,survivalTenths:300};
  assert.equal((await call('a',war,{details:impossible,value:computeClassroomWarScore(impossible)})).error,'invalid_record_details');
  assert.equal((await call('b',war,{loginId:'a',details,value:computeClassroomWarScore(details)})).error,'account_changed');
  const saved=await call('a',war,{details,value:computeClassroomWarScore(details),resultReceipt:true});
  assert.equal(saved.earnedSP,100);assert.equal(saved.seasonRank,null);
  const board=await call('b',war);
  assert.deepEqual(board.top[0].skill,saved.skill);
  assert.equal(board.top[0].studentId,undefined);
  assert.equal(board.self,null);
  const env={DB,KIDSCADE_ACCOUNT_PEPPER:'fixture'};
  const endpoint='https://test.invalid/api/account/game-records/';
  const summary=login=>handleGameRecordRequest(new Request(endpoint+'summary',{headers:{
    cookie:'kc_session='+'a'.repeat(64),'x-kidscade-login':login}}),env);
  assert.equal((await summary('b')).status,409);
  const profile=await (await summary('a')).json();
  assert.equal(profile.areas,4);
  const current=profile.seasons[0];
  const seasonalBoard=(id,gameId,scope='global',period='current',enabled,origin='https://test.invalid')=>
    handleGameRecordRequest(new Request(endpoint+'leaderboard?'+new URLSearchParams({gameId,scope,period}),{
      method:typeof enabled==='boolean'?'POST':'GET',
      headers:{cookie:'kc_session='+id.repeat(64),'x-kidscade-login':id,origin,'content-type':'application/json'},
      body:typeof enabled==='boolean'?JSON.stringify({enabled}):undefined
    }),env);
  const readBoard=async(...args)=>(await seasonalBoard(...args)).json();
  assert.equal((await readBoard('a',bridge.gameId)).participantCount,0);
  assert.equal((await readBoard('a',bridge.gameId)).personalBest,6);
  assert.equal((await seasonalBoard('a',bridge.gameId,'global','current',true,'https://evil.invalid')).status,403);
  const firstBoard=await readBoard('a',bridge.gameId,'global','current',true);
  assert.equal(firstBoard.self.score,6);
  assert.match(firstBoard.self.alias,/^새싹-[A-F0-9]{12}$/);
  assert.deepEqual(Object.keys(firstBoard.top[0]).sort(),['alias','rank','score','self']);
  assert.equal((await readBoard('a',bridge.gameId,'class')).self.score,6);
  await readBoard('b',bridge.gameId,'global','current',true);
  db.exec("INSERT INTO kidscade_classes VALUES('outside','OUT','other class','2026'); UPDATE student_accounts SET class_id='outside' WHERE id='b'");
  await call('b',bridge,{loginId:'b',details:{stage:40,stars:3}});
  const cross=await readBoard('a',bridge.gameId);
  assert.equal(cross.participantCount,2);
  assert.equal(cross.top[1].score,3);
  const rankedReplay=await clear(40,3);
  assert.equal(rankedReplay.seasonRank,1);assert.equal(rankedReplay.previousSeasonRank,1);assert.equal(rankedReplay.earnedSP,0);
  assert.equal((await readBoard('a',bridge.gameId,'class')).participantCount,1);
  db.exec("UPDATE student_accounts SET class_id='c' WHERE id='b'");
  assert.equal((await readBoard('a',bridge.gameId,'class')).participantCount,1);
  await readBoard('b',bridge.gameId,'global','current',false);
  assert.equal((await readBoard('a',bridge.gameId)).participantCount,1);
  assert.equal((await readBoard('b',bridge.gameId)).personalBest,3);
  assert.equal((await seasonalBoard('a','math_timing_lcd')).status,200);
  const timing={gameId:'math_timing_lcd',metric:'performance',mode:'classic5_error_v1'};
  const timingDetails={mode:'classic',targetHundredths:1000,attempts:[1000,1001,999,1002,998]};
  const timingReceipt=await call('a',timing,{loginId:'a',value:44989,details:timingDetails,resultReceipt:true});
  assert.equal(timingReceipt.best,44989);assert.equal(timingReceipt.seasonRecord.averageError,.012);assert.equal(timingReceipt.seasonImproved,true);assert.equal(timingReceipt.seasonRank,1);assert.equal(timingReceipt.earnedSP,undefined);
  assert.equal((await readBoard('a',timing.gameId)).self.score,.012);
  assert.equal((await call('a',timing,{loginId:'a',value:44995,details:timingDetails})).error,'record_value_mismatch');
  const periodic={gameId:'science_periodic_memory',metric:'performance',mode:'table20_time_v1'};
  const periodicDetails={mode:'table',range:20,answers:Array.from({length:20},(_,i)=>[i+1,i+1]),ticks:500};
  const periodicReceipt=await call('a',periodic,{loginId:'a',value:20*36001+35500,details:periodicDetails,resultReceipt:true});
  assert.equal(periodicReceipt.best,20*36001+35500);assert.deepEqual(periodicReceipt.seasonRecord,{score:20,ticks:500});assert.equal(periodicReceipt.seasonImproved,true);
  assert.equal((await readBoard('a',periodic.gameId)).self.score,20);
  assert.equal((await readBoard('a',periodic.gameId)).self.ticks,500);
  for(const gameId of ['math_quiz','fraction_quiz']){
    const key={gameId,metric:'performance',mode:'rank_accuracy_v1'};
    const details={mode:'rank',total:20,timeLimit:30,quizType:'word',correct:17};
    assert.equal((await call('a',key,{loginId:'a',value:17,details:{...details,mode:'normal'}})).error,'invalid_record_details');
    assert.equal((await call('a',key,{loginId:'a',value:17,details:{...details,timeLimit:60}})).error,'invalid_record_details');
    assert.equal((await call('a',key,{loginId:'a',value:17,details:{...details,total:19}})).error,'invalid_record_details');
    assert.equal((await call('a',key,{loginId:'a',value:20,details})).error,'record_value_mismatch');
    assert.equal((await call('a',key,{loginId:'a',value:17,details})).best,17);
    assert.equal((await call('a',key,{loginId:'a',value:12,details:{...details,correct:12}})).best,17);
    const timed={...key,mode:'rank_accuracy_time_v2'};
    const encode=(correct,ticks)=>correct*36001+36000-ticks;
    assert.equal((await call('a',timed,{loginId:'a',value:encode(17,300),details:{...details,ticks:300}})).best,encode(17,300));
    const timedReceipt=await call('a',timed,{loginId:'a',value:encode(17,200),details:{...details,ticks:200},resultReceipt:true});
    assert.equal(timedReceipt.best,encode(17,200));assert.deepEqual(timedReceipt.seasonRecord,{score:17,ticks:200});assert.deepEqual(timedReceipt.previousSeasonRecord,{score:17,ticks:300});assert.equal(timedReceipt.seasonImproved,true);assert.equal(timedReceipt.skill,null);
    assert.equal((await call('a',timed,{loginId:'a',value:encode(16,1),details:{...details,correct:16,ticks:1}})).best,encode(17,200));
    const timedBoard=await readBoard('a',gameId);
    assert.equal(timedBoard.self.score,17);assert.equal(timedBoard.self.ticks,200);
    assert.equal((await readBoard('a',gameId,'class')).self.score,17);
  }
  // Expanded games use the existing atomic season/class best projections,
  // with separate challenge SP and no change to the six-game skill rank.
  const expanded=[
    ['high_gugudan_stairs',12,{difficulty:'HARD',steps:12}],
    ['tod_heaven_stairs',19,{difficulty:'HARD',steps:19}],
    ['trash_runner',22,{lives:0,correct:22}],
    ['snake_math',4,{mode:'challenge',lives:0,goals:4}],
    ['high_rhythm_dash',67,{practice:false,stage:1,progress:67}],
    ['music_neon_rift',89,{practice:false,stage:1,progress:89}],
    ['high_seed_baseball',3,{difficulty:'normal',fieldDifficulty:'normal',training:false,inning:4,player:4,cpu:1}]
  ];
  for(const [gameId,value,fields] of expanded){
    const key={gameId,metric:'performance',mode:'season_run_v1'};
    const details={completed:true,...fields};
    assert.equal((await call('a',key,{loginId:'b',value,details})).error,'account_changed');
    assert.equal((await call('a',key,{loginId:'a',value,details:{...details,completed:false}})).error,'invalid_record_details');
    assert.equal((await call('a',key,{loginId:'a',value:value+1,details})).error,'record_value_mismatch');
    const saved=await call('a',key,{loginId:'a',value,details});
    assert.equal(saved.best,value);assert.equal(saved.skill,null);assert.equal(saved.earnedSP,undefined);
    assert.equal((await readBoard('a',gameId)).self.score,value);
    assert.equal((await readBoard('a',gameId,'class')).self.score,value);
    assert.equal((await readBoard('a',gameId)).lifetimeBest,value);
    assert.equal((await readBoard('a',gameId,'global','previous')).personalBest,null);
    if(fields.stage){
      await call('a',key,{loginId:'a',value:60,details:{...details,progress:60}});
      await call('a',key,{loginId:'a',value:50,details:{...details,stage:2,progress:50}});
      assert.equal((await readBoard('a',gameId)).self.score,value+50);
      assert.equal((await readBoard('a',gameId,'class')).self.score,value+50);
      assert.equal((await readBoard('a',gameId)).lifetimeBest,value+50);
      assert.equal((await call('a',key,{loginId:'a',value,details:{...details,practice:true}})).error,'invalid_record_details');
      assert.equal((await call('a',key,{loginId:'a',value,details:{...details,stage:25}})).error,'invalid_record_details');
    }
  }
  const moreExpanded=[
    ['world_flag_master',14*36001+36000-200,{mode:3,continent:'world',difficulty:'standard',total:15,correct:14,ticks:200},14],
    ['korean_vocab',18*36001+36000-300,{mode:'rank',category:'all',level:'all',timeLimit:10,total:20,correct:18,ticks:300},18],
    ['hanja_test',21,{stage:8,total:25,correct:21},21],
    ['kor_hand_twist_typing',75,{mode:'normal',difficulty:'medium',seconds:30,laps:2,phraseLength:30,extra:15},75],
    ['kor_typing_tadak',240,{mode:'sentence',lesson:0,total:10,errors:0,strokes:480,ms:120000},240],
    ['infinite_gugudan',292,{mode:'cpu',cpu:'normal',skill:'gugudan',table:'all',roundLimit:2,wins:2,opponentWins:0,correct:18,wrong:2},292],
    ['patience_tower',35,{practice:false,easy:false,duel:false,hearts:0,height:35},35],
    ['western_quickdraw',4,{mode:'solo',difficulty:'normal',stage:1,playerWins:5,opponentWins:1},4]
  ];
  for(const [gameId,value,fields,shown] of moreExpanded){
    const key={gameId,metric:'performance',mode:'season_run_v1'},details={completed:true,...fields};
    assert.equal((await call('a',key,{loginId:'a',value,details:{...details,completed:false}})).error,'invalid_record_details');
    assert.equal((await call('a',key,{loginId:'a',value:value+1,details})).error,'record_value_mismatch');
    const saved=await call('a',key,{loginId:'a',value,details});
    assert.equal(saved.best,value);
    assert.equal(saved.skill,null);assert.equal(saved.earnedSP,undefined);
    const board=await readBoard('a',gameId);
    assert.equal(board.self.score,shown);assert.equal(board.lifetimeBest,shown);
    assert.equal((await readBoard('a',gameId,'class')).self.score,shown);
    if(fields.ticks){
      assert.equal(board.self.ticks,fields.ticks);
      await call('a',key,{loginId:'a',value:value+1,details:{...details,ticks:fields.ticks-1}});
      assert.equal((await readBoard('a',gameId)).self.ticks,fields.ticks-1);
    }
    if(gameId==='hanja_test'||gameId==='western_quickdraw'){
      const stage=fields.stage===1?2:7;
      await call('a',key,{loginId:'a',value,details:{...details,stage}});
      assert.equal((await readBoard('a',gameId)).self.score,2*shown);
    }
  }
  const expandedProfile=(await (await summary('a')).json()).seasons[0];
  assert.equal(expandedProfile.score,current.score);
  assert.equal(expandedProfile.challenges.filter(x=>x.sp>0).length,15);
  assert.equal(expandedProfile.earned,current.earned+expandedProfile.challengeSP);
  assert.equal(current.records.find(r=>r.id===bridge.gameId).best,6);
  assert.equal(profile.seasons[1].earned,0);
  assert.ok(current.earned>0);
  await answer('standard');
  assert.equal((await (await summary('a')).json()).seasons[0].earned,expandedProfile.earned);
  assert.equal(profile.score,null);
  assert.equal(profile.records.find(r=>r.id===bridge.gameId).best,6);
  db.exec("INSERT INTO class_teacher_accounts(class_id,login_id,password_hash,password_ciphertext,password_iv,created_at,updated_at) VALUES('c','teacher','x','x','x','2026','2026')");
  db.prepare("INSERT INTO class_teacher_sessions VALUES(?,'c','2026','2099-01-01')").run(createHash('sha256').update('d'.repeat(64)).digest('hex'));
  const set=(enabled,origin='https://test.invalid',cookie='kc_teacher_session='+'d'.repeat(64))=>
    handleGameRecordRequest(new Request(endpoint+'competition',{method:'POST',headers:{
      origin,cookie,'x-kidscade-login':'teacher','content-type':'application/json'
    },body:JSON.stringify({enabled})}),env);
  assert.equal((await set(false,'https://other.test')).status,403);
  assert.equal((await set(false,undefined,'kc_session='+'a'.repeat(64))).status,401);
  assert.equal((await set(false)).status,200);
  assert.deepEqual((await call('b',war)).top,[]);
  assert.equal((await readBoard('a',bridge.gameId)).competitionDisabled,true);
  assert.deepEqual((await readBoard('a',bridge.gameId)).top,[]);
  const hiddenReplay=await clear(40,3);assert.equal(hiddenReplay.seasonRank,null);assert.equal(hiddenReplay.earnedSP,0);
  assert.deepEqual(await (await summary('a')).json(),{...profile,seasons:[expandedProfile,profile.seasons[1]]});
  assert.equal((await set(true)).status,200);
  assert.deepEqual(await call('b',war),board);
  t.mock.timers.enable({apis:['Date'],now:current.end});
  const resetBoard=await readBoard('a',bridge.gameId);
  assert.equal(resetBoard.participating,false);
  assert.equal(resetBoard.hasParticipation,true,'past participation remains withdrawable after reset');
  assert.equal(resetBoard.personalBest,null);
  assert.equal(resetBoard.lifetimeBest,6);
  assert.deepEqual(resetBoard.top,[]);
  assert.equal((await readBoard('a',bridge.gameId,'global','previous')).self.score,6);
  assert.equal((await readBoard('a',bridge.gameId,'global','current',false)).hasParticipation,false);
  assert.deepEqual((await readBoard('a',bridge.gameId,'global','previous')).top,[]);
  const hall=async()=> (await handleGameRecordRequest(new Request(endpoint+'hall',{headers:{
    cookie:'kc_session='+'b'.repeat(64),'x-kidscade-login':'b'}}),env)).json();
  assert.deepEqual((await hall()).top,[{nickname:'새싹 게이머',score:saved.best}]);
  await set(false);
  assert.deepEqual((await hall()).top,[]);
  await set(true);
  db.exec("INSERT INTO kidscade_classes VALUES('d','D','other','2026'); UPDATE student_accounts SET class_id='d' WHERE id='a'");
  assert.deepEqual((await hall()).top,[]);
  db.exec("UPDATE student_accounts SET class_id='c' WHERE id='a'");
  const fresh=await (await summary('a')).json();
  assert.equal(fresh.seasons[0].earned,0);
  assert.deepEqual(fresh.seasons[1],expandedProfile);
  assert.equal((await clear(40,1)).best,6);
  const next=await (await summary('a')).json();
  assert.equal(next.seasons[0].records.find(r=>r.id===bridge.gameId).best,1);
  assert.deepEqual(next.seasons[1],expandedProfile);
  // An optional class projection failure must not partially save a new season best.
  db.exec("CREATE TRIGGER fail_class_projection BEFORE INSERT ON season_game_class_bests BEGIN SELECT RAISE(ABORT,'class projection failure'); END");
  t.mock.method(console,'error',()=>{});
  assert.equal((await clear(3,3)).ok,false);
  assert.equal((await readBoard('a',bridge.gameId)).personalBest,1);
  db.exec('DROP TRIGGER fail_class_projection');
  // Staged deployment: old personal writes still succeed if 0025 is not applied.
  db.exec('DROP TABLE season_game_class_bests');
  assert.equal((await clear(40,1)).best,6);
  db.exec(fs.readFileSync('migrations/0025_game_season_leaderboards.sql','utf8'));
  db.exec("CREATE TRIGGER fail_best BEFORE UPDATE ON game_records BEGIN SELECT RAISE(ABORT,'mock failure'); END");
  assert.equal((await clear(1,3)).best,6);
  assert.equal((await clear(2,3)).best,9);
  const before=await (await summary('a')).json();
  assert.equal((await call('a',pi,{loginId:'a',value:6,details:{digits:'141592'}})).ok,false);
  assert.deepEqual(await (await summary('a')).json(),before);

});

test('Pi UI sends first seasonal attempt even below lifetime best, skips repeats and refuses to submit after student change',async()=>{
  const html=fs.readFileSync('games/math_pi_memory/index.html','utf8');
  const source=html.slice(html.indexOf('  function student()'),html.indexOf('  function computePiDigits'));
  const account={role:'student',loginId:'A'};
  const elements={piRankHome:{},piRankResult:{}};
  const requests=[];
  const context={parent:{KidscadeAccount:{account}},URLSearchParams,$:id=>elements[id],
    fetch:async(url,options)=>{
      requests.push(url);
      const best=options.body?JSON.parse(options.body).value:5;
      return {ok:true,json:async()=>({ok:true,best,seasonEnd:Date.now()+60000,skill:skillFor('math_pi_memory',best)})};
    }};
  await vm.runInNewContext(source,context);
  await context.personal('14');
  await context.personal('1');
  assert.equal(requests.length,2);
  await context.personal('1415926535');
  assert.match(elements.piRankResult.textContent,/골드/);
  account.loginId='B';
  await context.personal('1415926535897');
  assert.equal(requests.length,3);
  assert.equal(elements.piRankHome.textContent,'');
});

import {pilotDefinition} from '../worker/skill-ranks.mjs';
test('volleyball permits deuce only after a two-point lead, excluding practice and local matches',()=>{
  const id='high_seed_volleyball';
  const validate=pilotDefinition(id,'performance','pilot_v1').normalizeDetails;
  const run=(player,cpu,mode='cpu',target=7)=>validate({mode,target,difficulty:'boss',player,cpu});
  for(const match of [run(7,6),run(8,5),run(7,0,'2p'),run(7,0,'practice'),run(5,0,'cpu',5)])assert.equal(match,null);
  assert.equal(skillFor(id,run(8,6).score).tier,'다이아몬드');
  assert.equal(skillFor(id,run(10,12).score).tier,'브론즈');
  assert.equal(skillFor(id,run(11,0,'cpu',11).score).tier,'레전드');
});
test('league needs four complete balanced teams in standings order, no placement season',()=>{
  const id='high_seed_fc_manager';
  const check=pilotDefinition(id,'performance','pilot_v1').normalizeDetails;
  const table=[12,8,4,0].map(w=>({w,l:12-w,draw:0,gf:w,ga:12-w}));
  const run=(division,rank=1,rows=table)=>check({division,rank,table:rows});
  assert.equal(run(0),null);
  assert.equal(run(1,1,table.slice(1)),null);
  assert.equal(run(1,1,[...table].reverse()),null);
  assert.equal(skillFor(id,run(1).score).tier,'레전드');
  assert.ok(run(2).score<run(1,4).score);
  table[0].gf++;
  assert.equal(run(1),null);
});

test('pilot clients shipped alongside linked games',()=>{
  for(const file of ['마춤뻡 뀌주.html',...['high_seed_fc_manager','high_seed_volleyball','high_bridge_builder'].map(id=>'games/'+id+'/index.html')]){
    assert.match(fs.readFileSync('dist/'+file,'utf8'),/app\/platform\/personal-rank\.js/);
  }
  new vm.Script(fs.readFileSync('dist/app/platform/personal-rank.js','utf8'));
});

import {overallSkills} from '../worker/skill-ranks.mjs';
test('overall counts only one sport and requires five areas for a perfect rank',()=>{
  const rows=Object.entries({high_seed_volleyball:100,high_seed_fc_manager:700,math_pi_memory:100,
    high_bridge_builder:120,swipe_spelling:20,high_classroom_war_3d:20000}).map(([game_id,best])=>({game_id,best}));
  assert.equal(overallSkills(rows.slice(0,5)).score,null);
  const all=overallSkills(rows);
  assert.equal(all.tier,'레전드');
  assert.equal(all.score,1000);
  assert.equal(all.records.filter(r=>r.counted).length,5);
  assert.equal(all.records.find(r=>r.id==='high_seed_volleyball').counted,undefined);
  rows[2].best=99;
  assert.ok(overallSkills(rows).score<1000);
});

import {seasonAt,seasonProfile,timedBase} from '../worker/seasons.mjs';
test('season boundaries follow midnight in Korea, winter spans calendar years',()=>{
  for(const [i,month] of ['03','06','09','12'].entries()){
    const time=Date.parse('2026-'+month+'-01T00:00:00+09:00');
    assert.equal(seasonAt(time).id,'2026-'+(i+1));
    assert.equal(seasonAt(time-1).end,time);
    assert.equal(seasonAt(time).start,time);
  }
  assert.equal(seasonAt(Date.parse('2028-02-29T10:00Z')).id,'2027-4');
});
test('SP derives from season best and never from the number of attempts',()=>{
  const sp=best=>seasonProfile({id:'2026-4'},[{season:'2026-4',game_id:'math_pi_memory',best},
    {season:'2027-1',game_id:'math_pi_memory',best:100}]).earned;
  assert.deepEqual([1,5,10,20,30,50,100,999].map(sp),[20,100,180,300,480,730,1080,1080]);
});


test('ranked arithmetic and fraction clients submit only complete fixed-condition rounds',async()=>{
  for(const [gameId,path] of [['math_quiz','games/math_quiz/사칙연산 퀴즈.html'],['fraction_quiz','games/fraction_quiz/약분과 통분 퀴즈.html']]){
    const html=fs.readFileSync(path,'utf8');
    const source=html.slice(html.indexOf('    const TOTAL_QUESTIONS = 20;'),html.indexOf('    const TOTAL_ROUNDS = 5;'));
    let calls=[],pending=[],note={textContent:''};
    const account={role:'student',loginId:'fixture'};
    const parent={KidscadeAccount:{account},document:{addEventListener(){},removeEventListener(){}}};
    const context={window:{parent,addEventListener(){}},document:{getElementById:()=>note},fetch:(_,options)=>{calls.push(JSON.parse(options.body));return new Promise(resolve=>pending.push(resolve));}};
    vm.runInNewContext(source+";let currentMode='rank',timeLimit=30,quizType='word',currentIndex=20;this.prepare=(mode,time,type,count)=>{seasonRoundEpoch++;currentMode=mode;timeLimit=time;quizType=type;currentIndex=count;seasonRoundOwner=seasonAccount();seasonRoundAnswers=Array.from({length:count},(_,i)=>i<17)};this.submit=submitSeasonRound;this.changed=seasonAccountChanged;",context);
    context.prepare('normal',30,'word',20);context.submit();
    context.prepare('rank',60,'word',20);context.submit();
    context.prepare('rank',30,'desc',20);context.submit();
    context.prepare('rank',30,'word',19);context.submit();
    assert.equal(calls.length,0);
    context.prepare('rank',30,'word',20);context.submit();context.submit();
    assert.equal(calls.length,1);assert.equal(calls[0].gameId,gameId);assert.equal(calls[0].value,17*36001+35999);assert.equal(calls[0].details.ticks,1);
    parent.KidscadeAccount.account={role:'student',loginId:'other'};context.changed();
    parent.KidscadeAccount.account=account;context.changed();
    pending.shift()({ok:true,json:async()=>({ok:true})});
    await Promise.resolve();await Promise.resolve();await Promise.resolve();
    assert.equal(note.textContent,'');
    context.prepare('rank',30,'word',20);
    parent.KidscadeAccount.account={role:'student',loginId:'other'};context.changed();
    parent.KidscadeAccount.account=account;context.changed();
    context.submit();assert.equal(calls.length,1);
  }
});


test('periodic timed board verifies distinct questions and accuracy outranks time',async()=>{
 const src=fs.readFileSync('worker/game-records.mjs','utf8');
 const code=src.slice(src.indexOf('function timedDetails('),src.indexOf('const TIMING_SERIES_MAX='));
 const ctx={TIMED_BASE:timedBase};vm.runInNewContext(code+';this.details=timedDetails;this.score=timedScore;this.decode=decodeTimed;',ctx);
 const answers=Array.from({length:20},(_,i)=>[i+1,i+1]);
 const details={mode:'table',range:20,answers,ticks:500};
 const best=ctx.details('science_periodic_memory',details);
 assert.equal(best.correct,20);assert.equal(ctx.decode(ctx.score(best)).ticks,500);
 assert.equal(ctx.details('science_periodic_memory',{...details,answers:[...answers.slice(0,19),[1,1]]}),null);
 assert.equal(ctx.details('science_periodic_memory',{...details,range:118}),null);
 assert.equal(ctx.details('science_periodic_memory',{...details,ticks:0}),null);
 assert.ok(ctx.score({correct:20,ticks:36000})>ctx.score({correct:19,ticks:1}));
 assert.ok(ctx.score({correct:20,ticks:100})>ctx.score({correct:20,ticks:101}));
});

test('pilot result rank renders server-confirmed changes, cumulative season SP and no repeat promotion',async()=>{
  const account={role:'student',loginId:'A'};
  const make=()=>({children:[],style:{},textContent:'',className:'',setAttribute(){},appendChild(n){this.children.push(n)},remove(){this.removed=true}});
  const node=make();node.closest=()=>true;
  let calls=0;
  const response={ok:true,best:18,previousBest:16,previousSkill:skillFor('swipe_spelling',16),skill:skillFor('swipe_spelling',18),seasonSP:480,earnedSP:180,seasonRank:2,previousSeasonRank:5,seasonEnd:Date.now()+60000};
  const context={document:{currentScript:{dataset:{rankGame:'swipe_spelling'}},createElement:make},
    window:{parent:{KidscadeAccount:{account}}},fetch:async()=>{calls++;return {ok:true,json:async()=>response}}};
  context.document.createElementNS=()=>({...make(),attributes:{},setAttribute(k,v){this.attributes[k]=v}});
  vm.runInNewContext(fs.readFileSync('app/platform/personal-rank.js','utf8'),context);
  const submit=context.window.KidscadeRank.submit;
  await submit(node,{correct:18});
  const text=()=>node.children.at(-1).children.map(n=>n.textContent).join(' ');
  assert.match(text(),/플래티넘 → 다이아몬드/);
  const medals=()=>node.children.at(-1).children.find(n=>n.className==='kr-rank-emblems');
  assert.equal(medals().children.length,3);
  assert.equal(medals().children.at(-1).attributes.class,'kr-rank-shield kr-rank-new');
  assert.ok(medals().children.at(-1).children.length>=4);
  assert.match(text(),/이번 시즌 이 게임 누적 480 SP/);
  assert.match(text(),/이번 도전 \+180 SP/);
  assert.match(text(),/시즌 전체 순위 5위 → 2위/);
  await submit(node,{correct:17});
  assert.equal(calls,1);
  assert.doesNotMatch(text(),/→|갱신|이번 도전|시즌 전체 순위/);
  assert.equal(medals().children.length,1);
  assert.equal(medals().children[0].attributes.class,'kr-rank-shield');
  account.loginId='B';await submit(node,{correct:20});
  assert.equal(calls,1);
});

test('competition receipts decode game units, suppress old seasons and never fabricate SP or rank',()=>{
  const context={window:{}};
  vm.runInNewContext(fs.readFileSync('app/platform/game-result-season.js','utf8'),context);
  const text=context.window.KidscadeSeasonResult.text;
  const base={ok:true,seasonEnd:Date.now()+60000,seasonImproved:true};
  assert.match(text({...base,seasonRecord:{score:17,ticks:200},seasonRank:2,previousSeasonRank:5}),/17\/20 정답 · 20.0초.*5위 → 2위/);
  assert.match(text({...base,seasonRecord:{averageError:.012},seasonRank:null}),/평균 오차 ±0.012초/);
  assert.doesNotMatch(text({...base,seasonRecord:{score:20,ticks:1}}),/SP|순위/);
  assert.equal(text({...base,seasonEnd:0,seasonRecord:{score:20,ticks:1}}),'');
  assert.equal(text({...base,seasonRecord:{score:720000,ticks:1}}),'');
});
