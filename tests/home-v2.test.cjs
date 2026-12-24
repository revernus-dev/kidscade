const test = require('node:test');
const assert = require('node:assert/strict');
const home = require('../home-v2.js');

const games = [
  { id:'featured', title:'추천', age:'high', qualityStatus:'featured', subject:'thinking', genre:'strategy', sessionMinutes:15, players:['solo'] },
  { id:'quick', title:'짧게', age:'high', subject:'math', genre:'quiz', sessionMinutes:5, players:['solo'] },
  { id:'together', title:'같이', age:'high', subject:'thinking', genre:'action', sessionMinutes:10, players:['local2'] },
  { id:'puzzle', title:'퍼즐', age:'high', subject:'thinking', genre:'puzzle', sessionMinutes:10, players:['solo'] },
  { id:'job-a', title:'직업A', age:'job', subject:'career', genre:'simulation', sessionMinutes:20, players:['solo'] },
  { id:'job-b', title:'직업B', age:'job', subject:'career', genre:'management', sessionMinutes:20, players:['solo'] }
];

test('Home V2 age matching keeps career games separate from normal age rails', () => {
  assert.equal(home.supportsAge(games[0], 'high'), true);
  assert.equal(home.supportsAge(games[4], 'high'), false);
  assert.equal(home.supportsAge(games[4], 'job'), true);
});

test('Home V2 hero is deterministic and prefers featured games', () => {
  const first = home.heroGame(games, 'high', { dateKey:'2026-09-28', recentIds:[] });
  const second = home.heroGame(games, 'high', { dateKey:'2026-09-28', recentIds:[] });
  assert.equal(first.id, 'featured');
  assert.equal(second.id, first.id);
});

test('Home V2 popular ranking follows weekly plays before total plays', () => {
  const ranked = home.rankPopular(games, {
    games: {
      featured:{ weeklyPlays:2,totalPlays:99 },
      quick:{ weeklyPlays:8,totalPlays:10 },
      together:{ weeklyPlays:5,totalPlays:40 }
    }
  }, 'high');
  assert.deepEqual(ranked.slice(0,3).map(game => game.id), ['quick','together','featured']);
});

test('Home V2 excludes games with zero plays this week even if they were popular before', () => {
  const ranked = home.rankPopular(games, { games: {
    featured:{ weeklyPlays:0, totalPlays:900 },
    quick:{ weeklyPlays:1, totalPlays:3 },
    together:{ weeklyPlays:0, totalPlays:100 }
  } }, 'high');
  assert.deepEqual(ranked.map(game => game.id), ['quick']);
});

test('Home V2 recommendation rewards unseen games and preference affinity', () => {
  const ranked = home.recommendGames(games, {
    age:'high',
    recentIds:['featured'],
    favoriteIds:['puzzle'],
    dateKey:'2026-09-28'
  });
  assert.equal(ranked.includes(games[4]), false);
  assert.ok(ranked.findIndex(game => game.id === 'puzzle') < ranked.findIndex(game => game.id === 'quick'));
});

test('Home V2 rails expose career as a discovery row for school ages', () => {
  const rails = home.railDefinitions(games, {
    age:'high',
    dateKey:'2026-09-28',
    recentGames:[],
    popularGames:[],
    recommendedGames:[games[0],games[1],games[2],games[3]]
  });
  const career = rails.find(rail => rail.key === 'career');
  assert.ok(career);
  assert.deepEqual(career.games.map(game => game.id).sort(), ['job-a','job-b']);
});


test('Home V2 supports recommended and classic presentation modes', () => {
  assert.equal(home.normalizeLayout('recommend'), 'recommend');
  assert.equal(home.normalizeLayout('classic'), 'classic');
  assert.equal(home.normalizeLayout('anything-else'), 'recommend');
});

test('home layout switch is wired without duplicating the catalog', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const html=fs.readFileSync(path.resolve(__dirname,'..','index_base.html'),'utf8');
  const css=fs.readFileSync(path.resolve(__dirname,'..','home-v2.css'),'utf8');
  const storage=fs.readFileSync(path.resolve(__dirname,'..','kidscade-storage.js'),'utf8');
  assert.match(html, /id="btn-home-layout"/);
  assert.match(css, /data-kc-home-layout="classic"/);
  assert.match(storage, /homeLayout:\s*'kidscade_home_layout'/);
});


