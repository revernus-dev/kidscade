import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
import {handleGameSave} from '../worker/cloud-saves.mjs';

const origin='https://kidscade.test';
const game='job_takoyaki_simulator', other='low_nyam_universe';
const data=n=>({unlockedHoles:n});
const save=(baseRevision,n)=>({action:'save',schemaVersion:1,baseRevision,data:data(n)});
const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8');
function fixture(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec('PRAGMA foreign_keys=ON');
  db.exec(read('migrations/0002_student_accounts.sql'));
  db.exec(read('migrations/0018_student_game_saves.sql'));
  db.exec(read('migrations/0018_student_game_saves.sql'));
  db.exec("INSERT INTO kidscade_classes VALUES('room','C','Example','2026')");
  const cookie=a=>a.toLowerCase().repeat(64);
  for(const a of ['A','B']){
    db.prepare(`INSERT INTO student_accounts (id,login_id,class_id,nickname,pin_hash,created_at,updated_at)
      VALUES(?,?,'room','fixture','unused','2026','2026')`).run('internal-'+a,a);
    db.prepare("INSERT INTO student_sessions VALUES(?,?,'2026','2099-01-01')").run(
      createHash('sha256').update(cookie(a)).digest('hex'),'internal-'+a);
  }
  let writes=0;
  const env={KIDSCADE_LIGHT_SAVES:'1',KIDSCADE_ACCOUNT_PEPPER:'fixture',DB:{
    prepare:sql=>({bind:(...args)=>({
      first:async()=>db.prepare(sql).get(...args),
      run:async()=>{
        const {changes}=db.prepare(sql).run(...args);
        writes+=changes;
        return {meta:{changes}};
      }
    })})
  }};
  const call=(body,{id=game,user='A',login=user,from=origin}={})=>{
    const headers={origin:from,'x-kidscade-login':login,cookie:'kc_session='+cookie(user),'content-type':'application/json'};
    return handleGameSave(new Request(origin+'/api/account/game-save/'+id,{headers,
      method:body===undefined?'GET':'POST',body:JSON.stringify(body)}),env);
  };
  const send=async(...args)=>(await call(...args)).json();
  return {db,env,call,send,writes:()=>writes};
}

test('default off, exact origin and authenticated student required',async t=>{
  const {call,env,writes}=fixture(t);
  delete env.KIDSCADE_LIGHT_SAVES;
  assert.equal((await call()).status,404);
  env.KIDSCADE_LIGHT_SAVES='1';
  assert.equal((await call(save(0,5),{from:'https://copy.test'})).status,403);
  assert.equal((await call(save(0,5),{user:'C'})).status,401);
  assert.equal((await call(save(0,5),{login:'B'})).status,409);
  assert.equal((await call(save(0,5),{id:'cube3d'})).status,404);
  assert.equal(writes(),0);
});

test('versioned saves, unchanged suppression, scoped reads and reversible restore',async t=>{
  const {db,send,writes}=fixture(t);
  assert.equal((await send()).revision,0);
  assert.equal((await send(save(0,3))).revision,1);
  assert.equal((await send(save(1,3))).unchanged,true);
  assert.equal(writes(),1);
  assert.equal((await send(undefined,{user:'B'})).data,null);
  assert.equal((await send(undefined,{id:other})).data,null);
  const progress={level:2,logSize:-2.5,count:19};
  assert.equal((await send({...save(0),data:progress},{id:other})).ok,true);
  assert.deepEqual((await send(undefined,{id:other})).data,progress);
  assert.equal((await send(save(1,7))).hasPrevious,true);
  assert.equal((await send(save(1,8))).error,'save_conflict');
  const restore=baseRevision=>send({action:'restore',baseRevision,schemaVersion:1});
  assert.equal((await restore(1)).error,'save_conflict');
  assert.deepEqual((await restore(2)).data,data(3));
  assert.deepEqual((await restore(3)).data,data(7));
  assert.equal((await send()).revision,4);
  db.exec("INSERT INTO kidscade_classes VALUES('next','D','Next','2026'); UPDATE student_accounts SET class_id='next'");
  assert.deepEqual((await send()).data,data(7));
  assert.equal(db.prepare('SELECT count(*) n FROM student_game_saves').get().n,2);
});

