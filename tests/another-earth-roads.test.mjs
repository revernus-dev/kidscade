import test from "node:test";
import assert from "node:assert/strict";
import {roadCandidates,settlementPlan} from "../games/another-earth/atlas.mjs";

test("roads avoid sea edges, water gaps, and intervening territories",()=>{
  const map={edges:[[0,1,false],[1,2,true]]};
  const sites=[[0,0],[40,0],[80,0]];
  assert.equal(roadCandidates(map,sites,()=>true).length,1);
  assert.deepEqual(roadCandidates(map,sites,x=>x!==19),[]);
  assert.deepEqual(roadCandidates(map,[...sites,[20,3]],()=>true),[]);
});
test("roads grow from capitals without crossing a changed border",()=>{
  const routes=[{a:0,b:1},{a:1,b:2},{a:2,b:3}];
  assert.deepEqual(settlementPlan(routes,[0,0,0,1],[0,3]),[[0,1],[1,2]]);
  assert.deepEqual(settlementPlan(routes,[0,0,1,1],[0,3]),[[0,1],[3,2]]);
});
