const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const gameDir = path.join(root, 'games', 'job_bogle_bunsik');
const html = fs.readFileSync(path.join(gameDir, '보글보글 분식집.html'), 'utf8');
const rootEntry = fs.readFileSync(path.join(root, '보글보글 분식집.html'), 'utf8');
const css = fs.readFileSync(path.join(gameDir, 'bunsik-kitchen.css'), 'utf8');
const js = fs.readFileSync(path.join(gameDir, 'bunsik-kitchen.js'), 'utf8');
const catalog = JSON.parse(fs.readFileSync(path.join(root, 'data', 'games.json'), 'utf8'));
const game = catalog.games.find(g => g.id === 'job_bogle_bunsik');

test('Bunsik Kitchen v33 keeps the 3D kitchen visually dominant', () => {
  assert.match(html, /bunsik-kitchen\.css\?v=39/);
  assert.match(html, /bunsik-kitchen\.js\?v=39/);
  assert.match(html, /class="customer-orders"/);
  assert.match(html, /class="pot-world-labels"/);
  assert.match(html, /class="context-panel"/);
  assert.doesNotMatch(html, /class="selected-help"/);
  assert.doesNotMatch(html, /class="tray-btn/);
  assert.doesNotMatch(html, /data-action="water"/);
  assert.match(css, /\.order-ticket/);
  assert.match(css, /\.pot-tag/);
  assert.match(css, /\.serve-drag/);
});

test('Bunsik Kitchen module parses as JavaScript', () => {
  const result = spawnSync(process.execPath, ['--input-type=module', '--check'], {input:js,encoding:'utf8'});
  assert.equal(result.status, 0, result.stderr || result.stdout || 'Bunsik Kitchen syntax check failed');
});

test('Bunsik Kitchen v33 connects expanded food, kitchen, service, and hall assets', () => {
  assert.match(js, /const ULTIMATE_FOOD=/);
  assert.match(js, /root:ULTIMATE_FOOD/);
  assert.match(js, /attachModel\(holder,root,file,size/);
  assert.match(js, /extractor-hood\.glb/);
  assert.match(js, /wall-knife-rack\.glb/);
  assert.match(js, /udon\.glb/);
  assert.match(js, /can-fridge\.glb/);
  assert.match(js, /bottles\.glb/);
  assert.match(js, /chopsticks\.glb/);
  assert.match(js, /this\.loadModel\(info\.root\|\|FOOD,info\.model,.28\)/);
});

test('context actions are tied to nearby physical stations instead of instant pot actions', () => {
  assert.match(js, /function updateActionButtons\(\)/);
  assert.match(js, /n\?\.type==='fridge'/);
  assert.match(js, /n\?\.type==='sink'/);
  assert.match(js, /n\?\.type==='pot'/);
  assert.match(js, /dataset\.pick/);
  assert.match(js, /pickIngredient\(id\)/);
  assert.doesNotMatch(js, /const actionKeys=\{Digit1:/);
});

test('plating animates into a meal carried by the player', () => {
  assert.match(js, /makeServiceStation\(\)/);
  assert.match(js, /ramen\.glb/);
  assert.match(js, /animatePlate\(index,onDone\)/);
  assert.match(js, /p\.plating=true/);
  assert.match(js, /state\.tray=\{orderId,recipeId:recipe\.id[\s\S]*ready:false/);
  assert.match(js, /const meal=\{kind:'meal'/);
  assert.match(js, /setHeldItem\(meal\)/);
  assert.match(js, /kitchen\.setTrayMeal\(false\)/);
});

test('serving is now a direct carry interaction at the service counter', () => {
  assert.match(html, /id="heldStatus"/);
  assert.match(js, /function serveHeldMeal\(\)/);
  assert.match(js, /state\.heldItem\?\.kind==='meal'/);
  assert.match(js, /type:'service'/);
  assert.match(js, /if\(n\.type==='service'\)\{serveHeldMeal\(\);return\}/);
  assert.match(js, /animateServe\(slot,onDone\)/);
  assert.match(js, /kitchen\.beginDining\(order\.id,\{\.\.\.mealMeta,combo:streak\.combo,earned:totalEarned\}\)/);
  assert.match(css, /\.serve-drag\{display:none!important/);
});

test('order rendering declares potIndex locally before receipt rendering', () => {
  assert.match(js, /const r=recipeById\(o\.recipeId\),d=document\.createElement\('button'\),potIndex=potIndexForOrder\(o\.id\);d\.type='button';/);
  assert.doesNotMatch(js, /d\.type='button',potIndex=potIndexForOrder/);
});

test('orders are receipt-style tickets with printer and completion feedback', () => {
  assert.match(js, /className='order-ticket '/);
  assert.match(js, /ticket-brand/);
  assert.match(js, /ticket-no/);
  assert.match(js, /ticket-row/);
  assert.match(js, /조리 힌트/);
  assert.match(js, /orderWaitState\(o\.patience\)/);
  assert.match(js, /ticket\.classList\.add\('served'\)/);
  assert.match(css, /\.order-ticket\{/);
  assert.match(css, /@keyframes receiptPrint/);
  assert.match(css, /\.ticket-stamp/);
  assert.match(css, /@keyframes stampIn/);
  assert.match(css, /\.order-ticket\.urgent/);
  assert.doesNotMatch(js, /className='order-card'/);
});

test('burners unlock gradually so the first shift starts readable', () => {
  assert.match(js, /function activePotCount\(\)/);
  assert.match(js, /state\.served>=6\?4:state\.served>=3\?3:2/);
  assert.match(js, /if\(index>=activePotCount\(\)\)/);
  assert.match(js, /v\.actionTile\.visible=!locked/);
  assert.match(js, /새 화구 OPEN!/);
});

test('ramen gameplay still keeps recipe, timing, burning and safe discards', () => {
  assert.match(js, /function addToPot/);
  assert.match(js, /function identifyRecipe/);
  assert.match(js, /function qualityFor/);
  assert.match(js, /p\.noodleTime>16\.5/);
  assert.match(js, /function requestDiscard/);
  assert.match(js, /trayDiscardArmedUntil/);
  assert.match(js, /한 번 더 눌러 쟁반 비우기/);
  for (const id of ['egg','green','cheeseEgg']) assert.match(js, new RegExp("id:'"+id+"'"));
});

test('Bunsik Kitchen reuses existing food, restaurant, customer and tray assets', () => {
  const required = [
    'assets/game/food/egg.glb',
    'assets/game/food/leek.glb',
    'assets/game/food/cheese-cut.glb',
    'assets/game/3d/interiors/charming-kitchen-set/stove.glb',
    'assets/game/3d/interiors/charming-kitchen-set/extractor-hood.glb',
    'assets/game/3d/interiors/charming-kitchen-set/wall-knife-rack.glb',
    'assets/game/3d/interiors/charming-kitchen-set/kettle.glb',
    'assets/game/3d/interiors/charming-kitchen-set/wall-cabinet-straight.glb',
    'assets/game/3d/interiors/charming-kitchen-set/wall-cabinet-single.glb',
    'assets/game/3d/interiors/charming-kitchen-set/wall-shelf-kitchen.glb',
    'assets/game/3d/interiors/charming-kitchen-set/red-mug.glb',
    'assets/game/3d/interiors/charming-kitchen-set/blue-mug.glb',
    'assets/game/3d/interiors/charming-kitchen-set/spoon.glb',
    'assets/game/3d/interiors/charming-kitchen-set/spatula.glb',
    'assets/game/3d/interiors/charming-kitchen-set/oven-glove.glb',
    'assets/game/3d/interiors/charming-kitchen-set/kitchen-knife.glb',
    'assets/game/3d/interiors/charming-kitchen-set/container-kitchen-a.glb',
    'assets/game/3d/interiors/charming-kitchen-set/container-kitchen-b.glb',
    'assets/game/3d/interiors/charming-kitchen-set/papertowel-holder.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/ramen.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/udon.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/bottles.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/can-fridge.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/wall-with-shelves.glb',
    'assets/game/3d/interiors/modular-sushi-restaurant-kit/bottle.glb',
    'assets/game/3d/bakery/interior/cash-register.glb',
    'assets/game/3d/bakery/interior/pricing-card.glb',
    'assets/game/3d/bakery/restaurant-bits/menu.glb',
    'assets/game/3d/bakery/restaurant-bits/jar-a-large.glb',
    'assets/game/3d/food/ultimate-food-pack/egg.glb',
    'assets/game/3d/food/ultimate-food-pack/chopsticks.glb',
    'assets/game/3d/bakery/interior/serving-tray.glb',
    'assets/game/characters/people/character-female-b.glb',
    'assets/game/characters/people/character-male-a.glb',
    'assets/game/npcs/glTF/Casual_Female.gltf',
    'assets/game/npcs/glTF/Casual_Male.gltf',
    'assets/avatar-v4/seed-pair.png'
  ];
  for (const rel of required) assert.ok(fs.existsSync(path.join(root,rel)), 'missing asset: '+rel);
  assert.match(js, /const BAKERY=/);
  assert.match(js, /CUSTOMER_MODELS/);
  assert.match(js, /const NPCS=/);
  assert.match(js,/KidscadeGameAvatar\?\.tile/);
  assert.match(js, /makeCuteCook\('player'\)/);
  assert.match(js, /makeCuteCook\('helper'\)/);
  assert.match(js, /paintCuteCook\(/);
});

test('catalog and compatibility entry publish v33', () => {
  assert.ok(game);
  assert.equal(game.href, 'games/job_bogle_bunsik/보글보글 분식집.html?v=39');
  assert.equal(game.difficulty, 'easy');
  assert.match(rootEntry, /games\/job_bogle_bunsik\/bunsik-kitchen\.css\?v=39/);
  assert.match(rootEntry, /games\/job_bogle_bunsik\/bunsik-kitchen\.js\?v=39/);
  assert.match(rootEntry, /"three":"assets\/vendor\/three-r160\/three\.module\.js"/);
});

test('Bunsik Kitchen build script publishes v39', () => {
  const build=fs.readFileSync(path.join(root,'scripts','bunsik-kitchen-build.cjs'),'utf8');
  assert.match(build,/\?v=39/);
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  assert.match(pkg.scripts.build,/bunsik-kitchen-build\.cjs/);
});




test('Bunsik Kitchen v33 adds a PlateUp-style prep phase and movable layout stations', () => {
  assert.match(html, /id="prepBar" class="prep-bar hidden"/);
  assert.match(html, /id="openShopBtn"/);
  assert.match(html, /id="stationHint"/);
  assert.match(js, /phase:'idle'/);
  assert.match(js, /function beginService\(\)/);
  assert.match(js, /state\.phase='prep'/);
  assert.match(js, /state\.phase='service'/);
  assert.match(js, /makeLayoutStation\(/);
  assert.match(js, /pointerDown\(e\)/);
  assert.match(js, /pointerMove\(e\)/);
  assert.match(js, /Math\.round\(p\.x\*2\)\/2/);
  assert.match(css, /\.prep-bar\{/);
  assert.match(css, /\.layout-mode #gameCanvas/);
});

test('Bunsik Kitchen v33 uses committed CC0 assets for the physical kitchen sources', () => {
  const required = [
    'assets/game/3d/bakery/restaurant-bits/kitchencounter-sink.glb',
    'assets/game/3d/bakery/restaurant-bits/fridge-a.glb',
    'assets/game/3d/bakery/restaurant-bits/dishrack-plates.glb',
    'assets/game/3d/bakery/restaurant-bits/plate-dirty.glb',
    'assets/game/3d/bakery/interior/basket-a.glb',
    'assets/game/3d/bakery/interior/basket-b.glb'
  ];
  for (const rel of required) assert.ok(fs.existsSync(path.join(root,rel)), 'missing PlateUp-style asset: '+rel);
  assert.match(js, /const BAKERY_BITS=/);
  assert.match(js, /'kitchencounter-sink\.glb'/);
  assert.match(js, /'dishrack-plates\.glb'/);
  assert.match(js, /'plate-dirty\.glb'/);
  assert.match(js, /'basket-a\.glb'/);
  assert.match(js, /'basket-b\.glb'/);
  assert.match(js, /'noodleSource'/);
  assert.match(js, /'soupSource'/);
});

test('Bunsik Kitchen v33 uses cute KIDSCADE cook sprites for player and helper', () => {
  assert.doesNotMatch(js,/school-starter-sheet/);
  assert.match(html,/game-avatar-bridge/);
  assert.match(js, /makeCuteCook\(role='player'\)/);
  assert.match(js, /paintCuteCook\(look,moving=false,faceRight=false/);
  assert.match(js, /makeRoleFloorLabel\('사장'/);
  assert.match(js, /makeRoleFloorLabel\('알바'/);
  assert.match(js, /const apron=look\.role==='player'\?'#d95343':look\.role==='hall'\?'#e5a83d':'#4b8fc7'/);
});

test('Bunsik Kitchen v33 adds player movement and proximity interaction', () => {
  assert.match(html, /id="moveControls"/);
  assert.match(html, /data-move="ArrowUp"/);
  assert.match(html, /data-interact/);
  assert.match(js, /makePlayer\(\)/);
  assert.match(js, /updatePlayer\(dt\)/);
  assert.match(js, /setMoveKey\(code,on\)/);
  assert.match(js, /interactNearest\(\)/);
  assert.match(js, /KeyW/);
  assert.match(js, /KeyE/);
  assert.match(js, /stationDistance\(group\)/);
  assert.match(css, /\.move-controls\{/);
});

test('Bunsik Kitchen v33 turns plates into a reusable washing bottleneck', () => {
  assert.match(html, /id="dishStatus"/);
  assert.match(js, /cleanPlates:3,dirtyPlates:0/);
  assert.match(js, /if\(state\.cleanPlates<=0\)/);
  assert.match(js, /state\.cleanPlates=Math\.max\(0,state\.cleanPlates-1\)/);
  assert.match(js, /function addDirtyPlate\(\)/);
  assert.match(js, /function washOnePlate\(\)/);
  assert.match(js, /state\.dirtyPlates=Math\.max\(0,state\.dirtyPlates-1\)/);
  assert.match(js, /state\.cleanPlates\+=1/);
  assert.match(js, /if\(task\.phase==='toSink'\)[\s\S]*addDirtyPlate\(\)/);
  assert.match(css, /\.dish-stat/);
});

test('Bunsik Kitchen delegates restaurant state to the shared engine', () => {
  assert.match(js, /import \{ RestaurantEngine \} from '\.\.\/shared\/restaurant-engine\.js\?v=1'/);
  assert.match(js, /restaurant=new RestaurantEngine\(/);
  assert.match(js, /restaurant\.recipes\.findExact\(p\.ingredients\)/);
  assert.match(js, /restaurant\.spawnOrder\(/);
  assert.match(js, /restaurant\.orders\.adjustPatience\(/);
  assert.match(js, /totalEarned=sale\.earned\+streak\.bonus/);
  assert.match(js, /restaurant\.serve\(/);
  assert.match(js, /restaurant\.tick\(dt,\{/);
  assert.match(js, /restaurant\.startShift\(/);
  assert.match(js, /restaurant\.stopShift\(\)/);
});


test('Bunsik Kitchen v33 enforces a one-item carry invariant', () => {
  assert.match(js, /heldItem:null/);
  assert.match(js, /function setHeldItem\(item\)/);
  assert.match(js, /if\(state\.heldItem\)\{toast\('한 번에 하나만 들 수 있어요/);
  assert.match(js, /function pickIngredient\(id\)/);
  assert.match(js, /function insertHeldIntoPot\(index\)/);
  assert.match(js, /setHeldItem\(null\)/);
  assert.match(js, /setCarryVisual\(item\)/);
  assert.match(html, /id="heldStatus"/);
  assert.match(css, /\.held-status\{/);
});

test('Bunsik Kitchen v33 tutorial follows the split source route', () => {
  assert.match(js, /싱크대에서 주전자에 물 2컵을 받아/);
  assert.match(js, /면 바구니로 가서 E로 면을 들고/);
  assert.match(js, /스프 바구니에서 스프를 들고/);
  assert.match(js, /토핑 냉장고에서 계란을 꺼내/);
  assert.match(js, /완성 라면을 들고 배식대로 이동해 E로 서빙/);
  assert.match(js, /function recommendedToppingIngredient\(\)/);
});

test('Bunsik Kitchen v33 no longer exposes instant ingredient keyboard shortcuts', () => {
  assert.doesNotMatch(js, /Digit1:'water'/);
  assert.doesNotMatch(js, /Digit2:'noodle'/);
  assert.doesNotMatch(js, /Digit3:'soup'/);
  assert.doesNotMatch(js, /Digit4:'egg'/);
  assert.match(js, /KeyE/);
  assert.match(js, /Space/);
});


test('Bunsik Kitchen v33 makes furniture collision matter during service', () => {
  assert.match(js, /isBlockedPosition\(x,z,pr=/);
  assert.match(js, /layoutPlacementBlocked\(holder,x,z\)/);
  assert.match(js, /this\.potVisuals\.some\(v=>Math\.hypot/);
  assert.match(js, /this\.layoutStations\.some\(s=>s\.group\.visible&&Math\.hypot/);
  assert.match(js, /if\(!this\.isBlockedPosition\(nx,this\.player\.position\.z\)\)/);
  assert.match(js, /if\(!this\.isBlockedPosition\(this\.player\.position\.x,nz\)\)/);
});

test('Bunsik Kitchen v33 lets players recover from a wrong carried item', () => {
  assert.match(js, /function returnHeldAtSource\(ids\)/);
  assert.match(js, /function dropHeldItem\(\)/);
  assert.match(js, /state\.heldItem\.kind==='ingredient'/);
  assert.match(js, /재료 내려놓기/);
  assert.match(js, /heldDiscardArmedUntil/);
  assert.match(js, /state\.heldItem\.name\+'을 정말 버릴까요/);
});

test('Bunsik Kitchen v33 rebalance matches the longer direct-carry loop', () => {
  assert.match(js, /const SHIFT_SECONDS=150;/);
  assert.match(js, /const TARGET_REVENUE=5200;/);
  assert.match(html, /id="time">150</);
  assert.match(html, /id="goal">5,200원</);
});


test('Bunsik Kitchen v33 adds two movable one-slot prep counters', () => {
  assert.match(js, /makePrepCounter\('prepCounterA','조리대 A'/);
  assert.match(js, /makePrepCounter\('prepCounterB','조리대 B'/);
  assert.match(js, /storageSlot=true/);
  assert.match(js, /storedItem=null/);
  assert.match(js, /itemAnchor/);
  assert.match(js, /counter-straight\.glb/);
});

test('Bunsik Kitchen v33 moves items between hand and prep counters without duplication', () => {
  assert.match(js, /function usePrepCounter\(group\)/);
  assert.match(js, /if\(held&&stored\)/);
  assert.match(js, /group\.userData\.storedItem=\{\.\.\.held\}/);
  assert.match(js, /setHeldItem\(null\)/);
  assert.match(js, /const item=\{\.\.\.stored\}/);
  assert.match(js, /group\.userData\.storedItem=null/);
  assert.match(js, /setHeldItem\(item\)/);
});

test('Bunsik Kitchen v33 renders stored prep-counter items in the 3D world', () => {
  assert.match(js, /makeItemSprite\(item\)/);
  assert.match(js, /syncCounterVisual\(group\)/);
  assert.match(js, /group\.userData\.storedItem/);
  assert.match(js, /anchor\.add\(this\.makeItemSprite/);
});

test('Bunsik Kitchen v33 clears prep counters between shifts', () => {
  assert.match(js, /clearPrepCounters\(\)/);
  assert.match(js, /kitchen\.clearPrepCounters\(\)/);
});

test('Bunsik Kitchen v33 exposes generic storage-slot actions in the proximity dock', () => {
  assert.match(js, /n\?\.group\?\.userData\?\.storageSlot/);
  assert.match(js, /function storageLabel\(group\)/);
  assert.match(js, /에 내려놓기/);
  assert.match(js, /집기/);
  assert.match(js, /사용 중/);
});

test('Bunsik Kitchen v33 publishes the automation strategy', () => {
  assert.match(html, /컨베이어\/Grabber 방향/);
  assert.match(html, /id="smartFilterBtn"/);
  assert.match(html, /자동화 장비를 옮기고/);
});


test('Bunsik Kitchen v33 unlocks a helper worker after the first tutorial dish', () => {
  assert.match(html, /id="helperBtn" class="helper-toggle hidden"/);
  assert.match(js, /helperUnlocked:false,helperEnabled:false/);
  assert.match(js, /function unlockHelper\(\)/);
  assert.match(js, /state\.tutorial\.active=false;state\.tutorial\.step=7;state\.spawnClock=0;unlockHelper\(\)/);
  assert.match(js, /알바생 합류!/);
  assert.match(css, /\.helper-toggle\.active/);
});

test('Bunsik Kitchen v33 helper only consumes prepared non-automation counter ingredients', () => {
  assert.match(js, /findHelperTask\(\)/);
  assert.match(js, /counter\.userData\.storageSlot&&!counter\.userData\.automationType&&counter\.userData\.storedItem/);
  assert.match(js, /item\.kind!=='ingredient'/);
  assert.match(js, /helperCanDeliver\(item\.id,p\)/);
  assert.doesNotMatch(js, /helper.*pickIngredient\(/i);
});

test('Bunsik Kitchen v33 reserves counter work to avoid player-worker duplication', () => {
  assert.match(js, /counter\.userData\.reservedBy='helper'/);
  assert.match(js, /group\.userData\.reservedBy==='helper'/);
  assert.match(js, /알바생이 이 조리대 재료를 가지러 오는 중이에요/);
  assert.match(js, /delete task\.counter\.userData\.reservedBy/);
});

test('Bunsik Kitchen v33 helper paths around solid kitchen furniture', () => {
  assert.match(js, /buildHelperPath\(group,approach=/);
  assert.match(js, /this\.isBlockedPosition\(x,z,\.26\)/);
  assert.match(js, /moveHelperPath\(dt\)/);
  assert.match(js, /for\(const \[dx,dz\] of \[\[step,0\],\[-step,0\],\[0,step\],\[0,-step\]\]\)/);
});

test('Bunsik Kitchen v33 helper safely returns or releases carried work', () => {
  assert.match(js, /returnHelperCarry\(\)/);
  assert.match(js, /preferred\?\.visible&&!preferred\.userData\.storedItem/);
  assert.match(js, /this\.setHelperCarry\(null\);return false/);
  assert.match(js, /resetHelper\(\)/);
});

test('Bunsik Kitchen v33 helper can be toggled without disabling player cooking', () => {
  assert.match(js, /setHelperEnabled\(on\)/);
  assert.match(js, /els\.helper\?\.addEventListener\('click'/);
  assert.match(js, /알바생 자동 운반 ON/);
  assert.match(js, /알바생 자동 운반 OFF/);
  assert.match(html, /aria-label="알바생 자동 운반 켜기\/끄기"/);
});


test('Bunsik Kitchen v33 adds movable conveyor and grabber storage devices', () => {
  assert.match(js, /makeAutomationStation\('conveyorA','컨베이어 A','conveyor'/);
  assert.match(js, /makeAutomationStation\('grabberA','Grabber','grabber'/);
  assert.match(js, /holder\.userData\.automationType=type/);
  assert.match(js, /holder\.userData\.storageSlot=true/);
  assert.match(js, /new THREE\.ArrowHelper/);
  assert.match(js, /automationClock=0/);
});

test('Bunsik Kitchen v33 automation is directional and rotatable during prep', () => {
  assert.match(html, /id="rotateStationBtn"/);
  assert.match(js, /rotateSelectedAutomation\(\)/);
  assert.match(js, /g\.userData\.direction=\(g\.userData\.direction\+1\)%4/);
  assert.match(js, /g\.rotation\.y=g\.userData\.direction\*Math\.PI\/2/);
  assert.match(js, /e\.code==='KeyR'&&state\.phase==='prep'/);
  assert.match(js, /automationVector\(group\)/);
  assert.match(css, /\.prep-bar \.rotate-btn/);
});

test('Bunsik Kitchen v33 conveyor moves one item only into an empty forward slot', () => {
  assert.match(js, /transferAutomationItem\(from,to\)/);
  assert.match(js, /!from\?\.userData\?\.storedItem/);
  assert.match(js, /to\.userData\.storedItem/);
  assert.match(js, /to\.userData\.reservedBy/);
  assert.match(js, /to\.userData\.storedItem=\{\.\.\.from\.userData\.storedItem\}/);
  assert.match(js, /from\.userData\.storedItem=null/);
  assert.match(js, /findStorageInDirection\(g,1,'empty'\)/);
});

test('Bunsik Kitchen v33 automation inserts only compatible ingredients into pots', () => {
  assert.match(js, /findPotInDirection\(origin,item\)/);
  assert.match(js, /item\.kind!=='ingredient'/);
  assert.match(js, /this\.helperCanDeliver\(item\.id,state\.pots\[i\]\)/);
  assert.match(js, /potIndex!=null&&addToPot\(potIndex,item\.id,item\.amount\|\|1\)/);
  assert.match(js, /g\.userData\.storedItem=null/);
});

test('Bunsik Kitchen v33 grabber pulls from a prepared slot behind it without stealing reserved work', () => {
  assert.match(js, /g\.userData\.automationType==='grabber'\|\|g\.userData\.automationType==='smartGrabber'/);
  assert.match(js, /findStorageInDirection\(g,-1,'filled',/);
  assert.match(js, /item\?\.kind==='ingredient'/);
  assert.match(js, /!candidate\.userData\.automationType/);
  assert.match(js, /candidate\.userData\.reservedBy!=='helper'/);
});

test('Bunsik Kitchen v33 automation waits until free service and shares the storage contract', () => {
  assert.match(js, /updateAutomation\(dt\)/);
  assert.match(js, /state\.phase!=='service'\|\|state\.tutorial\.active/);
  assert.match(js, /this\.updateAutomation\(dt\)/);
  assert.match(js, /storageLabel\(group\)/);
  assert.match(js, /automationType==='conveyor'/);
  assert.match(js, /automationType==='grabber'/);
});

test('Bunsik Kitchen v33 clears automation buffers and reservations between shifts', () => {
  assert.match(js, /delete s\.group\.userData\.reservedBy/);
  assert.match(js, /s\.group\.userData\.automationClock=0/);
  assert.match(js, /s\.group\.userData\.storedItem=null/);
  assert.match(js, /kitchen\.clearPrepCounters\(\)/);
});


test('Bunsik Kitchen v33 registers and loads persistent tycoon progression', () => {
  const storage=fs.readFileSync(path.join(root,'kidscade-storage.js'),'utf8');
  assert.match(html, /\.\.\/\.\.\/kidscade-storage\.js/);
  assert.match(storage, /bunsikTycoonProgressV1:\s*'kidscade_bunsik_tycoon_progress_v1'/);
  assert.match(js, /const SAVE_KEY='bunsikTycoonProgressV1'/);
  assert.match(js, /KidscadeStorage\?\.getJson\?\.\(SAVE_KEY,null\)/);
  assert.match(js, /KidscadeStorage\?\.setJson\?\.\(SAVE_KEY,progress\)/);
});

test('Bunsik Kitchen v33 starts as manual-first progression instead of granting automation', () => {
  assert.match(js, /for\(const \[key,info\] of Object\.entries\(SHOP_ITEMS\)\)owned\[key\]=info\.min\|\|0/);
  assert.match(js, /owned:\{\.\.\.owned,prepCounter:2\}/);
  assert.match(js, /syncEquipmentVisibility\(\)/);
  assert.match(js, /return \(progress\.owned\[key\]\|\|0\)>\(group\.userData\.equipmentIndex\|\|0\)/);
  assert.match(js, /g\.visible=active/);
});

test('Bunsik Kitchen v33 adds an end-of-shift equipment shop and bank', () => {
  assert.match(html, /id="bankCash"/);
  assert.match(html, /id="equipmentShop"/);
  assert.match(js, /function renderEquipmentShop\(force=false\)/);
  assert.ok(js.includes(`data-buy="'+key+'"`));
  for(const key of ['prepCounter','conveyor','grabber','smartGrabber'])assert.ok(js.includes(key+':{name:'),key);
  assert.match(js, /progress\.cash\+=earned;progress\.shifts\+=1/);
  assert.match(js, /function purchaseEquipment\(key\)/);
  assert.match(js, /progress\.cash-=info\.price/);
  assert.match(js, /progress\.owned\[key\]=count\+1/);
});

test('Bunsik Kitchen v33 gates Smart Grabber behind a normal Grabber', () => {
  assert.match(js, /smartGrabber:\{name:'Smart Grabber',price:3400,min:0,max:1,requires:'grabber',category:'automation'/);
  assert.match(js, /if\(info\.requires&&!hasUpgrade\(info\.requires\)&&\(progress\.owned\[info\.requires\]\|\|0\)<\(SHOP_ITEMS\[info\.requires\]\?\.min\|\|1\)\)/);
  assert.match(js, /SHOP_ITEMS\[info\.requires\]\?\.name\+' 먼저 필요'/);
});

test('Bunsik Kitchen v33 adds a filterable Smart Grabber', () => {
  assert.match(js, /makeAutomationStation\('smartGrabberA','Smart Grabber','smartGrabber'/);
  assert.match(js, /const SMART_FILTERS=\['noodle','soup','egg','green','cheese'\]/);
  assert.match(js, /holder\.userData\.filterId=progress\.filters\[id\]\|\|'noodle'/);
  assert.match(js, /g\.userData\.automationType!=='smartGrabber'\|\|item\.id===g\.userData\.filterId/);
  assert.match(html, /id="smartFilterBtn"/);
  assert.match(js, /function cycleSmartFilter\(\)/);
  assert.match(js, /progress\.filters\[g\.userData\.stationId\]=next/);
});

test('Bunsik Kitchen v33 persists purchased equipment layout, direction and Smart Grabber filter', () => {
  assert.match(js, /snapshotEquipmentLayout\(\)/);
  assert.match(js, /layout\[s\.id\]=\{x:/);
  assert.match(js, /layout\[s\.id\]\.dir=g\.userData\.direction\|\|0/);
  assert.match(js, /progress\.filters\[s\.id\]=s\.group\.userData\.filterId\|\|'noodle'/);
  assert.match(js, /applySavedEquipmentState\(\)/);
  assert.match(js, /g\.position\.set\(saved\.x,0,saved\.z\)/);
});

test('Bunsik Kitchen v33 only runs the onboarding tutorial once', () => {
  assert.match(js, /tutorialDone:false/);
  assert.match(js, /progress\.tutorialDone=true;saveProgress\(\)/);
  assert.match(js, /state\.tutorial=\{active:!progress\.tutorialDone,step:progress\.tutorialDone\?7:0\}/);
  assert.match(js, /if\(state\.tutorial\.active\)spawnOrder\('egg'\);else\{spawnOrder\(\);spawnOrder\(\)\}/);
});

test('Bunsik Kitchen v33 shop result card stays scrollable on small screens', () => {
  assert.match(css, /\.result-card\{max-height:92vh;overflow:auto\}/);
  assert.match(css, /\.equipment-shop\{/);
  assert.match(css, /\.shop-item\{/);
});

test('Bunsik Kitchen v33 compatibility entry is synchronized with the live game', () => {
  assert.match(rootEntry, /id="equipmentShop"/);
  assert.match(rootEntry, /id="smartFilterBtn"/);
  assert.match(rootEntry, /kidscade-storage\.js/);
  assert.match(rootEntry, /games\/job_bogle_bunsik\/bunsik-kitchen\.js\?v=39/);
});

test('Bunsik Kitchen v33 fills visible kitchen and hall gaps with shared 3D props', () => {
  for (const file of [
    'wall-cabinet-straight.glb','wall-cabinet-single.glb','wall-shelf-kitchen.glb',
    'red-mug.glb','blue-mug.glb','spoon.glb','spatula.glb','oven-glove.glb',
    'kitchen-knife.glb','container-kitchen-a.glb','container-kitchen-b.glb',
    'wall-with-shelves.glb','cash-register.glb','pricing-card.glb','menu.glb','jar-a-large.glb'
  ]) assert.match(js,new RegExp(file.replaceAll('.', '\\.')));
  assert.match(js, /this\.attachModel\(prepA,KITCHEN,'container-kitchen-a\.glb'/);
  assert.match(js, /this\.placeModel\(BAKERY,'cash-register\.glb'/);
  assert.match(js, /this\.placeModel\(BAKERY_BITS,'menu\.glb'/);
});

test('Bunsik Kitchen v33 routes customers, hall staff, and dish cart around hall furniture', () => {
  assert.match(js, /dishReturnPoint=new THREE\.Vector3\(-3\.55,0,-5\.05\)/);
  assert.match(js, /hallLaneZ\(seat\)/);
  assert.match(js, /new THREE\.Vector3\(-\.45,0,laneZ\)/);
  assert.match(js, /new THREE\.Vector3\(\.45,0,laneZ\)/);
  assert.match(js, /hallWorkerServePath\(slot\)/);
  assert.match(js, /new THREE\.Vector3\(\.75,0,laneZ\)/);
  assert.match(js, /dishCartPathToTable\(seat\)/);
  assert.match(js, /dishCartPathToSink\(seat\)/);
  assert.match(js, /dishCartPathHome\(\)/);
  assert.match(js, /new THREE\.Vector3\(-\.75,\.02,laneZ\)/);
  assert.match(js, /new THREE\.Vector3\(0,\.02,-5\.2\)/);
  assert.doesNotMatch(js, /seat\.position\.z\+1\.15/);
});

test('Bunsik Kitchen v33 hall route geometry clears non-target furniture', () => {
  const tables={1:[-4.65,-6.65],2:[4.65,-6.65],3:[-4.65,-10.25],4:[4.65,-10.25],5:[7.45,-10.35]};
  const seats={1:[-4.65,-5.55],2:[4.65,-5.55],3:[-4.65,-9.15],4:[4.65,-9.15],5:[7.45,-9.25]};
  const lane=n=>n<=2?-5.85:n<=4?-8.35:-8.55;
  const obstacles=[['return',[-3.55,-4.28],1.15],...Object.entries(tables).map(([n,p])=>['table'+n,p,1.45])];
  const segDist=(a,b,p)=>{
    const vx=b[0]-a[0],vz=b[1]-a[1],l=vx*vx+vz*vz||1;
    const t=Math.max(0,Math.min(1,((p[0]-a[0])*vx+(p[1]-a[1])*vz)/l));
    return Math.hypot(p[0]-(a[0]+t*vx),p[1]-(a[1]+t*vz))
  };
  const clear=(route,ignore)=>route.slice(1).every((b,i)=>obstacles.every(([name,p,r])=>ignore.has(name)||segDist(route[i],b,p)>=r));
  for(const n of [1,2,3,4,5]){
    const [sx,sz]=seats[n],lz=lane(n),ignore=new Set(['table'+n]);
    const arrival=[[0,-15.15],[0,-12.15],[-.45,-12.15],[-.45,lz],[sx,lz],[sx,sz]];
    const sideX=sx+(sx < 0 ? .9 : -.9),worker=[[2.6,-4.75],[.75,-5.85],[.75,lz],[sideX,lz],[sideX,sz]];
    const target=[tables[n][0],tables[n][1]+.82];
    const cart=[[-7.7,-6.1],[-6.3,-8.35],[-.75,-8.35],[-.75,lz],[sx,lz],target];
    assert.equal(clear(arrival,ignore),true,'arrival route '+n);
    assert.equal(clear(worker,ignore),true,'hall worker route '+n);
    assert.equal(clear(cart,ignore),true,'dish cart route '+n);
  }
});

test('Bunsik Kitchen v33 lets the player walk between kitchen and dining hall', () => {
  assert.match(js, /hallBlockedPosition\(x,z,pr=\.34\)/);
  assert.match(js, /z<-13\.45\|\|z>6\.0/);
  assert.match(js, /Math\.abs\(x\)>1\.05-pr/);
  assert.doesNotMatch(js, /this\.box\(9\.4,\.86,1\.0/);
  assert.match(js, /홀 ↕ 주방/);
  assert.match(js, /const inHall=this\.player\.position\.z<-3\.3/);
  assert.match(js, /Math\.max\(-12\.8,Math\.min\(4\.75,this\.player\.position\.z\)\)/);
  assert.match(js, /minZ=-3\.45,maxZ=5\.95/);
});

test('Bunsik Kitchen v33 keeps two-tile movement lanes and a player follow camera', () => {
  assert.match(js, /const xs=\[-3\.15,-1\.05,1\.05,3\.15\],z=-\.05/);
  assert.match(js, /protectedAisle\(x,z,r=\.7\)/);
  assert.match(js, /약 1m 격자 두 칸/);
  assert.match(js, /updateCamera\(dt=0,immediate=false\)/);
  assert.match(js, /state\.phase==='service'&&this\.player/);
  assert.match(js, /targetFov=inHall\?\(mobile\?48:40\):\(mobile\?44:35\)/);
  assert.match(js, /this\.updateCamera\(dt\)/);
  assert.match(js, /version:3/);
  assert.match(js, /layoutOk=Number\(v\.version\)>=2/);
});

test('Bunsik Kitchen v33 zones ingredients left and cleanup stations right', () => {
  assert.match(js, /'sink','싱크 · 물\/설거지'.*,-8\.15,-2\.65/);
  assert.match(js, /'fridge','토핑 냉장고'.*,-8\.05,4\.15/);
  assert.match(js, /'rack','깨끗한 접시'.*,8\.15,-2\.1/);
  assert.match(js, /'prepCounterA','조리대 A',8\.05,\.15/);
  assert.match(js, /serviceHome=new THREE\.Vector3\(0,\.92,5\.25\)/);
});

test('Bunsik Kitchen v33 anchors orders bottom-left and tasks bottom-right', () => {
  assert.match(html, /class="order-corner-panel"/);
  assert.match(html, /id="taskPanel" class="task-panel"/);
  assert.match(html, /id="taskList"/);
  assert.match(html, /id="taskProgress"/);
  assert.match(css, /\.order-corner-panel\{[\s\S]*left:14px;bottom:14px/);
  assert.match(css, /\.task-panel\{[\s\S]*right:14px;bottom:14px/);
  assert.match(css, /\.customer-orders\{[\s\S]*position:static/);
  assert.match(css, /\.pot-world-labels\{display:none!important\}/);
});

test('Bunsik Kitchen v33 replaces floating labels with rounded dashed floor interaction tiles', () => {
  assert.match(js, /makeFloorActionTile\(text,opt=\{\}\)/);
  assert.match(js, /g\.setLineDash\(\[20,14\]\)/);
  assert.match(js, /attachStationFloorTile\(holder,id,label\)/);
  assert.match(js, /floorLabelForStation\(id,label\)/);
  assert.match(js, /if\(id==='sink'\)return'싱크대'/);
  assert.match(js, /makeFloorActionTile\('화구 '\+\(i\+1\)\)/);
  assert.match(js, /makeFloorActionTile\('배식대'\)/);
  assert.doesNotMatch(js, /makeTextSprite\('나 · 점장'\)/);
  assert.doesNotMatch(js, /makeTextSprite\('알바생'\)/);
});

test('Bunsik Kitchen v33 renders a stacked live task checklist', () => {
  assert.match(js, /function taskPlan\(\)/);
  assert.match(js, /function renderTaskPanel\(\)/);
  assert.match(js, /싱크대에서 물 2컵/);
  assert.match(js, /면 바구니에서 면 가져오기/);
  assert.match(js, /스프 바구니에서 스프 가져오기/);
  assert.match(js, /토핑 냉장고에서/);
  assert.match(js, /배식대에서 서빙하기/);
  assert.match(css, /\.task-list li\.done/);
  assert.match(css, /\.task-list li\.current/);
  assert.match(css, /\.task-list li\.urgent/);
});

test('Bunsik Kitchen v33 binds each order to a specific pot and carries that order through serving', () => {
  assert.match(js, /orderId:null/);
  assert.match(js, /function potIndexForOrder\(orderId\)/);
  assert.match(js, /function assignOrderToPot\(index,orderId,announce=true\)/);
  assert.match(js, /function focusOrder\(orderId\)/);
  assert.match(js, /if\(state\.phase==='service'\)ensurePotOrder\(index\)/);
  assert.match(js, /ticket-assignment/);
  assert.match(js, /🍳 냄비/);
  assert.match(js, /orderId:state\.tray\.orderId/);
  assert.match(js, /releaseOrderBinding\(order\.id\)/);
  assert.match(js, /const bound=orderForPot\(p\)/);
});

test('Bunsik Kitchen v33 reduces water errands to one two-cup pitcher trip', () => {
  assert.match(js, /const amount=id==='water'\?2:1/);
  assert.match(js, /물 2컵을 주전자에 받았어요/);
  assert.match(js, /addToPot\(index,action,held\.amount\|\|1\)/);
  assert.match(js, /const waterTarget=2/);
  assert.match(js, /주전자에 물 2컵 받기/);
  assert.doesNotMatch(js, /물 한 컵 받기/);
});

test('Bunsik Kitchen v33 rewards consecutive good serves with combo bonuses and customer celebration', () => {
  assert.match(html, /id="comboStat"/);
  assert.match(js, /function applyServeCombo\(quality\)/);
  assert.match(js, /state\.combo>=2\?Math\.min\(300,\(state\.combo-1\)\*100\):0/);
  assert.match(js, /this\.customerCelebrate\(c\.slot,meta\.quality\|\|0,meta\.combo\|\|0,meta\.earned\|\|0/);
  assert.match(js, /PERFECT!/);
  assert.match(css, /\.combo-stat/);
  assert.match(css, /@keyframes comboPop/);
  assert.match(css, /\.ticket-assignment\.assigned/);
});

test('Bunsik Kitchen v33 task list follows the selected pot order rather than the oldest ticket', () => {
  assert.match(js, /boundOrder=orderForPot\(p\),compatible=boundOrder\|\|compatibleOrderForPot\(p\)/);
  assert.match(js, /els\.taskProgress\.textContent=o\?stationName\(recipeById\(o\.recipeId\)\)/);
  assert.match(js, /mealReady=.*state\.heldItem\.orderId===order\.id/);
});

test('Bunsik Kitchen v33 preserves two-cup water through helper and automation', () => {
  assert.match(js, /addToPot\(potIndex,item\.id,item\.amount\|\|1\)/);
  assert.match(js, /addToPot\(task\.potIndex,id,this\.helperCarry\.amount\|\|1\)/);
  assert.match(js, /const amount=id==='water'\?2:1/);
});

test('Bunsik Kitchen v33 recovers safely when a bound customer leaves', () => {
  assert.match(js, /const affected=expiredOrders\.map\(o=>potIndexForOrder\(o\.id\)\)/);
  assert.match(js, /expiredOrders\.forEach\(o=>\{releaseOrderBinding\(o\.id\);kitchen\.dismissCustomerOrder/);
  assert.match(js, /affected\.forEach\(i=>ensurePotOrder\(i\)\)/);
  assert.match(js, /손님이 떠났어요 · 같은 메뉴 주문으로 재배정하거나 비우기/);
  assert.match(js, /const p=selectedIndex>=0\?state\.pots\[selectedIndex\]:state\.pots\[0\],boundOrder=orderForPot\(p\),compatible=boundOrder\|\|compatibleOrderForPot\(p\)/);
});

test('Bunsik Kitchen v33 builds a dining hall with a real entrance and four seats', () => {
  assert.match(js, /this\.hallSeats=\[\];this\.hallTableGroups=\[\];this\.customerStates=\[\]/);
  assert.match(js, /makeDiningHall\(\)/);
  assert.match(js, /door-modular\.glb/);
  assert.match(js, /tableNo:1/);
  assert.match(js, /tableNo:4/);
  assert.match(js, /tableNo:5/);
  assert.match(js, /this\.hallSeats\.push\(/);
  assert.match(js, /this\.box\(20\.4,\.3,21\.6/);
});

test('Bunsik Kitchen v33 makes customers enter, walk to a free table, and sit', () => {
  assert.match(js, /beginCustomerArrival\(order\)/);
  assert.match(js, /order\.paused=true;order\.arriving=true;order\.seated=false/);
  assert.match(js, /c\.phase=c\.wait>0\?'waiting':'walking'/);
  assert.match(js, /updateCustomerHall\(dt\)/);
  assert.match(js, /seatCustomer\(c\)/);
  assert.match(js, /order\.paused=false;order\.arriving=false;order\.seated=true/);
  assert.match(js, /this\.updateCustomerHall\(dt\)/);
});

test('Bunsik Kitchen v33 staggers arrivals, opens the door, and serves the actual table', () => {
  assert.match(js, /ahead\*\.55/);
  assert.match(js, /this\.hallDoorOpenUntil=Math\.max/);
  assert.match(js, /target=open\?-1\.08:0/);
  assert.match(js, /guest=this\.customerHolders\[slot\]/);
  assert.match(js, /guest\?\.position\.z/);
  assert.match(js, /o\.tableNo\?o\.tableNo\+'번 테이블'/);
});

test('Bunsik Kitchen v33 frees hall seats on expiration and reset', () => {
  assert.match(js, /resetCustomerForOrder\(orderId\)/);
  assert.match(js, /resetCustomerHall\(\)/);
  assert.match(js, /seat\.occupiedBy=null/);
  assert.match(js, /kitchen\.dismissCustomerOrder\(o\.id/);
  assert.match(js, /kitchen\.resetCustomerHall\(\)/);
});

test('Bunsik Kitchen v33 adds money plus reputation progression without wiping v2 saves', () => {
  assert.match(js, /version:3/);
  assert.match(js, /reputation:0,satisfied:0/);
  assert.match(js, /layoutOk=Number\(v\.version\)>=2/);
  assert.match(js, /REP_THRESHOLDS=\[0,8,24,55,100\]/);
  assert.match(js, /function reputationStars/);
  assert.match(js, /function addServeReputation/);
  assert.match(html, /id="repStars"/);
  assert.match(html, /id="endRep"/);
});

test('Bunsik Kitchen v33 gates five dining seats behind visible hall upgrades', () => {
  assert.match(js, /tableNo:3[\s\S]*upgrade:'table3'/);
  assert.match(js, /tableNo:4[\s\S]*upgrade:'table4'/);
  assert.match(js, /tableNo:5[\s\S]*upgrade:'hallExpansion'/);
  assert.match(js, /seat\.enabled=enabled/);
  assert.match(js, /function unlockedSeatSlots\(\)/);
  assert.match(js, /hallSeats\?\.filter\(s=>s\.enabled&&!s\.occupiedBy&&!s\.dirtyPending\)/);
  assert.match(js, /state\.orders\.length>=MAX_ORDERS/);
  assert.match(js, /const used=new Set\(state\.orders\.map\(o=>o\.slot\)\),slots=unlockedSeatSlots\(\),slot=slots\.find\(n=>!used\.has\(n\)\)/);
  assert.match(js, /if\(slot==null\)return null/);
});

test('Bunsik Kitchen v33 growth shop has real kitchen hall staff menu and expansion effects', () => {
  assert.match(js, /dishRack:\{name:'대형 식기 선반'/);
  assert.match(js, /wideSink:\{name:'넓은 싱크대'/);
  assert.match(js, /hallStaff:\{name:'홀 알바 고용'/);
  assert.match(js, /dishCart:\{name:'퇴식 카트'/);
  assert.match(js, /menuPlus:\{name:'토핑 메뉴 연구'/);
  assert.match(js, /hallExpansion:\{name:'홀 확장 공사'/);
  assert.match(js, /famousSign:\{name:'동네 명물 간판'/);
  assert.match(js, /hasUpgrade\('dishRack'\)\?5:3/);
  assert.match(js, /hasUpgrade\('wideSink'\)\?900:1450/);
  assert.match(js, /hasUpgrade\('dishCart'\)/);
  assert.match(js, /makeHallWorker\(\)/);
  assert.match(js, /animateHallWorkerServe/);
  assert.match(js, /shopping-cart\.glb/);
  assert.match(js, /매출 10% 보너스/);
});

test('Bunsik Kitchen v33 unlocks additional real recipes instead of placeholder menu buttons', () => {
  assert.match(js, /id:'eggGreen',name:'계란 파 라면'/);
  assert.match(js, /id:'cheeseGreen',name:'치즈 파 라면'/);
  assert.match(js, /unlock:'menuPlus'/);
  assert.match(js, /function availableRecipeIds\(\)/);
  assert.match(js, /RECIPES\.filter\(r=>!r\.unlock\|\|hasUpgrade\(r\.unlock\)\)/);
});

test('Bunsik Kitchen v33 renders categorized reputation-gated growth shop', () => {
  assert.match(html, /id="shopTabs"/);
  assert.match(html, /data-shop-category="kitchen"/);
  assert.match(html, /data-shop-category="hall"/);
  assert.match(html, /data-shop-category="staff"/);
  assert.match(html, /data-shop-category="menu"/);
  assert.match(html, /data-shop-category="expansion"/);
  assert.match(js, /function renderEquipmentShop/);
  assert.match(js, /function shopLockReason/);
  assert.match(css, /\.shop-tabs/);
  assert.match(css, /\.growth-shop/);
});

test('Bunsik Kitchen v33 keeps bound multi-topping orders authoritative over subset recipes', () => {
  assert.match(js, /const bound=orderForPot\(p\),target=bound&&recipeById\(bound\.recipeId\)/);
  assert.match(js, /const missing=target\.need\.filter/);
  assert.match(js, /exact\?\.id===target\.id&&p\.noodleTime>=5\.5\?\['plate'\]:\[\]/);
  assert.match(js, /target\.name\+' · '\+missing\.map\(ingredientLabel\)\.join\(' \+ '\)\+'을 더 넣으세요'/);
});

test('Bunsik Kitchen v33 does not bank the shift before an active serve or plating finishes', () => {
  assert.match(js, /if\(state\.time<=0&&!state\.closing&&!state\.busy\)beginClosingShift\(\)/);
  assert.match(js, /if\(!state\.busy&&state\.orders\.length===0&&!kitchen\.hasActiveDiningCustomers\(\)\)endShift\(\)/);
  assert.match(js, /state\.time>0&&state\.spawnClock>=spawnInterval/);
});

test('Bunsik Kitchen v33 cancels old customer celebration effects before a seat is reused', () => {
  assert.match(js, /reactionToken/);
  assert.match(js, /customerFx/);
  assert.match(js, /h\.userData\.reactionToken!==token/);
  assert.match(js, /setTimeout\(\(\)=>\{if\(state\.running&&!state\.closing\)\{if\(spawnOrder\(\)\)/);
});

test('Bunsik Kitchen v33 prints receipts only after customers sit and place the order', () => {
  assert.match(js, /const visible=state\.orders\.filter\(o=>o\.seated\)/);
  assert.doesNotMatch(js, /spawnOrder\(forcedId=null\)[\s\S]{0,500}assignOrderToPot/);
  assert.match(js, /seatCustomer\(c\)[\s\S]*order\.seated=true/);
  assert.match(js, /makeTextSprite\('주문할게요!'\)/);
  assert.match(js, /renderOrders\(\);renderTaskPanel\(\)/);
  assert.match(js, /번 테이블 주문이 들어왔어요!/);
});

test('Bunsik Kitchen v33 keeps eating customers occupying their table until they physically leave', () => {
  assert.match(js, /filter\(s=>s\.enabled&&!s\.occupiedBy&&!s\.dirtyPending\)/);
  assert.match(js, /beginDining\(orderId,meta=\{\}\)/);
  assert.match(js, /c\.phase='eating'/);
  assert.match(js, /eatRemaining=6\.4\+\(orderId%4\)\*1\.05/);
  assert.match(js, /setSeatDish\(c\.seat,'meal',meta\.recipeId\)/);
  assert.match(js, /setSeatDish\(c\.seat,'dirty'\)/);
  assert.match(js, /c\.phase='leaving'/);
  assert.match(js, /resetCustomerForOrder\(id\)/);
});

test('Bunsik Kitchen v33 has a physical dish return loop with and without the cart', () => {
  assert.match(js, /beginReturnDish\(c\)/);
  assert.match(js, /setCustomerDishCarry\(c,true\)/);
  assert.match(js, /addDirtyPlate\(\);this\.beginCustomerExit\(c\)/);
  assert.match(js, /queueDishCart\(c\)/);
  assert.match(js, /updateDishCart\(dt\)/);
  assert.match(js, /task\.phase==='toTable'/);
  assert.match(js, /task\.phase==='toSink'/);
  assert.match(js, /this\.setSeatDish\(seat,'none'\)/);
  assert.match(js, /addDirtyPlate\(\);task\.phase='home'/);
  assert.match(js, /식사 끝난 테이블의 그릇을 싱크대로 자동 회수/);
});

test('Bunsik Kitchen v33 turns the hall expansion into a visible construction change', () => {
  assert.match(js, /this\.hallExpansionLocked=new THREE\.Group/);
  assert.match(js, /🚧 확장 공사 예정/);
  assert.match(js, /this\.hallExpansionOpen=new THREE\.Group/);
  assert.match(js, /this\.hallExpansionLocked\.visible=!hasUpgrade\('hallExpansion'\)/);
  assert.match(js, /this\.hallExpansionOpen\.visible=hasUpgrade\('hallExpansion'\)/);
  assert.match(js, /tableNo:5[\s\S]*upgrade:'hallExpansion'/);
});

test('Bunsik Kitchen v33 closes gracefully after accepted orders and diners finish', () => {
  assert.match(js, /state\.closingGrace=25/);
  assert.match(js, /받은 주문은 25초 동안 마저 만들 수 있어요/);
  assert.match(js, /if\(state\.closingGrace<=0&&state\.orders\.length&&!state\.busy\)expireClosingOrders\(\)/);
  assert.match(js, /state\.orders\.length===0&&!kitchen\.hasActiveDiningCustomers\(\)/);
  assert.match(js, /dismissCustomerOrder\(o\.id,'😕 마감 시간이 끝났네요\. 다음에 올게요!'\)/);
});

test('Bunsik Kitchen v33 makes impatient customers complain and walk out instead of vanishing', () => {
  assert.match(js, /dismissCustomerOrder\(orderId,text='😠 너무 오래 기다렸어요!'\)/);
  assert.match(js, /c\.phase='complaining'/);
  assert.match(js, /this\.beginCustomerExit\(c\)/);
  assert.match(js, /'eating','reviewing','complaining','returningDish','leaving'/);
  assert.match(js, /kitchen\.dismissCustomerOrder\(o\.id,'😠 너무 오래 기다렸어요!'\)/);
});


test('v35 routes finished meals to compatible live orders and reserves ready food',()=>{
  const source=(name,next)=>js.slice(js.indexOf('function '+name+'('),js.indexOf('function '+next+'('));
  const choose=new Function(source('mealDestination','mealForOrder')+';return mealDestination')();
  const orders=[{id:1,recipeId:'egg',seated:true},{id:2,recipeId:'green',seated:true},{id:3,recipeId:'egg',seated:true},{id:4,recipeId:'egg',seated:false},{id:5,recipeId:'egg',seated:true,paused:true}];
  assert.equal(choose({recipeId:'egg',orderId:3},orders).id,3);
  assert.equal(choose({recipeId:'egg',orderId:2},orders).id,1);
  assert.equal(choose({recipeId:'egg',orderId:9},orders,o=>o.id===1).id,3);
  assert.equal(choose({recipeId:'egg',orderId:9},orders,()=>false,o=>o.id===1).id,3);
  assert.equal(choose({recipeId:'egg',orderId:9},orders,()=>false,()=>true),null);
  assert.equal(choose({recipeId:'cheese',orderId:9},orders),null);
  const held={kind:'meal',orderId:3},stored={kind:'meal',orderId:1},tray={orderId:2};
  const reserve=new Function('state','kitchen',source('mealForOrder','activePotCount')+';return mealForOrder')({heldItem:held,tray},{layoutStations:[{group:{visible:true,userData:{storedItem:stored}}},{group:{visible:false,userData:{storedItem:{kind:'meal',orderId:4}}}}]});
  assert.equal(reserve(3),held);assert.equal(reserve(2),tray);assert.equal(reserve(1),stored);assert.equal(reserve(4),null);assert.equal(reserve(3,held),null);
  assert.match(js,/resetPot\(index,false\)/);
  assert.match(js,/!mealForOrder\(o.id\)/);
});

test('v35 preserves ticket and action targets between ticks',()=>{
  assert.match(js,/els\.dock\.dataset\.signature===signature/);
  assert.match(js,/const existing=els\.orders\.querySelector/);
  assert.match(js,/if\(existing\)\{/);
  assert.match(js,/existing\.querySelector\('\.patience i'\)/);
  assert.match(js,/ticket\.dataset\.servedAt/);
  assert.match(js,/canUseAction\('plate',n\.potIndex\)/);
  assert.match(js,/lostpointercapture/);
});

// Execute the actual gameplay functions and shared restaurant engine in a small
// deterministic harness; only DOM rendering, audio, RAF and 3D callbacks are stubbed.
async function v36KitchenHarness(){
  const {RestaurantEngine}=await import('../games/shared/restaurant-engine.js');
  const vm=require('node:vm');
  const elements=new Map();
  function el(){
    const classes=new Set(),child={textContent:''};
    return {disabled:false,dataset:{},textContent:'',innerHTML:'',replaceChildren(){},classList:{
      add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k),toggle:(k,on)=>on?classes.add(k):classes.delete(k)
    },querySelector:s=>s==='b'?child:null};
  }
  let now=10000,plateDone,serveDone,seed=4521;
  const deterministicMath=Object.create(Math);deterministicMath.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const context={
    RestaurantEngine,URL,Math:deterministicMath,window:{},document:{querySelector:s=>{if(!elements.has(s))elements.set(s,el());return elements.get(s)}},
    performance:{now:()=>now},setTimeout:()=>1,clearTimeout:()=>{},cancelAnimationFrame:()=>{},console
  };
  const source=js.slice(0,js.indexOf("els.dock.addEventListener('click',e=>{"))
    .replace(/^import .*;\r?\n/gm,'')
    .replaceAll('import.meta.url',JSON.stringify('file:///games/job_bogle_bunsik/bunsik-kitchen.js'))
    .replace('const kitchen=new RamenKitchen3D(els.canvas);', 'const kitchen=Object.create(RamenKitchen3D.prototype);');
  vm.runInNewContext(source+`
    renderPotStrip=renderSelectedHelp=renderOrders=renderTutorial=updateActionButtons=renderTaskPanel=
      renderTray=renderHeldStatus=updateDishHud=renderHelperButton=updateHud=pulseComboHud=renderEconomyProgress=renderSmartFilterButton=()=>{};
    Object.assign(kitchen,{layoutStations:[],potVisuals:state.pots.map(()=>({selectRing:{visible:false}})),customerStates:[],
      clearPotVisual(){},addIngredientVisual(){},setCarryVisual(){},syncCounterVisual(){},setTrayMeal(){},
      setHelperEnabled(){},dismissCustomerOrder(){},beginDining(){},snapshotEquipmentLayout(){},clearPrepCounters(){},resetHelper(){},syncEquipmentVisibility(){},applySavedEquipmentState(){},syncProgressUpgrades(){},resetCustomerHall(){},animatePlate(i,cb){plateCallback(cb)},animateServe(i,cb){serveCallback(cb)},
      hasActiveDiningCustomers(){return true}});
    state.running=true;state.phase='service';restaurant.startShift({duration:150,targetRevenue:5200});
    const order=restaurant.spawnOrder('egg',{seated:true,slot:0});
    globalThis.game={state,restaurant,order,els,kitchen,canUseAction,insertHeldIntoPot,pickIngredient,updatePots,requestDiscard,
      renderDiscardButton,tutorialMessage,taskPlan,usePrepCounter,platePot,applyAction,availableRecipeIds,assignOrderToPot,sidePrompt,sideRecipe,serveHeldMeal,ensurePotOrder,bindSeatedOrder,releaseOrderBinding,focusOrder,updateOrders,contextActionsForPot,recommendedToppingIngredient,updateGame,qualityFor,progress,makeShiftPlan,getShiftPlan,shiftPeriod,demandInterval,pickShiftRecipe,featuredBonus,makeOrder,spawnOrder,updateDemand,renderShiftPlan,endShift,resetGameState};
  `,Object.assign(context,{plateCallback:cb=>{plateDone=cb},serveCallback:cb=>{serveDone=cb}}));
  return {...context.game,tick:ms=>{now+=ms},finishPlate:()=>plateDone(),finishServe:()=>serveDone()};
}

test('v36 first dish can be cooked slowly, burned, restarted and served',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  // A nearby touch action is available before the pot is explicitly selected.
  assert.equal(s.tutorial.step,0);
  assert.equal(g.canUseAction('water',0),true);
  assert.equal(g.canUseAction('water',1),false);
  const use=id=>{g.pickIngredient(id);g.kitchen.nearestStation={type:'pot',potIndex:0};g.kitchen.interactNearest()};
  const cook=()=>{
    use('water');assert.equal(s.tutorial.step,2);
    for(let i=0;i<600;i++)g.updatePots(.1);
    assert.equal(s.pots[0].water,2);
    use('noodle');assert.equal(s.tutorial.step,3);
    for(let i=0;i<600;i++)g.updatePots(.1);
    assert.equal(s.pots[0].noodleTime,0);assert.equal(s.pots[0].burnt,false);
    use('soup');use('egg');assert.equal(s.tutorial.step,5);
  };
  cook();
  for(let i=0;i<180;i++)g.updatePots(.1);
  assert.equal(s.pots[0].burnt,true);
  assert.equal(g.canUseAction('plate',0),false);
  assert.match(g.tutorialMessage(),/다시 연습/);
  assert.equal(g.taskPlan()[0].urgent,true);
  g.renderDiscardButton();assert.equal(g.els.discard.disabled,false);
  g.requestDiscard();assert.equal(s.pots[0].burnt,true);
  g.tick(200);g.requestDiscard();
  assert.equal(s.pots[0].burnt,false);assert.equal(s.tutorial.step,1);assert.equal(s.pots[0].orderId,g.order.id);
  cook();
  for(let i=0;i<90;i++)g.updatePots(.1);
  assert.equal(g.canUseAction('plate',0),true);
  assert.equal(g.platePot(0),true);g.finishPlate();
  assert.equal(s.heldItem.kind,'meal');assert.equal(s.tutorial.step,6);
  g.serveHeldMeal();g.finishServe();
  assert.equal(s.tutorial.active,false);assert.equal(s.served,1);assert.equal(s.orders.length,0);
  assert.ok(s.revenue>0);assert.equal(s.heldItem,null);assert.equal(s.cleanPlates,2);
});

test('v36 prevents pickup, storage and discard during plate/serve handoff',async()=>{
  const g=await v36KitchenHarness(),s=g.state,stored={kind:'ingredient',id:'egg',amount:1};
  const group={userData:{storageSlot:true,storedItem:stored}};
  s.busy=true;g.pickIngredient('noodle');assert.equal(s.heldItem,null);
  assert.equal(g.usePrepCounter(group),false);assert.equal(group.userData.storedItem,stored);
  g.kitchen.nearestStation={type:'noodleSource'};g.kitchen.interactNearest();assert.equal(s.heldItem,null);
  s.heldItem={kind:'meal',name:'계란 라면',recipeId:'egg'};g.requestDiscard();assert.equal(s.heldItem.kind,'meal');
  s.busy=false;s.heldItem=null;assert.equal(g.usePrepCounter(group),true);
  assert.equal(s.heldItem.id,'egg');assert.equal(group.userData.storedItem,null);
});

test('v36 does not expire a sale that is already in progress at closing',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  s.tutorial.active=false;s.closing=true;s.closingGrace=.01;s.busy=true;s.heldItem=null;
  s.tray={recipeId:'egg',orderId:g.order.id,ready:true};g.order.paused=true;
  g.updateGame(.05);
  assert.equal(s.closingGrace,0);assert.equal(s.orders.length,1);assert.equal(s.orders[0].id,g.order.id);
});

test('v36 serving moves a visible meal, not the physical service station',()=>{
  const source=js.slice(js.indexOf(' animateServe(slot,onDone){'),js.indexOf(' markSideFlip(index){'));
  const frames=[];
  class Vector3{
    constructor(x,y,z){this.x=x;this.y=y;this.z=z}
    clone(){return new Vector3(this.x,this.y,this.z)}
    copy(v){this.x=v.x;this.y=v.y;this.z=v.z;return this}
    lerpVectors(a,b,t){this.x=a.x+(b.x-a.x)*t;this.y=a.y+(b.y-a.y)*t;this.z=a.z+(b.z-a.z)*t;return this}
  }
  const animate=new Function('THREE','hasUpgrade','performance','requestAnimationFrame',
    'return ({'+source+'}).animateServe')({Vector3},()=>false,{now:()=>1000},cb=>frames.push(cb));
  const home=new Vector3(0,.92,5.25),group={position:home.clone()},delivery={position:home.clone(),visible:false},meal={visible:false};
  const kitchen={serviceGroup:group,serviceDelivery:delivery,serviceHome:home,serviceMeal:meal,
    customerHolders:[{position:new Vector3(-3,0,-3)}],setTrayMeal:v=>{meal.visible=v}};
  let completed=0;animate.call(kitchen,0,()=>completed++);
  assert.equal(delivery.visible,true);assert.equal(meal.visible,true);
  frames.shift()(1350);
  assert.equal(group.position.z,home.z);assert.notEqual(delivery.position.z,home.z);assert.equal(completed,0);
  frames.shift()(1700);
  assert.equal(completed,1);assert.equal(delivery.visible,false);assert.equal(meal.visible,false);
  assert.equal(delivery.position.z,home.z);assert.equal(group.position.z,home.z);
});

test('v37 forecasts repeatable days, rotates all unlocked recipes and never names a locked item',async()=>{
  const g=await v36KitchenHarness(),ids=['egg','green','cheeseEgg'],all=[...ids,'eggGreen','cheeseGreen'];
  for(const recipes of [ids,all]){
    const featured=new Set(),hours=new Set();
    for(let day=1;day<=30;day++){
      const p=g.makeShiftPlan(day,recipes);
      assert.equal(p.day,day);assert.ok(recipes.includes(p.featuredId));featured.add(p.featuredId);hours.add(p.rushStart);
      assert.equal(p.rushEnd-p.rushStart,45);
      assert.equal(g.shiftPeriod(p,p.rushStart-.01),'opening');
      assert.equal(g.shiftPeriod(p,p.rushStart),'rush');
      assert.equal(g.shiftPeriod(p,p.rushEnd-.01),'rush');
      assert.equal(g.shiftPeriod(p,p.rushEnd),'afternoon');
      assert.ok(p.rushEnd<150);
    }
    assert.equal(featured.size,recipes.length);
    assert.equal(hours.size,3);
  }
  const first=g.getShiftPlan();assert.equal(first.featuredId,'egg');
  assert.equal(g.pickShiftRecipe(first,ids,[],()=>0),'egg');
  assert.equal(g.pickShiftRecipe(first,ids,[],()=>.99),'cheeseEgg');
  assert.notEqual(g.pickShiftRecipe(first,ids,['egg','egg'],()=>0),'egg');
  assert.equal(g.pickShiftRecipe(first,['egg'],['egg','egg'],()=>0),'egg');
});

test('v37 rush demand produces earlier arrivals while vacancy/capacity remain authoritative',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  s.tutorial.active=false;s.orders=[];s.shiftPlan=g.makeShiftPlan(1,['egg','green','cheeseEgg']);
  const seats=Array.from({length:5},(_,slot)=>({slot,enabled:slot<2,occupiedBy:null,dirtyPending:false}));
  g.kitchen.hallSeats=seats;
  g.kitchen.beginCustomerArrival=o=>{seats[o.slot].occupiedBy=o.id;o.arriving=true;o.paused=true;return true};
  s.time=145;g.updateDemand(6);assert.equal(s.orders.length,0);
  g.updateDemand(5);assert.equal(s.orders.length,1);assert.equal(s.orders[0].shiftPeriod,'opening');
  s.time=100;g.updateDemand(5.5);
  assert.equal(s.servicePeriod,'rush');assert.equal(s.orders.length,2);assert.equal(s.orders[1].shiftPeriod,'rush');
  assert.equal(s.spawnClock,0);
  // Both occupied. Repeated demand can't add an order or consume the pending arrival.
  for(let i=0;i<20;i++)g.updateDemand(1);
  assert.equal(s.orders.length,2);assert.equal(s.spawnClock,5.5);
  // The first served order is gone but its diner still occupies the chair.
  s.orders=s.orders.slice(1);g.updateDemand(.05);assert.equal(s.orders.length,1);
  seats[0].occupiedBy=null;g.updateDemand(.05);
  assert.equal(s.orders.length,2);assert.equal(s.spawnClock,0);assert.equal(s.orders[1].slot,0);
  assert.notEqual(s.orders[0].slot,s.orders[1].slot);
  // Disabled seats and dirty tables cannot be used even in the rush.
  s.orders=[];seats[0].dirtyPending=true;seats[1].dirtyPending=true;seats[0].occupiedBy=null;seats[1].occupiedBy=null;
  g.updateDemand(10);assert.equal(s.orders.length,0);
  // No attempts at closing or during the opening lesson.
  seats[0].dirtyPending=false;s.closing=true;g.updateDemand(10);assert.equal(s.orders.length,0);
  s.closing=false;s.tutorial.active=true;g.updateDemand(10);assert.equal(s.orders.length,0);
  s.tutorial.active=false;s.time=0;g.updateDemand(10);assert.equal(s.orders.length,0);assert.equal(g.spawnOrder(),false);
  assert.ok(g.demandInterval('rush',false)<g.demandInterval('opening',false));
  assert.ok(g.demandInterval('rush',true)<g.demandInterval('rush',false));
});

test('v37 failed customer arrival rolls back the order without losing demand or consuming menu history',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  s.tutorial.active=false;s.orders=[];s.time=100;
  g.kitchen.hallSeats=[{slot:0,enabled:true,occupiedBy:null,dirtyPending:false}];
  g.kitchen.beginCustomerArrival=()=>false;
  g.updateDemand(6);
  assert.equal(s.orders.length,0);assert.equal(s.orderHistory.length,0);assert.equal(s.spawnClock,5.5);
  g.kitchen.beginCustomerArrival=o=>{g.kitchen.hallSeats[0].occupiedBy=o.id;return true};
  g.updateDemand(.05);
  assert.equal(s.orders.length,1);assert.equal(s.orderHistory.length,1);assert.equal(s.spawnClock,0);
});

test('v37 featured payout is paid once by RestaurantEngine and counted in rush summary',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  s.tutorial.active=false;s.orders=[];
  const standard=g.restaurant.spawnOrder('egg',{seated:true,slot:0,featured:false});
  const special=g.restaurant.spawnOrder('egg',{seated:true,slot:1,featured:true,shiftPeriod:'rush'});
  for(const quality of [0,50,75,76,90,100]){
    const normal=g.restaurant.quote(standard.id,'egg',{quality}).earned;
    const featured=g.restaurant.quote(special.id,'egg',{quality}).earned;
    assert.equal(featured-normal,quality>=76?100:0);
  }
  const quote=g.restaurant.quote(special.id,'egg',{quality:90});
  s.heldItem={kind:'meal',name:'계란 라면',recipeId:'egg',orderId:special.id,quality:90};
  g.serveHeldMeal();assert.equal(s.revenue,0);g.finishServe();
  assert.equal(s.revenue,quote.earned);assert.equal(s.shiftStats.featured,1);assert.equal(s.shiftStats.featuredBonus,100);assert.equal(s.shiftStats.rushServed,1);
  assert.equal(s.served,1);assert.equal(s.orders.length,1);
  assert.equal(g.restaurant.serve(special.id,'egg',{quality:90}).ok,false);
  assert.equal(s.revenue,quote.earned);
});

test('v37 forecast and summary UI are present on both supported entry paths',async()=>{
  const g=await v36KitchenHarness(),s=g.state;
  for(const entry of [html,rootEntry])for(const id of ['shiftPlan','shiftDay','shiftPeriod','shiftFeatured','shiftSeats','prepDay','prepForecast','endShiftSummary'])assert.ok(entry.includes('id="'+id+'"'),id);
  assert.match(css,/\.shift-plan\[data-period="rush"\]/);
  s.phase='prep';g.renderShiftPlan();assert.match(g.els.prepDay.textContent,/1일차.*계란 라면/);assert.match(g.els.prepForecast.textContent,/40초/);
  s.phase='service';s.tutorial.active=true;g.renderShiftPlan();assert.equal(g.els.shiftPlan.classList.contains('hidden'),true);
  s.tutorial.active=false;s.time=100;g.kitchen.hallSeats=[{enabled:true,occupiedBy:1},{enabled:true,dirtyPending:true},{enabled:false}];
  g.renderShiftPlan();assert.equal(g.els.shiftPlan.classList.contains('hidden'),false);assert.equal(g.els.shiftPlan.dataset.period,'rush');
  assert.match(g.els.shiftPeriod.textContent,/러시아워/);assert.match(g.els.shiftSeats.textContent,/2\/2.*만석/);
  s.closing=true;g.renderShiftPlan();assert.equal(g.els.shiftPlan.dataset.period,'closing');assert.equal(g.els.shiftPeriod.textContent,'마감 정리');
});

// A complete deterministic engine session with simulated customer/cook travel.
// This is not a browser playthrough; the actual JS order scheduler, engine,
// handoff, closing, bank and day-reset code execute without physics or rendering.
test('v37 complete shift banks real sale totals, summarizes demand and advances day',async t=>{
  const g=await v36KitchenHarness(),s=g.state;
  s.tutorial.active=false;s.orders=[];g.progress.tutorialDone=true;
  s.shiftPlan=g.makeShiftPlan(1,['egg','green','cheeseEgg']);
  const seats=Array.from({length:2},(_,slot)=>({slot,enabled:true,occupiedBy:null,dirtyPending:false,exitAt:Infinity}));
  g.kitchen.hallSeats=seats;
  let elapsed=0,nextCook=18,peakCount=0,served=0,peakConcurrency=0;
  g.kitchen.beginCustomerArrival=o=>{
    const chair=seats[o.slot];assert.equal(chair.occupiedBy,null);
    chair.occupiedBy=o.id;chair.exitAt=Infinity;
    o.paused=true;o.arriving=true;o.seated=false;o.seatAt=elapsed+5;
    if(o.shiftPeriod==='rush')peakCount++;
    return true
  };
  g.kitchen.beginDining=id=>{seats.find(c=>c.occupiedBy===id).exitAt=elapsed+14};
  g.kitchen.dismissCustomerOrder=id=>{const seat=seats.find(c=>c.occupiedBy===id);if(seat)seat.exitAt=elapsed+5};
  g.kitchen.hasActiveDiningCustomers=()=>seats.some(c=>c.occupiedBy!=null);
  g.spawnOrder();g.spawnOrder();
  for(elapsed=1;elapsed<=210&&s.running;elapsed++){
    g.tick(1000);
    for(const chair of seats)if(chair.exitAt<=elapsed){chair.occupiedBy=null;chair.exitAt=Infinity}
    for(const o of s.orders)if(o.arriving&&o.seatAt<=elapsed){o.arriving=false;o.paused=false;o.seated=true}
    if(elapsed>=nextCook){
      const order=s.orders.find(o=>o.seated&&!o.paused);
      if(order){const recipe=g.restaurant.recipes.get(order.recipeId);
        s.heldItem={kind:'meal',recipeId:recipe.id,orderId:order.id,name:recipe.name,quality:90};
        g.serveHeldMeal();g.finishServe();served++;nextCook=elapsed+18
      }
    }
    g.updateGame(1);
    peakConcurrency=Math.max(peakConcurrency,s.orders.length)
  }
  assert.equal(s.running,false);assert.equal(s.phase,'ended');assert.equal(g.progress.shifts,1);
  assert.equal(g.progress.cash,s.revenue);assert.equal(s.served,served);assert.ok(served>=5);
  assert.equal(peakConcurrency,2);assert.ok(peakCount>=1);assert.ok(s.shiftStats.rushServed>=1);
  assert.equal(s.orders.length,0);assert.ok(elapsed<=210);
  assert.match(g.els.endShiftSummary.textContent,/1일차/);
  assert.match(g.els.endShiftSummary.textContent,/점심 주문 [1-9]/);
  t.diagnostic('simulated 150s shift: '+served+' served, '+s.revenue+' won, '+s.shiftStats.rushServed+' rush orders, '+s.shiftStats.featuredBonus+' featured bonus, '+elapsed+'s incl. closing');
  g.resetGameState();
  assert.equal(s.phase,'prep');assert.equal(s.shiftPlan.day,2);assert.equal(s.shiftPlan.featuredId,'green');assert.equal(s.shiftPlan.rushStart,50);
  assert.equal(s.shiftStats.featured,0);assert.equal(s.shiftStats.featuredBonus,0);assert.equal(s.shiftStats.rushServed,0);
  assert.equal(s.time,150);assert.equal(s.revenue,0);assert.equal(s.orderHistory.length,0);
});


test('v38 researched sides unlock independently and do not alter the first-day menu',async()=>{
 const g=await v36KitchenHarness();
 assert.equal(g.availableRecipeIds().includes('dumpling'),false);
 assert.equal(g.availableRecipeIds().includes('hotdog'),false);
 g.progress.owned.dumplingMenu=1;
 assert.equal(g.availableRecipeIds().includes('dumpling'),true);
 assert.equal(g.availableRecipeIds().includes('hotdog'),false);
 g.progress.owned.hotdogMenu=1;
 assert.equal(g.availableRecipeIds().includes('hotdog'),true);
 assert.equal(g.getShiftPlan().featuredId,'egg');
});
test('v38 pan requires two sides, rejects water and serves through the shared engine',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.dumplingMenu=1;
 const o=g.restaurant.spawnOrder('dumpling',{seated:true,slot:0});
 assert.equal(g.assignOrderToPot(0,o.id,false),true);s.selectedPot=0;
 assert.equal(g.canUseAction('water',0),false);
 assert.equal(g.canUseAction('plate',0),false);
 g.pickIngredient('dumpling');assert.equal(g.insertHeldIntoPot(0),true);
 g.updatePots(4);assert.equal(g.canUseAction('plate',0),false);
 assert.equal(g.applyAction(0,'flip'),true);assert.equal(g.applyAction(0,'flip'),false);
 g.updatePots(4);assert.equal(g.qualityFor(s.pots[0],g.restaurant.recipes.get('dumpling')),100);
 assert.equal(g.platePot(0),true);g.finishPlate();
 assert.equal(s.heldItem.recipeId,'dumpling');g.serveHeldMeal();g.finishServe();
 assert.equal(s.served,1);assert.ok(s.revenue>0);assert.equal(s.heldItem,null);
});
test('v38 fryer has its own time window and cannot flip; burnt food is recoverable',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.hotdogMenu=1;
 const o=g.restaurant.spawnOrder('hotdog',{seated:true,slot:0});
 assert.equal(g.assignOrderToPot(0,o.id,false),true);s.selectedPot=0;
 g.pickIngredient('hotdog');assert.equal(g.insertHeldIntoPot(0),true);
 assert.equal(g.canUseAction('flip',0),false);g.updatePots(3);
 assert.equal(g.canUseAction('plate',0),false);g.updatePots(3);
 assert.equal(g.qualityFor(s.pots[0],g.restaurant.recipes.get('hotdog')),100);
 g.updatePots(7);assert.equal(s.pots[0].burnt,true);assert.equal(g.canUseAction('plate',0),false);
 g.requestDiscard();g.requestDiscard();assert.equal(s.pots[0].burnt,false);
 assert.equal(s.pots[0].orderId,o.id);g.pickIngredient('hotdog');assert.equal(g.insertHeldIntoPot(0),true);
 g.updatePots(6);assert.equal(g.platePot(0),true);g.finishPlate();g.serveHeldMeal();g.finishServe();
 assert.equal(s.served,1);assert.ok(s.revenue>0);
});
test('v38 side cooking assets are available',()=>{
 for(const f of ['assets/game/3d/interiors/modular-sushi-restaurant-kit/gyoza.glb','assets/game/food/corn-dog.glb','assets/game/3d/food/ultimate-food-pack/frying-pan.glb'])assert.ok(require('node:fs').existsSync(require('node:path').join(__dirname,'..',f)),f);
});


test('v38 an early pan flip still offers the correct second-side window but lowers quality',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.dumplingMenu=1;
 const o=g.restaurant.spawnOrder('dumpling',{seated:true,slot:0});
 g.assignOrderToPot(0,o.id,false);s.selectedPot=0;
 g.pickIngredient('dumpling');g.insertHeldIntoPot(0);
 g.updatePots(2);assert.equal(g.applyAction(0,'flip'),true);
 g.updatePots(4);const p=s.pots[0],r=g.restaurant.recipes.get('dumpling');
 assert.match(g.sidePrompt(p,r),/지금 담기/);
 assert.equal(g.qualityFor(p,r),86);
 assert.equal(g.canUseAction('plate',0),true);
});

test('v39 expired side ticket immediately reuses a compatible in-flight dish without resetting its timer',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.dumplingMenu=1;
 const expired=g.restaurant.spawnOrder('dumpling',{seated:true,slot:0,patience:0.01});
 const replacement=g.restaurant.spawnOrder('dumpling',{seated:true,slot:1,patience:100});
 assert.equal(g.assignOrderToPot(0,expired.id,false),true);s.selectedPot=0;
 g.pickIngredient('dumpling');assert.equal(g.insertHeldIntoPot(0),true);g.updatePots(4);
 g.updateOrders(1);
 assert.equal(s.orders.some(o=>o.id===expired.id),false);
 assert.equal(s.pots[0].orderId,replacement.id);assert.equal(s.pots[0].sideTime,4);
 assert.equal(g.applyAction(0,'flip'),true);g.updatePots(4);
 assert.equal(g.platePot(0),true);g.finishPlate();
 assert.equal(s.heldItem.orderId,replacement.id);g.serveHeldMeal();g.finishServe();
 assert.equal(s.served,1);assert.equal(s.orders.length,0);
});

test('v39 later same-menu arrival prefers orphaned food over a selected empty burner and rejects incompatible or burnt food',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.hotdogMenu=1;
 const expired=g.restaurant.spawnOrder('hotdog',{seated:true,slot:0,patience:0.01});
 g.assignOrderToPot(0,expired.id,false);s.selectedPot=0;g.pickIngredient('hotdog');g.insertHeldIntoPot(0);g.updatePots(3);
 g.updateOrders(1);assert.equal(s.pots[0].orderId,null);assert.equal(g.sideRecipe(s.pots[0]).id,'hotdog');
 const ramen=g.restaurant.spawnOrder('egg',{seated:true,slot:0});s.selectedPot=1;
 assert.equal(g.assignOrderToPot(0,ramen.id,false),false);assert.equal(g.bindSeatedOrder(ramen),true);
 assert.equal(s.pots[1].orderId,ramen.id);
 const replacement=g.restaurant.spawnOrder('hotdog',{seated:true,slot:1});
 assert.equal(g.bindSeatedOrder(replacement),true);assert.equal(s.pots[0].orderId,replacement.id);
 assert.equal(s.pots[0].sideTime,3);assert.equal(g.assignOrderToPot(0,ramen.id,false),false);
 g.releaseOrderBinding(replacement.id);g.updatePots(10);assert.equal(s.pots[0].burnt,true);
 assert.equal(g.ensurePotOrder(0),null);assert.equal(s.pots[0].orderId,null);
});

test('v39 mixed orders keep their ingredients, timers and fridge recommendations separate',async()=>{
 const g=await v36KitchenHarness(),s=g.state;s.tutorial.active=false;s.orders=[];
 g.progress.owned.dumplingMenu=1;
 const pan=g.restaurant.spawnOrder('dumpling',{seated:true,slot:0}),ramen=g.restaurant.spawnOrder('egg',{seated:true,slot:1});
 g.assignOrderToPot(0,pan.id,false);g.assignOrderToPot(1,ramen.id,false);
 s.selectedPot=0;assert.equal(g.recommendedToppingIngredient(),'dumpling');
 g.pickIngredient('dumpling');assert.equal(g.insertHeldIntoPot(0),true);
 assert.equal(g.kitchen.helperCanDeliver('water',s.pots[0]),false);
 assert.equal(g.kitchen.helperCanDeliver('dumpling',s.pots[1]),false);
 g.pickIngredient('water');assert.equal(g.insertHeldIntoPot(0),false);assert.equal(s.heldItem.id,'water');
 assert.match(g.els.toast.textContent,/군만두/);assert.equal(g.insertHeldIntoPot(1),true);
 for(const id of ['noodle','soup']){g.pickIngredient(id);assert.equal(g.insertHeldIntoPot(1),true)}
 assert.equal(g.recommendedToppingIngredient(),'egg');
 g.pickIngredient('egg');assert.equal(g.insertHeldIntoPot(1),true);g.updatePots(4);
 assert.equal(g.applyAction(0,'flip'),true);g.updatePots(4);assert.equal(g.platePot(0),true);g.finishPlate();
 assert.equal(s.heldItem.recipeId,'dumpling');g.serveHeldMeal();g.finishServe();
 g.updatePots(4);assert.equal(g.platePot(1),true);g.finishPlate();
 assert.equal(s.heldItem.recipeId,'egg');g.serveHeldMeal();g.finishServe();
 assert.equal(s.served,2);assert.equal(s.orders.length,0);assert.ok(s.revenue>0);
});
