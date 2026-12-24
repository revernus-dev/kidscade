const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');

test('old avatar keys are removed on boot, without resetting game rewards or V4',()=>{
 const obsolete=['kidscade_coins','kidscade_inventory','kidscade_equipped','kidscade-avatar-v3','kidscade-pixel-avatar-v1','kidscade-avatar-shop-v2','kidscade-avatar-v2','kidscade_avatar_inventory','kidscade_avatar_equipped'];
 const keep={kidscade_sprout_power:'987',kidscade_avatar_v4:'111111111',kidscade_play_history_v1:'{"version":1}'};
 const db=new Map(Object.entries(keep));
 for(const key of obsolete)db.set(key,'old');
 const localStorage={getItem:key=>db.get(key)??null,removeItem:key=>db.delete(key),setItem:(key,value)=>db.set(key,String(value))};
 for(let i=0;i<2;i++)vm.runInNewContext(read('kidscade-storage.js'),{localStorage,module:{exports:{}}});
 for(const key of obsolete)assert.equal(db.has(key),false,key);
 for(const [key,value] of Object.entries(keep))assert.equal(db.get(key),value);
});

test('student entry points have no purchase handler or old wardrobe',()=>{
 const shell=read('index_base.html')+read('avatar-integration.js')+read('avatar-studio.html')+read('avatar-pixel-studio.js');
 assert.doesNotMatch(shell,/kidscade-avatar-purchase-request|spendAvatarSeeds|loadAvatarData|avatarDB|data-kc-avatar-mode="2d"/);
 assert.match(shell,/avatar-v4\.html\?mode=account/);
 assert.match(shell,/kidscade:avatar-v4-save/);
});

test('game bridge uses current outfit, clears stale tiles, and defaults when storage is blocked',async()=>{
 const window={},events={},document={addEventListener(){},createElement(){return {getContext:()=>({translate(){},scale(){}})}}};
 let code='111111111';
 window.addEventListener=(k,f)=>events[k]=f;
 window.KidscadeAvatarV4={CODE_KEY:'kidscade_avatar_v4',ready:true,init:async()=>true,decode:x=>x,frame:x=>x,render(){},motionPose(){}};
 vm.runInNewContext(read('app/features/avatar/game-avatar-bridge.js'),{window,document,localStorage:{getItem(){if(!code)throw Error('blocked');return code}}});
 const api=window.KidscadeGameAvatar;
 await api.ready;
 assert.equal(api.preview(),code);
 const first=api.tile();assert.equal(first,api.tile());
 code='222222222';events.storage({key:'kidscade_avatar_v4'});
 assert.equal(api.preview(),code);assert.notEqual(first,api.tile());
 code=null;api.clear();assert.equal(api.preview(),'000000000');
});
