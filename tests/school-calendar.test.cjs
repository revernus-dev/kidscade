const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname, '..', '초딩 생존기.html'), 'utf8');
const engine = html.split('<script>')[1].split('</script>')[0];
const {create, step, invitation, calendar, schoolScore, ACTIONS, value} = new Function('module', engine +
  '\nreturn {create,step,invitation, calendar, schoolScore,ACTIONS,value}')({});

test('세 행사는 하교 후 한 번만 열리고 저장해도 모든 학생의 기록이 남는다',()=>{
 let s=create(11);
 while(!s.winner){
  const {day,phase}=s;
  const rows=step(s,phase==='school'?'art':'paint').filter(e=>e.schoolDay);
  assert.equal(rows.length,phase==='home'&&[3,6,9].includes(day)?4:0);
  s=JSON.parse(JSON.stringify(s));
 }
 for(const p of s.students){
  assert.deepEqual(p.history.filter(e=>e.schoolDay).map(e=>e.day),[3,6,9]);
 }
 assert.deepEqual(step(s,'art'),[]);
});

test('준비 네 칸이 상장으로 바뀐 날 시험에도 반영되며 우정은 한 번만 더한다',()=>{
 const s=create(12),p=s.students[0];
 Object.assign(s,{day:3,phase:'home',auto:'school'});
 p.prep.study=3;
 p.history=[{text:'수업 집중',partner:'짝꿍'},{text:'숙제하기',partner:'짝꿍'}];
 const rows=step(s,'homework').filter(e=>e.name==='나');
 assert.deepEqual(rows.map(e=>e.delta),[-2,22,4]);
 assert.equal(rows[2].effort,4);
 assert.equal(rows[2].teammate,'짝꿍');
 assert.equal(p.prep.study,0);
 assert.deepEqual(p.awards,['탐구 발표 상장']);
});

test('행사 당일 동행도 반영하고 다른 과목과 준비 수치는 건드리지 않는다',()=>{
 const s=create(0);
 Object.assign(s,{day:9,phase:'home',auto:'school'});
 for(let offset=0;offset<720;offset++){
  s.noticeOffset=offset;
  if(invitation(s).id==='paint')break;
 }
 const friend=s.students[invitation(s).index];
 s.students[0].prep.music=1;
 const rows=step(s,'paint',true);
 const mine=rows.find(e=>e.schoolDay&&e.name==='나');
 assert.equal(mine.teammate,friend.name);
 assert.equal(mine.delta,3);
 assert.equal(s.students[0].prep.music,1);
 assert.equal(s.students[0].prep.art,1);
 assert.equal(schoolScore(s.students[0],calendar[0]).points,0);
});

test('행사 점수는 행복 100에서 멈추고 우승에 반영된다',()=>{
 const s=create(1),p=s.students[0];
 Object.assign(s,{day:6,phase:'home',auto:'school'});
 p.happy=99;
 p.prep.sports=3;
 const e=step(s,'meal').find(row=>row.schoolDay&&row.name==='나');
 assert.equal(e.delta,2);
 assert.equal(p.happy,100);
 assert.deepEqual(s.winner,['나']);
});