test('same revision races yield one writer for create and update',async t=>{
  const {send,writes}=fixture(t);
  for(const rev of [0,1]){
    const results=await Promise.all([send(save(rev,rev+2)),send(save(rev,rev+7))]);
    assert.equal(results.filter(x=>x.ok).length,1);
    assert.equal(results.filter(x=>x.error==='save_conflict').length,1);
  }
  assert.equal(writes(),2);
});

test('invalid, oversized or future schemas leave the last good snapshot intact',async t=>{
  const {call,send,writes}=fixture(t);
  await send(save(0,4));
  for(const bad of [save(1,13),save(1,0),save(1,2.5),{...save(1,5),schemaVersion:2},
      {...save(1,4),data:{unlockedHoles:4,other:'not allowed'}}])
    assert.equal((await call(bad)).status,422);
  assert.equal((await call({...save(1,6),extra:'한'.repeat(800)})).status,413);
  assert.equal((await call(save(-1,3))).status,400);
  assert.equal(writes(),1);
  assert.deepEqual((await send()).data,data(4));
});

test('client reads nothing automatically and refuses stale imports and changed sessions',async t=>{
  const {call,writes}=fixture(t);
  const window={};
  let requests=0,session={role:'student',loginId:'A'},offline=false;
  runInNewContext(read('app/platform/cloud-save.js'),{window,TextEncoder,fetch:async(url,o)=>{
    requests++;
    if(offline) throw Error('offline');
    return call(o.body && JSON.parse(o.body),{id:url.split('/').pop(),login:o.headers['x-kidscade-login']});
  }});
  const connect=()=>window.KidscadeCloudSave.open(game,()=>session);
  const tablet=connect(),pc=connect();
  assert.equal(requests,0);
  assert.equal((await tablet.save({...data(4),note:'private'},0)).error,'invalid_save');
  assert.equal((await tablet.save({unlockedHoles:'private'},0)).error,'invalid_save');
  assert.equal((await tablet.save(data(5))).error,'revision_required');
  assert.equal(requests,0);
  const local=data(6);
  assert.equal((await tablet.importLocal(local)).ok,true);
  assert.deepEqual((await pc.load()).data,local);
  assert.equal((await pc.save(local,1)).skipped,true);
  assert.equal(requests,2);
  assert.equal((await pc.importLocal(data(1))).error,'save_conflict');
  offline=true;
  assert.equal((await pc.save(local,1)).error,'save_unavailable');
  assert.deepEqual(local,data(6));
  session={role:'student',loginId:'B'};
  assert.equal((await tablet.load()).error,'account_changed');
  assert.equal(writes(),1);
});

test('both pilots select student keys only when enabled and perform no automatic network requests',()=>{
  for(const [id,key] of [[game,'kidscade_takoyaki_holes_v1'],[other,'nyamUniverse_v4']]){
    const window={parent:{KidscadeAccount:{account:null}}};
    const context={window,document:{getElementById:()=>null}};
    runInNewContext(read('app/platform/cloud-save.js'),context);
    const attach=()=>runInNewContext(read('app/platform/light-save-controls.js'),context);
    attach();
    assert.equal(window.KidscadeLightSlot,undefined);
    window.parent.KidscadeAccount.account={role:'student',loginId:'A'};
    attach();
    assert.equal(window.KidscadeLightSlot,undefined);
    window.parent.KidscadeAccount.account.lightSaves=true;
    attach();
    assert.equal(window.KidscadeLightSlot(id,key),key+':student:A');
    assert.ok(read(id===game?'games/job_takoyaki_simulator/빙글빙글 타코야키집.html':
      'games/low_nyam_universe/nyam-universe-v2.js').includes('KidscadeLightSlot'));
  }
});
