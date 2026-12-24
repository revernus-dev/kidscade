import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { kstWeekKey } from '../worker/sprout-power.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

test('KST sprout-power week starts on Monday', () => {
  assert.equal(kstWeekKey(new Date('2026-09-14T00:10:00+09:00')), '2026-09-14');
  assert.equal(kstWeekKey(new Date('2026-09-20T23:59:59+09:00')), '2026-09-14');
  assert.equal(kstWeekKey(new Date('2026-09-21T00:00:00+09:00')), '2026-09-21');
});

test('sprout-power migration and API routes are wired', () => {
  const migration = fs.readFileSync(path.join(ROOT, 'migrations', '0016_sprout_power.sql'), 'utf8');
  const main = fs.readFileSync(path.join(ROOT, 'worker', 'main.mjs'), 'utf8');
  const worker = fs.readFileSync(path.join(ROOT, 'worker', 'sprout-power.mjs'), 'utf8');
  assert.match(migration, /CREATE TABLE IF NOT EXISTS student_sprout_weekly/);
  assert.match(main, /handleSproutPowerRequest/);
  assert.match(worker, /\/api\/account\/sprout-power-earned/);
  assert.match(worker, /\/api\/account\/sprout-power-ranking/);
  assert.match(worker, /json_extract\(a\.state_json,'\$\.sproutPower'\)/);
});

test('teachers can view global sprout-power ranking without writing student weekly ledgers', () => {
  const worker = fs.readFileSync(path.join(ROOT, 'worker', 'sprout-power.mjs'), 'utf8');
  const client = fs.readFileSync(path.join(ROOT, 'sprout-power.js'), 'utf8');
  assert.match(worker, /authorizeTeacherAccess/);
  assert.match(worker, /requireRankingViewer/);
  assert.match(client, /isTeacher/);
  assert.match(client, /!isTeacher\(\)/);
});

test('sprout-power ranking entry is pinned to the main sidebar and remains visible for guests', () => {
  const client = fs.readFileSync(path.join(ROOT, 'sprout-power.js'), 'utf8');
  assert.match(client, /querySelector\('\.kc-myspace-inner'\)/);
  assert.match(client, /kc-side-card ksp-sidebar-card/);
  assert.match(client, /로그인 후 전체 순위 보기/);
  assert.match(client, /KidscadeAccount\?\.login/);
});

test('student ranking UI uses non-spendable sprout power instead of seed balance', () => {
  const index = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const base = fs.readFileSync(path.join(ROOT, 'index_base.html'), 'utf8');
  const client = fs.readFileSync(path.join(ROOT, 'sprout-power.js'), 'utf8');
  assert.doesNotMatch(index, /sprout-power\.js/);
  assert.match(base, /sprout-power\.js/);
  assert.match(client, /전체 새싹력 랭킹/);
  assert.match(client, /이번 주/);
  assert.match(client, /누적/);
  assert.match(client, /아이템을 구매해도 줄어들지 않아요/);
  assert.match(client, /\/api\/account\/sprout-power-earned/);
  assert.match(client, /\/api\/account\/sprout-power-ranking/);
  assert.doesNotMatch(client, /보유 씨앗 TOP/);
});

test('main play rewards add sprout power and no longer add pet experience', () => {
  const launcher = fs.readFileSync(path.join(ROOT, 'game-launcher.js'), 'utf8');
  const base = fs.readFileSync(path.join(ROOT, 'index_base.html'), 'utf8');
  const bootstrap = fs.readFileSync(path.join(ROOT, 'main-bootstrap.js'), 'utf8');
  assert.match(launcher, /rewardPower/);
  assert.match(launcher, /addSproutPower/);
  assert.doesNotMatch(launcher, /addPetExp/);
  assert.match(base, /KidscadeSproutPower\?\.earn/);
  assert.doesNotMatch(base, /addPetExp:/);
  assert.doesNotMatch(bootstrap, /KidscadeSproutPower\?\.earn/);
  assert.doesNotMatch(bootstrap, /addPetExp:/);
});

