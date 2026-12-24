const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const migration = require('../scripts/migrate-game-catalog.cjs');

const ROOT = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(ROOT, file), 'utf8');
const catalog = JSON.parse(read('data/games.json'));

function localTarget(value) {
  const target = String(value || '').split('#')[0].split('?')[0];
  if (!target || target === '#' || /^[a-z]+:\/\//i.test(target)) return null;
  return target;
}

test('catalog has one source of truth and unique valid game ids', () => {
  assert.equal(catalog.schemaVersion, 7);
  assert.ok(Array.isArray(catalog.games));
  assert.equal(Object.hasOwn(catalog, 'coverById'), false);

  const ids = new Set();
  const validAges = new Set(['toddler', 'low', 'high', 'job', 'all']);
  const validCategories = new Set(['math', 'korean', 'lang', 'trivia', 'music', 'job', 'all']);
  for (const game of catalog.games) {
    assert.ok(game.id && game.title && game.href, `missing required fields: ${JSON.stringify(game)}`);
    assert.equal(ids.has(game.id), false, `duplicate game id: ${game.id}`);
    ids.add(game.id);
    assert.ok(validAges.has(game.age), `invalid age for ${game.id}: ${game.age}`);
    assert.ok(validCategories.has(game.category), `invalid category for ${game.id}: ${game.category}`);
    if (game.iconHtml) {
      assert.match(game.iconHtml.trim(), /^<svg\b/i, `iconHtml must be SVG for ${game.id}`);
      assert.match(game.iconHtml.trim(), /<\/svg>$/i, `iconHtml must close SVG for ${game.id}`);
      assert.doesNotMatch(game.iconHtml, /<script\b|<iframe\b|<object\b|<embed\b|\bon\w+\s*=|javascript:/i);
    }
  }
});

test('every catalog game link and cover points to an existing repository file', () => {
  for (const game of catalog.games) {
    const href = localTarget(game.href);
    if (href) assert.ok(fs.existsSync(path.join(ROOT, href)), `missing game file for ${game.id}: ${href}`);

    const cover = localTarget(game.cover);
    if (cover) assert.ok(fs.existsSync(path.join(ROOT, cover)), `missing cover for ${game.id}: ${cover}`);
  }
});

// Inventory recovered from the last hand-authored template (90f4a86).
const retiredTemplateIds = [
  'job_nail_artist', 'job_police_car', 'job_takoyaki_simulator', 'job_scuba_diver',
  'math_timing_lcd', 'job_steak_master', 'low_one_stroke', 'low_math_dog_runner',
  'music_neon_rift', 'low_sand_art_studio', 'high_melody_workshop', 'high_top_king',
  'high_kite_wind_rider', 'job_bogle_bunsik', 'trivia_school_survival', 'trivia_zoolympic',
  'math_icecream_division', 'sim_mosquito', 'kor_handwriting_party', 'tod_shape_color',
  'kor_sentence_train', 'trivia_blockraft', 'trivia_drift_survival', 'math_stationery_boss',
  'tod_hidden_emoji', 'tod_heaven_stairs', 'chosung_bomb', 'low_order_pang',
  'infinite_gugudan', 'low_big_puzzle_time', 'hero_english', 'tod_chick_shell',
  'tod_symbol_duel', 'tod_antarctic_exploration', 'tod_emoji_minesweeper', 'low_nyam_universe',
  'low_juice_maker', 'triangle_compare', 'lab_water_sort', 'low_rubiks_cube',
  'high_3d_block_painter', 'job_maratang_simulator', 'high_little_sculptor', 'geo_exorcist',
  'math_base10_blocks', 'high_outbreak_korea', 'high_history_match', 'alien_pizza',
  'magic_scale', 'hanja_survivors_8', 'high_rhythm_dash', 'korea_puzzle',
  'laser_angle', 'kor_typing_tadak', 'math_quiz', 'fraction_quiz',
  'snake_math', 'threes', 'math_tower_defense', 'high_gugudan_stairs',
  'joseon_janggu', 'alien_sandwich', 'trash_runner', 'korea_marble',
  'code_breaker', 'world_boardgames', 'alkkagi_janggi', 'burger_master',
  'word_snake', 'sudoku', 'polygon_area', 'patience_tower',
  'math_corner_clash', 'cube3d', 'world_flag_master', 'jineung_bird',
  'triangle_situation', 'korean_vocab', 'swipe_spelling', 'language_arcade',
  'math_rune_forest', 'spelling_frog', 'tod_puzzle_time', 'hanja_test',
  'piano_studio', 'school_tower', 'pixel_editor', 'tod_emoji_pang',
  'tod_puzzle_bobble',
];
test('retired template inventory survives in the catalog without duplicate markup', () => {
  const html=read('index_base.html');
  assert.deepEqual(migration.extractLegacyGames(html), []);
  assert.equal(retiredTemplateIds.length, 89);
  const ids=new Set(catalog.games.map(g=>g.id));
  for(const id of retiredTemplateIds) assert.ok(ids.has(id), id);
});

test('catalog migration preserves safe custom SVG card icons', () => {
  const fixture = `
    <div class="game-container" id="game-list">
      <a href="fixture.html" class="game-card" data-category="math" data-age="low" data-id="fixture_svg">
        <span class="fav-star">☆</span>
        <div class="game-icon"><svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"></circle></svg></div>
        <div class="game-title">SVG 카드</div>
        <div class="game-desc">아이콘 보존 검사</div>
      </a>
    </div>
    <script>void 0;</script>`;
  const [game] = migration.extractLegacyGames(fixture);
  assert.equal(game.id, 'fixture_svg');
  assert.match(game.iconHtml, /^<svg\b/);
  assert.equal(migration.extractSvgIcon('<svg onload="alert(1)"></svg>'), '');
});

test('catalog migration is idempotent and keeps JSON-only games before legacy order', () => {
  const html = read('index_base.html');
  assert.deepEqual(migration.mergeCatalog(catalog,migration.extractLegacyGames(html)),catalog);
  const legacy = retiredTemplateIds.map(id=>({id}));
  const once = migration.mergeCatalog(catalog, legacy);
  const twice = migration.mergeCatalog(once, legacy);
  assert.deepEqual(twice, once);
});

test('bootstrap replaces legacy game cards with catalog-rendered cards before page execution', () => {
  const source = read('main-bootstrap.js');
  assert.match(source, /function\s+replaceGameCardsFromCatalog\s*\(/);
  assert.ok(source.includes('<!-- KC_CATALOG_CARDS -->'));
  assert.match(source, /getManagedGames\(catalog\)\.map\(renderManagedCard\)/);
  assert.match(source, /replaceGameCardsFromCatalog\(html,\s*catalog\)/);
  assert.match(source, /function\s+renderIcon\s*\(/);
  assert.match(source, /game\.iconHtml/);
  assert.doesNotMatch(source, /function\s+enrichExistingCards\s*\(/);
  assert.doesNotMatch(source, /escapeRegExp/);
});

test('runtime registry treats the catalog as the only game data source', () => {
  const source = read('game-registry.js');
  assert.match(source, /window\.KidscadeCatalog/);
  assert.doesNotMatch(source, /function\s+readCard\s*\(/);
  assert.doesNotMatch(source, /querySelectorAll\(['"]#game-list\s*>\s*\.game-card/);
  assert.doesNotMatch(source, /legacy-dom|catalog\+legacy|managedCards/);
  assert.match(source, /source:\s*['"]catalog['"]/);
});

test('index delegates cache versioning to bootstrap without monkeypatching fetch', () => {
  const index = read('index.html');
  assert.doesNotMatch(index, /window\.fetch\s*=/);
  assert.match(index, /main-bootstrap\.js\?v=[^"']+/);
});

test('bootstrap derives runtime URLs from its own script version', () => {
  const source = read('main-bootstrap.js');
  assert.match(source, /document\.currentScript/);
  assert.match(source, /withVersion\('data\/games\.json'\)/);
  assert.match(source, /withVersion\('index_base\.html'\)/);
  assert.doesNotMatch(source, /data\/games\.json\?v=/);
  assert.doesNotMatch(source, /20260914-refactor/);
});

test('bootstrap no longer calls the retired energy UI during lobby initialization', () => {
  const source = read('main-bootstrap.js');
  assert.doesNotMatch(source, /updatePlayLimitUI/);
});

test('cover renderer reuses the boot catalog and never refetches or reads coverById', () => {
  const source = read('game-cover-placeholders.js');
  assert.doesNotMatch(source, /\bfetch\s*\(/);
  assert.doesNotMatch(source, /coverById/);
  assert.match(source, /window\.KidscadeCatalog/);
  assert.match(source, /window\.KidscadeGames/);
});

test('dashboard exclusively owns quick-hub and favorite/recent state APIs', () => {
  const clarity = read('ui-clarity-overhaul.js');
  const dashboard = read('dashboard-recent.js');

  assert.doesNotMatch(clarity, /buildQuickHub|syncQuickHub|recent-list|favorite-list/);
  assert.doesNotMatch(clarity, /observe\(document\.body/);
  assert.match(dashboard, /function ensureQuickHub/);
  assert.match(dashboard, /function syncQuickHub/);
  assert.match(dashboard, /function\s+favoriteIds\s*\(/);
  assert.match(dashboard, /function\s+recentIds\s*\(/);
  assert.match(dashboard, /kidscade:favorites-changed/);
  assert.match(dashboard, /kidscade:recents-changed/);
  assert.match(dashboard, /favorites:\s*favoriteIds/);
  assert.match(dashboard, /recents:\s*recentIds/);
  assert.match(dashboard, /kidscade:dashboard-rendered/);
});

test('dashboard state is source-owned without bootstrap surgery', () => {
  const dashboard = read('dashboard-recent.js');
  const index = read('index_base.html');
  const bootstrap = read('main-bootstrap.js');

  assert.match(dashboard, /function\s+toggleFavorite\s*\(/);
  assert.match(dashboard, /function\s+bindFavoriteActions\s*\(/);
  assert.match(dashboard, /addEventListener\('click',[\s\S]*?true\)/);
  assert.equal(index.includes('window.KidscadeDashboard?.render?.({'), true);
  assert.equal(index.includes('window.KidscadeDashboard?.remember?.(id)'), true);
  assert.match(index, /kidscade:favorites-changed/);
  assert.match(index, /kidscade:recents-changed/);
  assert.equal(bootstrap.includes('const dashboardStart ='), false);
  assert.equal(bootstrap.includes('const recentStart ='), false);
  assert.equal(bootstrap.includes('const favoriteStart ='), false);
});

test('pet recommendation scoring is catalog/state driven and source-owned', () => {
  const recommendation = read('game-recommendations.js');
  const index = read('index_base.html');
  const bootstrap = read('main-bootstrap.js');

  assert.match(recommendation, /function\s+scoreGame\s*\(/);
  assert.match(recommendation, /function\s+scoreCurrent\s*\(/);
  assert.match(recommendation, /KidscadeDashboard/);
  assert.doesNotMatch(recommendation, /querySelector|getAttribute|\.game-card/);
  assert.doesNotMatch(index + bootstrap,/KidscadeRecommendations|game-recommendations\.js/);
  assert.equal(bootstrap.includes('const petScoreStart ='), false);
});

test('game launcher owns modal lifecycle and the lobby source owns its bridge', () => {
  const launcher = read('game-launcher.js');
  const index = read('index_base.html');
  const bootstrap = read('main-bootstrap.js');

  assert.match(launcher, /function\s+calculateReward\s*\(/);
  assert.match(launcher, /function\s+open\s*\(/);
  assert.match(launcher, /function\s+close\s*\(/);
  assert.match(launcher, /bridge\.remember/);
  assert.match(launcher, /bridge\.checkpointPlayTime/);
  assert.doesNotMatch(launcher, /bridge\.(?:recordGardenSession|updateMission)/);
  assert.match(index, /const\s+gameLauncherBridge\s*=/);
  assert.match(index, /KidscadeGameLauncher\.open/);
  assert.match(index, /KidscadeGameLauncher\.close/);
  assert.match(index, /kidscade:close-game/);
  assert.match(index, /event\.source !== gameIframe\.contentWindow/);
  assert.match(bootstrap, /game-launcher\.js/);
});

test('composed page has exactly one card per catalog entry, including injected legacy games', async () => {
  const vm = require('node:vm');
  let output = '';
  const window = {};
  const context = vm.createContext({ window, URL, console, location: { href: 'https://example.test/' },
    document: { currentScript: { src: 'https://example.test/main-bootstrap.js?v=test' }, baseURI: 'https://example.test/',
      open() {}, write(html) { output += html; }, close() {} },
    fetch: async url => ({ ok: true, json: async () => catalog, text: async () => read('index_base.html').replace('<div class="game-container" id="game-list">', '<div class="game-container" id="game-list"><a class="game-card" href="unknown.html">Unmanaged</a>') })
  });
  vm.runInContext(read('main-bootstrap.js'), context);
  await new Promise(resolve => setImmediate(resolve));
  assert.ok(output.includes('window.KidscadeCatalog='));
  const payloadAt = output.indexOf('window.KidscadeCatalog=');
  const accountAt = output.indexOf('account-client.js?v=test');
  const gateAt = output.indexOf('account-profile-gate.js?v=test');
  const launcherAt = output.indexOf('game-launcher.js?v=test');
  const ageAt = output.indexOf('age-navigation.js?v=test');
  const lobbyInlineAt = output.indexOf('// 오디오 시스템');
  assert.ok(payloadAt >= 0 && accountAt > payloadAt, 'boot payload must exist before account runtime');
  assert.ok(gateAt > accountAt, 'account profile gate must load after account client');
  assert.ok(launcherAt > gateAt, 'launcher must load after account/profile runtime');
  assert.ok(ageAt > launcherAt, 'all composed runtimes must execute before age navigation and the legacy lobby controller');
  assert.ok(lobbyInlineAt > ageAt, 'legacy lobby controller must execute after composed runtimes');
  for (const match of output.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    if (match[1].trim()) assert.doesNotThrow(() => new vm.Script(match[1]));
  }
  assert.equal((output.match(/<a\b[^>]*class="game-card/g) || []).length, catalog.games.length);
  assert.ok(!output.includes('href="unknown.html"'));
  // garden.js runs while the HTML parser is active. Every injected child script
  // must contain a real closing tag; an escaped <\\/script> swallows the next inline
  // lobby script and leaves the whole page visible but inert.
  const gardenWrites = [];
  vm.runInContext(read('garden.js'), vm.createContext({
    URL,
    document: {
      currentScript: { src:'https://example.test/garden.js?v=test-build' },
      baseURI:'https://example.test/',
      write(value) { gardenWrites.push(String(value)); }
    }
  }));
  assert.equal(gardenWrites.length, 3);
  assert.match(gardenWrites[0], /app\/features\/avatar\/avatar-v4-runtime\.js/);
  assert.match(gardenWrites[1], /avatar-integration\.js/);
  for (const markup of gardenWrites) {
    assert.match(markup, /^<script src="[^"]+\?v=test-build"><\/script>$/);
    assert.doesNotMatch(markup, /<\\\/script>/);
  }
  assert.doesNotMatch(read('index.html'), /catalog-extra\.js/);
  assert.doesNotMatch(read('main-bootstrap.js'), /KidscadeCatalogCovers/);
});

test('migrated games obey every age, subject and search combination', () => {
  const vm = require('node:vm');
  const expected = { high_star_hoppers: 'high', toddler_monkey_vines: 'toddler', toddler_penguin_ice_pop: 'toddler', toddler_color_stack: 'toddler', toddler_three_friends_set: 'low' };
  const cards = new Map(catalog.games.map(game => [game.id, { hidden: false, classList: { toggle(name, hidden) { cards.get(game.id).hidden = hidden; } } }]));
  const document = { readyState: 'loading', body: { dataset: {} }, addEventListener() {}, dispatchEvent() {}, getElementById() { return null; },
    querySelector(selector) { const match = selector.match(/data-id="([^"]+)"/); return match ? cards.get(match[1]) : null; } };
  const window = { KidscadeCatalog: catalog };
  const context = vm.createContext({window, document, console, CSS: {escape: value => value}, CustomEvent: class {}, localStorage: {getItem() {return null;}}});
  vm.runInContext(read('game-registry.js'), context); window.KidscadeGames.refresh();
  vm.runInContext(read('game-filter.js'), context);
  for (const age of ['toddler', 'low', 'high', 'job']) {
    for (const category of ['all', 'math', 'korean', 'lang', 'trivia', 'music', 'job']) {
      for (const keyword of ['', '존재하지않는검색어']) {
        window.KidscadeFilter.apply({age, category, keyword});
        for (const [id, target] of Object.entries(expected)) {
          assert.equal(!cards.get(id).hidden, age === target && ['all', 'math'].includes(category) && !keyword, `${id}/${age}/${category}/${keyword}`);
        }
      }
    }
  }
});


test('lobby source accepts Game SDK lifecycle messages only from the active iframe', () => {
  const source = read('index_base.html');
  assert.match(source, /event\.origin !== location\.origin/);
  assert.match(source, /event\.source !== gameIframe\.contentWindow/);
  assert.match(source, /kidscade:close-game/);
  assert.match(source, /kidscade:game-event/);
  assert.match(source, /new CustomEvent\('kidscade:game-event'/);
});

test('common game start screen owns deferred launch and shared errors', () => {
  const bootstrap = read('main-bootstrap.js');
  const index = read('index_base.html');
  const launcher = read('game-launcher.js');
  const frame = read('game-frame-shell.js');

  assert.match(bootstrap, /game-frame-shell\.js/);
  assert.match(bootstrap, /home-v2\.js/);
  assert.match(index, /deferLaunch:\s*true/);
  assert.match(index, /KidscadeGameFrame\?\.open/);
  assert.match(index, /kidscade:game-error/);
  assert.match(launcher, /bridge\.deferLaunch === true/);
  assert.match(launcher, /const\s+activate\s*=\s*\(\)\s*=>/);
  assert.match(frame, /LOAD_TIMEOUT_MS = 15000/);
  assert.match(frame, /게임을 불러오지 못했어요/);
  assert.match(frame, /다시 불러오기/);
});

test('bootstrap no longer performs controller source surgery', () => {
  const bootstrap = read('main-bootstrap.js');
  assert.equal(bootstrap.includes('replaceBetween('), false);
  assert.equal(bootstrap.includes('refactorLegacyControllers'), false);
  assert.equal(bootstrap.includes('launcherReplacement'), false);
});

test('retired standalone aquarium and hamster rooms stay removed', () => {
  const base = read('index_base.html');
  const css = read('main-shell.css');
  const updater = read('auto-update.js');
  const clarity = read('ui-clarity-overhaul.js');
  assert.equal(fs.existsSync(path.join(ROOT, 'kidscade_aquarium.html')), false);
  assert.equal(fs.existsSync(path.join(ROOT, 'kidscade_hamster_home.html')), false);
  for (const source of [base, css, updater, clarity]) {
    assert.doesNotMatch(source, /aquarium-modal|hamster-modal|btn-open-aquarium|btn-open-hamster/);
  }
});


test('index owns filter delegation without bootstrap source surgery', () => {
  const index = read('index_base.html');
  const bootstrap = read('main-bootstrap.js');

  assert.equal(index.includes('window.KidscadeFilter?.apply?.({'), true);
  assert.equal(bootstrap.includes('const filterStart ='), false);
  assert.equal(bootstrap.includes('filterReplacement'), false);
});


test('lobby information architecture completes sync when retired growth area is absent',()=>{
  const vm=require('node:vm');
  let init,tick,frame;
  const document={
    readyState:'loading',
    addEventListener(name,fn){if(name==='DOMContentLoaded')init=fn;},
    getElementById(id){return id==='kidscade-information-architecture-style'?{}:null;},
    querySelector(){return null;}
  };
  const window={setInterval(fn){tick=fn;return 1;},clearInterval(){},
    requestAnimationFrame(fn){frame=fn;},addEventListener(name,fn){if(name==='resize')window.resize=fn;}};
  vm.runInNewContext(read('ui-information-architecture.js'),{document,window});
  init();
  assert.doesNotThrow(()=>tick());
  window.resize();
  assert.doesNotThrow(()=>frame());
});
