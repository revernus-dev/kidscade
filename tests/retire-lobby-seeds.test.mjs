import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
const read=p=>readFileSync(p,'utf8');

test('retired lobby modules and catalog are absent',()=>{
  const source=read('index_base.html')+read('main-bootstrap.js');
  assert.doesNotMatch(source,/seed-wallet|seed-balance-sync|shop-state|shop-ui|shopDB|addCoins|changeSeeds|applyEquipped/);
  assert.doesNotMatch(read('teacher-accounts.js'),/씨앗|summary\??\.seeds/);
});

test('0027 removes only legacy wallet and shop data once, retaining unrelated saves',t=>{
  const db=new DatabaseSync(':memory:');
  t.after(()=>db.close());
  const keep={avatarV4:'000000000',sproutPower:321,wardrobeGoals:['a'],extras:{attendance:['2026-12-16']},playHistory:{games:{demo:{seeds:5}}}};
  for(const table of ['student_accounts','class_teacher_accounts']){
    db.exec('CREATE TABLE '+table+'(state_json TEXT,state_revision INTEGER)');
    const put=db.prepare('INSERT INTO '+table+' VALUES(?,7)');
    put.run(JSON.stringify({...keep,extras:{...keep.extras,claimed:'old'},inventory:{},equipped:{},seeds:32,avatarSeeds:5}));
    put.run('{bad');
    put.run(JSON.stringify(keep));
  }
  db.exec(read('migrations/0003_seed_rankings.sql'));
  const sql=read('migrations/0027_retire_lobby_seeds.sql');
  db.exec(sql);db.exec(sql);
  for(const table of ['student_accounts','class_teacher_accounts']){
    const rows=db.prepare('SELECT * FROM '+table+' ORDER BY rowid').all();
    assert.deepEqual(JSON.parse(rows[0].state_json),keep);
    assert.deepEqual(rows.map(r=>r.state_revision),[8,7,7]);
    assert.equal(rows[1].state_json,'{bad');
  }
  assert.equal(db.prepare("SELECT 1 FROM sqlite_master WHERE name='student_seed_weekly'").get(),undefined);
});
