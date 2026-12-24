import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHash,randomUUID} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {handleClassInvite} from '../worker/class-invites.mjs';
import {handleAccountRequest} from '../worker/accounts.mjs';

const origin='https://kidscade.test';
function setup(t){
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  for(const file of ['0002_student_accounts','0012_class_teacher_accounts','0013_teacher_main_profile','0019_class_invites','0019_class_invites'])
    db.exec(readFileSync(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
  db.exec("INSERT INTO kidscade_classes VALUES ('a','AAA','A','2026'),('b','BBB','B','2026')");
  db.exec("INSERT INTO class_teacher_accounts (class_id,login_id,password_hash,password_ciphertext,password_iv,created_at,updated_at) VALUES ('a','KT-AAA','dummy','dummy','dummy','2026','2026')");
  const token='d'.repeat(64);
  db.prepare("INSERT INTO class_teacher_sessions VALUES (?,'a','2026','2099-01-01')").run(createHash('sha256').update(token).digest('hex'));
  const DB={
    prepare(sql){
      const prepare=(...args)=>({
        first:async()=>db.prepare(sql).get(...args),
        all:async()=>({results:db.prepare(sql).all(...args)}),
        run:async()=>({meta:{changes:db.prepare(sql).run(...args).changes}}),
        execute:()=>/^\s*(?:SELECT|WITH)\b/i.test(sql)?{results:db.prepare(sql).all(...args)}:
          {meta:{changes:db.prepare(sql).run(...args).changes}}
      });
      return {bind:prepare,...prepare()};
    },
    async batch(items){
      db.exec('BEGIN');
      try{const results=items.map(q=>q.execute());db.exec('COMMIT');return results;}
      catch(e){db.exec('ROLLBACK');throw e;}
    }
  };
  const env={DB,KIDSCADE_CLASS_INVITES:'1',KIDSCADE_ACCOUNT_PEPPER:'fixture'};
  const post=(path,body,teacher=false,from=origin)=>new Request(origin+path,{method:'POST',
    headers:{origin:from,'content-type':'application/json',cookie:teacher?'kc_teacher_session='+token:''},
    body:JSON.stringify(body)});
  const send=(action,data,teacher,from)=>handleClassInvite(post('/api/class-invites/'+action,data,teacher,from),env);
  const manage=(data={})=>send('manage',{classId:'a',action:'issue',capacity:2,hours:1,...data},true);
  const join=(code,changes={})=>send('join',{code,nickname:'별',pin:'123456',requestId:randomUUID(),...changes});
  return {db,env,post,send,manage,join};
}

test('disabled by default, same-origin and class teacher required',async t=>{
  const {env,manage,send}=setup(t);
  delete env.KIDSCADE_CLASS_INVITES;
  assert.equal((await manage()).status,404);
  env.KIDSCADE_CLASS_INVITES='1';
  assert.equal((await send('manage',{classId:'a'})).status,401);
  assert.equal((await send('manage',{classId:'a'},true,'https://elsewhere.test')).status,403);
  assert.equal((await manage({classId:'b'})).status,403);
  assert.equal((await manage({capacity:51})).status,400);
});

test('registration reuses normal student PIN login and never grants staff rights',async t=>{
  const {db,env,post,manage,join}=setup(t);
  const {code}=await (await manage()).json();
  assert.match(code,/^[A-HJ-NP-Z2-9]{10}$/);
  const requestId=randomUUID();
  const first=await join(code,{requestId,role:'teacher',classId:'b'});
  assert.equal(first.headers.get('set-cookie'),null);
  const {loginId}=await first.json();
  assert.ok(loginId);
  assert.equal((await (await join(code,{requestId})).json()).loginId,loginId);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,1);
  const row=db.prepare('SELECT * FROM student_accounts').get();
  assert.equal(row.class_id,'a');
  assert.ok(row.qr_token_hash && row.pin_ciphertext);
  const login=pin=>handleAccountRequest(post('/api/account/login',{loginId,pin}),env);
  assert.equal((await login('654321')).status,401);
  const result=await login('123456');
  assert.equal(result.status,200);
  assert.equal((await result.json()).account.role,'student');
});

test('a busy class cannot overbook or use a replaced, expired or revoked invite',async t=>{
  const {db,manage,join}=setup(t);
  const issue=async()=> (await (await manage()).json()).code;
  const old=await issue(),code=await issue();
  assert.equal((await join(old)).status,400);
  const attempts=await Promise.all(Array.from({length:12},()=>join(code)));
  assert.equal(attempts.filter(r=>r.status===200).length,2);
  assert.equal(db.prepare('SELECT count(*) n FROM class_join_receipts').get().n,2);
  const expired=await issue();
  db.exec('UPDATE class_invites SET expires_at=0');
  assert.equal((await join(expired)).status,400);
  const last=await issue();
  assert.equal((await manage({action:'revoke'})).status,200);
  assert.equal((await join(last)).status,400);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,2);
});

