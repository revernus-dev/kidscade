import test from "node:test";
import assert from "node:assert/strict";
import {maps} from "../games/another-earth/scenarios.mjs";
import {advance,front,createWorld,monthly,disaster,bless} from "../games/another-earth/engine.mjs";
import {effects,impact} from "../games/another-earth/calamities.mjs";
import {stage} from "../games/another-earth/frontier.mjs";
const map=maps["east-asia"];
test("전선 미리보기는 난수를 바꾸지 않고 실제 전투와 연결된다",()=>{
  const state=createWorld(map,1482),copy=structuredClone(state);
  const battle=front(map,state);
  assert.deepEqual(state,copy);
  assert.deepEqual([0,1,3].map(y=>stage(battle,y,0)),["집결","진군","교전"]);
  advance(map,state,4);
  assert.equal(state.events[0].to,battle.b);
  assert.deepEqual(state,advance(map,copy,4));
});
test("방어선의 지진이 점령 결과를 바꾸며 재생해도 같다",()=>{
  const state=createWorld(map,1483),base=structuredClone(state);
  const battle=front(map,state);
  disaster(map,state,"quake",battle.b,1);
  const replay=structuredClone(state);
  advance(map,state,4);advance(map,base,4);
  assert.notEqual(state.owner[battle.b],base.owner[battle.b]);
  assert.deepEqual(state,advance(map,replay,4));
});
test("월중 산불의 확산과 폭우 진화는 과거를 바꾸지 않는다",()=>{
  const state=createWorld(map,1482),base=structuredClone(state);
  disaster(map,state,"fire",92,3);
  assert.deepEqual(monthly(map,state,3).residents,monthly(map,base,3).residents);
  assert.equal(effects(state,3).size,1);
  assert.equal(effects(state,4).size,2);
  disaster(map,state,"rain",92,5);
  assert.equal(effects(state,5).get(92).kind,"rain");
  assert.equal(effects(state,4).get(92).kind,"fire");
});
test("화산재 비옥화, 복구, 효과 만료와 천 년 종료",()=>{
  const state=createWorld(map,1482);
  disaster(map,state,"volcano",92,0);
  assert.ok(effects(state,0).get(92).crop<1);
  assert.ok(effects(state,36).get(92).crop>1);
  disaster(map,state,"rebuild",92,1);
  assert.equal(effects(state,1).get(92).kind,"rebuild");
  advance(map,state,6);
  assert.equal(state.damage.length,0);
  advance(map,state,1000);
  assert.equal(disaster(map,state,"bolt",92,0),false);
  assert.equal(front(map,state),undefined);
});
test("평화가 적용된 국가와 해상 경계를 제외한다",()=>{
  const state=createWorld(map,1482),id=front(map,state).attacker;
  bless(state,id,"peace");
  const next=front(map,state);
  assert.ok(!next||![next.attacker,next.defender].includes(id));
  assert.deepEqual(impact({edges:[[0,1,true],[0,2,false]]},0,"meteor"),[0,2]);
});
