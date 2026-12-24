const test = require('node:test');
const assert = require('node:assert/strict');
const frame = require('../game-frame-shell.js');
const fs = require('node:fs');
const path = require('node:path');
const source = fs.readFileSync(path.resolve(__dirname, '../game-frame-shell.js'), 'utf8');

test('common game frame formats concise start metadata', () => {
  assert.deepEqual(frame.formatMetadata({
    input:['touch','keyboard'],
    sessionMinutes:15,
    difficulty:'medium',
    players:['solo','local2']
  }), [
    { icon:'🎮', label:'터치 · 키보드' },
    { icon:'⏱️', label:'약 15분' },
    { icon:'◆', label:'보통' },
    { icon:'👥', label:'혼자 · 2인' }
  ]);
});

test('common game frame exposes start, retry, error and state APIs', () => {
  assert.equal(frame.LOAD_TIMEOUT_MS, 15000);
  for (const name of ['open','start','reload','showError','cancel','reset','isPending','isPlaying','getState']) {
    assert.equal(typeof frame[name], 'function', `${name} must be available`);
  }
  assert.equal(frame.getState().status, 'idle');
});


test('common game frame silences child and shared audio before iframe disposal', () => {
  assert.match(source, /function\s+silenceFrameAudio\s*\(/);
  assert.match(source, /kidscade:game-exit/);
  assert.match(source, /querySelectorAll\?\.\('audio,video'\)/);
  assert.match(source, /KidscadeAudio\?\.stopAll/);
  assert.match(source, /silenceFrameAudio\(refs\.iframe, 'reset'\)/);
  assert.match(source, /silenceFrameAudio\(refs\.iframe, 'reload'\)/);
});

test('game frame reports actual readiness and returns failed active sessions through the common close path', () => {
  assert.match(source, /kidscade:game-frame-playing/);
  assert.match(source, /kidscade:game-stage-cancel/);
  const lobby = fs.readFileSync(path.resolve(__dirname, '../index_base.html'), 'utf8');
  assert.match(lobby, /playReadyTime/);
  assert.match(lobby, /addEventListener\('kidscade:game-frame-playing'/);
  assert.match(lobby, /addEventListener\('kidscade:game-stage-cancel'/);
});


test('season board renders private personal records and rejects stale responses on account switch or close', async () => {
  const vm=require('node:vm');
  const selectors=['rows','status','self','lifetime','join','withdraw','retry','scope','period'];
  const node=()=>({hidden:false,textContent:'',children:[],replaceChildren(){this.children=[];},append(...nodes){this.children.push(...nodes);},appendChild(n){this.children.push(n);}});
  const nodes=Object.fromEntries(selectors.map(key=>['[data-board-'+key+']',node()]));
  const get=key=>nodes['[data-board-'+key+']'];
  get('scope').value='global';get('period').value='current';
  const board={hidden:false,open:true,querySelector:s=>nodes[s],querySelectorAll:s=>s.split(',').map(key=>nodes[key])};
  const pending=[];
  const account={role:'student',loginId:'fixture'};
  const root={KidscadeAccount:{account},document:{createElement:node},fetch:()=>new Promise(resolve=>pending.push(resolve))};
  const code=source.slice(source.indexOf('  function clearSeasonBoard('),source.indexOf('  function renderIntro('));
  const context={root,URLSearchParams,Date};
  vm.runInNewContext("let boardRevision=0,status='intro',current={game:{id:'high_bridge_builder'}};"+code+";this.load=loadSeasonBoard;this.clear=clearSeasonBoard;",context);
  const data={ok:true,season:{title:'겨울 왕국',end:Date.now()+86400000},unit:'별',participantCount:1,participating:true,hasParticipation:true,personalBest:1,lifetimeBest:6,top:[{rank:1,alias:'새싹-ABC',score:1,self:true}],self:{rank:1,score:1}};
  const resolve=(body=data,ok=true)=>pending.shift()({ok,json:async()=>body});
  const stale=context.load(board);
  root.KidscadeAccount.account={role:'student',loginId:'other'};
  context.clear(board);resolve();await stale;
  assert.equal(get('rows').children.length,0);
  const fresh=context.load(board);resolve();await fresh;
  assert.equal(get('rows').children.length,1);
  assert.equal(get('rows').children[0].children[1].textContent,'새싹-ABC (나)');
  assert.match(get('lifetime').textContent,/6 별/);
  assert.equal(get('withdraw').hidden,false);
  const closed=context.load(board);board.open=false;resolve();await closed;
  assert.equal(get('rows').children.length,0);
  board.open=true;
  const failed=context.load(board);resolve({},false);await failed;
  assert.equal(get('retry').hidden,false);
  assert.match(get('status').textContent,/게임은 그대로 시작/);
  root.KidscadeAccount.account=null;
  await context.load(board);
  assert.equal(pending.length,0);
  assert.match(get('status').textContent,/로그인/);
  assert.equal(get('lifetime').textContent,'');
});


test('game detail exposes only real rewards and redacts locked secret goals',()=>{
  const vm=require('node:vm');
  const fn=source.slice(source.indexOf('  function detailAchievementData('),source.indexOf('  function renderDetailAchievements('));
  let items=[{id:'g.a',title:'공개 목표',description:'공개 조건',target:3,progress:2,unlocked:false},{id:'g.b',title:'숨은 제목',description:'숨은 조건',target:10,progress:9,hidden:true,unlocked:false}];
  const root={KidscadeAchievements:{getGameProgress:()=>({total:2,unlocked:0,percent:0,items})},KidscadeAvatarRewards:{getGameReward:()=>({label:'모자',condition:'숨은 보상 조건',achievementIds:['g.b']})}};
  const ctx={root};vm.runInNewContext(fn+';this.read=detailAchievementData;',ctx);
  const hidden=ctx.read('g');
  assert.equal(hidden.reward,null);
  assert.equal(hidden.goals[1].title,'비밀 업적');
  assert.equal(hidden.goals[1].progress,'');
  assert.ok(!JSON.stringify(hidden).includes('숨은'));
  items[1].unlocked=true;
  const visible=ctx.read('g');
  assert.equal(visible.reward.label,'모자');
  assert.equal(visible.reward.complete,true);
  assert.equal(visible.goals[0].title,'숨은 제목');
  root.KidscadeAchievements=null;
  assert.equal(ctx.read('g'),null);
});

test('preview requests can populate a closed ranking panel without duplicating on navigation',async()=>{
  const vm=require('node:vm');
  const node=()=>({hidden:false,textContent:'',children:[],dataset:{},replaceChildren(){this.children=[]},append(...nodes){this.children.push(...nodes)},appendChild(n){this.children.push(n)},setAttribute(){}});
  const selectors=['rows','status','self','lifetime','join','withdraw','retry','scope','period'];
  const boardNodes=Object.fromEntries(selectors.map(k=>['[data-board-'+k+']',node()]));
  boardNodes['[data-board-scope]'].value='global';boardNodes['[data-board-period]'].value='current';
  const statNodes=Object.fromEntries(['rank','best','note'].map(k=>['[data-detail-'+k+']',node()]));
  const panels=['overview','ranking','rewards'].map(k=>Object.assign(node(),{dataset:{detailPanel:k}}));
  const tabs=['overview','ranking','rewards'].map(k=>Object.assign(node(),{dataset:{detailTab:k}}));
  const stage={querySelector:s=>s==='.kc-game-season-board'?board:statNodes[s],querySelectorAll:s=>s==='[data-detail-panel]'?panels:tabs};
  const board={hidden:false,open:false,dataset:{},closest:()=>stage,querySelector:s=>boardNodes[s],querySelectorAll:s=>s.split(',').map(k=>boardNodes[k])};
  let calls=0,resolve;
  const root={KidscadeAccount:{account:{role:'student',loginId:'fixture'}},document:{createElement:node},fetch:()=>{calls++;return new Promise(r=>{resolve=r})}};
  const select=source.slice(source.indexOf('  function selectDetail('),source.indexOf('  function resetDetailStats('));
  const code=source.slice(source.indexOf('  function clearSeasonBoard('),source.indexOf('  function renderIntro('));
  const ctx={root,URLSearchParams,Date};vm.runInNewContext("let boardRevision=0,status='intro',current={game:{id:'g'}};"+select+code+";this.load=loadSeasonBoard;this.select=selectDetail;",ctx);
  const pending=ctx.load(board,undefined,true);
  ctx.select(stage,'ranking');assert.equal(calls,1);
  ctx.select(stage,'overview');assert.equal(board.open,false);
  resolve({ok:true,json:async()=>({ok:true,season:{title:'겨울',end:Date.now()+86400000},unit:'점',participantCount:5,participating:true,hasParticipation:true,personalBest:12,lifetimeBest:20,top:[],self:{rank:3,score:12}})});
  await pending;
  assert.equal(statNodes['[data-detail-rank]'].textContent,'3위');
  assert.equal(statNodes['[data-detail-best]'].textContent,'12 점');
  ctx.select(stage,'ranking');assert.equal(calls,1);
  assert.equal(panels[1].hidden,false);
  assert.equal(panels[0].hidden,true);
});

test('game start provisions an anonymous account before activation, also for non-ranked games',async()=>{
  const vm=require('node:vm');
  const snippet=source.slice(source.indexOf('  function start(publicRanking'),source.indexOf('  function reload()'));
  let release,activated=0,loaded=0,options;
  const root={KidscadeAccount:{account:null,ensureGuestAccount:o=>{options=o;return new Promise(resolve=>release=resolve)}},setTimeout,clearTimeout};
  const refs={iframe:{classList:{add(){}},set src(value){loaded++;assert.equal(value,'game.html');}},title:{}};
  const ctx={root,AbortController,Promise,dom:()=>refs,renderLoading(){},armLoad(){},console,
    showError(){throw Error('unexpected error');}};
  vm.runInNewContext("let status='intro',current={game:{id:'unranked'},href:'game.html',onStart(){this.activated=true;return onActivate()}};"+snippet+
    ";this.start=start;this.cancel=()=>{current.guestController.abort();current=null;status='idle'};this.ready=()=>status;this.reopen=()=>{status='intro';current={game:{id:'unranked'},href:'game.html',onStart:onActivate}};",Object.assign(ctx,{onActivate:()=>{activated++;return {};}}));
  assert.equal(ctx.start(false),true);
  await Promise.resolve();
  assert.equal(options.publicRanking,false);
  assert.equal(loaded,0);
  assert.equal(activated,0);
  release(false); // network/creation failure never blocks ordinary play
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(activated,1);
  assert.equal(loaded,1);
  ctx.reopen();ctx.start();await Promise.resolve();ctx.cancel();release(true);
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(loaded,1);
  assert.equal(activated,1);
  ctx.reopen();root.KidscadeAccount.account={role:'student'};
  assert.equal(ctx.start(),true);
  assert.equal(loaded,2);
});