test('invalid credentials are refused, attempts are bounded and no plaintext code is stored',async t=>{
  const {db,manage,join}=setup(t);
  const {code}=await (await manage()).json();
  assert.equal((await join(code,{pin:'1'})).status,400);
  assert.equal((await join(code,{nickname:'<tag>'})).status,400);
  assert.notEqual(db.prepare('SELECT digest FROM class_invites').get().digest,code);
  t.mock.method(Date,'now',()=>1797206400000);
  for(let i=0;i<100;i++)await join('XXXXXXXXXX');
  assert.equal((await join(code)).status,429);
});

test('the existing class limit applies even after a fresh invite is issued',async t=>{
  const {db,manage,join}=setup(t);
  for(let i=0;i<49;i++)db.prepare(`INSERT INTO student_accounts
    (id,login_id,class_id,nickname,pin_hash,created_at,updated_at) VALUES(?,?,'a','fixture','unused','2026','2026')`).run('id'+i,'student'+i);
  const {code}=await (await manage()).json();
  assert.equal((await join(code)).status,200);
  const next=await (await manage()).json();
  assert.equal((await join(next.code)).status,400);
  assert.equal(db.prepare('SELECT count(*) n FROM student_accounts').get().n,50);
  assert.equal((await join(next.code,{extra:'한'.repeat(800)})).status,413);
});

test('Worker exposes opt-in UI flag and routes teacher QR issue and student registration',async t=>{
  const {env,post}=setup(t);
  const {default:worker}=await import('../worker/main.mjs');
  const auth=await worker.fetch(new Request(origin+'/api/teacher/auth/me'),env,{});
  assert.equal(auth.status,401);
  assert.equal(auth.headers.get('x-kidscade-invites'),'1');
  const result=await worker.fetch(post('/api/class-invites/manage',
    {action:'issue',classId:'a',capacity:2,hours:24},true),env,{});
  const {code}=await result.json();
  assert.ok(code);
  const {runInNewContext}=await import('node:vm');
  const window={};
  runInNewContext(readFileSync(new URL('../teacher/qr-renderer.js',import.meta.url),'utf8'),{window,TextEncoder});
  assert.match(window.KidscadeQrRenderer.svg(origin+'/#join='+code),/^<svg/);
  const joined=await worker.fetch(post('/api/class-invites/join',
    {code,nickname:'구름',pin:'123456',requestId:randomUUID()}),env,{});
  assert.equal(joined.status,200);
  assert.equal(joined.headers.get('cache-control'),'no-store');
});

