const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const sdk = require('../kidscade-game-sdk.js');

const ROOT = path.resolve(__dirname, '..');

test('Game SDK exposes the stable v1 contract', () => {
  assert.equal(sdk.VERSION, 1);
  for (const name of ['init','start','pause','resume','registerPauseHandlers','registerCleanup','dispose','sound','setMuted','score','result','milestone','gameOver','achievement','achievementProgress','achievementIncrement','restart','exit','state']) {
    assert.equal(typeof sdk[name], 'function', `${name} must be a function`);
  }
});

test('Game SDK creates registered namespaced storage keys', () => {
  assert.equal(sdk.cleanToken('High Disaster City!!'), 'high-disaster-city');
  assert.equal(
    sdk.storageKey('high_disaster_city', 'best score'),
    'kidscade_game_v1:high_disaster_city:best-score'
  );
  assert.throws(() => sdk.storageKey('', 'best'));
});

test('Game SDK source never broadcasts iframe messages with wildcard origin', () => {
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.doesNotMatch(source, /postMessage\([^\n]+['"]\*['"]\)/);
  assert.match(source, /kidscade:close-game/);
  assert.match(source, /kidscade:game-event/);
});

test('storage registry owns the Game SDK dynamic namespace', () => {
  const storage = require('../kidscade-storage.js');
  assert.equal(storage.prefixes.gameSdkV1, 'kidscade_game_v1:');
  assert.equal(storage.isRegisteredPhysicalKey('kidscade_game_v1:high_disaster_city:best'), true);
});


test('Game SDK exposes a fatal error channel without stack payloads', () => {
  assert.equal(sdk.ERROR_TYPE, 'kidscade:game-error');
  assert.equal(typeof sdk.reportError, 'function');
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.match(source, /kidscade:game-error/);
  assert.match(source, /installErrorReporting/);
  assert.doesNotMatch(source, /stack:\s*error/);
});


test('Game SDK defers shell mounting when loaded before document.body exists', () => {
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.match(source, /if \(!root\.document\.body\)/);
  assert.match(source, /DOMContentLoaded/);
  assert.match(source, /scheduleShellMount/);
});

test('Game SDK handles the shared game-exit cleanup lifecycle', () => {
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.match(source, /kidscade:game-exit/);
  assert.match(source, /function registerCleanup\(/);
  assert.match(source, /function dispose\(/);
  assert.match(source, /cleanupHandlers\.clear\(\)/);
});


test('Game SDK achievement helpers use the common event channel', () => {
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.match(source, /function achievement\(/);
  assert.match(source, /function achievementProgress\(/);
  assert.match(source, /function achievementIncrement\(/);
  assert.match(source, /emit\('achievement'/);
});


test('Game SDK exposes structured result and milestone events without redefining legacy gameOver', () => {
  const source = fs.readFileSync(path.join(ROOT, 'kidscade-game-sdk.js'), 'utf8');
  assert.match(source, /function result\(detail = \{\}\)/);
  assert.match(source, /function milestone\(name, detail = \{\}\)/);
  assert.match(source, /emit\('result'/);
  assert.match(source, /emit\('milestone'/);
  assert.match(source, /RESULT_SCOPES/);
  assert.match(source, /RESULT_STATUSES/);
  assert.match(source, /RESULT_OUTCOMES/);
  assert.match(source, /function gameOver\(detail = \{\}\)/);
});


test('season run submission belongs to one completed eligible account-bound run', async () => {
  const vm = require('node:vm');
  const source=fs.readFileSync(path.join(__dirname,'..','kidscade-game-sdk.js'),'utf8');
  const listeners=new Map(),winListeners=new Map(),requests=[],notes=[];
  const account={role:'student',loginId:'a'};
  const parent={KidscadeAccount:{account},document:{
    addEventListener:(key,fn)=>listeners.set(key,fn),
    removeEventListener:(key,fn)=>{if(listeners.get(key)===fn)listeners.delete(key)}
  }};
  const window={parent,document:{scripts:[],createElement:()=>({setAttribute(){},style:{},remove(){this.removed=true}})},
    addEventListener:(key,fn)=>winListeners.set(key,fn),
    fetch:async(url,options)=>{requests.push({url,options});return {ok:true,json:async()=>({ok:true})}}};
  vm.runInNewContext(source.replace('  const api = Object.freeze({',"  options.id='trash_runner';\n  const api = Object.freeze({"),{window});
  const game=window.KidscadeGame,target={isConnected:true,after(node){notes.push(node)}};
  game.beginSeasonRun();
  assert.equal(await game.finishSeasonRun(7,{completed:true},target),true);
  assert.equal(requests.length,1);
  assert.equal(JSON.parse(requests[0].options.body).gameId,'trash_runner');
  assert.equal(requests[0].options.headers['x-kidscade-login'],'a');
  assert.equal(notes[0].textContent,'시즌 기록 저장 완료');
  assert.equal(await game.finishSeasonRun(7,{completed:true}),false);
  game.beginSeasonRun(false);
  assert.equal(await game.finishSeasonRun(7,{completed:true}),false);
  game.beginSeasonRun();
  account.loginId='b';listeners.get('kidscade:account-changed')();
  account.loginId='a';listeners.get('kidscade:account-changed')();
  assert.equal(await game.finishSeasonRun(7,{completed:true}),false);
  game.beginSeasonRun();winListeners.get('pagehide')();
  assert.equal(await game.finishSeasonRun(7,{completed:true}),false);
  assert.equal(listeners.has('kidscade:account-changed'),false);
  game.beginSeasonRun();let release;
  window.fetch=()=>new Promise(resolve=>release=resolve);
  const pending=game.finishSeasonRun(9,{completed:true},target),stale=notes.at(-1);
  game.beginSeasonRun();
  release({ok:true,json:async()=>({ok:true})});await pending;
  assert.equal(stale.removed,true);assert.equal(stale.textContent,'시즌 기록 저장 중…');
  account.role='teacher';game.beginSeasonRun();
  assert.equal(await game.finishSeasonRun(7,{completed:true}),false);
});
