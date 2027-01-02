import test from "node:test";
import assert from "node:assert/strict";
import {maps} from "../games/another-earth/scenarios.mjs";
import {createWorld,advance,ally,census,activeRoutes} from "../games/another-earth/engine.mjs";
for(const [id,map] of Object.entries(maps)){
  test(id+" population follows land and trade",()=>{
    const state=createWorld(map,1482);
    const control=structuredClone(state);
    ally(state,0,1,state.capitals[0],state.capitals[1]);
    assert.deepEqual(activeRoutes(state),[[0,1]]);
    advance(map,state,10);
    advance(map,control,10);
    const sum=values=>values.reduce((a,b)=>a+b,0);
    assert.ok(sum(census(state))>sum(census(control)));
    advance(map,state,80);
    assert.ok(!activeRoutes(state).some(([a,b])=>a===0&&b===1));
    advance(map,state,1000);
    assert.equal(sum(census(state)),sum(state.residents));
    assert.ok(state.residents.every(n=>Number.isFinite(n)&&n>0));
  });
}

import {bless,styleOf} from "../games/another-earth/engine.mjs";
test("권능 재충전과 동일한 역사 재현",()=>{
 const map=maps["east-asia"],state=createWorld(map,1482);
 assert.equal(new Set(state.names.map((_,i)=>styleOf(state,i))).size,5);
 const base=structuredClone(state);
 assert.ok(bless(state,0,"harvest"));
 const copy=structuredClone(state);
 advance(map,state,39);
 advance(map,base,39);
 assert.ok(census(state)[0]>census(base)[0]);
 assert.equal(bless(state,1,"shield"),false);
 advance(map,state,40);
 assert.deepEqual(state,advance(map,copy,40));
 assert.ok(bless(state,1,"shield"));
 assert.equal(bless(state,2,"peace"),false);
});
test("평화 기간에는 대상 국가가 교전에 참여하지 않는다",()=>{
 for(const map of Object.values(maps)){
   const state=createWorld(map,1482);
   assert.ok(bless(state,0,"peace"));
   advance(map,state,39);
   assert.equal(state.events.some(e=>["annexation","border"].includes(e.kind)&&(e.nation===0||e.other===0)),false);
 }
});

import {tickMonths} from "../games/another-earth/atlas.mjs";
test("월 단위 속도와 가속 사이에 남은 시간 유지",()=>{
  let t=tickMonths(0,1000,1/12);
  assert.deepEqual(t,{years:0,offset:1});
  assert.deepEqual(tickMonths(t.offset,11000,1/12),{years:1,offset:0});
  for(const rate of [1,8,40,120]){
    assert.deepEqual(tickMonths(5,1000,rate),{years:rate,offset:5});
  }
});

import {monthly,preserveMonths,localMonth} from "../games/another-earth/engine.mjs";
test("계절, 월중 개입과 연간 정산의 일관성",()=>{
  assert.equal(localMonth(0,-30),6);
  assert.equal(localMonth(0,30),0);
  for(const map of Object.values(maps)){
    const state=createWorld(map,1482),control=structuredClone(state);
    assert.notDeepEqual(monthly(map,state,1).residents,state.residents);
    assert.notEqual(monthly(map,state,0).food,monthly(map,state,9).food);
    preserveMonths(state,6);
    bless(state,0,"harvest");
    assert.deepEqual(monthly(map,state,6).residents,monthly(map,control,6).residents);
    assert.ok(census(monthly(map,state,7))[0]>census(monthly(map,control,7))[0]);
    const full=monthly(map,state,12);
    advance(map,state,1);
    assert.deepEqual(state.residents,full.residents);
    assert.equal(state.prior,undefined);
  }
});