import {handleGoogle} from '../worker/google-students.mjs';
import {generateKeyPairSync,sign} from 'node:crypto';
const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
const encode=obj=>Buffer.from(JSON.stringify(obj)).toString('base64url');
function googleFixture(t,keyResponse=()=>Response.json({keys:[{...publicKey.export({format:'jwk'}),kid:'key',alg:'RS256',use:'sig'}]})){
  const fixture=setup(t);
  const {db,env,post}=fixture;
  db.exec(readFileSync(new URL('../migrations/0020_google_students.sql',import.meta.url),'utf8'));
  env.GOOGLE_CLIENT_ID='123-test.apps.googleusercontent.com';
  env.KIDSCADE_GOOGLE_ORIGIN=origin;
  t.mock.method(globalThis,'fetch',async (url,options)=>{
    assert.equal(url,'https://www.googleapis.com/oauth2/v3/certs');
    // Model the deployed Workers compatibility date: error mode is unsupported.
    if(options?.redirect==='error')throw new TypeError('unsupported redirect mode');
    assert.equal(options?.redirect,'manual');
    return keyResponse();
  });
  async function browser(sub='first',guestCookie=''){
    const req=post('/api/google/start',{});
    if(guestCookie)req.headers.set('cookie',guestCookie);
    const start=await handleGoogle(req,env);
    const {nonce}=await start.json();
    const cookie=start.headers.get('set-cookie').split(';')[0];
    function send(action,body){
      const req=post('/api/google/'+action,{attempt:nonce,...body});
      req.headers.set('cookie',[cookie,guestCookie].filter(Boolean).join('; '));
      return handleGoogle(req,env);
    }
    function verify(changes={},bad=false){
      const iat=Math.floor(Date.now()/1000);
      const part=encode({alg:'RS256',kid:'key'})+'.'+encode({nonce,iat,exp:iat+3600,
        aud:env.GOOGLE_CLIENT_ID,iss:'https://accounts.google.com',sub,...changes});
      const sig=sign('sha256',Buffer.from(part+(bad?'x':'')),privateKey);
      return send('verify',{credential:part+'.'+sig.toString('base64url')});
    }
    return {send,verify,nonce};
  }
  return {...fixture,browser};
}

test('Google requires explicit origin, valid signature, claims and unspent browser challenge',async t=>{
  const {env,post,browser}=googleFixture(t);
  const b=await browser();
  for(const changes of [{aud:'wrong'},{azp:'wrong'},{nonce:'foreign'},{exp:0},{iss:'elsewhere'},{sub:''}])
    assert.equal((await b.verify(changes)).status,401);
  assert.equal((await b.verify({},true)).status,401);
  assert.ok((await (await b.verify()).json()).choose);
  assert.equal((await b.verify()).status,409);
  assert.equal((await handleGoogle(post('/api/google/start',{},false,'https://clone.test'),env)).status,403);
  assert.equal((await handleGoogle(post('/api/google/start',{},true),env)).status,403);
  delete env.GOOGLE_CLIENT_ID;
  assert.equal((await handleGoogle(post('/api/google/start',{}),env)).status,404);
});

test('link needs fresh PIN proof, preserves state and signs in as same student elsewhere',async t=>{
  const {env,db,join,manage,browser}=googleFixture(t);
  const {loginId}=await (await join((await (await manage()).json()).code)).json();
  db.exec(`UPDATE student_accounts SET state_json='{"seeds":23}',state_revision=9`);
  const b=await browser();
  await b.verify();
  const proof={loginId,pin:'123456'};
  assert.equal((await b.send('link',{loginId,pin:'111111'})).status,401);
  assert.equal((await b.send('link',proof)).status,401);
  const c=await browser();
  await c.verify();
  assert.equal((await c.send('link',proof)).status,200);
  const other=await browser('other');
  await other.verify();
  assert.equal((await other.send('link',proof)).status,409);
  const result=await (await browser()).verify();
  const cookie=result.headers.get('set-cookie').split(';')[0];
  const me=await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie}}),env);
  const {account}=await me.json();
  assert.equal(account.loginId,loginId);
  assert.equal(account.role,'student');
  const row=db.prepare('SELECT * FROM student_accounts').get();
  assert.equal(row.state_revision,9);
  assert.equal(row.state_json,'{"seeds":23}');
  assert.equal(row.class_id,'a');
  db.exec('UPDATE student_accounts SET disabled=1');
  assert.equal((await (await browser()).verify()).status,403);
});