test('Home V2 rail salts prevent the same deterministic ordering everywhere', () => {
  const pool = Array.from({length:8}, (_,index) => ({
    id:`g-${index}`, title:`G${index}`, age:'high', subject:'math',
    genre:'quiz', sessionMinutes:5, players:['solo']
  }));
  const quick = home.deterministicGames(pool, () => true, 'high', 8, '2026-09-28', 'quick').map(game => game.id);
  const math = home.deterministicGames(pool, () => true, 'high', 8, '2026-09-28', 'subject:math').map(game => game.id);
  assert.notDeepEqual(quick, math);
  assert.deepEqual(
    home.deterministicGames(pool, () => true, 'high', 8, '2026-09-28', 'quick').map(game => game.id),
    quick
  );
});

test('Home V2 pushes already-promoted games behind fresh rail leaders', () => {
  const pool = ['a','b','c','d','e'].map(id => ({ id }));
  const seen = new Set(['a','b']);
  const result = home.diversifyRail(pool, seen, 5, 3);
  assert.deepEqual(result.slice(0,3).map(game => game.id), ['c','d','e']);
  assert.deepEqual([...seen].sort(), ['a','b','c','d','e']);
});

test('Home V2 adds subject shelves when the current age has enough games', () => {
  const subjectGames = [
    ...games,
    { id:'math-2', title:'수학2', age:'high', subject:'math', genre:'puzzle', sessionMinutes:10, players:['solo'] },
    { id:'korean-1', title:'국어1', age:'high', subject:'korean', genre:'quiz', sessionMinutes:10, players:['solo'] },
    { id:'korean-2', title:'국어2', age:'high', subject:'korean', genre:'quiz', sessionMinutes:10, players:['solo'] },
    { id:'science-1', title:'과학1', age:'high', subject:'science', genre:'simulation', sessionMinutes:10, players:['solo'] },
    { id:'science-2', title:'과학2', age:'high', subject:'science', genre:'quiz', sessionMinutes:10, players:['solo'] }
  ];
  const rails = home.railDefinitions(subjectGames, {
    age:'high',
    dateKey:'2026-09-28',
    recentGames:[],
    popularGames:[],
    recommendedGames:[]
  });
  assert.ok(rails.find(rail => rail.key === 'subject-math'));
  assert.ok(rails.find(rail => rail.key === 'subject-korean'));
  assert.ok(rails.find(rail => rail.key === 'subject-science'));
  assert.equal(rails.some(rail => rail.key === 'thinking'), false);
});

test('recommended home no longer duplicates the all-games CTA already handled by the home toggle', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const source=fs.readFileSync(path.resolve(__dirname,'..','home-v2.js'),'utf8');
  const css=fs.readFileSync(path.resolve(__dirname,'..','home-v2.css'),'utf8');
  assert.doesNotMatch(source, /kc-home-library-cta|kc-home-library-open|모든 게임 둘러보기/);
  assert.doesNotMatch(css, /kc-home-library-cta|kc-home-library-open/);
});


test('Home V2 keeps discovery rail leaders diverse, excluding the factual popular ranking', () => {
  const pool = Array.from({length:24}, (_,index) => ({
    id:`overlap-${index}`,
    title:`겹침 ${index}`,
    age:'high',
    subject:index % 2 === 0 ? 'math' : 'thinking',
    genre:index % 3 === 0 ? 'strategy' : 'quiz',
    sessionMinutes:5,
    players:['local2']
  }));
  const rails = home.railDefinitions(pool, {
    age:'high',
    heroId:'overlap-0',
    dateKey:'2026-09-28',
    recentGames:pool.slice(0,3),
    popularGames:pool.slice(0,12),
    recommendedGames:pool.slice(0,18)
  });
  const leadIds = rails.filter(rail => rail.key !== 'popular').flatMap(rail => rail.games.slice(0,3).map(game => game.id));
  assert.equal(new Set(leadIds).size, leadIds.length);
});

