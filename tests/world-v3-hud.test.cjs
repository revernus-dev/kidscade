const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');

const root=path.resolve(__dirname,'..');
const read=rel=>fs.readFileSync(path.join(root,rel),'utf8');
const html=read('world-v3/kidscade-world.html');
const runtime=read('world-v3/kidscade-world-v3.js');
const avatar=read('avatar-integration.js');
const integration=read('life-world-integration.js');
const garden=read('garden.js');
const index=read('index.html');
const indexBase=read('index_base.html');

test('avatar customize action lives inside the avatar preview and the world entry stays retired',()=>{
  assert.match(indexBase,/id="avatar-plaza-preview"[\s\S]*id="avatar-open-btn"[\s\S]*<\/div>/);
  assert.match(indexBase,/avatar-preview-edit/);
  assert.doesNotMatch(indexBase,/id="btn-open-shop"|data-open-life-world|씨앗 월드/);
  assert.match(avatar,/function ensurePreviewEditButton/);
  assert.match(avatar,/z-index:80/);
  assert.match(avatar,/button\.textContent !== '👕 꾸미기'\) button\.textContent = '👕 꾸미기'/);
  assert.match(avatar,/button\.setAttribute\('aria-label','내 캐릭터 꾸미기'\)/);
});

test('Seed World uses the compact survival HUD instead of the old debug panels',()=>{
  assert.match(html,/id="helpBtn"/);
  assert.match(html,/class="orbHud health"/);
  assert.match(html,/class="orbHud hunger"/);
  assert.match(html,/id="quickbar"/);
  for(const slot of ['hand','axe','pick','bag','pet'])assert.match(html,new RegExp('data-quick="'+slot+'"'));
  assert.match(html,/id="statusClock"/);
  assert.match(html,/id="coinCount"/);
  assert.match(html,/id="seedCount"/);
  assert.match(html,/id="worldMailChip"/);
  assert.match(html,/id="worldTaskChip"/);
  assert.match(html,/seed-world-meta\.js\?v=1/);
  assert.doesNotMatch(html,/class="hud"/);
  assert.doesNotMatch(html,/id="close"/);
});