test('concurrent Google registration consumes just one account and seat',async t=>{
  const {db,browser,manage}=googleFixture(t);
  const {code}=await (await manage()).json();
  const students=await Promise.all([browser(),browser()]);
  await Promise.all(students.map(s=>s.verify()));
  const results=await Promise.all(students.map(s=>s.send('join',{code,nickname:'별',pin:'123456',requestId:randomUUID()})));
  assert.equal(results.filter(res=>res.ok).length,1);
  for(const table of ['student_accounts','student_google','class_join_receipts'])
    assert.equal(db.prepare('SELECT count(*) n FROM '+table).get().n,1);
  assert.match((await (await browser()).verify()).headers.get('set-cookie'),/^kc_session=/);
});

test('Worker advertises Google only on configured host and pending links expire',async t=>{
  const {env,db,browser,post}=googleFixture(t);
  const {default:worker}=await import('../worker/main.mjs');
  for(const host of [origin,'https://preview.test']){
    const res=await worker.fetch(new Request(host+'/api/teacher/auth/me'),env,{});
    assert.equal(res.headers.get('x-kidscade-google'),host===origin?'1':null);
  }
  const res=await worker.fetch(post('/api/google/start',{}),env,{});
  assert.match(res.headers.get('set-cookie'),/Secure; HttpOnly; SameSite=Strict/);
  const b=await browser();
  await b.verify();
  db.exec('UPDATE google_attempts SET deadline=0');
  assert.equal((await b.send('link',{})).status,401);
  assert.equal((await b.verify()).status,409);
});

test('a stale Google form cannot consume a second tab’s pending identity',async t=>{
  const {browser,db}=googleFixture(t);
  const first=await browser('first');
  await first.verify();
  const second=await browser('second');
  await second.verify();
  for(const action of ['join','link']){
    assert.equal((await second.send(action,{attempt:first.nonce})).status,401);
    assert.equal((await second.send(action,{attempt:undefined})).status,401);
  }
  assert.equal(db.prepare('SELECT count(*) n FROM google_attempts WHERE pending IS NOT NULL').get().n,2);
});


test('personal Google signup is opt-in, isolated, and retains one student across logins',async t=>{
  const {db,env,browser,post,manage}=googleFixture(t);
  const old=await browser('personal-disabled');
  assert.equal((await (await old.verify()).json()).personal,false);
  assert.equal((await old.send('personal',{nickname:'구름'})).status,400);
  env.KIDSCADE_GOOGLE_PERSONAL='1';
  const b=await browser('personal-one');
  assert.equal((await (await b.verify()).json()).personal,true);
  assert.equal((await b.send('personal',{nickname:'<tag>'})).status,400);
  const registered=await b.send('personal',{nickname:'구름'});
  assert.equal(registered.status,200);
  const cookie=registered.headers.get('set-cookie').split(';')[0];
  const me=async()=> (await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie}}),env)).json();
  const first=await me();
  assert.equal(first.account.personal,true);
  assert.equal(first.account.className,'개인 계정');
  assert.match(first.account.loginId,/^KC-P[A-F0-9]{24}$/);
  assert.equal(db.prepare("SELECT COUNT(*) n FROM class_teacher_accounts WHERE class_id LIKE 'personal:%'").get().n,0);
  const row=db.prepare("SELECT * FROM student_accounts WHERE class_id LIKE 'personal:%'").get();
  assert.equal(row.pin_ciphertext,null);
  assert.equal(row.qr_token_hash,null);
  assert.equal((await manage({classId:row.class_id})).status,403);
  const {ensureTeacherCredential,resetTeacherCredential}=await import('../worker/teacher-auth.mjs');
  await assert.rejects(ensureTeacherCredential(env,row.class_id,'PRIVATE'),/class_not_found/);
  await assert.rejects(resetTeacherCredential(env,row.class_id),/class_not_found/);
  assert.equal((await handleAccountRequest(post('/api/account/login',{loginId:first.account.loginId,pin:'123456'}),env)).status,401);
  assert.equal(db.prepare('SELECT failed_attempts FROM student_accounts WHERE id=?').get(row.id).failed_attempts,0);
  const second=await (await browser('personal-one')).verify();
  assert.equal(second.status,200);
  const secondMe=await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie:second.headers.get('set-cookie').split(';')[0]}}),env);
  assert.equal((await secondMe.json()).account.loginId,first.account.loginId);
  const other=await browser('personal-two');
  await other.verify();
  assert.equal((await other.send('personal',{nickname:'별'})).status,200);
  assert.equal(db.prepare("SELECT COUNT(DISTINCT class_id) n FROM student_accounts WHERE class_id LIKE 'personal:%'").get().n,2);
});