test('Home V2 preserves the exact popular top 12 even when OTA appears in new and horror rails', () => {
  const ranked = [
    { id:'high_seed_volleyball', title:'배구', age:'high' },
    { id:'high_ota_typographic_horror', title:'오타', age:'high' },
    { id:'high_folklore_night_guard', title:'야간 경비', age:'high' },
    ...Array.from({ length:17 }, (_, i) => ({ id:`popular-${i}`, title:`인기 ${i}`, age:'high' }))
  ];
  const rails = home.railDefinitions(ranked, {
    age:'high',
    dateKey:'2026-10-20',
    heroId:'high_ota_typographic_horror',
    recentGames:[ranked[1]],
    newGames:[ranked[1], ranked[0]],
    popularGames:ranked,
    recommendedGames:[]
  });
  assert.ok(rails.find(rail => rail.key === 'halloween-horror')?.games.some(game => game.id === ranked[1].id));
  const popular = rails.find(rail => rail.key === 'popular');
  assert.equal(popular.showPlayCount, true);
  assert.deepEqual(popular.games.map(game => game.id), ranked.slice(0, 12).map(game => game.id));
});


test('Home V2 new-release rail follows addedAt and current age', () => {
  const pool = [
    { id:'old', age:'high', addedAt:'2026-08-01T09:00:00+09:00' },
    { id:'new-a', age:'high', addedAt:'2026-09-28T10:00:00+09:00' },
    { id:'new-b', age:'high', addedAt:'2026-09-29T10:00:00+09:00' },
    { id:'low-new', age:'low', addedAt:'2026-09-29T11:00:00+09:00' }
  ];
  const newest = home.newReleaseGames(pool, 'high', {
    nowMs:Date.parse('2026-09-29T12:00:00+09:00'),
    maxAgeDays:30,
    dateKey:'2026-09-29'
  });
  assert.deepEqual(newest.map(game => game.id), ['new-b','new-a']);
});

test('Home V2 hidden gems prefer underexposed games and exclude new/popular/known games', () => {
  const pool = ['popular','new','recent','fav','hidden-a','hidden-b','middle','busy'].map(id => ({
    id, age:'high', qualityStatus:'standard', subject:'thinking', genre:'puzzle',
    sessionMinutes:10, players:['solo'], cover:`${id}.png`
  }));
  const stats = { games:{
    popular:{weeklyPlays:40,totalPlays:100},
    new:{weeklyPlays:0,totalPlays:0},
    recent:{weeklyPlays:1,totalPlays:2},
    fav:{weeklyPlays:1,totalPlays:1},
    'hidden-a':{weeklyPlays:0,totalPlays:1},
    'hidden-b':{weeklyPlays:0,totalPlays:2},
    middle:{weeklyPlays:2,totalPlays:10},
    busy:{weeklyPlays:8,totalPlays:30}
  }};
  const hidden = home.hiddenGemGames(pool, stats, 'high', {
    newIds:['new'],
    recentIds:['recent'],
    favoriteIds:['fav'],
    popularIds:['popular'],
    dateKey:'2026-09-29'
  });
  assert.deepEqual(hidden.slice(0,2).map(game => game.id), ['hidden-a','hidden-b']);
  assert.equal(hidden.some(game => ['popular','new','recent','fav'].includes(game.id)), false);
});

test('Home V2 hourly hero advances to a different candidate on the next hour', () => {
  const pool = [
    { id:'hero-a', age:'high', qualityStatus:'standard' },
    { id:'hero-b', age:'high', qualityStatus:'standard' },
    { id:'hero-c', age:'high', qualityStatus:'standard' }
  ];
  const first = home.heroGame(pool, 'high', {
    candidates:pool,
    dateKey:'2026-09-29',
    hourSlot:100
  });
  const next = home.heroGame(pool, 'high', {
    candidates:pool,
    dateKey:'2026-09-29',
    hourSlot:101
  });
  assert.notEqual(first.id, next.id);
});

test('Home V2 exposes new and hidden discovery rails', () => {
  const newGames = [
    { id:'new-1', age:'high' },
    { id:'new-2', age:'high' }
  ];
  const hiddenGames = [
    { id:'hidden-1', age:'high' },
    { id:'hidden-2', age:'high' }
  ];
  const rails = home.railDefinitions([...newGames,...hiddenGames], {
    age:'high',
    dateKey:'2026-09-29',
    recentGames:[],
    newGames,
    popularGames:[],
    recommendedGames:[],
    hiddenGames
  });
  assert.ok(rails.find(rail => rail.key === 'new'));
  assert.ok(rails.find(rail => rail.key === 'hidden'));
});


