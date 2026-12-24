import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import worker from '../worker/main.mjs';

function fixture(t,limit=9999){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  db.exec('PRAGMA foreign_keys=ON');
  for(const name of readdirSync('migrations').filter(n=>n.endsWith('.sql')).sort()){
    if(parseInt(name,10)<=limit)db.exec(readFileSync('migrations/'+name,'utf8'));
  }
  db.exec("INSERT INTO kidscade_classes VALUES ('c','TEST','room','2026')");
  for(const id of ['a','b']){
    db.prepare("INSERT INTO student_accounts(id,login_id,class_id,pin_hash,created_at,updated_at) VALUES(?,?,'c','unused','2026','2026')").run(id,id);
    db.prepare("INSERT INTO student_sessions VALUES(?,?,'2026','2099-01-01')").run(createHash('sha256').update(id.repeat(64)).digest('hex'),id);
  }
  const DB={
    prepare(sql){
      const bind=(...args)=>({first:async()=>db.prepare(sql).get(...args),
        all:async()=>({results:db.prepare(sql).all(...args)}),
        run:()=>({meta:db.prepare(sql).run(...args)})});
      return {bind,...bind()};
    },
    async batch(items){
      db.exec('BEGIN');
      try{const rows=items.map(q=>q.run());db.exec('COMMIT');return rows;}
      catch(error){db.exec('ROLLBACK');throw error;}
    }
  };
  const env={DB,KIDSCADE_ACCOUNT_PEPPER:'fixture',KIDSCADE_LIGHT_SAVES:'1',KIDSCADE_SEASON_SHOP:'1'};
  const call=async(path,body,user='a',login=user)=>{
    const headers={origin:'https://test.invalid','content-type':'application/json',
      cookie:'kc_session='+user.repeat(64),'x-kidscade-login':login};
    const req=new Request(headers.origin+'/api/account/'+path,{method:body?'POST':'GET',headers,body:JSON.stringify(body)});
    const res=await worker.fetch(req,env,{});
    return {status:res.status,data:await res.json()};
  };
  return {call,db};
}

const submit='game-records/submit';
const clock={gameId:'math_timing_lcd',metric:'exact_10_hits',mode:'classic_v1',value:1,
  loginId:'a',details:{targetHundredths:1000,elapsedHundredths:1000}};

test('Worker: concurrent exact hits, stale student and isolated saves with full migration chain',async t=>{
  const {call,db}=fixture(t);
  const hits=await Promise.all(Array.from({length:8},()=>call(submit,clock)));
  assert.equal(hits.filter(r=>r.data.accepted).length,1);
  assert.equal(db.prepare('SELECT value FROM game_records').get().value,1);
  assert.equal((await call(submit,clock,'b')).status,409);
  const path='game-save/job_takoyaki_simulator';
  const save={action:'save',schemaVersion:1,baseRevision:0,data:{unlockedHoles:3}};
  assert.equal((await call(path,save)).status,200);
  assert.equal((await call(path,save)).status,409);
  assert.deepEqual((await call(path)).data.data,save.data);
  assert.notEqual((await call(path,save,'b','a')).status,200);
  assert.equal((await call('game-records/summary')).data.seasons[0].earned,0);
  assert.equal((await call('game-records/shop')).data.balance,0);
  assert.deepEqual(db.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('Worker: pre-season D1 preserves legacy personal best without publishing classmates',async t=>{
  const {call}=fixture(t,17);
  const war={gameId:'high_classroom_war_3d',metric:'score',mode:'v4'};
  const result=await call(submit,{...war,loginId:'a',value:119,details:{
    survivalTenths:100,kills:1,bossKills:0,hazardsDestroyed:0,maxArmy:20}});
  assert.equal(result.data.best,119);
  const ranking=await call('game-records/ranking?'+new URLSearchParams(war));
  assert.deepEqual(ranking.data.top,[]);
  assert.equal(ranking.data.competitionDisabled,true);
});