test('personal account attaches once to an invited classroom, preserving ID and saved state',async t=>{
  const {db,env,browser,manage,post}=googleFixture(t);
  env.KIDSCADE_GOOGLE_PERSONAL='1';
  const b=await browser('attach-personal');
  await b.verify();
  const result=await b.send('personal',{nickname:'새싹'});
  assert.equal(result.status,200);
  const cookie=result.headers.get('set-cookie').split(';')[0];
  const row=db.prepare("SELECT * FROM student_accounts WHERE class_id LIKE 'personal:%'").get();
  const state=JSON.stringify({seeds:42,avatarV4:'000000000'});
  db.prepare('UPDATE student_accounts SET state_json=?,state_revision=7 WHERE id=?').run(state,row.id);
  const {code}=await (await manage({capacity:1})).json();
  const attach=(changes={},withCookie=true)=>{
    const req=post('/api/class-invites/attach',{code,loginId:row.login_id,baseRevision:7,...changes});
    if(withCookie)req.headers.set('cookie',cookie);
    return handleClassInvite(req,env);
  };
  assert.equal((await attach({},false)).status,401);
  assert.equal((await attach({loginId:'KC-WRONG'})).status,409);
  assert.equal((await attach({baseRevision:6})).status,409);
  assert.equal((await attach({code:'XXXXXXXXXX'})).status,400);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM class_join_receipts').get().n,0);
  const concurrent=await Promise.all([attach(),attach()]);
  assert.equal(concurrent.filter(r=>r.status===200).length,1);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM class_join_receipts').get().n,1);
  const moved=db.prepare('SELECT * FROM student_accounts WHERE id=?').get(row.id);
  assert.equal(moved.class_id,'a');
  assert.equal(moved.login_id,row.login_id);
  assert.equal(moved.state_json,state);
  assert.equal(moved.state_revision,8);
  assert.equal(db.prepare('SELECT student_id FROM student_google').get().student_id,row.id);
  const me=await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie}}),env);
  const body=await me.json();
  assert.equal(body.account.personal,undefined);
  assert.equal(body.account.classCode,'AAA');
  assert.equal(body.state.seeds,undefined);
  assert.equal((await attach()).status,409);
  const {studentOwner}=await import('../worker/personal-accounts.mjs');
  assert.equal(studentOwner('P-private',row.login_id),studentOwner('AAA',row.login_id));
  assert.notEqual(studentOwner('AAA','KC-AAA-01'),studentOwner('BBB','KC-AAA-01'));
});

test('Google request failures are separated from credential and infrastructure failures',async t=>{
  const {env,browser}=googleFixture(t);
  const b=await browser('bad-payload');
  const invalid=await b.send('verify',{credential:'a.b.c'});
  assert.equal(invalid.status,401);
  assert.equal((await invalid.json()).error,'google_credential_invalid');
  const badRequest=await b.send('verify',{credential:null});
  assert.equal(badRequest.status,401);
  const original=env.DB;
  env.DB={prepare(){throw new Error('synthetic database failure')}};
  const failed=await b.verify();
  assert.equal(failed.status,503);
  assert.equal((await failed.json()).error,'google_storage_unavailable');
  env.DB=original;
});