test('Home V2 desktop rails use overlay circle arrows instead of visible scrollbars', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const source=fs.readFileSync(path.resolve(__dirname,'..','home-v2.js'),'utf8');
  const css=fs.readFileSync(path.resolve(__dirname,'..','home-v2.css'),'utf8');

  assert.match(source, /kc-home-rail-viewport/);
  assert.match(source, /kc-home-rail-nav-prev/);
  assert.match(source, /kc-home-rail-nav-next/);
  assert.match(source, /track\.clientWidth - 12/);
  assert.match(source, /updateRailNavigationState/);

  assert.match(css, /\.kc-home-rail-nav\s*\{/);
  assert.match(css, /border-radius:999px/);
  assert.match(css, /scrollbar-width:none/);
  assert.match(css, /\.kc-home-rail-track::\-webkit-scrollbar\s*\{\s*display:none/);
  assert.doesNotMatch(css, /scrollbar-width:thin/);
  assert.match(css, /@media \(max-width:940px\)[\s\S]*\.kc-home-rail-nav \{ display:none; \}/);
});


test('Home V2 desktop rails target four visible cards on wide screens', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const css=fs.readFileSync(path.resolve(__dirname,'..','home-v2.css'),'utf8');

  assert.match(css, /@media \(min-width:941px\)[\s\S]*grid-auto-columns:calc\(\(100% - 24px\) \/ 3\)/);
  assert.match(css, /@media \(min-width:1280px\)[\s\S]*grid-auto-columns:calc\(\(100% - 36px\) \/ 4\)/);
  assert.doesNotMatch(css, /calc\(\(100% - 40px\) \/ 5\)/);
});


test('Home V2 keeps the classic lobby visible until the recommended home is fully ready', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const source=fs.readFileSync(path.resolve(__dirname,'..','home-v2.js'),'utf8');
  const ensureShell=source.slice(source.indexOf('function ensureShell()'),source.indexOf('function activateShell('));
  const mount=source.slice(source.indexOf('function mount()'),source.indexOf('return Object.freeze({'));

  assert.match(source,/const MOUNT_TIMEOUT_MS = 3000/);
  assert.match(ensureShell,/shell\.hidden = true/);
  assert.match(ensureShell,/backbar\.hidden = true/);
  assert.doesNotMatch(ensureShell,/kc-home-v2-ready/);
  assert.match(source,/function rollbackStagedShell\(/);
  assert.match(source,/render\(\{ activate: false \}\)/);
  assert.match(source,/typeof root\.KidscadePlay\?\.open === 'function'/);
  assert.match(source,/typeof root\.KidscadeDashboard\?\.render === 'function'/);
  assert.match(mount,/required-runtime-timeout/);
  assert.match(mount,/activateShell\(shell\)/);
});

test('Halloween horror rail follows season and respects catalog readiness and age', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const catalog=JSON.parse(fs.readFileSync(path.resolve(__dirname,'..','data/games.json'),'utf8')).games;
  const eligible=catalog.filter(game => !game.disabled && game.qualityStatus !== 'rework');
  const railAt=(dateKey,age='high') => home.railDefinitions(eligible, {
    age,dateKey,recentGames:[],newGames:[],popularGames:[],recommendedGames:[],hiddenGames:[]
  }).find(rail => rail.key === 'halloween-horror');
  assert.equal(home.isHalloweenSeason('2026-10-09'),false);
  assert.equal(home.isHalloweenSeason('2026-10-10'),true);
  assert.equal(home.isHalloweenSeason('2026-10-31'),true);
  assert.equal(home.isHalloweenSeason('2026-11-01'),true);
  assert.equal(home.isHalloweenSeason('2026-11-02'),false);
  const horror=railAt('2026-10-10');
  assert.ok(horror);
  assert.equal(horror.title,'🎃 공포');
  const haunted=catalog.find(game => game.id === 'high_haunted_school_exorcist');
  assert.equal(haunted?.qualityStatus,'standard');
  assert.deepEqual(horror.games.map(game => game.id),[
    'high_folklore_night_guard',
    'high_ota_typographic_horror',
    'high_midnight_diner',
    'high_haunted_school_exorcist',
    'high_quarantine_17',
    'math_tower_defense'
  ]);
  assert.equal(horror.games.some(game => game.qualityStatus === 'rework'),false);
  assert.equal(railAt('2026-10-09'),undefined);
  assert.equal(railAt('2026-11-02'),undefined);
  assert.equal(railAt('2026-10-31','toddler'),undefined);
  assert.equal(railAt('2026-10-31','low'),undefined);
});

