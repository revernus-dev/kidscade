const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
test('platform avatars reuse bounded pose tiles, face movement, and preserve a fallback',async()=>{
 let code='123456789',rendered=[],calls=[];
 const ctx={scale(...v){calls.push(v)},translate(){},save(){},restore(){},drawImage(){}};
 const window={addEventListener(){},KidscadeAvatarV4:{CODE_KEY:'kidscade_avatar_v4',ready:true,init:async()=>true,decode:v=>v,encode:v=>v,motionPose:()=>({lift:100,lean:3}),render:(c,p,pose)=>rendered.push(pose)}};
 const document={addEventListener(){},createElement:()=>({getContext:()=>ctx})};
 vm.runInNewContext(read('app/features/avatar/game-avatar-bridge.js'),{window,document,localStorage:{getItem:()=>code}});
 const api=window.KidscadeGameAvatar;await api.ready;
 assert.equal(api.outfit,code);
 const jump=api.platformTile('jump',3);assert.equal(jump,api.platformTile('jump',3));
 assert.equal(rendered[0].lift,0);assert.equal(rendered[0].mirrorHead,true);
 assert.equal(api.drawPlatform(ctx,10,20,58,-1,'walk',3,code),true);
 assert.deepEqual(calls.at(-1),[-1,1]);
 assert.equal(api.drawPlatform(ctx,0,0,58,1,'idle',0,'bad'),false);
 assert.equal(api.platformTile('jump',3,null),null);
 code=null;assert.equal(api.outfit,null);assert.equal(api.platformTile(),null);
});
test('all three game entries use the shared bridge before their player renderer',()=>{
 for(const p of ['인내의 탑.html','games/tod_heaven_stairs/천국의 계단 콩콩!.html','games/high_gugudan_stairs/구구단 천국의 계단.html']){
  const s=read(p);assert.ok(s.indexOf('avatar-v4-runtime.js')>=0);assert.ok(s.indexOf('game-avatar-bridge.js')>s.indexOf('avatar-v4-runtime.js'));
  if(p.includes('계단'))assert.match(s,/api\.drawPlatform\(ctx,x,y\+hopY/);
 }
 const t=read('patience-tower-rework.js');
 assert.match(t,/drawAvatar\(hero,pose/);assert.match(t,/drawAvatar\(duelOpponent,pose/);
 assert.match(t,/outfitCode\(pose\.outfit\)/);
});
