import test from "node:test";
import assert from "node:assert/strict";
import {gestures,zoomAt} from "../games/another-earth/navigation.mjs";

test("zoom stays anchored at the pointer, including at both limits",()=>{
  for(const factor of [0.1,1.2,12]){
    const view=zoomAt({x:10,y:20,scale:2},110,140,factor,1,5);
    assert.equal(view.x+50*view.scale,110);
    assert.equal(view.y+60*view.scale,140);
    assert.equal(view.scale,Math.max(1,Math.min(5,2*factor)));
  }
});
test("drag, pinch, and cancelled contacts never apply a power",()=>{
  const canvas={setPointerCapture(){},addEventListener(){}};
  const taps=[],factors=[];
  gestures(canvas,{tap:(...p)=>taps.push(p),pan(){},zoom:(x,y,k)=>factors.push(k)});
  const input=(phase,pointerId,x)=>canvas["onpointer"+phase]({pointerId,x,y:10,button:0});
  input("down",1,30);input("move",1,80);input("up",1,30);
  input("down",1,30);input("down",2,60);input("move",2,90);
  input("up",2,90);input("up",1,30);
  input("down",1,30);input("cancel",1,30);input("up",1,30);
  assert.deepEqual(factors,[2]);
  assert.deepEqual(taps,[]);
  input("down",3,20);input("up",3,22);
  assert.deepEqual(taps,[[22,10]]);
});