test('Halloween horror rail excludes disabled and rework games and has readable cover fallbacks', () => {
  const fs=require('node:fs');
  const path=require('node:path');
  const source=fs.readFileSync(path.resolve(__dirname,'..','home-v2.js'),'utf8');
  const css=fs.readFileSync(path.resolve(__dirname,'..','home-v2.css'),'utf8');
  assert.deepEqual(home.halloweenHorrorGames([
    {id:'high_folklore_night_guard',age:'high'},
    {id:'high_midnight_diner',age:'high',disabled:true},
    {id:'high_ota_typographic_horror',age:'high',qualityStatus:'rework'},
    {id:'math_tower_defense',age:'high'}
  ],'high').map(game=>game.id),['high_folklore_night_guard','math_tower_defense']);
  assert.match(source,/kc-home-horror-fallback/);
  assert.match(css,/kc-home-horror-fallback/);
  assert.match(css,/data-home-rail="halloween-horror"/);
});


test('Home V2 tolerates delayed dependencies but bounds recovery and known CSS failures', () => {
  assert.equal(home.mountTimedOut(2999, true), false);
  assert.equal(home.mountTimedOut(3000, true), true);
  assert.equal(home.mountTimedOut(3000, false), false);
  assert.equal(home.mountTimedOut(11999, false), false);
  assert.equal(home.mountTimedOut(12000, false), true);
});

test('Home V2 only queues one mount while document is loading, even if script is evaluated twice', () => {
  const vm = require('node:vm');
  const fs = require('node:fs');
  const path = require('node:path');
  const source = fs.readFileSync(path.join(__dirname,'../home-v2.js'),'utf8');
  const listeners = [];
  const window = {document:{readyState:'loading',querySelector:()=>({dataset:{kcHomeV2State:'loading'}}),addEventListener:(...args)=>listeners.push(args)}};
  const context=vm.createContext({window});
  vm.runInContext(source,context);
  assert.equal(window.KidscadeHomeV2.mount(),false);
  vm.runInContext(source,context);
  assert.equal(listeners.length,1);
  assert.equal(listeners[0][0],'DOMContentLoaded');
});


test('home character lobby retains one live profile and restores it in library/profile modes', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../ui-information-architecture.js'), 'utf8');
  function node() {
    return {
      dataset:{}, children:[], parentElement:null, listeners:0,
      appendChild(child) { child.parentElement?.children.splice(child.parentElement.children.indexOf(child),1); this.children.push(child); child.parentElement=this; },
      prepend(child) { this.appendChild(child); this.children.unshift(this.children.pop()); },
      after(child) { const parent=this.parentElement; parent.appendChild(child); parent.children.splice(parent.children.indexOf(this)+1,0,parent.children.pop()); },
      addEventListener() { this.listeners++; }
    };
  }
  const sidebar=node(), head=node(), identity=node(), plaza=node(), gate=node(), card=node();
  sidebar.appendChild(head); head.appendChild(identity); sidebar.appendChild(plaza); sidebar.appendChild(gate);
  sidebar.querySelector=()=>head;
  const ids={'kc-profile-identity':identity,'avatar-plaza':plaza,'kc-account-profile-gate':gate,'kc-home-profile-card':card};
  const classes=new Set(['kc-home-v2-ready']);
  const body={dataset:{kcHomeMode:'home'},classList:{contains:key=>classes.has(key),toggle(key,on){on?classes.add(key):classes.delete(key);}}};
  const window={innerWidth:1200};
  const document={body,readyState:'loading',addEventListener(){},querySelector:()=>sidebar,getElementById:id=>ids[id]};
  vm.runInNewContext(source.replace("  if (document.readyState === 'loading')", "  window.testDock = syncHomeProfile;\n  if (document.readyState === 'loading')"),{window,document});
  window.testDock(); window.testDock();
  assert.deepEqual(card.children,[identity,plaza,gate]);
  assert.equal(card.listeners,1);
  assert.ok(classes.has('kc-home-profile-docked'));
  body.dataset.kcHomeMode='search'; window.testDock();
  assert.deepEqual(head.children,[identity]);
  assert.deepEqual(sidebar.children,[head,plaza,gate]);
  assert.equal(classes.has('kc-home-profile-docked'),false);
  body.dataset.kcHomeMode='home'; window.testDock();
  window.innerWidth=800; body.dataset.kcMobileSection='profile'; window.testDock();
  assert.equal(plaza.parentElement,sidebar);
  body.dataset.kcMobileSection='games'; window.testDock();
  assert.equal(plaza.parentElement,card);
  assert.equal(card.listeners,1);
});


