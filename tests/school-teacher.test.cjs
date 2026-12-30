const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', '초딩 생존기.html'), 'utf8');
const engine = html.split('<script>')[1].split('</script>')[0];
const {create, step, notice, ACTIONS, value} = new Function('module', engine +
  '\nreturn {create,step,notice,ACTIONS,value}')({});

test('직접 선택할 때만 부탁 표시, 저장 복원과 보너스 일치', () => {
  for (const phase of ['school','home']) {
    const s = create(89);
    s.phase = phase;
    s.auto = phase === 'school' ? 'home' : 'school';
    const ids = new Set();
    for (let day=1; day<=12; day++) {
      s.day = day;
      if (day%2) { assert.equal(notice(s),null); continue; }
      const copy = JSON.parse(JSON.stringify(s));
      const task = notice(copy);
      assert.deepEqual(task,notice(s));
      ids.add(task.id);
      const a = ACTIONS.find(x=>x.id===task.id);
      assert.equal(a.phase,phase);
      const base = value(copy.students[0],a);
      const result = step(copy,a.id)[0];
      assert.equal(result.delta,base+3);
      assert.equal(result.teacher,true);
      copy.phase = copy.auto;
      assert.equal(notice(copy),null);
    }
    assert.equal(ids.size,6);
  }
});

test('기존 v3 저장에서 부탁을 건너뛰어도 추가 점수 없음', () => {
  const s = create(7);
  delete s.noticeOffset;
  Object.assign(s,{day:2,phase:'school',auto:'home'});
  const restored = JSON.parse(JSON.stringify(s));
  assert.deepEqual(notice(restored),notice(s));
  const result = step(restored,'phone')[0];
  assert.equal(result.teacher,false);
  assert.equal(result.delta,6);
});

test('학원 집중 수업은 준비 두 칸일 때만 발동하고 하루 끝에 한 번 정산', () => {
  for (let n=0;n<=4;n++) {
    const s = create(4);
    Object.assign(s,{phase:'home',auto:'school'});
    const p = s.students[0];
    p.prep.study = n;
    const events = step(s,'academy').filter(e=>e.name==='나');
    assert.equal(events[0].delta,n===2?-4:-3);
    assert.equal(p.prep.study,(n+(n===2?2:1))%4);
    assert.equal(p.awards.length,n>=2?1:0);
    if(n>=2) assert.equal(events[1].delta,22);
  }
});
