const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', '초딩 생존기.html'), 'utf8');
const engine = html.split('<script>')[1].split('</script>')[0];
const {create, step, invitation, notice, ACTIONS, value} = new Function('module', engine +
  '\nreturn {create,step,invitation, notice,ACTIONS,value}')({});

test('친구와 함께하면 두 학생만 같은 행동과 우정 보너스를 받고 다음 만남을 기억한다', () => {
  let s=create(41);
  const seen=new Set();
  for(let day=1;day<=11;day+=2){
    Object.assign(s,{day,phase:'school',auto:'home'});
    const offer=invitation(s),friend=s.students[offer.index];
    const a=ACTIONS.find(a=>a.id===offer.id);
    assert.equal(offer.bonus,day<7?1:2);
    assert.equal(notice(s),null);
    if(day>=7)assert.equal(friend.lastOuting,offer.activity);
    seen.add(friend.name);
    const before=s.students.map(p=>value(p,a,s));
    const rows=step(s,a.id,true);
    assert.equal(rows.filter(e=>e.partner).length,2);
    for(const i of [0,offer.index]){
      assert.equal(rows[i].text,a.name);
      assert.equal(rows[i].delta,before[i]+offer.bonus);
    }
    assert.equal(rows[0].partner,friend.name);
    assert.equal(rows[offer.index].partner,'나');
    assert.equal(friend.together,offer.bonus);
    s=JSON.parse(JSON.stringify(s));
  }
  assert.equal(seen.size,3);
});

test('초대 거절, 자동 행동, 선생님 부탁에는 우정 변화가 없다',()=>{
  const s=create(7);
  delete s.noticeOffset;
  Object.assign(s,{phase:'home',auto:'school'});
  const offer=invitation(s);
  assert.throws(()=>step(s,'academy',true));
  assert.equal(s.log.length,0);
  assert.ok(step(s,offer.id).every(e=>!e.partner));
  assert.ok(s.students.every(p=>!p.together));
  assert.equal(invitation(s),null);
  s.phase=s.auto;
  assert.equal(invitation(s),null);
  s.day=3;
  assert.equal(invitation(s),null);
});

test('방과 후 동행 보너스는 3점까지이며 행사 보상과 별개로 한 번 적용된다',()=>{
  const s=create(0);
  Object.assign(s,{phase:'home',auto:'school'});
  const f=s.students[invitation(s).index];
  f.together=5;
  const o=invitation(s),a=ACTIONS.find(a=>a.id===o.id);
  assert.equal(o.bonus,3);
  assert.equal(a.field,'sports');
  s.students[0].prep[a.field]=3;
  const rows=step(s,o.id,true).filter(e=>e.name==='나');
  assert.equal(rows[0].sharedBonus,3);
  assert.equal(rows.length,2);
  assert.equal(rows[1].delta,22);
  assert.equal(rows[1].sharedBonus,undefined);
});