test('home sidebar transfers live achievement, rank, seeds and footer without duplicating them', () => {
  const fs = require('node:fs'), vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../ui-information-architecture.js'), 'utf8');
  function node(name) {
    const classes = new Set();
    return {name,children:[],parentElement:null,classList:{contains:k=>classes.has(k),add:k=>classes.add(k),remove:k=>classes.delete(k)},
      appendChild(child){child.remove();this.children.push(child);child.parentElement=this;},
      prepend(child){this.appendChild(child);this.children.unshift(this.children.pop());},
      insertBefore(child,before){this.appendChild(child);if(before){this.children.splice(this.children.indexOf(before),0,this.children.pop());}},
      after(child){const parent=this.parentElement;parent.appendChild(child);parent.children.splice(parent.children.indexOf(this)+1,0,parent.children.pop());},
      remove(){if(this.parentElement){this.parentElement.children.splice(this.parentElement.children.indexOf(this),1);this.parentElement=null;}},
      querySelector(sel){for(const child of this.children){if(child.name===sel||'.'+child.className===sel||'#'+child.id===sel)return child;const found=child.querySelector(sel);if(found)return found;}return null;}
    };
  }
  const sidebar=node('sidebar'),shell=node('.avatar-shell'),arcade=node('arcade'),card=node('card'),profile=node('.kc-profile-row'),achievement=node('#kc-achievement-entry'),rank=node('#kc-sprout-power-entry'),stats=node('#kc-live-stats'),credits=node('.kc-credits');
  sidebar.appendChild(shell);shell.appendChild(profile);shell.appendChild(achievement);sidebar.appendChild(rank);sidebar.appendChild(stats);sidebar.appendChild(credits);
  arcade.appendChild(card);
  const nodes={'kc-home-profile-card':card,'kc-achievement-entry':achievement,'kc-sprout-power-entry':rank,'kc-live-stats':stats};
  let docked=true;
  const document={readyState:'loading',addEventListener(){},body:{classList:{contains:()=>docked}},createElement:tag=>node(tag),
    querySelector:sel=>({'.kc-myspace-inner':sidebar,'.kc-arcade':arcade,'.kc-profile-row':profile,'.kc-credits':credits}[sel]),
    getElementById:id=>nodes[id]||arcade.querySelector('#'+id)};
  const window={innerWidth:1200};
  vm.runInNewContext(source.replace("  if (document.readyState === 'loading')","  window.testSidebar = syncHomeSidebar;\n  if (document.readyState === 'loading')"),{window,document});
  window.testSidebar();window.testSidebar();
  const tools=card.querySelector('.kc-home-profile-tools'),footer=arcade.querySelector('#kc-home-footer');
  assert.deepEqual(tools.children,[profile,achievement,rank]);
  assert.deepEqual(footer.children,[stats,credits]);
  docked=false;window.testSidebar();
  assert.deepEqual(shell.children,[profile,achievement]);
  assert.equal(rank.parentElement,sidebar);
  assert.equal(stats.parentElement,sidebar);
  assert.equal(credits.parentElement,sidebar);
  assert.equal(tools.parentElement,null);
  assert.equal(footer.parentElement,null);
});