test('Google key retrieval refuses redirects without consuming a challenge',async t=>{
  const {browser,db}=googleFixture(t,()=>new Response(null,{status:302,headers:{location:'https://example.invalid/keys'}}));
  const b=await browser();
  const res=await b.verify();
  assert.equal(res.status,503);
  assert.equal((await res.json()).error,'google_key_response_invalid');
  assert.equal(db.prepare('SELECT count(*) n FROM google_attempts').get().n,0);
  assert.equal(db.prepare('SELECT count(*) n FROM student_google').get().n,0);
});


test('Google key network and crypto failures use fixed diagnostic labels and do not consume attempts',async t=>{
  const {browser,db}=googleFixture(t,()=>{throw new Error('private internal details');});
  const b=await browser();
  const res=await b.verify();
  assert.equal(res.status,503);
  assert.deepEqual(await res.json(),{ok:false,error:'google_key_fetch_failed'});
  assert.equal(db.prepare('SELECT count(*) n FROM google_attempts').get().n,0);
});

test('Google public key import failure never creates a session',async t=>{
  const {browser,db}=googleFixture(t,()=>Response.json({keys:[{kid:'key',kty:'RSA',alg:'RS256',use:'sig',n:undefined,e:undefined}]}));
  const res=await (await browser()).verify();
  assert.equal(res.status,503);
  assert.deepEqual(await res.json(),{ok:false,error:'google_crypto_import_failed'});
  assert.equal(res.headers.get('set-cookie'),null);
  assert.equal(db.prepare('SELECT count(*) n FROM google_attempts').get().n,0);
});

import {handleGameRecordRequest} from '../worker/game-records.mjs';

async function provisionGuest(fixture,publicRanking=true){
  const {env,post}=fixture;
  const result=await handleAccountRequest(post('/api/account/guest',{publicRanking}),env);
  assert.equal(result.status,200);
  assert.match(result.headers.get('set-cookie'),/HttpOnly; Secure; SameSite=Strict/);
  return {account:(await result.json()).account,cookie:result.headers.get('set-cookie').split(';')[0]};
}
function addRankSchema(db){
  for(const name of ['0004_game_records','0021_class_ranking','0022_season_bests','0024_season_class_scores','0025_game_season_leaderboards'])
    db.exec(readFileSync(new URL('../migrations/'+name+'.sql',import.meta.url),'utf8'));
}
function rankClient(fixture,guest){
  const {env,post}=fixture;
  const body={gameId:'math_pi_memory',metric:'digits',mode:'challenge_v1',loginId:guest.account.loginId};
  const submit=(digits,changes={})=>{
    const request=post('/api/account/game-records/submit',{...body,value:digits.length,details:{digits},resultReceipt:true,...changes});
    request.headers.set('cookie',guest.cookie);
    return handleGameRecordRequest(request,env);
  };
  const board=(scope='global',enabled)=>{
    const path='/api/account/game-records/leaderboard?gameId=math_pi_memory&scope='+scope;
    const request=enabled===undefined?new Request(origin+path):post(path,{enabled});
    request.headers.set('cookie',guest.cookie);
    request.headers.set('x-kidscade-login',guest.account.loginId);
    return handleGameRecordRequest(request,env);
  };
  return {submit,board};
}