test('ranking login shortcut is not hidden by guest profile styles', () => {
  const css=fs.readFileSync(path.join(ROOT,'home-v2.css'),'utf8');
  const gate=fs.readFileSync(path.join(ROOT,'account-profile-gate.js'),'utf8');
  assert.match(css,/data-kc-profile-access="guest"[^\n]*\.kc-home-profile-tools \{display:grid\}/);
  assert.match(css,/\.kc-home-profile-tools > :not\(#kc-sprout-power-entry\) \{display:none!important\}/);
  assert.match(gate,/:not\(#kc-sprout-power-entry\)/);
});

test('missing weekly table is returned as a controlled ranking 503', async () => {
  const vm=await import('node:vm');
  const source=fs.readFileSync(path.join(ROOT,'worker','sprout-power.mjs'),'utf8').replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
  const context={URL,Response,GUEST_PRIVATE:'익명 계정 (순위 비공개)',GUEST_PUBLIC:'익명 계정',requireStudent:async()=>({row:{class_id:'test',student_id:'test'}}),authorizeTeacherAccess:async()=>({response:{}})};
  vm.runInNewContext(source+'\nthis.handle=handleSproutPowerRequest;',context);
  const res=await context.handle({url:'https://example.test/api/account/sprout-power-ranking',method:'GET'},{DB:{prepare(){throw Error('no such table: student_sprout_weekly')}}});
  assert.equal(res.status,503);
  assert.equal((await res.json()).error,'sprout_power_schema_not_ready');
});

test('global sprout ranking includes hidden classes and personal accounts anonymously', async () => {
  const {DatabaseSync}=await import('node:sqlite');
  const db=new DatabaseSync(':memory:');
  db.exec(`
    CREATE TABLE student_accounts(id TEXT, class_id TEXT, nickname TEXT, state_json TEXT, disabled INTEGER);
    CREATE TABLE student_sprout_weekly(student_id TEXT, week_key TEXT, earned_power INTEGER);
    CREATE TABLE kidscade_classes(id TEXT, name TEXT);
    CREATE TABLE hidden_class_rankings(class_id TEXT);
    INSERT INTO hidden_class_rankings VALUES('hidden');
    INSERT INTO student_accounts VALUES('me','personal','private','{"sproutPower":1}',0),
      ('inactive','hidden','private','{"sproutPower":999}',1);
  `);
  for(let i=2;i<=12;i++) db.prepare("INSERT INTO student_accounts VALUES(?, 'hidden','private',?,0)").run('other'+i,JSON.stringify({sproutPower:i}));
  db.prepare("INSERT INTO student_sprout_weekly VALUES('me',?,9)").run(kstWeekKey());
  const vm=await import('node:vm');
  const source=fs.readFileSync(path.join(ROOT,'worker','sprout-power.mjs'),'utf8').replace(/^import[^\n]+\n/gm,'').replace(/^export /gm,'');
  const context={URL,Response,GUEST_PRIVATE:'익명 계정 (순위 비공개)',GUEST_PUBLIC:'익명 계정',requireStudent:async()=>({row:{class_id:'personal',student_id:'me'}})};
  vm.runInNewContext(source+'\nthis.handle=handleSproutPowerRequest;',context);
  const DB={prepare:sql=>({bind:(...args)=>({all:()=>({results:db.prepare(sql).all(...args)})})})};
  const res=await context.handle({url:'https://example.test/api/account/sprout-power-ranking',method:'GET'},{DB});
  const data=await res.json();
  assert.equal(data.memberCount,12);
  assert.deepEqual(data.total.top.map(r=>r.value),[12,11,10,9,8,7,6,5,4,3]);
  assert.equal(data.total.self.rank,12);
  assert.equal(data.weekly.self.rank,1);
  assert.equal(data.weekly.top[0].value,9);
  assert.doesNotMatch(JSON.stringify(data),/private|hidden|personal|other/);
  db.close();
});
