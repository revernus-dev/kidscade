import test from 'node:test';
import assert from 'node:assert/strict';
import {handleAccountRequest} from '../worker/accounts.mjs';

function fixture() {
  const row = {student_id:'s',login_id:'A',class_code:'C',state_revision:0,
    state_json:'{}', expires_at:'2099-01-01T00:00:00Z'};
  const DB = {prepare(sql) {
    return {bind(...args) {
      return {
        first:async () => ({...row}),
        run:async () => {
          assert.match(sql,/UPDATE student_accounts[\s\S]*WHERE id = \? AND state_revision = \?/);
          if (args[3] !== row.student_id || args[4] !== row.state_revision) return {meta:{changes:0}};
          row.state_json=args[0];
          row.state_revision++;
          return {meta:{changes:1}};
        }
      };
    }};
  }};
  const send = (baseRevision,sproutPower,loginId='A') => handleAccountRequest(new Request('https://example.org/api/account/sync',{
    method:'POST',headers:{cookie:'kc_session='+'a'.repeat(64),'content-type':'application/json'},
    body:JSON.stringify({loginId,baseRevision,state:{sproutPower}})
  }),{DB,KIDSCADE_ACCOUNT_PEPPER:'fixture'});
  return {row,send};
}

test('a delayed PC cannot undo a tablet progress or reuse a revision',async()=>{
  const {row,send}=fixture();
  assert.equal((await send(0,10)).status,200);
  assert.equal((await send(1,3)).status,200);
  assert.equal((await send(1,10)).status,409);
  assert.equal(JSON.parse(row.state_json).sproutPower,3);
  assert.equal(row.state_revision,2);
});

test('missing, malformed, future and other-account snapshots cannot write',async()=>{
  const {row,send}=fixture();
  for(const rev of [undefined,null,'0',false,-1,0.1,2]) assert.equal((await send(rev,10)).status,409);
  assert.equal((await send(0,10,'B')).status,409);
  assert.equal(row.state_revision,0);
});

test('two simultaneous saves have only one winner',async()=>{
  const {row,send}=fixture();
  const replies=await Promise.all([send(0,1),send(0,2)]);
  assert.deepEqual(replies.map(r=>r.status).sort(),[200,409]);
  assert.equal(row.state_revision,1);
});

test('offline recovery material is stable per student, separate from PIN hashes and absent from sync',async()=>{
  const {draftKeyForStudent,hashPin}=await import('../worker/accounts.mjs');
  const a=await draftKeyForStudent('first','fixture');
  assert.equal(Buffer.from(a,'base64').length,32);
  assert.equal(a,await draftKeyForStudent('first','fixture'));
  assert.notEqual(a,await draftKeyForStudent('second','fixture'));
  assert.notEqual(a,await draftKeyForStudent('first','another-fixture'));
  assert.notEqual(Buffer.from(a,'base64').toString('hex'),await hashPin('first','123456','fixture'));
  await assert.rejects(draftKeyForStudent('', 'fixture'));
  const response=await fixture().send(0,1);
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(Object.hasOwn(await response.json(),'recoveryKey'),false);
});

test('all enabled goals fit, retaining earliest unlock, best capped progress and no new rewards',async()=>{
  const {sanitizeStudentSyncState}=await import('../worker/accounts.mjs');
  const {targets}=await import('../worker/student-goals.mjs');
  const goals=Object.fromEntries(Object.keys(targets).map(id=>[id,[1700000000000,999999]]));
  goals['fake.goal']=[10,10];
  const first=sanitizeStudentSyncState({goals},{});
  assert.equal(Object.keys(first.goals).length,Object.keys(targets).length);
  assert.equal(first.goals['fake.goal'],undefined);
  assert.deepEqual(first.wardrobeGoals,[]);
  const id='kidscade.collector_25';
  assert.deepEqual(first.goals[id],[1700000000000,25]);
  const next=sanitizeStudentSyncState({goals:{[id]:[1600000000000,2]}},first);
  assert.deepEqual(next.goals[id],[1600000000000,25]);
  assert.deepEqual(sanitizeStudentSyncState({},next).goals,next.goals);
  for(const pair of [[Date.now()+86400000,1],[0,-1],[1,'5'],[1.5,1],{}])
    assert.deepEqual(sanitizeStudentSyncState({goals:{[id]:pair}},{}).goals,{});
});

test('oversize play history cannot silently replace the existing one',async()=>{
  const {sanitizeStudentSyncState}=await import('../worker/accounts.mjs');
  assert.throws(()=>sanitizeStudentSyncState({playHistory:{bad:'한'.repeat(20000)}},{}),/state-too-large/);
});

test('worker goal allowlist matches the enabled catalog',async()=>{
  const {execFileSync}=await import('node:child_process');
  execFileSync(process.execPath,['scripts/build-student-goals.cjs','--check'],{cwd:new URL('../',import.meta.url)});
});

test('profile extras reject future dates and unsafe IDs, preserve claims and cap progress',async()=>{
  const {sanitizeExtras}=await import('../worker/accounts.mjs');
  const now=Date.UTC(2026,11,14,1);
  const d='2026-12-14';
  const input={favorites:['one','one','<tag>'],recents:['a','b','c','d','e'],
    claimed:d,attendance:[d,'2027-12-14','2026-02-30'],daily:{date:d,progress:[8,8,8],reward:500}};
  const state=sanitizeExtras(input,{},now);
  assert.deepEqual(state,{favorites:['one'],recents:['a','b','c','d'],
    attendance:[d],daily:{date:d,progress:[1,1,2]}});
  assert.deepEqual(sanitizeExtras({daily:{date:d,progress:[0,0,0]}},state,now),state);
  assert.equal(sanitizeExtras({daily:{date:'2026-12-15',progress:[0,0,0]}},state,now+86400000).daily.progress[2],0);
});