test('showcase seasons use Korean calendar boundaries and account controls retain identity', () => {
  const fs = require('node:fs');
  const vm = require('node:vm');
  const source = fs.readFileSync(require.resolve('../ui-information-architecture.js'), 'utf8');
  function node() {
    return {
      dataset:{}, children:[], parentElement:null, open:false,
      appendChild(child) { if(child.parentElement)child.parentElement.children.splice(child.parentElement.children.indexOf(child),1); this.children.push(child); child.parentElement=this; },
      remove() { if(this.parentElement)this.parentElement.children.splice(this.parentElement.children.indexOf(this),1); this.parentElement=null; },
      addEventListener(){},
      querySelector(){return null;}
    };
  }
  const sidebar=node(), card=node(), identity=node(), top=node(), edit=node(), slot=node(), panel=node(), menu=node();
  menu.className='kc-showcase-account';
  menu.querySelector=selector=>selector==='.kc-showcase-account-panel'?panel:null;
  menu.appendChild(panel);
  function contains(root,target){return root===target||root.children.some(child=>contains(child,target));}
  identity.querySelector=selector=>selector==='.kc-profile-id-top'?top:selector==='.kc-profile-id-edit'&&contains(identity,edit)?edit:selector==='.kc-showcase-account'&&contains(identity,menu)?menu:null;
  card.appendChild(identity); identity.appendChild(top); top.appendChild(edit); identity.appendChild(slot);
  const document={readyState:'loading',addEventListener(){},createElement:()=>menu,getElementById:id=>({'kc-profile-identity':identity,'kc-home-profile-card':card,'kc-account-slot':slot}[id])};
  const window={KidscadeAccount:{account:{role:'student'}}};
  vm.runInNewContext(source.replace("  if (document.readyState === 'loading')", "  window.testSeason = showcaseSeason; window.testMenu = syncShowcaseMenu;\n  if (document.readyState === 'loading')"),{window,document});
  assert.equal(window.testSeason(new Date('2026-02-28T15:00:00Z')),'spring');
  assert.equal(window.testSeason(new Date('2026-05-31T15:00:00Z')),'summer');
  assert.equal(window.testSeason(new Date('2026-08-31T15:00:00Z')),'autumn');
  assert.equal(window.testSeason(new Date('2026-11-30T15:00:00Z')),'winter');
  window.testMenu(); window.testMenu();
  assert.deepEqual(panel.children,[edit,slot]);
  sidebar.appendChild(identity); window.testMenu();
  assert.equal(edit.parentElement,top);
  assert.equal(slot.parentElement,identity);
  assert.equal(menu.parentElement,null);
  card.appendChild(identity); window.testMenu();
  assert.equal(slot.parentElement,panel);
  window.KidscadeAccount.account=null; window.testMenu();
  assert.equal(slot.parentElement,identity);
  assert.equal(edit.parentElement,top);
});


test('home portrait layout: real CSS keeps preview and edit button wide when sidebar is hidden', {timeout:90000}, () => {
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
  const {spawnSync}=require('node:child_process'),{pathToFileURL}=require('node:url');
  const chrome=process.env.CHROME_BIN||(process.platform==='win32'?'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe':'google-chrome');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kc-home-layout-'));
  try {
    const css=fs.readFileSync(path.join(__dirname,'../main-shell.css'),'utf8')+'\n'+fs.readFileSync(path.join(__dirname,'../home-v2.css'),'utf8');
    const page=path.join(dir,'index.html');
    fs.writeFileSync(page,`<!doctype html><html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><body class="kc-home-v2-ready kc-home-profile-docked" data-kc-home-mode="home" data-kc-profile-access="account" data-kc-mobile-section="games"><main class="kc-lobby"><aside class="kc-myspace">old sidebar</aside><section class="kc-arcade"><div class="kc-home-feature-row"><div class="kc-home-hero-slot"><div class="kc-home-hero">Banner</div></div><section id="kc-home-profile-card"><div id="kc-profile-identity">Nickname</div><section id="avatar-plaza" class="avatar-plaza"><div class="avatar-plaza-card"><div id="avatar-plaza-preview" class="avatar-plaza-preview" style="position:relative"><div id="kidscade-deluxe-avatar-preview" style="position:absolute;inset:0"></div><button id="avatar-open-btn" style="position:absolute;bottom:8px" class="avatar-preview-edit">꾸미기</button></div></div></section><div class="kc-home-profile-tools">Rank</div></section></div></section></main><script>
    const p=document.getElementById('avatar-plaza-preview').getBoundingClientRect(),c=document.getElementById('kc-home-profile-card').getBoundingClientRect(),b=document.getElementById('avatar-open-btn').getBoundingClientRect();
    document.title=(getComputedStyle(document.querySelector('.kc-myspace')).display==='none'&&p.width>=180&&p.width>=c.width-32&&p.height>=126&&b.width>0&&document.documentElement.scrollWidth<=innerWidth+1)?'HOME_LAYOUT_PASS':'HOME_LAYOUT_FAIL '+JSON.stringify({p:p.width,c:c.width,b:b.width,doc:document.documentElement.scrollWidth,innerWidth});
    </script></html>`);
    for(const size of ['1280,900','800,900','390,844']){
      const result=spawnSync(chrome,['--headless=new','--disable-gpu','--no-first-run','--disable-background-networking','--window-size='+size,'--user-data-dir='+path.join(dir,size.replace(',','-')),'--virtual-time-budget=1000','--dump-dom',pathToFileURL(page).href],{encoding:'utf8',windowsHide:true,timeout:25000,maxBuffer:5*1024*1024});
      assert.equal(result.status,0,result.error?.message||result.stderr.slice(-200));
      assert.equal(result.stdout.match(/<title>([^<]*)<\/title>/)?.[1],'HOME_LAYOUT_PASS',size);
    }
  } finally {fs.rmSync(dir,{recursive:true,force:true,maxRetries:3})}
});