test('Seed World loading board reports real stages and defers noncritical warmup',()=>{
  for(const id of ['loadingStatus','loadingPercent','loadingFill','loadingDetail'])assert.match(html,new RegExp('id="'+id+'"'));
  for(const step of ['save','terrain','town','home','ready'])assert.match(html,new RegExp('data-loading-step="'+step+'"'));
  assert.match(html,/role="progressbar"/);
  assert.match(html,/game-avatar-bridge/);
  assert.doesNotMatch(html,/avatar-studio\.html/);
  assert.match(runtime,/function setLoadingProgress\(percent,status='',detail=''\)/);
  assert.match(runtime,/new THREE\.LoadingManager\(\)/);
  assert.match(runtime,/function warmAvatarRuntime\(\)/);
  assert.match(runtime,/function scheduleBackgroundWorldWarmup\(\)/);
  assert.match(runtime,/requestIdleCallback/);
  assert.match(runtime,/ensurePetsBuilt\(\)/);
  assert.doesNotMatch(runtime,/await buildPets\(\);\n  updateHomesteadVisuals/);
  assert.match(runtime,/setLoadingProgress\(100,'준비 완료!'/);
  assert.match(runtime,/initialLevel:devState\(\)\.houseLevel/);
  assert.match(runtime,/streamingStatus\(\)/);
  assert.match(runtime,/cityRuntime\?\.streamingStatus/);
  assert.match(runtime,/await cityRuntime\?\.warmDecor\?\.\(\)/);
});

test('Seed World radial menu keeps tools immediate and groups 생활 navigation without covering the HUD',()=>{
  assert.match(html,/id="radialMenu"/);
  assert.match(html,/id="radialContext"/);
  for(const action of ['bag','map','tasks','people','pets','life','catalog','settings'])assert.match(html,new RegExp('data-radial-action="'+action+'"'));
  assert.match(html,/Q · Tab 길게 · 모바일 행동 길게/);
  assert.match(runtime,/const RADIAL_ACTIONS=\{/);
  assert.match(runtime,/function openRadialMenu\(\)/);
  assert.match(runtime,/function closeRadialMenu\(focus=true\)/);
  assert.match(runtime,/function radialContextState\(\)/);
  assert.match(runtime,/label:near\.label\|\|'행동'/);
  assert.match(runtime,/function residentsPanel\(\)/);
  assert.match(runtime,/function radialLifePanel\(\)/);
  assert.match(runtime,/function radialSettingsPanel\(\)/);
  assert.match(runtime,/key==='q'/);
  assert.match(runtime,/e\.key==='Tab'/);
  assert.match(runtime,/mobileInteractLong=true;openRadialMenu\(\)/);
  assert.match(runtime,/if\(!mobileInteractLong&&!radialMenu\?\.classList\.contains\('open'\)\)doInteract\(\)/);
});

test('Seed World quickbar has real equipment, durability, inventory and pet switching',()=>{
  assert.match(runtime,/p\.equippedTool=/);
  assert.match(runtime,/function setEquippedTool/);
  assert.match(runtime,/function requireEquippedTool/);
  assert.match(runtime,/requireEquippedTool\(item\)/);
  assert.match(runtime,/requireEquippedTool\('pick'\)/);
  assert.match(runtime,/\{1:'hand',2:'axe',3:'pick',4:'bag',5:'pet'\}/);
  assert.match(runtime,/data-pet-quick/);
  assert.match(runtime,/inventoryPanel\(\)/);
  assert.match(runtime,/healthLiquid\.style\.height/);
  assert.match(runtime,/hungerLiquid\.style\.height/);
  assert.match(runtime,/axeDur\.style\.width/);
  assert.match(runtime,/pickDur\.style\.width/);
  assert.match(runtime,/function mailboxPanel/);
  assert.match(runtime,/function dailyLifePanel/);
  assert.match(runtime,/function trophyPanel/);
  assert.match(runtime,/function cosmeticShopPanel/);
  assert.match(runtime,/function worldMapPanel/);
  assert.match(runtime,/name:'game-mailbox'/);
  assert.match(runtime,/Meta\?\.recordExplore/);
  assert.match(runtime,/worldMailChip\?\.addEventListener\('click',mailboxPanel\)/);
  assert.match(runtime,/worldTaskChip\?\.addEventListener\('click',dailyLifePanel\)/);
  assert.match(runtime,/Bridge\?\.spendSeeds/);
  assert.match(integration,/function syncWorldEntryStatus/);
  assert.match(integration,/pendingMail/);
  assert.match(integration,/ripeCropCount/);
});

test('hidden avatar runtimes are silenced while games or Seed World are active',()=>{
  assert.doesNotMatch(runtime,/avatarRuntimeFrame/);
  assert.match(runtime,/KidscadeGameAvatar\?\.ready/);
  assert.match(avatar,/function externalGameActive/);
  assert.match(avatar,/kidscade-life-world-overlay/);
  assert.match(avatar,/game-modal/);
  assert.match(avatar,/function silenceStudioMedia/);
  assert.match(avatar,/setPreviewSuspended\(blocked\)/);
});

test('Seed World HUD release keeps runtime and overlay cache versions aligned',()=>{
  assert.match(html,/touch-interaction-guard\.js\?v=2/);
  const runtimeVersion=html.match(/kidscade-world-v3\.js\?v=(\d+)/)?.[1];
  const integrationVersion=integration.match(/world-v3\/kidscade-world\.html\?v=(\d+)/)?.[1];
  assert.ok(runtimeVersion,'world-v3 HTML must version its runtime');
  assert.equal(integrationVersion,runtimeVersion,'world overlay and runtime cache versions must stay aligned');
  assert.match(garden,/document\.currentScript/);
  assert.match(garden,/writeScript\('avatar-integration\.js'\)/);
  assert.doesNotMatch(garden,/writeScript\('life-world-integration\.js'\)/);
  assert.doesNotMatch(garden,/world-v3-homestead-v\d+/);
  assert.match(index,/main-bootstrap\.js\?v=[^\"']+/);

  const moduleSource=runtime.replace(/^import .*$/gm,'').replace(/^export /gm,'');
  const moduleCheck=spawnSync(process.execPath,['--check'],{input:moduleSource,encoding:'utf8'});
  assert.equal(moduleCheck.status,0,moduleCheck.stderr||moduleCheck.stdout);
  for(const src of [avatar,integration,garden]){
    const check=spawnSync(process.execPath,['--check'],{input:src,encoding:'utf8'});
    assert.equal(check.status,0,check.stderr||check.stdout);
  }
});
