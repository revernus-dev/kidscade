import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {slots} from '../worker/earned-wardrobe.mjs';
import {sanitizeStudentSyncState as sync} from '../worker/accounts.mjs';
const r=createRequire(import.meta.url)('../app/features/avatar/avatar-achievement-rewards.js');
test('all wardrobe goals required and preserved across sync',()=>{
 assert.deepEqual(slots,r.rewards.map(x=>[x.slot,x.option,x.achievementIds]));
 for(const [i,j,ids] of slots){
   const parts=Array(10).fill('0');parts[i]=j.toString(24);
   const avatarV4='x'+parts.join('');
   const first=sync({avatarV4,wardrobeGoals:ids.slice(1)}, {});
   assert.equal(first.avatarV4,'x0000000000');
   const earned=sync({avatarV4,wardrobeGoals:[ids[0],'unknown']},first);
   assert.equal(earned.avatarV4,avatarV4);
   assert.deepEqual(sync({avatarV4},earned).wardrobeGoals,[...ids].sort());
 }
 assert.equal(sync({avatarV4:'100111000'},{}).avatarV4,'100111000');
});

import fs from 'node:fs';
test('guest and two students keep different reward progress',()=>{
 const values=new Map();
 const localStorage={getItem:key=>values.get(key)||null,setItem:(k,v)=>values.set(k,v)};
 const win={KidscadeAccount:{account:null}};
 const run=file=>new Function('window','localStorage',fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'))(win,localStorage);
 run('achievement-state.js');
 run('app/features/avatar/avatar-achievement-rewards.js');
 const policy=win.KidscadeAvatarRewards, api=win.KidscadeAchievements;
 const goal=policy.getGameReward('infinite_gugudan');
 api.registerDefinitions(goal.achievementIds.map(id=>({id,gameId:goal.gameId,enabled:true,title:id})));
 const allowed=()=>policy.canWear(goal.slot,goal.option);
 for(const id of goal.achievementIds)api.unlock(id);
 assert.equal(allowed(),true);
 const student=loginId=>win.KidscadeAccount.account={role:'student',classCode:'class',loginId};
 student('one');assert.equal(allowed(),false);
 api.unlock(goal.achievementIds[0]);assert.equal(allowed(),false);
 api.unlock(goal.achievementIds[1]);assert.equal(allowed(),true);
 student('two');assert.equal(allowed(),false);
 student('one');assert.equal(allowed(),true);
});

test('account fitting room randomizer selects only basic or earned options',()=>{
 const html=fs.readFileSync(new URL('../avatar-v4.html',import.meta.url),'utf8');
 const policy=html.slice(html.indexOf('const policy='),html.indexOf('function explain'));
 const random=html.slice(html.indexOf(" $('random').onclick="),html.indexOf(" $('undo').onclick="));
 const groups=r.SLOT_COUNTS.map(n=>Array(n+1).fill(''));
 const button={};
 const canWear=(i,j)=>r.isBasic(i,j)||(i===0&&j===2);
 let state=Array(10).fill(0);
 new Function('window','groups','$','choose','state','const connected=true,category=0;'+policy+random)(
   {parent:{KidscadeAvatarRewards:{canWear}}},groups,()=>button,next=>{state=next},state);
 for(let i=0;i<100;i++){button.onclick();assert.ok(state.every((v,k)=>canWear(k,v)))}
 assert.ok(html.includes("key='kidscade-v4-fitting-v1'"));
});

test('wardrobe detail reflects only matching enabled achievement progress without granting wear access',()=>{
 const reward=r.rewards.find(x=>x.achievementIds.length>1);
 const definitions=new Map(reward.achievementIds.map((id,i)=>[id,{id,gameId:reward.gameId,title:id,enabled:true,target:i===0?20:1}]));
 const id=reward.achievementIds[0],inspect=(progress={},unlocked={})=>r.progressFor(reward.slot,reward.option,{achievementState:{progress,unlocked},definitionFor:key=>definitions.get(key)});
 let result=inspect({[id]:14});
 assert.equal(result.status,'incomplete');
 assert.equal(result.goals[0].value,14);assert.equal(result.goals[0].target,20);
 assert.equal(result.goals[1].target,null);assert.equal(result.goals[1].complete,false);
 result=inspect({[id]:999});
 assert.equal(result.goals[0].value,20);assert.equal(result.goals[0].complete,false);
 assert.equal(inspect({},Object.fromEntries(reward.achievementIds.map(k=>[k,{unlockedAt:1234}]))).status,'candidate');
 definitions.get(id).enabled=false;assert.equal(inspect().status,'unavailable');assert.equal(inspect().goals[0].supported,false);
 assert.equal(r.progressFor(0,0).status,'basic');
});
test('goal shortcut uses catalog and lobby launcher, rejects invalid items and closed studio',()=>{
 const source=fs.readFileSync(new URL('../avatar-integration.js',import.meta.url),'utf8');
 const start=source.indexOf("    if (activeStudioMode === 'v4' && event.data?.type === 'kidscade:avatar-v4-launch-goal')");
 const end=source.indexOf("    if (activeStudioMode === 'v4' && event.data?.type === 'kidscade:avatar-v4-save')");
 assert.ok(start>=0&&end>start);
 const run=new Function('event','activeStudioMode','overlay','window','closeStudio','openStudio',source.slice(start,end));
 const reward=r.rewards[0],events=[];
 const win={KidscadeAvatarRewards:r,KidscadeGames:{get:id=>({id,href:'game.html'})},KidscadePlay:{open:id=>{events.push(id);return {opened:true}}},alert:()=>events.push('alert')};
 const launch=(slot,option,open=true)=>run({data:{type:'kidscade:avatar-v4-launch-goal',slot,option}},'v4',{classList:{contains:()=>open}},win,()=>events.push('close'),()=>events.push('reopen'));
 launch(reward.slot,reward.option);assert.deepEqual(events,['close',reward.gameId]);events.length=0;
 launch(0,0);launch(reward.slot,reward.option,false);assert.deepEqual(events,[]);
 win.KidscadePlay.open=()=>({opened:false});launch(reward.slot,reward.option);assert.deepEqual(events,['close','reopen','alert']);
});
