import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import {draw,outfits,outfit} from '../scripts/art/avatar-v5.mjs';
const window={};
vm.runInNewContext(readFileSync(new URL('../app/features/avatar/avatar-v4-runtime.js',import.meta.url),'utf8'),
 {window,URL,document:{baseURI:'https://example.invalid/',createElement:()=>({})}});
const codec=window.KidscadeAvatarV4;
test('V4 code and unsupported slots',()=>{
 assert.throws(()=>outfit('?',codec));
 assert.equal(outfit('000000100',codec).missing.length,1);
 for(const code of outfits)assert.equal(codec.encode(outfit(code,codec).ids),code)
});
test('frames stay in 48px bounds and distinguish all directions',()=>{
 for(const code of outfits)for(const mode of ['idle','walk','run']){
  const dirs=new Set();
  for(let d=0;d<8;d++){
   const frames=[];
   for(let f=0;f<8;f++){
    const spans=[];
    const c={save(){},restore(){},translate(){},scale(){spans.push('mirror')},
     fillRect(x,y,w,h){
      assert.ok(x>=0&&y>=0&&x+w<=48&&y+h<=48,[x,y,w,h].join());
      spans.push([x,y,w,h,this.fillStyle])
     }};
    draw(c,outfit(code,codec).ids,d,mode,f);
    frames.push(JSON.stringify(spans))
   }
   assert.ok(new Set(frames).size>=3);
   dirs.add(frames[0])
  }
  assert.equal(dirs.size,8)
 }
});
