const test=require('node:test');
const assert=require('node:assert/strict');
const vm=require('node:vm');
const fs=require('node:fs');
const path=require('node:path');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
function setup(){
 const source=read('sprout-power.js');
 const nodes=new Map(),requests=[];
 const defaults={'#ksp-game':'high_classroom_war_3d','#ksp-scope':'global','#ksp-period':'current','#ksp-search':''};
 const node=id=>{
   if(!nodes.has(id))nodes.set(id,{style:{},classList:{toggle(){},contains(){return true}},value:defaults[id]||'',innerHTML:'',textContent:''});
   return nodes.get(id);
 };
 const classes=new Set();
 const modal={querySelector:node,querySelectorAll:()=>[],classList:{contains:name=>classes.has(name),add:name=>classes.add(name),remove:name=>classes.delete(name)}};
 const account={loginId:'student-test',role:'student'};
 let responder=async selection=>({ok:true,...selection,season:{title:'겨울'},participantCount:60,unit:'점',classAvailable:true,personalBest:10,lifetimeBest:20,top:[{rank:1,alias:'<a>',score:10}],self:{rank:60,alias:'나',self:true,score:1}});
 const context={window:{KidscadeAccount:{account}},document:{readyState:'loading',addEventListener(){},getElementById:id=>id==='kc-sprout-power-modal'?modal:node('#'+id),body:{style:{}}},URLSearchParams,
   fetch:async (url,options)=>{requests.push({url,options});const selection=Object.fromEntries(new URLSearchParams(url.split('?')[1]));return {ok:true,json:()=>responder(selection,options)}},modal};
 vm.runInNewContext(source.replace('  if (document.readyState', "  ensureModal=()=>modal;loginId=account().loginId;mode='games';window.testBoard={games,filterGames,close};\n  if (document.readyState"),context);
 return {node,modal,account,requests,run:context.window.KidscadeSproutPower.refresh,board:context.window.testBoard,setResponder:fn=>responder=fn};
}
test('all supported season games match worker and game detail catalog',()=>{
 const {board}=setup();
 const keys=Object.keys(board.games).sort();
 for(const [file,marker] of [['worker/game-records.mjs','const seasonBoardGames = Object.freeze({'],['game-frame-shell.js','const boardRules = Object.freeze({']]){
   const source=read(file).split(marker)[1].split('});')[0];
   assert.deepEqual(Array.from(source.matchAll(/^\s*(\w+):/gm),m=>m[1]).sort(),keys);
 }
 assert.equal(keys.length,25);
});
test('season rankings use same API for every game, scope and season, with outside top-50 self',async()=>{
 const {node,requests,run,board}=setup();
 assert.equal(requests.length,0);
 for(const id of Object.keys(board.games)){
   node('#ksp-game').value=id;
   await run();
   assert.equal(requests.at(-1).url,'/api/account/game-records/leaderboard?gameId='+id+'&scope=global&period=current');
   assert.match(node('#ksp-list').innerHTML,/&lt;a&gt;/);
   assert.match(node('#ksp-list').innerHTML,/60위/);
 }
 node('#ksp-scope').value='class';node('#ksp-period').value='previous';
 await run();await run();
 assert.equal(requests.length,Object.keys(board.games).length+2);
 assert.match(requests.at(-1).url,/scope=class&period=previous/);
});
test('season score units, opt-in and withdrawal, hidden class, and search',async()=>{
 const {node,requests,run,board,modal,setResponder}=setup();
 const result=(selection,extra)=>({ok:true,...selection,season:{title:'겨울'},unit:'초',participantCount:1,classAvailable:true,top:[{rank:1,alias:'a',score:0.012}],averageError:true,personalBest:0.012,lifetimeBest:0.010,...extra});
 setResponder(async (s,o)=>result(s,{participating:o.body===JSON.stringify({enabled:true}),hasParticipation:o.body===JSON.stringify({enabled:true})}));
 await run(true);assert.equal(requests.at(-1).options.method,'POST');
 assert.equal(requests.at(-1).options.body,'{"enabled":true}');
 assert.equal(node('#ksp-join').hidden,true);assert.equal(node('#ksp-withdraw').hidden,false);
 assert.match(node('#ksp-list').innerHTML,/±0\.012 초/);
 await run(false);assert.equal(requests.at(-1).options.body,'{"enabled":false}');
 assert.equal(node('#ksp-withdraw').hidden,true);
 setResponder(async s=>result(s,{averageError:false,unit:'문제',top:[{rank:1,alias:'b',score:20,ticks:123}]}));
 await run();assert.match(node('#ksp-list').innerHTML,/20 문제 · 12\.3초/);
 setResponder(async s=>result(s,{competitionDisabled:true,hasParticipation:true}));
 await run();assert.match(node('#ksp-list').innerHTML,/공개 경쟁이 꺼져/);assert.equal(node('#ksp-join').hidden,true);
 node('#ksp-scope').value='class';setResponder(async s=>result(s,{classAvailable:false,top:[]}));
 await run();assert.match(node('#ksp-list').innerHTML,/학급 연결/);
 node('#ksp-search').value='원소';board.filterGames(modal);assert.match(node('#ksp-game').innerHTML,/science_periodic_memory/);assert.doesNotMatch(node('#ksp-game').innerHTML,/math_timing_lcd/);
 node('#ksp-search').value='not-a-game';board.filterGames(modal);await run();assert.match(node('#ksp-list').innerHTML,/검색 조건/);
});
test('late responses cannot replace new game, or display after close/account change',async()=>{
 const {node,run,board,account,modal,setResponder}=setup();
 // The fetch promise crosses vm realms in Node. Wait for the actual JSON
 // responder, not a guessed number of Promise microtasks.
 async function startDelayed(){
   let signal;
   const started=new Promise(r=>{signal=r});
   setResponder(selection=>new Promise(resolve=>{
     signal(()=>resolve({ok:true,...selection,season:{title:'old'},unit:'점',top:[],classAvailable:true,participantCount:0}));
   }));
   const task=run();
   const release=await Promise.race([
     started,
     task.then(()=>{throw new Error('Request finished before delayed response was reached')})
   ]);
   return {task,release};
 }
 const old=await startDelayed();
 node('#ksp-game').value='math_timing_lcd';
 setResponder(async s=>({ok:true,...s,season:{title:'new'},unit:'초',top:[],classAvailable:true,participantCount:0}));
 await run();assert.match(node('#ksp-sub').textContent,/new/);
 old.release();await old.task;assert.match(node('#ksp-sub').textContent,/new/);
 const late=await startDelayed();
 board.close();assert.equal(modal.classList.contains('hidden'),true);
 const closedText=node('#ksp-sub').textContent,closedList=node('#ksp-list').innerHTML;
 late.release();await late.task;
 assert.equal(node('#ksp-sub').textContent,closedText);
 assert.equal(node('#ksp-list').innerHTML,closedList);
 modal.classList.remove('hidden');
 const changed=await startDelayed();
 account.loginId='other';
 const changedText=node('#ksp-sub').textContent,changedList=node('#ksp-list').innerHTML;
 changed.release();await changed.task;
 assert.equal(node('#ksp-sub').textContent,changedText);
 assert.equal(node('#ksp-list').innerHTML,changedList);
});