test('guest provisioning is gated, same-origin, isolated, persistent and cannot overwrite sessions',async t=>{
  const f=setup(t),{env,db,post}=f;
  const create=(data={},teacher=false,from=origin)=>handleAccountRequest(post('/api/account/guest',data,teacher,from),env);
  assert.equal((await create({publicRanking:true})).status,404);
  env.KIDSCADE_GUEST_ACCOUNTS='1';
  assert.equal((await create({publicRanking:true},false,'https://elsewhere.test')).status,403);
  assert.equal((await create({publicRanking:true},true)).status,409);
  assert.equal((await create()).status,400);
  assert.equal((await create({publicRanking:true,padding:'x'.repeat(200)})).status,413);
  const guest=await provisionGuest(f);
  assert.equal(guest.account.guest,true);
  assert.equal(guest.account.personal,true);
  assert.equal(guest.account.role,'student');
  const me=await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie:guest.cookie}}),env);
  assert.equal((await me.json()).account.loginId,guest.account.loginId);
  const duplicate=post('/api/account/guest',{publicRanking:true});duplicate.headers.set('cookie',guest.cookie);
  assert.equal((await handleAccountRequest(duplicate,env)).status,409);
  const row=db.prepare('SELECT * FROM student_accounts').get();
  assert.match(row.class_id,/^personal:/);
  assert.equal(row.pin_ciphertext,null);
  assert.equal(row.qr_token_hash,null);
  assert.equal((await handleAccountRequest(post('/api/account/login',{loginId:guest.account.loginId,pin:'000000'}),env)).status,401);
  assert.equal((await f.manage({classId:row.class_id})).status,403);
  env.KIDSCADE_GOOGLE_PERSONAL='1';
  const attach=post('/api/class-invites/attach',{code:'AAAAAAAAAA',loginId:guest.account.loginId,baseRevision:0});
  attach.headers.set('cookie',guest.cookie);
  assert.equal((await handleClassInvite(attach,env)).status,403);
  db.exec('UPDATE class_join_rates SET attempts=100');
  assert.equal((await create({publicRanking:true})).status,429);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM student_accounts').get().n,1);
});

test('first valid guest result joins global rank; private and withdrawn results remain personal',async t=>{
  const f=setup(t),{env,db}=f;
  env.KIDSCADE_GUEST_ACCOUNTS='1';addRankSchema(db);
  const first=await provisionGuest(f),second=await provisionGuest(f),privateGuest=await provisionGuest(f,false);
  const a=rankClient(f,first),b=rankClient(f,second),c=rankClient(f,privateGuest);
  assert.equal((await a.submit('999')).status,400);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM season_leaderboard_optins').get().n,0);
  const record=await a.submit('14159');assert.equal(record.status,200);
  assert.equal((await record.json()).seasonRank,1);
  assert.equal((await b.submit('14159265')).status,200);
  assert.equal((await c.submit('141592653589')).status,200);
  const list=await (await a.board()).json();
  assert.equal(list.participantCount,2);
  assert.equal(list.self.rank,2);
  assert.equal(list.self.score,5);
  assert.equal(list.top[0].score,8);
  assert.match(list.top[0].alias,/^새싹-[A-F0-9]{12}$/);
  assert.ok(!JSON.stringify(list).includes(first.account.loginId));
  assert.equal((await (await a.board('class')).json()).classAvailable,false);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM season_game_class_bests').get().n,0);
  assert.equal((await a.board('global',false)).status,200);
  assert.equal((await a.submit('14159265358979')).status,200);
  assert.equal((await (await b.board()).json()).participantCount,1);
  const hidden=await (await a.board()).json();
  assert.equal(hidden.self,null);
  assert.equal(hidden.personalBest,14);
  assert.equal((await a.board('global',true)).status,200);
  assert.equal((await (await a.board()).json()).self.rank,1);
  // Registered accounts retain existing explicit participation behavior.
  const join=await f.join((await (await f.manage()).json()).code);
  const loginId=(await join.json()).loginId;
  const login=await handleAccountRequest(f.post('/api/account/login',{loginId,pin:'123456'}),env);
  const registered=rankClient(f,{account:{loginId},cookie:login.headers.get('set-cookie').split(';')[0]});
  assert.equal((await registered.submit('141592653589793')).status,200);
  assert.equal((await (await registered.board()).json()).self,null);
  assert.equal((await (await a.board()).json()).participantCount,2);
});

