import assert from "node:assert/strict";
import test from "node:test";
import {maps} from "../games/another-earth/scenarios.mjs";
import {advance,createWorld} from "../games/another-earth/engine.mjs";
import {focusView,outerEdges,overview,projectInView,transferredRegions} from "../games/another-earth/event-focus.mjs";

test("default 64-year independence highlights exactly four transferred regions, not the parent nation",()=>{
  const world=createWorld(maps["east-asia"],1482);
  advance(maps["east-asia"],world,63);
  const before=structuredClone(world);
  advance(maps["east-asia"],world,64);
  const event=world.milestones[0],regions=transferredRegions(before,world,event);
  assert.equal(event.kind,"independence");
  assert.equal(regions.length,4);
  assert.ok(regions.includes(event.to));
  assert.ok(regions.every(i=>before.owner[i]===event.other&&world.owner[i]===event.nation));
  assert.notEqual(before.owner.filter(owner=>owner===event.other).length,regions.length);
});
test("default first annexation highlights only the last annexed region",()=>{
  const world=createWorld(maps["east-asia"],1482);
  // Find the event from the current rules, then replay just its final year.
  const simulation=advance(maps["east-asia"],structuredClone(world),1000);
  const first=simulation.milestones.findLast(e=>e.kind==="annexation");
  assert.ok(first,"expected an annexation within 1000 years");
  advance(maps["east-asia"],world,first.year-1);
  const before=structuredClone(world);
  advance(maps["east-asia"],world,first.year);
  const event=world.milestones[0];
  assert.deepEqual(event,first);
  assert.equal(before.owner[event.to],event.other);
  assert.ok(!world.owner.includes(event.other));
  assert.deepEqual(transferredRegions(before,world,event),[event.to]);
  assert.deepEqual(transferredRegions(null,world,event),[]);
  assert.deepEqual(transferredRegions(before,world,{kind:"founding"}),[]);
});
test("event framing preserves margins for a change in the corner of a clipped map",()=>{
  const p=[[[126,0],[260,0],[245,50],[150,56]]];
  const frame=[175,0,640,520],view=focusView([0],p,frame);
  assert.ok(view.scale>1);
  assert.equal(focusView([],p,frame),overview);
  for(const [x,y] of [[175,0],[260,0],[245,50],[175,56]].map(pt=>projectInView(pt,view))){
    assert.ok(x>=79&&x<=921&&y>=41&&y<=479);
  }
});
test("shared region edges are removed from the outline",()=>{
  const squares=[[[0,0],[1,0],[1,1],[0,1]],[[1,1],[1,0],[2,0],[2,1]]];
  const edges=outerEdges([0,1],squares);
  assert.equal(edges.length,6);
  assert.ok(!edges.some(edge=>edge.every(([x])=>x===1)));
});
