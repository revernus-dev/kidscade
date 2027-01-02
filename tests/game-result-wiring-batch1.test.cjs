const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

const RESULT_WIRED = [
  ['games/high_folklore_night_guard/index.html', "scope:'shift'"],
  ['games/high_pass_mafia/game.js', "scope:'match'"],
  ['games/high_rule_lab/game.js', "scope:'stage'"],
  ['games/infinite_gugudan/무한 구구단： 무한루.html', "scope:'match'"],
  ['games/job_driver_license/driver-license.js', "scope:'mission'"],
  ['games/joseon_janggu/신명나는 쿵덕장구!.html', "scope:'run'"],
  ['games/low_blind_elephant/game.js', "scope:'session'"],
  ['games/low_pattern_lock/game.js', "scope:'stage'"],
  ['games/low_perfect_pitch/game.js', "scope:'run'"],
  ['games/low_pong_battle/game.js', "scope:'match'"],
  ['games/low_speak_jjoayo/game.js', "scope:'session'"],
  ['games/low_word_blaster/word-blaster.js', "scope:'run'"],
  ['games/low_wordris/game.js', "scope:'run'"],
  ['games/toddler_muk_jji_ppa/index.html', "scope:'match'"],
  ['games/toddler_photo_coloring/game.js', "scope:'creation'"],
  ['한붓쓱.html', "scope:'stage'"]
];

test('batch-one games report structured results instead of legacy gameOver', () => {
  for (const [file, scopeToken] of RESULT_WIRED) {
    const source = read(file);
    assert.ok(source.includes(scopeToken), file + ' missing ' + scopeToken);
    assert.match(source, /KidscadeGame(?:\?\.|\.)result/, file + ' must report result()');
    assert.doesNotMatch(source, /KidscadeGame(?:\?\.|\.)gameOver/, file + ' must not report legacy gameOver()');
  }
});

test('match games distinguish wins and losses', () => {
  const pong = read('games/low_pong_battle/game.js');
  const muk = read('games/toddler_muk_jji_ppa/index.html');
  const gugudan = read('games/infinite_gugudan/무한 구구단： 무한루.html');
  const mafia = read('games/high_pass_mafia/game.js');
  assert.match(pong, /outcome:winner==='left'\?'win':'loss'/);
  assert.match(muk, /outcome:win\?'win':'loss'/);
  assert.match(gugudan, /outcome:winner===0\?'win':'loss'/);
  assert.match(mafia, /outcome:winner === 'town' \? 'win' : 'loss'/);
});

test('stage games report each meaningful clear instead of only final completion', () => {
  const ruleLab = read('games/high_rule_lab/game.js');
  const pattern = read('games/low_pattern_lock/game.js');
  const oneStroke = read('한붓쓱.html');
  assert.match(ruleLab, /stage:levelIndex\+1/);
  assert.doesNotMatch(ruleLab, /clearedCount===DATA\.levels\.length.*gameOver/);
  assert.match(pattern, /function sdkStageClear/);
  assert.match(pattern, /const id=index\+1;[\s\S]*?sdkStageClear\(id,'campaign'\)/);
  assert.match(pattern, /sdkStageClear\('friend','friend'\)/);
  assert.match(oneStroke, /outcome:'clear'/);
  assert.match(oneStroke, /completedCount:save\.completed\.length/);
});

test('driver license keeps exam missions separate from practice sessions', () => {
  const source = read('games/job_driver_license/driver-license.js');
  assert.match(source, /scope:'mission',status:passed\?'completed':'failed'/);
  assert.match(source, /outcome:passed\?'clear':'fail'/);
  assert.match(source, /scope:'session',status:'completed',practice:true/);
});

