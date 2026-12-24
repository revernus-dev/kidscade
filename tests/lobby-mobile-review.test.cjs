const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {composeLobby} = require('../scripts/compose-lobby-build.cjs');
const base = fs.readFileSync('index_base.html', 'utf8');

test('lobby composition preserves one build tag and one icon pair', async () => {
  for (const meta of ['', '<meta name="kidscade-build" content="test">']) {
    const html = await composeLobby({
      bootstrapSource: fs.readFileSync('main-bootstrap.js', 'utf8'),
      baseHtml: base.replace('</head>', meta + '</head>'),
      buildId: 'test',
      catalog: { games: [{id:'demo', title:'Demo', href:'games/demo/index.html'}] }
    });
    for (const pattern of [/<meta\s+name="kidscade-build"/g, /<link rel="icon"/g, /<link rel="apple-touch-icon"/g]) {
      assert.equal(html.match(pattern)?.length, 1);
    }
  }
});

test('filter fallback updates count even before the filter module loads', () => {
  const fn = base.match(/function applyFilters\(\) \{[\s\S]*?\n *\}(?=\s*function setAgeGroup)/)[0];
  const label = {};
  const context = {
    window: {}, document: {getElementById: id => id === 'visible-game-count' ? label : null},
    gameCards: [], searchKeyword: '', currentAgeGroup: 'low', ageNames: { low: '저학년' },
    emptyMessage: {classList: {remove() {}}}, renderDashboards() {}
  };
  vm.runInNewContext(fn + '\napplyFilters()', context);
  assert.equal(label.textContent, '저학년 게임 0/0개 표시');
  context.document.getElementById = () => null;
  vm.runInNewContext('applyFilters()', context);
});

test('stage and header use one responsive height and home controls retain touch sizes', () => {
  const css = fs.readFileSync('main-shell.css', 'utf8');
  const touch = css.match(/--kc-touch:(\d+px);/)[1];
  const home = fs.readFileSync('home-v2.css', 'utf8').replaceAll('var(--kc-touch,44px)', touch);
  const sdk = fs.readFileSync('kidscade-game-sdk.js', 'utf8');
  assert.match(css, /flex:0 0 var\(--kc-modal-header-h\)/);
  assert.match(css, /inset:var\(--kc-modal-header-h\) 0 0/);
  assert.doesNotMatch(css, /\.kc-game-stage\s*\{[^}]*inset:\s*\d+px/);
  assert.match(css, /@media\s*\(max-width:780px\)\s*\{\s*#game-modal\s*\{--kc-modal-header-h:50px/);
  for (const selector of ['.kc-home-back', '.kc-home-play,.kc-home-fav']) {
    const rules = home.split(selector + ' {').slice(1).map(s => s.split('}')[0]);
    const heights = rules.flatMap(s => [...s.matchAll(/min-height:\s*(\d+)px/g)]);
    assert.ok(heights.length && heights.every(m => Number(m[1]) >= 44));
  }
  assert.match(sdk, /\.kcgs-open\{[^}]*height:44px/);
  assert.doesNotMatch(home, /font-size:\s*0?\.(?:[0-6]\d*|7[0-4])rem/);
});

test('retired pet styles stay out of the lobby while missions and game covers remain', () => {
  const css = fs.readFileSync('main-shell.css', 'utf8');
  assert.doesNotMatch(css, /#pet-modal|\.sook-pet-|\.pet-talk-panel/);
  assert.match(css, /\.sook-mission-card\.done/);
  assert.match(css, /\.kc-game-stage-cover-wrap\s*\{[^}]*aspect-ratio:16\/10/);
  assert.match(css, /\.kc-game-stage-cover-wrap\s*\{[^}]*aspect-ratio:16\/9/);
  assert.match(css, /\.kc-game-stage-card\s*\{[^}]*margin-block:auto/);
  assert.match(css, /body\.dark-mode\s*\{[^}]*--kc-action-text:/);
});

test('catalog is the sole source of lobby cards, in catalog order', async () => {
  assert.doesNotMatch(base, /<a\b[^>]*class="game-card/);
  const catalog = JSON.parse(fs.readFileSync('data/games.json','utf8'));
  const html = await composeLobby({bootstrapSource: fs.readFileSync('main-bootstrap.js','utf8'),
    baseHtml: base, buildId:'catalog-check', catalog});
  const ids = [...html.matchAll(/<a\b[^>]*class="game-card[^"]*"[^>]*data-id="([^"]+)"/g)].map(m=>m[1]);
  assert.deepEqual(ids, catalog.games.map(g=>g.id));
  assert.equal(html.match(/id="empty-message"/g)?.length, 1);
  assert.ok(!html.includes('KC_CATALOG_CARDS'));
});

test('Chrome measures touch targets and stage offsets across the 780px breakpoint', {timeout:40000},t=>{
  const os=require('node:os'),path=require('node:path');
  const {spawnSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kc-controls-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true,maxRetries:3}));
  const read=p=>fs.readFileSync(p,'utf8');
  const css=[read('main-shell.css'),read('home-v2.css'),...['game-filter.js','catalog-discovery.js','kidscade-game-sdk.js']
    .map(p=>read(p).match(/style\.textContent\s*=\s*`([^`]+)`/)[1])].join('\n');
  const page=path.join(dir,'index.html');
  fs.writeFileSync(page,`<!doctype html><meta charset="utf-8"><title>waiting</title>
    <template><style>${css}</style>
    <div id="game-modal"><div class="modal-header"><button class="close-btn">나가기</button></div>
      <div class="kc-game-stage"></div></div>
    <button class="kc-tag-filter">수학</button><button class="kc-tag-reset">초기화</button>
    <button class="kc-curated-tab">추천</button><button class="kc-curated-shuffle">다시 뽑기</button>
    <div id="kidscade-game-shell"><button class="kcgs-close">×</button></div></template>
    <body><script>
    const problems=[];
    for(const [w,h] of [[320,640],[390,844],[768,1024],[780,960],[781,960],[820,500],[1024,768]]){
      const frame=document.createElement('iframe');
      frame.width=w;frame.height=h;document.body.append(frame);
      const d=frame.contentDocument;
      d.body.append(document.querySelector('template').content.cloneNode(true));
      const rect=s=>d.querySelector(s).getBoundingClientRect();
      const header=rect('.modal-header');
      if(header.height!==(w<=780?50:60)||header.bottom!==rect('.kc-game-stage').top)problems.push(w+' offset');
      for(const b of d.querySelectorAll('button')){
        if(b.getBoundingClientRect().height<44 || parseFloat(frame.contentWindow.getComputedStyle(b).fontSize)<12)
          problems.push(w+' '+b.className);
      }
      frame.remove();
    }
    document.title=problems.join(',')||'PASS';
    </script>`);
  const chrome=process.env.CHROME_BIN||'google-chrome';
  const result=spawnSync(chrome,['--headless=new','--no-first-run','--disable-background-networking',
    '--user-data-dir='+path.join(dir,'profile'),'--dump-dom',require('node:url').pathToFileURL(page).href],
    {encoding:'utf8',timeout:30000,maxBuffer:4*1024*1024});
  assert.equal(result.status,0,result.error?.message||result.stderr.slice(-300));
  assert.equal(result.stdout.match(/<title>([^<]*)<\/title>/)?.[1],'PASS');
});
