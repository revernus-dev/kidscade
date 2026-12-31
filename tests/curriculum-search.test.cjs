const test=require('node:test');
const assert=require('node:assert/strict');
const {standards,links,matches}=require('../curriculum-search.js');
const ids=new Set(require('../data/games.json').games.map(g=>g.id));

test('2022 개정 초등 수학 학년군별 영역 코드와 주제',()=>{
  const expected=[];
  for(const [grade,sizes] of [[2,[11,2,13,3]],[4,[16,3,25,3]],[6,[15,5,19,6]]]){
    sizes.forEach((size,i)=>{
      for(let n=1;n<=size;n++) expected.push(grade+'수0'+(i+1)+'-'+String(n).padStart(2,'0'));
    });
  }
  assert.deepEqual(standards.map(s=>s.code),expected);
  assert.ok(standards.every(s=>s.topic && s.grade && s.area));
});
test('중복 없는 게임·성취기준 연결과 수업 근거',()=>{
  const seen=new Set();
  for(const [id,code,level,note] of links){
    assert.ok(ids.has(id),id);
    assert.ok(standards.some(s=>s.code===code),code);
    assert.ok([0,1,2].includes(level) && note.trim());
    assert.ok(!seen.has(id+code));
    seen.add(id+code);
  }
});
test('성취기준 코드와 수업 용어 검색',()=>{
  for(const text of ['[4수01-06]','4수0106','4수 01-06','몫과 나머지','나머지가 있는 나눗셈']){
    assert.ok(matches('potato_packing',text));
    assert.ok(matches('math_icecream_division',text));
  }
  assert.ok(matches('fraction_quiz','통분'));
  assert.ok(!matches('potato_packing','6수01-06'));
  assert.ok(!matches('potato_packing','[]'));
  assert.ok(!matches('unmapped','수학'));
});
