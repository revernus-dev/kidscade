const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('three action games include the common runtime and retain original fallback',()=>{
 const cases=[
 ['games/math_rune_forest/넘버 시그널 (룬의 숲).html','if(!drawn&&!ART?.hero?.(g,x,y,s))'],
 ['games/physics_lab/index.html',''],
 ['games/high_code_quest/index.html','']
 ];
 for(const [p,marker] of cases){const s=read(p);assert.ok(s.indexOf('avatar-v4-runtime.js')>=0);assert.ok(s.indexOf('game-avatar-bridge.js')>s.indexOf('avatar-v4-runtime.js'));if(marker)assert.ok(s.includes(marker))}
 assert.match(read('games/physics_lab/game.js'),/if\(!drawn\)\{circle/);
 assert.match(read('games/high_code_quest/topdown-game.js'),/else if\(imgObj\?\.complete/);
});
test('attack tile is cached separately from idle and preserves fallback when not equipped',async()=>{
 let code='123456789',poses=[];
 const ctx={scale(){},translate(){},save(){},restore(){},drawImage(){}};
 const window={addEventListener(){},KidscadeAvatarV4:{CODE_KEY:'kidscade_avatar_v4',ready:true,init:async()=>true,decode:v=>v,encode:v=>v,motionPose:(name)=>({name,lean:0}),render:(c,p,pose)=>poses.push(pose.name)}};
 vm.runInNewContext(read('app/features/avatar/game-avatar-bridge.js'),{window,document:{addEventListener(){},createElement:()=>({getContext:()=>ctx})},localStorage:{getItem:()=>code}});
 const api=window.KidscadeGameAvatar;await api.ready;
 const attack=api.platformTile('attack',3);assert.equal(attack,api.platformTile('attack',3));assert.notEqual(attack,api.platformTile('idle',3));assert.deepEqual(poses,['attack','idle']);
 code=null;assert.equal(api.platformTile(),null);
});