test('search clear dispatches input, recommended search stays full-width and home is explicit', () => {
  const fs=require('node:fs'),path=require('node:path');
  const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
  const html=read('index_base.html'),css=read('home-v2.css'),js=read('home-v2.js'),ia=read('ui-information-architecture.js');
  assert.match(html,/gameSearchInput\.value = '';\s*gameSearchInput\.dispatchEvent\(new Event\('input', \{ bubbles:true \}\)\)/);
  assert.match(css,/data-kc-home-layout="recommend"[^\n]*data-kc-home-mode="search"[^\n]*\.kc-myspace \{display:none!important\}/);
  assert.match(js,/away \? '홈으로'/);
  assert.match(ia,/KidscadeHomeV2\.showHome\(\)/);
});
test('recommended search returns to its previous mode and home clears stale search', () => {
  const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
  const source=fs.readFileSync(path.resolve(__dirname,'..','home-v2.js'),'utf8');
  const start=source.indexOf('  function showHome()'),end=source.indexOf('  function bindGlobalEvents()',start);
  assert.ok(start>=0&&end>start);
  const body={dataset:{kcHomeMode:'home',kcHomeLayout:'recommend',kcProfileAccess:'guest',kcGuestMobileSection:'profile',kcMobileSection:'profile'}};
  const handlers={};let inputEvents=0;
  const input={value:'',addEventListener:(type,fn)=>handlers[type]=fn,dispatchEvent(event){inputEvents++;handlers[event.type]?.()}};
  const root={innerWidth:390,document:{body,getElementById:id=>id==='game-search-input'?input:null,querySelector:()=>null}};
  const context={root,HOME_ID:'kc-home-v2',BACKBAR_ID:'kc-home-backbar',HOME_LAYOUTS:{classic:'classic',recommend:'recommend'},currentLayout:()=>body.dataset.kcHomeLayout,updateLayoutButton(){},searchBound:false,Event:class{constructor(type){this.type=type}}};
  vm.runInNewContext(source.slice(start,end)+'\nbindSearch(); root.testHome=showHome;',context);
  input.value='계단';handlers.input();assert.equal(body.dataset.kcHomeMode,'search');assert.equal(body.dataset.kcGuestMobileSection,'games');
  input.value='';handlers.input();assert.equal(body.dataset.kcHomeMode,'home');
  body.dataset.kcHomeMode='library';input.value='계단';handlers.input();input.value='';handlers.input();assert.equal(body.dataset.kcHomeMode,'library');
  input.value='계단';handlers.input();root.testHome();assert.equal(input.value,'');assert.equal(inputEvents,1);assert.equal(body.dataset.kcHomeMode,'home');assert.equal(body.dataset.kcHomeSearchReturn,undefined);
});
