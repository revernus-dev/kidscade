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