test('Google guest upgrade keeps the same student, state and score without merging other accounts',async t=>{
  const f=googleFixture(t),{db,env,browser}=f;
  env.KIDSCADE_GUEST_ACCOUNTS='1';env.KIDSCADE_GOOGLE_PERSONAL='1';addRankSchema(db);
  const guest=await provisionGuest(f),other=await provisionGuest(f);
  const r=rankClient(f,guest);
  assert.equal((await r.submit('14159')).status,200);
  const row=db.prepare('SELECT id FROM student_accounts WHERE login_id=?').get(guest.account.loginId);
  db.prepare("UPDATE student_accounts SET state_json=?,state_revision=7 WHERE id=?").run('{"avatarV4":"000000000"}',row.id);
  const conflict=await browser('already',other.cookie);
  assert.equal((await conflict.verify()).status,200);
  const linked=await browser('already',guest.cookie);
  assert.equal((await linked.verify()).status,409);
  const verified=await browser('upgrade',guest.cookie);
  assert.equal((await verified.verify()).status,200);
  assert.equal((await verified.verify()).status,403);
  const login=await (await browser('upgrade')).verify();
  assert.equal(login.status,200);
  const cookie=login.headers.get('set-cookie').split(';')[0];
  const result=await (await handleAccountRequest(new Request(origin+'/api/account/me',{headers:{cookie}}),env)).json();
  assert.equal(result.account.loginId,guest.account.loginId);
  assert.equal(result.account.guest,undefined);
  assert.equal(result.account.personal,true);
  assert.equal(result.account.revision,7);
  assert.equal(db.prepare('SELECT COUNT(*) n FROM student_accounts').get().n,2);
  assert.equal(db.prepare('SELECT value FROM game_records WHERE student_id=?').get(row.id).value,5);
  assert.equal((await (await r.board()).json()).self.score,5);
});

import {handleSproutPowerRequest} from '../worker/sprout-power.mjs';

test('guest gameplay contributes to weekly and lifetime anonymous sprout-power rank; private guest does not',async t=>{
  const f=setup(t),{db,env,post}=f;
  env.KIDSCADE_GUEST_ACCOUNTS='1';addRankSchema(db);
  db.exec(readFileSync(new URL('../migrations/0016_sprout_power.sql',import.meta.url),'utf8'));
  const guest=await provisionGuest(f),privateGuest=await provisionGuest(f,false);
  await provisionGuest(f); // untouched account must not inflate the leaderboard count
  for(const [g,value] of [[guest,25],[privateGuest,100]]){
    const sync=post('/api/account/sync',{loginId:g.account.loginId,baseRevision:0,state:{sproutPower:value}});
    sync.headers.set('cookie',g.cookie);
    assert.equal((await handleAccountRequest(sync,env)).status,200);
    const earned=post('/api/account/sprout-power-earned',{delta:value});
    earned.headers.set('cookie',g.cookie);earned.headers.set('x-kidscade-login',g.account.loginId);
    assert.equal((await handleSproutPowerRequest(earned,env)).status,200);
  }
  const stale=post('/api/account/sprout-power-earned',{delta:10});
  stale.headers.set('cookie',privateGuest.cookie);stale.headers.set('x-kidscade-login',guest.account.loginId);
  assert.equal((await handleSproutPowerRequest(stale,env)).status,409);
  const get=async()=> (await handleSproutPowerRequest(new Request(origin+'/api/account/sprout-power-ranking',{headers:{cookie:guest.cookie}}),env)).json();
  const ranking=await get();
  assert.equal(ranking.memberCount,1);
  assert.equal(ranking.total.self.value,25);
  assert.equal(ranking.weekly.self.value,25);
  assert.equal(ranking.total.self.rank,1);
  await rankClient(f,guest).board('global',false);
  assert.equal((await get()).memberCount,0);
});