test('Ecopolis progression uses five natural milestone sources', () => {
  const source = read('games/high_ecopolis/game.js');
  const catalog = read('achievement-catalog.js');
  assert.match(source, /milestone\?\.\('species_returned'/);
  assert.match(source, /uniqueKey:species/);
  assert.match(source, /milestone\?\.\('ecosystem_restored'/);
  assert.match(source, /uniqueKey:selectedScenario/);
  assert.match(source, /KidscadeGame\?\.score\?\.\(score\)/);
  assert.match(catalog, /high_ecopolis:\s*\{\s*mastery:\{event:'milestone', field:'restored'/);
});

test('night guard failure and success remain different shift results', () => {
  const source = read('games/high_folklore_night_guard/index.html');
  assert.match(source, /scope:'shift',status:'failed',outcome:'fail'/);
  assert.match(source, /scope:'shift',status:'completed',outcome:'clear'/);
});

test('volleyball result uses actual final scores, CPU outcome and local two-player labels', () => {
  const vm = require('node:vm');
  const src = read('games/high_seed_volleyball/game.js');
  const start = src.indexOf('function finish(winner)');
  const finish = src.slice(start, src.indexOf('function updateBall', start));
  for (const [mode,winner,score,title] of [['cpu',0,[7,3],'승리!'],['cpu',1,[5,7],'아쉽지만 패배했어요'],['2p',1,[8,10],'파랑 팀 승리!']]) {
    const nodes = new Map(), events = [], ranks = [];
    const get = id => { if(!nodes.has(id)) nodes.set(id,{}); return nodes.get(id); };
    const ctx = {mode, score, target:7, matchBest:4, difficulty:'normal', playing:true, renderDirty:false,
      document:{getElementById:get}, serveText:{classList:{remove(){}}}, result:{classList:{remove(){}}}, sound(){},
      window:{KidscadeRank:{submit:(node,details)=>ranks.push(details)},KidscadeGame:{result:detail=>events.push(detail)}}};
    vm.runInNewContext(finish+';finish('+winner+');finish('+winner+');',ctx);
    assert.equal(get('resultTitle').textContent,title);
    assert.equal(get('resultScoreA').textContent,String(score[0]));
    assert.equal(get('resultScoreB').textContent,String(score[1]));
    assert.equal(get('resultTeamA').textContent,mode==='cpu'?'나 · 초록 팀':'초록 팀');
    assert.equal(events.length,1);
    assert.equal(ranks.length,1);
    assert.equal(Boolean(ranks[0]),mode==='cpu');
  }
});
test('six result panels use shared CSS without replacing actual result event sources',()=>{
  for(const file of ['games/high_seed_volleyball/index.html','마춤뻡 뀌주.html','games/high_bridge_builder/index.html','games/high_seed_fc_manager/index.html','games/math_pi_memory/index.html','games/high_classroom_war_3d/교실전쟁 3D.html']){
    const html=read(file);
    assert.match(html,/app\/platform\/game-result\.css\?v=6/);
    assert.match(html,/app\/platform\/game-result-awards\.js/);
    assert.match(html,/app\/platform\/personal-rank\.js/);
    if(!file.includes('high_seed_fc_manager')&&!file.includes('high_classroom_war_3d'))assert.match(html,/class="[^"]*kc-result[^"]*"/);
  }
  assert.match(read('app/platform/game-result.css'),/prefers-reduced-motion/);
});

test('new result receipts remain attached to existing completion conditions',()=>{
  const football=read('games/high_seed_fc_manager/game.js'),pi=read('games/math_pi_memory/index.html'),war=read('games/high_classroom_war_3d/교실전쟁 3D.html');
  assert.match(football,/state\.round===state\.schedule\.length&&state\.pyramid\?\.division===1&&rank\(\)===1/);
  assert.match(football,/scope:'campaign',status:'completed',resultViewToken,outcome:'win',endsSession:false/);
  assert.match(football,/state\.rankOwner&&state\.rankOwner===window\.KidscadeRank\.seasonOwner/);
  assert.match(pi,/personal\(digits\.slice\(0,1000\)\)/);
  assert.match(pi,/scope:"session",status:"completed",resultViewToken/);
  assert.match(war,/state\.bossKills>0.*milestone\?\.\('wardrobe_goal',\{completed:true,resultViewToken\}/);
  assert.match(war,/최대 전체 병력/);
  assert.match(war,/id="restartBtn"/);
  assert.match(read('classroom-war-records.js'),/resultReceipt:true/);
});

test('four competition-only games share receipt UI with native result modes intact',()=>{
  for(const file of ['games/math_quiz/사칙연산 퀴즈.html','games/fraction_quiz/약분과 통분 퀴즈.html','games/science_periodic_memory/index.html','딱! 타임 LCD.html']){
    const html=read(file);assert.match(html,/app\/platform\/game-result\.css\?v=7/);assert.match(html,/app\/platform\/game-result-season\.js/);
  }
  assert.match(read('games/science_periodic_memory/game.js'),/resultReceipt:true/);
  assert.match(read('딱! 타임 LCD.html'),/resultReceipt:true/);
});
