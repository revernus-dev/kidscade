'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {plan} = require('../scripts/ci-scope.cjs');
const runner = fs.readFileSync('scripts/run-ci-tests.cjs','utf8');
const files = JSON.parse(runner.split('const TEST_FILES = ')[1].split(';')[0]);
const workflow = fs.readFileSync('.github/workflows/architecture-tests.yml','utf8');

test('common checks and shared spelling consumers', () => {
  const docs = plan(['docs/improvement-logs/swipe_spelling.md'], files);
  assert.ok(docs.files.includes('tests/main-architecture.test.cjs'));
  assert.deepEqual(docs.audits, []);
  const scope = plan(['data/spelling-quiz-expanded.js','마춤뻡 뀌주.html'], files);
  assert.ok(scope.files.includes('tests/story-builder-spelling.test.cjs'));
  assert.ok(scope.files.includes('tests/swipe-spelling.test.cjs'));
  assert.deepEqual(scope.audits, []);
  assert.ok(!scope.files.includes('tests/seed-futsal.test.cjs'));
});
test('browser checks follow game folders and combine for mixed PRs', () => {
  const games = ['korean-farm','cube3d','high_seed_fc_manager','openmon-expedition','gigacity_lite','tod_mot_chatgetda_kkwaekkori'];
  const scope = plan(games.map(g=>'games/'+g+'/index.html'), files);
  assert.deepEqual(scope.audits.sort(),['cube','farm','futsal','gigacity','kk','openmon']);
  assert.ok(scope.files.includes('tests/seed-futsal.test.cjs'));
  assert.deepEqual(plan(['games/korean-farm/index.html'],files).audits,['farm']);
  assert.ok(plan(['games/high_story_builder/game.js'],files).files.includes('tests/story-builder-spelling.test.cjs'));
});
test('unknown changes, missing diff and shared runtime take the full path', () => {
  for (const paths of [null,[],['games/unknown-fixture/code.js'],['main-bootstrap.js'],['tests/new.test.cjs'],['games/cube3d/app.js','worker/index.mjs']]) {
    const scope=plan(paths,files);
    assert.ok(scope.full);
    assert.equal(scope.files.length,files.length);
    assert.equal(scope.audits.length,8);
  }
  assert.doesNotMatch(workflow,/^  schedule:/m);
  assert.match(workflow,/workflow_dispatch:/);
  for(const key of plan(null,files).audits) assert.ok(workflow.includes('steps.scope.outputs.'+key+' =='));
});
test('isolated V4 fixture keeps common checks and its browser test',()=>{
  const page='<canvas></canvas><script>const src=new Image();src.src="assets/avatar-v4/seed-pair.png";</script>';
  const common=plan(['README.md'],files).files;
  for(const path of ['avatar-v4.html','assets/avatar-v4/seed-pair.png','app/avatar-v4/motion.js','tests/avatar-v4.test.cjs']){
    const scope=plan([path,'docs/change.md'],files,()=>page);
    assert.equal(scope.full,false);
    assert.deepEqual(scope.audits,[]);
    assert.deepEqual(scope.files.slice().sort(),[...common,'tests/avatar-v4.test.cjs'].sort());
  }
  for(const path of ['assets/other.png','account-client.js','worker/main.mjs','app/features/avatar/game-avatar-bridge.js',
    '.github/workflows/deploy-cloudflare.yml','scripts/ci-scope.cjs','tests/ci-scope.test.cjs']) {
    assert.ok(plan(['avatar-v4.html',path],files,()=>page).full);
  }
  for(const source of ['fetch("/api/account")','import x from "./lib"','<script src="common.js">','window.KidscadeStorage','https://example.org']){
    assert.ok(plan(['avatar-v4.html'],files,()=>source).full);
  }
  assert.ok(plan(['avatar-v4.html'],files.filter(f=>!f.endsWith('avatar-v4.test.cjs')),()=>page).full);
});

test('deploy scope requires a live first parent and exact push checkout',()=>{
  const {deploymentChanges}=require('../scripts/ci-scope.cjs');
  const before='a'.repeat(40), after='b'.repeat(40);
  const tmp=fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(),'kc-event-'));
  const env={GITHUB_EVENT_NAME:'push',GITHUB_REF:'refs/heads/main',GITHUB_SHA:after,
    KC_LIVE_BASE:before,GITHUB_EVENT_PATH:require('node:path').join(tmp,'event.json')};
  const git=(cmd,arg)=>cmd==='diff'?'avatar-v4.html\0':arg==='HEAD'?after:before;
  try {
    fs.writeFileSync(env.GITHUB_EVENT_PATH,JSON.stringify({before,after,forced:false}));
    assert.deepEqual(deploymentChanges(env,git),['avatar-v4.html']);
    for(const change of [{KC_LIVE_BASE:''},{KC_LIVE_BASE:after},{GITHUB_EVENT_NAME:'workflow_dispatch'},
      {GITHUB_REF:'refs/heads/topic'},{GITHUB_SHA:before}])
      assert.equal(deploymentChanges({...env,...change},git),null);
    assert.equal(deploymentChanges(env,()=>after),null);
    assert.equal(deploymentChanges(env,()=>{throw Error('missing history')}),null);
    fs.writeFileSync(env.GITHUB_EVENT_PATH,JSON.stringify({before,after,forced:true}));
    assert.equal(deploymentChanges(env,git),null);
  } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
});

test('actual V4 platform editor, runtime and atlas require the full suite',()=>{
  const page=fs.readFileSync('avatar-v4.html','utf8');
  assert.match(page,/avatar-v4-runtime\.js/);
  assert.match(page,/postMessage/);
  for(const changed of ['avatar-v4.html','assets/avatar-v4/seed-pair.png','app/features/avatar/avatar-v4-runtime.js']){
    const scope=plan([changed],files);
    assert.equal(scope.full,true,'shared V4 must not skip platform/game tests');
    assert.ok(scope.files.includes('tests/avatar-v4.test.cjs'));
    assert.ok(scope.files.includes('tests/chibi-account.test.mjs'));
    assert.equal(scope.audits.length,8);
  }
});
