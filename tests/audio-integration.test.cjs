const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const stripHref = href => {
  const value = String(href || '').trim();
  if (!value || /^(?:https?:|data:|javascript:|#)/i.test(value)) return '';
  const plain = value.split(/[?#]/, 1)[0].replace(/^\/+/, '');
  try { return decodeURIComponent(plain); } catch (_) { return plain; }
};

const scriptSources = html => [...String(html || '').matchAll(/<script\b[^>]*\bsrc\s*=\s*["']([^"']+)["'][^>]*>/gi)]
  .map(match => String(match[1] || '').trim())
  .filter(Boolean);
const hasScriptFile = (html, filename) => scriptSources(html).some(src => {
  const clean = src.split(/[?#]/, 1)[0].replaceAll('\\', '/');
  return clean.split('/').pop() === filename;
});

const ENHANCED_TITLES = [
  '인내의 탑',
  '멍멍 곱셈 러너',
  '우주 샌드위치 가게',
  '아이스크림 나눗셈 가게',
  '교실전쟁 3D',
  '숫자 타워',
  '스펠링 프로그',
  '블록래프트',
  'OUTBREAK KOREA',
  '한자 수호전: 8급'
];

const EXTRA_ENHANCED_TITLES = [
  '외계인 피자 가게',
  '문방구 사장님',
  '좀비 vs 약수 터렛',
  '넘버 시그널 (룬의 숲)',
  '오목 아레나'
];

const allHookSource = () => `${read('game-audio-hooks.js')}\n${read('game-audio-hooks-extra.js')}`;

test('audio catalog points only to tracked audio files', () => {
  const catalog = JSON.parse(read('assets/audio/audio-catalog.json'));
  assert.equal(catalog.basePath, 'assets/audio/');
  const entries = Object.entries(catalog.sounds || {});
  assert.ok(entries.length >= 16, 'expected the initial Pixabay sound pack');
  for (const [key, variants] of entries) {
    assert.ok(Array.isArray(variants) && variants.length > 0, `${key} must have at least one variant`);
    for (const relative of variants) {
      const file = path.join(root, catalog.basePath, relative);
      assert.ok(fs.existsSync(file), `${key} is missing ${relative}`);
    }
  }
});

test('all semantic keys used by game audio hooks exist in the catalog', () => {
  const hooks = allHookSource();
  const catalog = JSON.parse(read('assets/audio/audio-catalog.json'));
  const used = new Set();
  for (const match of hooks.matchAll(/(?:play|preload)\(\s*['"]([a-z0-9_.-]+)['"]/g)) used.add(match[1]);
  for (const match of hooks.matchAll(/playAny\(\s*\[([^\]]+)\]/g)) {
    for (const key of match[1].matchAll(/['"]([a-z0-9_.-]+)['"]/g)) used.add(key[1]);
  }
  assert.ok(used.size >= 10, 'expected multiple real game sound mappings');
  for (const key of used) assert.ok(catalog.sounds[key], `missing catalog sound key: ${key}`);
});

test('bootstrap loads the shared audio manager into the final lobby document', () => {
  const html = read('index.html');
  const bootstrap = read('main-bootstrap.js');
  assert.doesNotMatch(html, /audio-manager\.js/);
  assert.match(html, /main-bootstrap\.js/);
  const audioAt = bootstrap.indexOf("'audio-manager.js'");
  const frameAt = bootstrap.indexOf("'game-frame-shell.js'");
  assert.ok(audioAt >= 0, 'audio manager bootstrap injection missing');
  assert.ok(frameAt > audioAt, 'audio manager must load before the game frame runtime');
});

test('Cloudflare build injector adds the audio manager and both game hook tiers', () => {
  const source = read('scripts/inject-game-integrations.cjs');
  assert.match(source, /injectAudioRuntimeIntoCatalogGames/);
  assert.match(source, /injectDocumentStartScript/);
  assert.match(source, /injectDocumentEndScript/);
  assert.match(source, /hasScriptFile/);
  assert.match(source, /AUDIO_MANAGER_SRC/);
  assert.match(source, /AUDIO_HOOKS_SRC/);
  assert.match(source, /AUDIO_EXTRA_HOOKS_SRC/);
  assert.match(source, /game-audio-hooks\.js\?v=20260917-2/);
  assert.match(source, /game-audio-hooks-extra\.js\?v=20260920-2/);
  for (const title of ENHANCED_TITLES) {
    assert.ok(source.includes(title), `enhanced audio title missing: ${title}`);
  }
  for (const title of EXTRA_ENHANCED_TITLES) {
    assert.ok(source.includes(title), `extra enhanced audio title missing: ${title}`);
  }
});

test('built enabled games all contain the shared audio manager', () => {
  const dist = path.join(root, 'dist');
  assert.ok(fs.existsSync(dist), 'dist must exist before audio integration tests');
  const catalog = JSON.parse(fs.readFileSync(path.join(dist, 'data', 'games.json'), 'utf8'));
  let checked = 0;
  for (const game of catalog.games || []) {
    if (!game || game.disabled) continue;
    const relative = stripHref(game.href);
    if (!relative || !/\.html?$/i.test(relative)) continue;
    const file = path.join(dist, relative);
    assert.ok(fs.existsSync(file), `built game entry is missing: ${relative}`);
    const html = fs.readFileSync(file, 'utf8');
    assert.ok(hasScriptFile(html, 'audio-manager.js'), `audio manager missing from ${game.id}: ${relative}`);
    checked += 1;
  }
  assert.ok(checked >= 90, `expected broad catalog coverage, checked only ${checked}`);
});

test('built first and second pass games contain the primary real-sound hook runtime', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'data', 'games.json'), 'utf8'));
  for (const title of ENHANCED_TITLES) {
    const game = (catalog.games || []).find(item => item && item.title === title && !item.disabled);
    assert.ok(game, `enhanced game missing from built catalog: ${title}`);
    const relative = stripHref(game.href);
    const html = fs.readFileSync(path.join(root, 'dist', relative), 'utf8');
    assert.match(html, /game-audio-hooks\.js\?v=20260917-2/, `audio hooks missing from ${title}`);
  }
});

test('built third pass games contain the extra real-sound hook runtime', () => {
  const catalog = JSON.parse(fs.readFileSync(path.join(root, 'dist', 'data', 'games.json'), 'utf8'));
  for (const title of EXTRA_ENHANCED_TITLES) {
    const game = (catalog.games || []).find(item => item && item.title === title && !item.disabled);
    assert.ok(game, `extra enhanced game missing from built catalog: ${title}`);
    const relative = stripHref(game.href);
    const html = fs.readFileSync(path.join(root, 'dist', relative), 'utf8');
    assert.match(html, /game-audio-hooks-extra\.js\?v=20260920-2/, `extra audio hooks missing from ${title}`);
  }
});

test('audio hook set covers movement, combat, success, fail, pickup and shop feedback', () => {
  const hooks = allHookSource();
  for (const key of [
    'movement.jump',
    'combat.projectile_whoosh',
    'combat.impact_heavy',
    'combat.hurt_grunt',
    'combat.hurt_voice',
    'collect.coin_pickup',
    'collect.coin_drop',
    'success.cheer_yay',
    'success.cheer_woohoo',
    'success.victory_fanfare',
    'failure.fail_sting',
    'shop.register_open',
    'shop.purchase'
  ]) assert.ok(hooks.includes(key), `${key} is not wired into the game set`);
});

test('second audio pass keeps game-specific event hooks instead of a generic click blanket', () => {
  const hooks = read('game-audio-hooks.js');
  for (const fn of [
    'setupClassroomWar',
    'setupNumberTower',
    'setupSpellingFrog',
    'setupBlockraft',
    'setupOutbreakKorea',
    'setupHanjaSurvivors'
  ]) assert.match(hooks, new RegExp(`function ${fn}\\(`), `${fn} is missing`);

  for (const marker of [
    '#baseHpText',
    '.room.exposed,.gateArch.exposed,.ans',
    '황금 파리',
    '.toast-area',
    '대한민국 회복',
    '#canvas-wrapper'
  ]) assert.ok(hooks.includes(marker), `game-specific audio marker missing: ${marker}`);
});

test('third audio pass uses game-specific events in the extra hook layer', () => {
  const hooks = read('game-audio-hooks-extra.js');
  assert.doesNotThrow(() => new Function(hooks), 'extra audio hook file must parse as JavaScript');

  for (const fn of [
    'setupAlienPizza',
    'setupStationeryBoss',
    'setupTowerDefense',
    'setupRuneForest',
    'setupOmokArena'
  ]) assert.match(hooks, new RegExp(`function ${fn}\\(`), `${fn} is missing`);

  for (const marker of [
    '#modal-result',
    '#feedback',
    '#uiLives',
    'FOREST RESTORED',
    'resultTitle',
    '#count'
  ]) assert.ok(hooks.includes(marker), `third-pass audio marker missing: ${marker}`);

  assert.match(hooks, /__kidscadeAudioExtraHooksV1/);
  assert.doesNotMatch(hooks, /document\.addEventListener\(['"]click['"][\s\S]*play\(['"]shop\.purchase/,
    'third pass should not blanket every click with a purchase sound');
});

require('./audio-v4-integration.test.cjs');


test('Korea BGM is wired into Byeokrando', () => {
  const catalog = JSON.parse(read('assets/audio/audio-catalog.json'));
  assert.deepEqual(catalog.sounds['music.korea_welcome'], ['music/korea/welcome-to-korea-01.mp3']);

  const byeokrandoLaunch = read('games/high_byeokrando_voyage/벽란도 상행기-launch.html');
  const byeokrandoBgm = read('games/high_byeokrando_voyage/byeokrando-bgm.js');
  assert.match(byeokrandoLaunch, /audio-manager\.js/);
  assert.match(byeokrandoLaunch, /byeokrando-bgm\.js\?v=1/);
  assert.match(byeokrandoBgm, /music\.korea_welcome/);
  assert.match(byeokrandoBgm, /loop:\s*true/);
  assert.doesNotThrow(() => new Function(byeokrandoBgm));

});


test('Weathercaster has newsroom BGM, chime feedback and dual Korean TTS', () => {
  const catalog = JSON.parse(read('assets/audio/audio-catalog.json'));
  const html = read('games/high_weathercaster_simulator/index.html');
  assert.deepEqual(catalog.sounds['music.weather_newsroom'], ['incoming/newmusical/brvhrtz-action-loop-e-90-bpm-brvhrtz-233462.mp3']);
  assert.deepEqual(catalog.sounds['music.weather_breaking'], ['incoming/newmusical/mleckert82-dramatic-ochestral-loop-154350.mp3']);
  assert.match(html, /music\.weather_newsroom/);
  assert.match(html, /music\.weather_breaking/);
  assert.match(html, /ui\.confirm/);
  assert.match(html, /id="aiDesk"/);
  assert.match(html, /관측 해설/);
  assert.match(html, /id="readDesk"/);
  assert.match(html, /data-voice-mode="female"/);
  assert.match(html, /data-voice-mode="male"/);
  assert.match(html, /speechSynthesis/);
  assert.match(html, /SpeechSynthesisUtterance/);
  assert.match(html, /map-status-card/);
  assert.doesNotMatch(html, /success\.cheer_yay/);
  assert.doesNotMatch(html, /sdk\("sound",good\?"correct"/);
});


test('Weathercaster assignment variations preserve forecast and result contracts', () => {
  const html = read('games/high_weathercaster_simulator/index.html');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  assert.doesNotThrow(() => new Function(script));
  const cut = script.indexOf('document.querySelectorAll(".tab").forEach(function(b){b.addEventListener');
  assert.ok(cut > 0);
  const nodes = new Map(), results = [];
  const makeNode = () => ({
    textContent: '', innerHTML: '', children: [], style: {}, dataset: {},
    classList: { add(){}, remove(){}, toggle(){}, contains(){return false;} },
    setAttribute(){}, removeAttribute(){}, focus(){}
  });
  const document = {
    getElementById(id) { if (!nodes.has(id)) nodes.set(id, makeNode()); return nodes.get(id); },
    querySelectorAll() { return []; }
  };
  const window = { scrollTo(){}, KidscadeGame: { result(data){ results.push(data); } } };
  const storage = new Map();
  const api = new Function('document','window','localStorage','clearTimeout','setTimeout',
    'return ' + script.slice(0,cut).trimStart() +
    'return {state,scenarios,makeAssignment,nextAssignment,observationFrames,verifyTemp,regionIndex,comparisonRegions,lines,regionClick,emergencyFor,finish};})();'
  )(document,window,{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)},()=>{},()=>{});
  const keys = ['north','central','south','jeju'];
  for (const base of api.scenarios) {
    const original = JSON.stringify(api.observationFrames(base));
    const patterns = new Set();
    for (let variant=0; variant<3; variant++) for (const kind of ['warm','cold']) {
      const s = api.makeAssignment(base,variant,kind), state = api.state;
      const frames = api.observationFrames(s), i = api.regionIndex(s);
      patterns.add(JSON.stringify(frames));
      const first = api.verifyTemp(s,0), last = api.verifyTemp(s,3);
      assert.equal(last > first ? 'up' : last < first ? 'down' : 'same', s.trend);
      if (s.id === 'winter_snow') assert.ok(frames.every(f=>f.temps[i]<0));
      if (s.id === 'summer_heat') {
        assert.ok(last>=33);
        assert.ok(api.emergencyFor(s).after.includes((33+s.offsets[i])+'℃'));
      }
      const temps = frames[3].temps, eligible = temps.filter((_,j)=>j!==i);
      const extreme = kind==='warm'?Math.max(...eligible):Math.min(...eligible);
      const accepted = keys.filter((_,j)=>j!==i && temps[j]===extreme);
      assert.deepEqual(api.comparisonRegions(s),accepted);
      Object.assign(state,{scenario:s,choice:{weather:s.weather,trend:s.trend,advice:s.advice},line:2,completed:false,alertStars:3});
      assert.equal(api.lines().filter(x=>x.region).length,3);
      for (const key of accepted) {
        state.mapResults={};
        api.regionClick({dataset:{region:key}});
        assert.equal(state.mapResults[2],true);
        api.regionClick({dataset:{region:s.region}});
        assert.equal(state.mapResults[2],true);
      }
      state.mapResults={};
      api.regionClick({dataset:{region:s.region}});
      assert.equal(state.mapResults[2],false);
      state.mapResults={1:true,2:true,3:true};
      results.length=0;
      api.finish(); api.finish();
      assert.equal(results.length,1);
      assert.equal(results[0].score,100);
    }
    assert.equal(patterns.size,3);
    assert.equal(JSON.stringify(api.observationFrames(base)),original);
  }
  api.state.deck=[]; api.state.scenario=null;
  let last=null;
  for (let cycle=0;cycle<20;cycle++) {
    const seen=new Set();
    for (let n=0;n<api.scenarios.length;n++) {
      const s=api.nextAssignment();
      assert.notEqual(s.id,last);
      seen.add(s.id); last=s.id; api.state.scenario=s;
    }
    assert.equal(seen.size,api.scenarios.length);
  }
});


test('Weathercaster moving precipitation field drives observation, forecast and verification', () => {
  const html=read('games/high_weathercaster_simulator/index.html');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const cut=script.indexOf('document.querySelectorAll(".tab").forEach(function(b){b.addEventListener');
  assert.ok(cut>0);
  const nodes=new Map(), results=[];
  const document={
    getElementById(id) {
      if(!nodes.has(id)) nodes.set(id,{textContent:'',innerHTML:'',style:{},children:[],
        classList:{add(){},remove(){},toggle(){},contains(){return false}},
        setAttribute(){},removeAttribute(){}});
      return nodes.get(id);
    },querySelectorAll(){return [];}
  };
  const window={scrollTo(){},KidscadeGame:{result(value){results.push(value);}}};
  const api=new Function('document','window','localStorage','clearTimeout','setTimeout',
    'return '+script.slice(0,cut).trimStart()+
    'return {state,scenarios,makeAssignment,precipitationField,precipitationAt,precipitationReadings,precipitationSvg,regionIndex,comparisonRegions,renderForecastEvidence,renderPrecipitation,renderVerify,renderLiveData,regionClick,finish};})();'
  )(document,window,{getItem(){return null},setItem(){}},()=>{},()=>{});
  const keys=['north','central','south','jeju'];
  for(const base of api.scenarios) for(let variant=0;variant<3;variant++){
    const wet=base.radar!=='clear',s=api.makeAssignment(base,variant,wet?'precip':'warm');
    const i=api.regionIndex(s),morning=api.precipitationReadings(s,3);
    for(let hour=0;hour<=9;hour++){
      const values=api.precipitationReadings(s,hour),f=api.precipitationField(s,hour);
      assert.equal(values.length,4);
      assert.ok(values.every(x=>Number.isFinite(x)&&x>=0&&x<=36));
      assert.ok(wet?!!f:values.every(x=>x===0));
      assert.ok(!api.precipitationSvg(s,hour,true).includes('NaN'));
      if(f){
        assert.equal(api.precipitationAt(f,f.x,f.y),f.peak);
        assert.equal(api.precipitationAt(f,f.x+f.rx,f.y),0);
      }
    }
    if(wet){
      assert.ok(api.precipitationReadings(s,6)[i]>0);
      assert.ok(api.precipitationReadings(s,9)[i]>0);
      assert.ok(Math.max(...morning)>0);
      assert.deepEqual(api.comparisonRegions(s),keys.filter((_,j)=>morning[j]===Math.max(...morning)));
      assert.notEqual(api.precipitationField(s,0).x+api.precipitationField(s,0).y,api.precipitationField(s,9).x+api.precipitationField(s,9).y);
    }
    Object.assign(api.state,{scenario:s,choice:{weather:s.weather,trend:s.trend,advice:s.advice},
      line:2,mapResults:{},alertStars:3,completed:false,tab:'radar'});
    api.renderForecastEvidence();
    const evidence=document.getElementById('forecastEvidenceRows').innerHTML;
    assert.ok(evidence.includes('10:00')&&!evidence.includes('13:00')&&!evidence.includes('16:00'));
    api.renderPrecipitation(s,3);
    assert.ok(document.getElementById('precipStations').innerHTML.includes(morning[i].toFixed(1)));
    api.renderLiveData();
    assert.ok(document.getElementById('liveDataTitle').textContent.includes(wet?'강수':'기온'));
    for(let step=0;step<4;step++){
      api.state.verifyStep=step;api.renderVerify();
      assert.ok(document.getElementById('verifyReading').innerHTML.includes(api.precipitationReadings(s,[0,3,6,9][step])[i].toFixed(1)));
    }
    for(const key of api.comparisonRegions(s)){
      api.state.mapResults={};api.regionClick({dataset:{region:key}});
      assert.equal(api.state.mapResults[2],true);
    }
    api.state.mapResults={1:true,2:true,3:true};
    results.length=0;api.finish();api.finish();
    assert.equal(results.length,1);assert.equal(results[0].score,100);
  }
});


test('Weathercaster wind direction, speed and precipitation steering are consistent', () => {
  const html=read('games/high_weathercaster_simulator/index.html');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const cut=script.indexOf('document.querySelectorAll(".tab").forEach(function(b){b.addEventListener');
  assert.ok(cut>0);
  const nodes=new Map(), results=[];
  const document={getElementById(id){
    if(!nodes.has(id))nodes.set(id,{textContent:'',innerHTML:'',style:{},children:[],
      classList:{add(){},remove(){},toggle(){},contains(){return false}},
      setAttribute(){},removeAttribute(){}});
    return nodes.get(id);
  },querySelectorAll(){return [];}};
  const window={scrollTo(){},KidscadeGame:{result(v){results.push(v);}}};
  const api=new Function('document','window','localStorage','clearTimeout','setTimeout',
    'return '+script.slice(0,cut).trimStart()+
    'return {state,scenarios,makeAssignment,windReading,windReadings,windVector,windName,windSvg,steeringDisplacement,precipitationField,regionIndex,comparisonRegions,renderWindStations,renderLiveData,renderForecastEvidence,renderVerify,regionClick,finish};})();'
  )(document,window,{getItem(){return null},setItem(){}},()=>{},()=>{});
  const keys=['north','central','south','jeju'];
  assert.equal(api.windName(270),'서풍');
  assert.ok(api.windVector(270).x>0.99);
  assert.ok(api.windVector(0).y>0.99);
  assert.ok(api.windVector(180).y<-.99);
  for(const base of api.scenarios) for(let v=0;v<3;v++){
    const s=api.makeAssignment(base,v,'wind'),i=api.regionIndex(s);
    assert.notEqual(api.windReading(s,0,i).speed,api.windReading(s,6,i).speed);
    for(let hour=0;hour<=9;hour++){
      const w=api.windReadings(s,hour);
      assert.equal(w.length,4);
      assert.ok(w.every(x=>Number.isFinite(x.speed)&&x.speed>=0&&x.speed<=30&&x.dir>=0&&x.dir<360));
      assert.ok(!api.windSvg(s,hour).includes('NaN'));
      if(s.radar==='west'||s.radar==='snow'){
        const f=api.precipitationField(s,hour),d=api.steeringDisplacement(s,hour);
        assert.equal(f.x,125+d.x);
        assert.equal(f.y,(s.radar==='snow'?77:145)+d.y);
        if(hour>0)assert.ok(f.x>api.precipitationField(s,hour-1).x);
      }
    }
    const speeds=api.windReadings(s,3).map(w=>w.speed), max=Math.max(...speeds);
    const accepted=keys.filter((_,j)=>speeds[j]===max);
    assert.deepEqual(api.comparisonRegions(s),accepted);
    Object.assign(api.state,{scenario:s,choice:{weather:s.weather,trend:s.trend,advice:s.advice},
      line:2,mapResults:{},alertStars:3,completed:false,tab:'wind'});
    api.renderWindStations(s,3);
    assert.equal(document.getElementById('precipBoard').hidden,false);
    assert.ok(document.getElementById('precipStations').innerHTML.includes(max.toFixed(1)+' m/s'));
    api.renderForecastEvidence();
    assert.ok(document.getElementById('forecastEvidenceRows').innerHTML.includes('m/s'));
    api.renderLiveData();
    assert.ok(document.getElementById('liveDataTitle').textContent.includes('바람'));
    for(let step=0;step<4;step++){
      api.state.verifyStep=step;api.renderVerify();
      assert.ok(document.getElementById('verifyReading').innerHTML.includes(api.windReading(s,[0,3,6,9][step],i).speed.toFixed(1)+' m/s'));
    }
    for(const key of accepted){
      api.state.mapResults={};api.regionClick({dataset:{region:key}});
      assert.equal(api.state.mapResults[2],true);
    }
    api.state.mapResults={1:true,2:true,3:true};
    results.length=0;api.finish();api.finish();
    assert.equal(results.length,1);assert.equal(results[0].score,100);
  }
});


test('Weathercaster newsroom career and producer controls preserve individual broadcast scoring', () => {
  const html=read('games/high_weathercaster_simulator/index.html');
  const script=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const cut=script.indexOf('document.querySelectorAll(".tab").forEach(function(b){b.addEventListener');
  assert.ok(cut>0);
  const nodes=new Map(),results=[];
  function node(id){
    const classes=new Set(), n={id,textContent:'',innerHTML:'',style:{},children:[],
      classList:{add(k){classes.add(k)},remove(k){classes.delete(k)},contains(k){return classes.has(k)},toggle(k,force){if(force===undefined)force=!classes.has(k);if(force)classes.add(k);else classes.delete(k);return force}},
      setAttribute(){},removeAttribute(){},querySelector(q){return node(id+q)},querySelectorAll(){return []}};
    return n;
  }
  function get(id){if(!nodes.has(id))nodes.set(id,node(id));return nodes.get(id)}
  const document={getElementById:get,querySelector:get,querySelectorAll(q){return q==='.screen'?['observe','forecast','live','verify','result'].map(get):[]}};
  const window={scrollTo(){},KidscadeGame:{result(v){results.push(v)}}};
  const api=new Function('document','window','localStorage','clearTimeout','setTimeout',
    'return '+script.slice(0,cut).trimStart()+
    'return {state,careerEvaluation,recordCareer,reset,pickScenario,graphicReady,selectGraphic,graphicContent,renderProducer,regionClick,startLive,nextLine,finish,comparisonRegions,show,effectiveCamera,selectCamera,broadcastMapOverlay,lines};})();'
  )(document,window,{getItem(){return null},setItem(){}},()=>{},()=>{});
  const evaluate=scores=>api.careerEvaluation(scores.map(score=>({score})));
  assert.equal(evaluate([]).trust,null);
  assert.equal(evaluate([100,100]).rank,'신입 캐스터');
  assert.equal(evaluate([100,85,70]).rank,'메인 기상캐스터');
  assert.equal(evaluate([100,84,70]).rank,'지역 방송 캐스터');
  assert.equal(evaluate([100,100,69]).rank,'지역 방송 캐스터');
  assert.equal(evaluate([70,70,70]).rank,'지역 방송 캐스터');
  assert.equal(evaluate([70,70,69]).rank,'신입 캐스터');
  assert.equal(evaluate([100,85,70]).done,true);
  api.pickScenario(); api.reset();
  const seen=new Set();
  for(let shift=1;shift<=3;shift++){
    const st=api.state,s=st.scenario;
    assert.equal(st.assignment,shift);
    assert.equal(st.career.length,shift-1);
    assert.ok(!seen.has(s.id));seen.add(s.id);
    api.reset();assert.equal(st.assignment,shift);
    st.choice={weather:s.weather,trend:s.trend,advice:s.advice};
    api.startLive();
    assert.equal(st.line,0);
    assert.equal(api.graphicReady(),true);
    assert.equal(api.effectiveCamera(),'anchor');
    assert.ok(get('broadcastStage').classList.contains('camera-anchor'));
    assert.equal(api.selectCamera('wide'),true);
    assert.ok(get('broadcastStage').classList.contains('camera-wide'));
    assert.equal(api.selectCamera('auto'),true);
    assert.equal(api.selectCamera('invalid'),false);
    st.alertDone=true;st.alertStars=3;
    api.nextLine();assert.equal(st.line,1);
    for(let line=1;line<=3;line++){
      const good=[null,'forecast','data','safety'][line];
      const wrong=good==='forecast'?'safety':'forecast';
      assert.equal(api.graphicReady(),false);
      assert.equal(api.effectiveCamera(),line===2?'map':'wide');
      assert.equal(api.broadcastMapOverlay(),'');
      assert.equal(api.selectGraphic(wrong),false);
      assert.equal(get('broadcastOverlay').innerHTML,'');
      assert.equal(get('onairGraphic').hidden,true);
      api.nextLine();assert.equal(st.line,line);
      get('alertModal').classList.add('show');
      assert.equal(api.selectGraphic(good),false);
      assert.equal(api.selectCamera('map'),false);
      get('alertModal').classList.remove('show');
      assert.equal(api.selectGraphic(good),true);
      assert.equal(get('onairGraphic').hidden,false);
      assert.ok(get('productionChecklist').innerHTML.includes('지역 지목 대기'));
      if(line===2){assert.equal((api.broadcastMapOverlay().match(/<text/g)||[]).length,5);assert.ok(!api.broadcastMapOverlay().includes('stroke-dasharray'))}else assert.equal(api.broadcastMapOverlay(),'');
      api.nextLine();assert.equal(st.line,line);
      const region=line===2?api.comparisonRegions(s)[0]:s.region;
      api.regionClick({dataset:{region}});
      assert.equal(st.mapResults[line],true);
      assert.equal(st.mapSelections[line],region);
      assert.ok(get('broadcastOverlay').innerHTML.includes('stroke-dasharray'));
      assert.ok(get('productionChecklist').innerHTML.includes('지역 지목 완료'));
      assert.equal(api.selectCamera('anchor'),true);
      assert.ok(get('broadcastStage').classList.contains('camera-anchor'));
      assert.equal(api.selectCamera('auto'),true);
      if(line===2){
        assert.ok(api.graphicContent('data').includes('10:00'));
        assert.ok(api.lines()[2].text.includes('오전 10시'));
        assert.equal(get('lowerThird').textContent,api.lines()[2].text);
        assert.ok(api.lines()[2].text.includes('입니다.'));
      }
      api.nextLine();
      if(line<3)assert.equal(st.line,line+1);
      else {assert.ok(get('verify').classList.contains('active'));assert.ok(get('signoffText').textContent.includes('지금까지 키즈케이드 날씨였습니다.'));}
    }
    api.finish();api.finish();
    assert.equal(results.length,shift);
    assert.equal(results.at(-1).score,100);
    assert.equal(st.career.length,shift);
    assert.equal(api.recordCareer(100),false);
    assert.equal(api.selectGraphic('forecast'),false);
    assert.equal(api.selectCamera('map'),false);
    assert.equal(api.careerEvaluation(st.career).trust,100);
    if(shift<3)assert.equal(get('againBtn').textContent,'다음 방송 출근 →');
    else {
      assert.equal(api.careerEvaluation(st.career).rank,'메인 기상캐스터');
      assert.equal(get('againBtn').textContent,'새로운 3회 근무 과정 →');
    }
    api.reset();
  }
  assert.equal(api.state.assignment,1);
  assert.equal(api.state.career.length,0);
  assert.equal(results.length,3);
  assert.ok(!seen.has(api.state.scenario.id));
});


test('Weathercaster standalone Chrome broadcast smoke test', (t) => {
  const chrome=['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(p=>fs.existsSync(p));
  if(!chrome){t.skip('No local Chrome or Chromium');return;}
  const os=require('node:os'),cp=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'kc-weathercaster-'));
  const html=read('games/high_weathercaster_simulator/index.html');
  const boot='<script>window.__weatherResults=[];window.KidscadeGame={result:function(v){window.__weatherResults.push(v)}};</script>';
  // The actual game HTML/CSS and inline script are loaded; platform scripts are
  // replaced by a local SDK spy. This is a standalone UI audit, not login/audio testing.
  const hook=String.raw`
    (function(){
      const $=id=>document.getElementById(id);
      const q=s=>document.querySelector(s);
      const check=(v,msg)=>{if(!v)throw Error(msg)};
      const click=id=>$(id).click();
      const active=id=>$(id).classList.contains('active');
      const shown=id=>getComputedStyle($(id)).display!=='none';
      try{
        click('startBtn');
        ['radar','temperature','wind','air'].forEach(tab=>q('.tab[data-tab="'+tab+'"]').click());
        $('obsTimeline').value=$('obsTimeline').max;
        $('obsTimeline').dispatchEvent(new Event('input',{bubbles:true}));
        check(!$('toForecast').disabled,'observation gate');
        click('toForecast');check(active('forecast'),'forecast screen');
        ['weather','trend','advice'].forEach(group=>q('.options[data-group="'+group+'"] .option').click());
        click('toLive');check(active('live'),'studio screen');
        check($('broadcastStage').classList.contains('camera-anchor'),'auto intro camera');
        q('[data-camera="wide"]').click();
        const map=q('.stage .studio-map'),caster=q('.stage .presenter'),caption=$('lowerThird');
        const a=map.getBoundingClientRect(),b=caster.getBoundingClientRect(),c=caption.getBoundingClientRect();
        check(a.width>100&&b.width>30&&a.right<=b.left+1,'wide camera map/caster do not overlap');
        check(c.top>=Math.max(a.bottom,b.bottom)-1,'caption below monitor');
        q('[data-camera="map"]').click();check(getComputedStyle(caster).display==='none','map camera');
        q('[data-camera="auto"]').click();click('nextLine');
        ['forecast','data','safety'].forEach((kind,line)=>{
          q('[data-graphic="'+(kind==='forecast'?'safety':'forecast')+'"]').click();
          check(!shown('onairGraphic'),'wrong graphic stays off air');
          q('[data-graphic="'+kind+'"]').click();
          check(shown('onairGraphic'),'correct graphic goes on air');
          if(kind==='data')check($('broadcastOverlay').querySelectorAll('text').length===5,'four station values plus unit');
          q('.region[data-region="central"]').click();
          check($('broadcastOverlay').querySelector('circle'),'selected point marked');
          click('nextLine');
          if($('alertModal').classList.contains('show')){
            for(let step=0;step<3;step++){
              q('#alertOptions button[data-correct="true"]').click();
              check(!$('emergencyNext').disabled,'alert feedback gate');
              click('emergencyNext');
            }
            check(!$('alertModal').classList.contains('show'),'alert closed');
          }
        });
        check(active('verify'),'verification screen');
        for(let i=0;i<4;i++)click('advanceTime');
        check(active('result'),'result screen');
        check(window.__weatherResults.length===1,'one SDK result');
        click('reviewBtn');check(active('observe'),'review screen');
        click('toForecast');check(active('result'),'review returns to result');
        check(window.__weatherResults.length===1,'review does not resubmit');
        document.documentElement.dataset.weatherBrowserAudit='pass';
      }catch(err){document.documentElement.dataset.weatherBrowserAudit='fail';document.documentElement.dataset.weatherBrowserError=err.message;}
    })();
  `;
  const page=html.replace(/<script\b[^>]*\bsrc\s*=\s*["'][^"']+["'][^>]*>\s*<\/script>/gi,'')
    .replace('</head>',boot+'</head>').replace('</body>','<script>'+hook+'</script></body>');
  try{
    const file=path.join(dir,'weathercaster.html');fs.writeFileSync(file,page);
    for(const size of ['1280,800','520,900']){
      const run=cp.spawnSync(chrome,['--headless=new','--no-sandbox','--disable-dev-shm-usage','--disable-background-networking',
        '--no-first-run','--user-data-dir='+path.join(dir,'profile-'+size),'--window-size='+size,
        '--dump-dom','--virtual-time-budget=1800','file://'+file],{encoding:'utf8',timeout:25000,maxBuffer:4*1024*1024});
      assert.ifError(run.error);
      assert.equal(run.status,0,'Chrome exit '+size);
      const opening=run.stdout.match(/<html\b[^>]*>/i)?.[0]||'';
      assert.match(opening,/data-weather-browser-audit="pass"/,'Chrome '+size+' '+opening);
    }
  }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
