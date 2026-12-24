'use strict';
const fs = require('node:fs');
const {execFileSync} = require('node:child_process');

const browsers = {
  cube: 'cube3d', futsal: 'high_seed_fc_manager', openmon: 'openmon-expedition',
  gigacity: 'gigacity_lite', farm: 'korean-farm', kk: 'tod_mot_chatgetda_kkwaekkori',
  returnNudge: null, chibi: null
};
const related = {
  cube3d: /^cube-/, high_seed_fc_manager: /^seed-futsal/,
  'openmon-expedition': /^openmon-/, gigacity_lite: /^gigacity-/,
  'korean-farm': /^korean-farm-/, tod_mot_chatgetda_kkwaekkori: /kkwaekkori/,
  high_story_builder: /^story-builder-/, high_corn_maze: /^high-corn-maze/
};
const common = /^(ci-scope|deploy-freshness|main-architecture|storage|accounts|catalog-metadata|game-classification|game-sdk|game-frame-shell|game-launcher|release-smoke|source-owned-integrations)\.test\./;
const spelling = ['마춤뻡 뀌주.html','data/spelling-quiz-expanded.js','tests/swipe-spelling.test.cjs','tests/story-builder-spelling.test.cjs'];

const v4Test = 'tests/avatar-v4.test.cjs';
const v4Source = /^(?:avatar-v4\.html|app\/avatar-v4\/[\w./-]+\.(?:js|css|json|mjs)|assets\/avatar-v4\/[\w./-]+\.(?:png|webp|json))$/;

// Only the standalone editor is private. Shared runtime or new consumers
// require the full suite until the dependency map is explicitly extended.
function isolatedV4(paths, read) {
  try {
    // Check consumers even when a later PR edits only the atlas.
    const internal = ['avatar-v4.html', ...paths];
    if (read === readSource) {
      const tracked = execFileSync('git',['ls-files','-z','--','app/avatar-v4'],{encoding:'utf8'});
      internal.push(...tracked.split('\0').filter(Boolean));
      const refs = require('node:child_process').spawnSync('git',
        ['grep','-Il','-e','avatar-v4','--','*.html','*.js','*.mjs','*.css',
          ':(exclude)avatar-v4.html',':(exclude)app/avatar-v4/**',
          ':(exclude)tests/**',':(exclude)scripts/**'],{encoding:'utf8'});
      if (refs.status !== 1 || refs.stderr) return false;
    }
    for (const path of new Set(internal)) {
      if (!v4Source.test(path) || /\.(png|webp)$/.test(path)) continue;
      const source = read(path);
      if (!source || /(?:https?:|\/\/[^\s]*\.|\.\.\/|\/api\/|\b(?:import|fetch|XMLHttpRequest|WebSocket|postMessage|KidscadeAccount|KidscadeStorage|KidscadeGame|serviceWorker|require|Worker|BroadcastChannel)\b|(?:src|href)\s*=\s*["'](?!\/?(?:assets|app)\/avatar-v4\/))/i.test(source)) return false;
    }
    return true;
  } catch { return false; }
}

const readSource = file => fs.readFileSync(file,'utf8');
function plan(paths, files, read = readSource) {
  const all = () => ({full:true, files, audits:Object.keys(browsers)});
  if (!paths?.length) return all();
  const games = new Set(), chosen = new Set();
  const avatar = paths.some(p => v4Source.test(p) || p === v4Test);
  if (avatar) {
    if (!files.includes(v4Test) || !isolatedV4(paths, read)) return all();
    chosen.add(v4Test);
  }
  for (const path of paths) {
    if (v4Source.test(path) || path === v4Test) continue;
    if (/^(docs\/.*\.md|README\.md)$/i.test(path)) continue;
    if (spelling.includes(path)) {
      chosen.add('tests/swipe-spelling.test.cjs');
      if (path !== spelling[0]) games.add('high_story_builder');
      continue;
    }
    const match = /^games\/([^/]+)\//.exec(path);
    if (match) { games.add(match[1]); continue; }
    if (files.includes(path) && path.startsWith('tests/') && !common.test(path.slice(6))) {
      chosen.add(path);
      for (const [game, pattern] of Object.entries(related))
        if (pattern.test(path.slice(6))) games.add(game);
      continue;
    }
    // Shared shell, assets, new tests, toolchain and unclassified inputs.
    return all();
  }
  for (const file of files) if (common.test(file.slice(6))) chosen.add(file);
  const audits = Object.keys(browsers).filter(key => games.has(browsers[key]));
  const sources = new Map();
  for (const game of games) {
    let covered = false;
    for (const file of files) {
      // Routing fixtures name games that they do not exercise.
      if (file === 'tests/ci-scope.test.cjs') continue;
      if (!sources.has(file)) sources.set(file, read(file));
      const src = sources.get(file);
      if (related[game]?.test(file.slice(6)) || src.includes('games/'+game+'/') ||
          ["'", '"', '\x60'].some(q => src.includes(q+game+q))) {
        chosen.add(file);
        covered = true;
      }
    }
    if (!covered && !Object.values(browsers).includes(game)) return all();
  }
  return {full:false, files:files.filter(f => chosen.has(f)), audits};
}

// Compare the synthetic PR merge against its own first parent. No API token,
// full-history checkout or interpolation of contributor-controlled paths.
function changes() {
  if (process.env.GITHUB_EVENT_NAME !== 'pull_request') return null;
  try {
    const git = (...args) => execFileSync('git',args,{encoding:'utf8'});
    const event = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH,'utf8'));
    const parents = git('show','-s','--format=%P','HEAD').trim().split(' ');
    if (parents.length !== 2 || parents[0] !== event.pull_request.base.sha ||
        parents[1] !== event.pull_request.head.sha) return null;
    return git('diff','--no-renames','--name-only','-z','HEAD^1','HEAD').split('\0').filter(Boolean);
  } catch { return null; }
}
// Never trust an arbitrary diff against HEAD~1. A skipped deployment, a
// multi-commit push or a manual dispatch must revalidate the full build.
function deploymentChanges(env = process.env, run = (...args) =>
  execFileSync('git',args,{encoding:'utf8'})) {
  try {
    if (env.GITHUB_EVENT_NAME !== 'push' || env.GITHUB_REF !== 'refs/heads/main') return null;
    const {before, after, forced} = JSON.parse(fs.readFileSync(env.GITHUB_EVENT_PATH,'utf8'));
    if (forced !== false || !/^[a-f0-9]{40}$/.test(before) || before !== env.KC_LIVE_BASE ||
        after !== env.GITHUB_SHA || run('rev-parse','HEAD').trim() !== after ||
        run('rev-parse','HEAD^1').trim() !== before) return null;
    return run('diff','--no-renames','--name-only','-z','HEAD^1','HEAD').split('\0').filter(Boolean);
  } catch { return null; }
}
module.exports = {plan,changes,deploymentChanges};
