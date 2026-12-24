const test = require('node:test');
const assert = require('node:assert/strict');
const launcher = require('../game-launcher.js');

function makeClassList(values = []) {
  const set = new Set(values);
  return {
    contains(value) { return set.has(value); }
  };
}

function makeCard({ id = 'demo', category = 'math', title = '데모 게임', href = 'demo.html', disabled = false, ariaDisabled = false } = {}) {
  return {
    dataset: { id, category },
    classList: makeClassList(disabled ? ['disabled'] : []),
    getAttribute(name) {
      return ({ 'data-id': id, 'data-category': category, href, 'aria-disabled': ariaDisabled ? 'true' : '' })[name] || '';
    },
    querySelector(selector) {
      if (selector === '.game-title') return { textContent: title };
      return null;
    }
  };
}

test('reward calculation preserves the 30-second threshold and standard rewards', () => {
  assert.deepEqual(launcher.calculateReward(29, 30), {
    eligible: false,
    sessionSec: 29,
    sessionMin: 0,
    durationText: '29초',
    rewardPower: 0
  });

  const short = launcher.calculateReward(30, 30);
  assert.equal(short.rewardPower, 1);
  assert.equal(short.durationText, '30초');

  const long = launcher.calculateReward(120, 30);
  assert.equal(long.rewardPower, 4);
});

test('open creates a catalog-driven session, remembers the game and opens the iframe payload', () => {
  const card = makeCard();
  let prevented = false;
  let session = null;
  let remembered = null;
  let modalPayload = null;
  const sounds = [];

  const result = launcher.open({
    target: { classList: makeClassList() },
    preventDefault() { prevented = true; }
  }, card, {
    getGame: () => ({ id: 'demo', title: '카탈로그 데모', href: 'catalog-demo.html', category: 'lang' }),
    getCard: () => card,
    now: () => 1000,
    playSound: sound => sounds.push(sound),
    startSession: value => { session = value; },
    remember: id => { remembered = id; },
    openModal: payload => { modalPayload = payload; }
  });

  assert.equal(prevented, true);
  assert.equal(result.opened, true);
  assert.equal(session.id, 'demo');
  assert.equal(session.category, 'lang');
  assert.equal(session.href, 'catalog-demo.html');
  assert.ok(session.profileEventId && session.profileEventId !== session.playEventId);
  assert.match(session.playEventId, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i);
  assert.equal(remembered, 'demo');
  assert.match(modalPayload.titleText, /카탈로그 데모/);
  assert.deepEqual(sounds, ['open']);
});

test('nested favorite or certificate controls never launch the game card', () => {
  const card = makeCard();
  let prevented = false;
  const result = launcher.open({
    target: {
      closest(selector) { return selector.includes('.fav-star') ? { className: 'fav-star' } : null; }
    },
    preventDefault() { prevented = true; }
  }, card);

  assert.equal(result.handled, false);
  assert.equal(result.reason, 'card-action');
  assert.equal(prevented, false);
});

test('open blocks disabled games before opening', () => {
  const card = makeCard({ disabled: true });
  let alertText = '';
  const result = launcher.open({ target: { classList: makeClassList() }, preventDefault() {} }, card, {
    getGame: () => ({ id: 'demo', disabled: true }),
    alert: text => { alertText = text; }
  });

  assert.equal(result.opened, false);
  assert.equal(result.reason, 'disabled');
  assert.match(alertText, /준비 중/);
});

test('open blocks aria-disabled cards and missing hrefs before opening', () => {
  const ariaCard = makeCard({ ariaDisabled: true });
  const disabledResult = launcher.open({ target: { classList: makeClassList() }, preventDefault() {} }, ariaCard, {
    getCard: () => ariaCard
  });
  assert.equal(disabledResult.reason, 'disabled');

  const missingHref = makeCard({ href: '' });
  const missingResult = launcher.open({ target: { classList: makeClassList() }, preventDefault() {} }, missingHref, {
    getCard: () => missingHref
  });
  assert.equal(missingResult.reason, 'missing-href');
});

test('close preserves play rewards without retired missions and garden writes', () => {
  const calls = [];
  const result = launcher.close({
    now: () => 121000,
    minRewardPlaySec: 30,
    getSession: () => ({ id: 'demo', category: 'math', startedAt: 1000 }),
    playSound: sound => calls.push(['sound', sound]),
    closeModal: () => calls.push(['modal-close']),
    checkpointPlayTime: at => calls.push(['checkpoint', at]),
    addCoins: (amount, reason) => calls.push(['coins', amount, reason]),
    addSproutPower: (amount, reason) => calls.push(['power', amount, reason]),
    updateMission: (category, id) => calls.push(['mission', category, id]),
    recordGardenSession: payload => calls.push(['garden', payload]),
    resetSession: () => calls.push(['reset']),
    syncBadges: () => calls.push(['badges'])
  });

  assert.equal(result.sessionSec, 120);
  assert.equal(result.reward.rewardPower, 4);
  assert.deepEqual(calls.slice(0, 2), [['modal-close'], ['sound', 'close']]);
  assert.equal(calls.some(call => call[0] === 'coins'), false);
  assert.ok(calls.some(call => call[0] === 'power' && call[1] > 0));
  assert.equal(calls.some(call=>['mission','garden'].includes(call[0])),false);
  assert.deepEqual(calls.slice(-2), [['reset'], ['badges']]);
});

test('short close saves time but does not grant reward', () => {
  const calls = [];
  const result = launcher.close({
    now: () => 21000,
    minRewardPlaySec: 30,
    getSession: () => ({ id: 'demo', category: 'math', startedAt: 1000 }),
    closeModal: () => {},
    checkpointPlayTime: () => calls.push('checkpoint'),
    addCoins: () => calls.push('coins'),
    addSproutPower: () => calls.push('power'),
    showToast: text => calls.push(text),
    resetSession: () => calls.push('reset'),
    syncBadges: () => calls.push('badges')
  });

  assert.equal(result.sessionSec, 20);
  assert.equal(result.reward.eligible, false);
  assert.equal(calls.includes('coins'), false);
  assert.equal(calls.includes('power'), false);
  assert.ok(calls.some(value => typeof value === 'string' && value.includes('20초')));
});

test('close always clears stale session state even when reward persistence throws', () => {
  const calls = [];
  const result = launcher.close({
    now: () => 61000,
    minRewardPlaySec: 30,
    getSession: () => ({ id: 'demo', category: 'math', startedAt: 1000, playEventId:'session-demo' }),
    closeModal: () => calls.push('modal-close'),
    checkpointPlayTime: () => calls.push('checkpoint'),
    recordPlay: (session, seconds) => calls.push(['analytics', session.playEventId, seconds]),
    addSproutPower: () => { throw new Error('storage failed'); },
    showToast: () => calls.push('toast'),
    resetSession: () => calls.push('reset'),
    syncBadges: () => calls.push('badges'),
    afterClose: () => calls.push('after-close')
  });

  assert.equal(result.handled, true);
  assert.ok(result.error instanceof Error);
  assert.ok(calls.some(call => Array.isArray(call) && call[0] === 'analytics' && call[2] === 60));
  assert.deepEqual(calls.slice(-3), ['reset', 'badges', 'after-close']);
});


test('deferred start screen does not start playtime before Start is pressed', () => {
  const card = makeCard();
  let started = 0;
  let remembered = 0;
  let payload = null;

  const result = launcher.open({
    target: { classList: makeClassList() },
    preventDefault() {}
  }, card, {
    deferLaunch: true,
    getGame: () => ({
      id:'demo', title:'데모 게임', href:'demo.html', category:'math',
      input:['touch'], sessionMinutes:5, difficulty:'easy', players:['solo']
    }),
    getCard: () => card,
    now: () => 4000,
    startSession: () => { started++; },
    remember: () => { remembered++; },
    openModal: value => { payload = value; }
  });

  assert.equal(result.opened, true);
  assert.equal(result.pending, true);
  assert.equal(result.session, null);
  assert.equal(started, 0);
  assert.equal(remembered, 0);
  assert.equal(typeof payload.onStart, 'function');

  const session = payload.onStart();
  assert.equal(started, 1);
  assert.equal(remembered, 1);
  assert.equal(session.startedAt, 4000);

  payload.onStart();
  assert.equal(started, 1, 'start callback must be idempotent');
});

test('launcher blocks a second game while the common start screen is pending', () => {
  const result = launcher.open({
    target: { classList: makeClassList() },
    preventDefault() {}
  }, makeCard(), {
    isLaunchPending: () => true
  });
  assert.equal(result.opened, false);
  assert.equal(result.reason, 'launch-pending');
});

test('result award capture observes only newly persisted, relevant unlocks and candidate transition',()=>{
  let state={unlocked:{old:{unlockedAt:1}}},calls=0;
  const defs={old:{gameId:'high_bridge_builder'},new:{gameId:'high_bridge_builder',title:'별 장갑 조건'},meta:{gameId:'kidscade',title:'첫 기록'},foreign:{gameId:'other',title:'다른 게임'}};
  const a={loadAchievementState:()=>state,getDefinition:id=>defs[id]};
  const r={getGameReward:()=>({label:'별 장갑',slot:9,option:4}),inspect:(_s,_o,{achievementState})=>({status:achievementState.unlocked.new?'candidate':'incomplete'})};
  const d={event:'result',status:'completed',gameId:'high_bridge_builder',resultViewToken:'round-1'};
  const dispatch=()=>{calls++;state={unlocked:{old:{unlockedAt:1},new:{unlockedAt:2},meta:{unlockedAt:2},foreign:{unlockedAt:2}}}};
  const got=launcher.captureResultAwards(d,d.gameId,dispatch,a,r);
  assert.deepEqual(got.unlocked.map(x=>x.id),['new','meta']);
  assert.equal(got.item.label,'별 장갑');
  assert.equal(launcher.captureResultAwards(d,d.gameId,dispatch,a,r),null);
  assert.equal(launcher.captureResultAwards(d,'other',dispatch,a,r),null);
  assert.equal(launcher.captureResultAwards({...d,status:'failed'},d.gameId,dispatch,a,r),null);
  assert.equal(calls,4);
  state={unlocked:{}};
  assert.equal(launcher.captureResultAwards(d,d.gameId,()=>{},a,r),null,'failed save must not announce');
  const m={...d,event:'milestone',name:'bridge_crossing'};
  const milestone=launcher.captureResultAwards(m,d.gameId,dispatch,a,r);
  assert.equal(milestone.item.label,'별 장갑');
});
test('result award receiver rejects stale tokens, wrong sender and account changes',()=>{
  const fs=require('node:fs'),vm=require('node:vm');
  const code=fs.readFileSync('app/platform/game-result-awards.js','utf8');
  const make=()=>({children:[],isConnected:true,hidden:false,textContent:'',
    append(...nodes){this.children.push(...nodes)},appendChild(node){this.append(node)},
    setAttribute(){},remove(){this.isConnected=false},closest(){return null}});
  const node=make();let listen,seq=0;
  const parent={KidscadeAccount:{account:{role:'student',loginId:'one'}}};
  const window={parent,location:{origin:'https://local.test'},crypto:{randomUUID:()=>String(++seq)},addEventListener:(_,fn)=>listen=fn};
  vm.runInNewContext(code,{window,document:{createElement:make}});
  const api=window.KidscadeResultAwards,first=api.begin(node),second=api.begin(node);
  const data={type:'kidscade:result-awards',token:second,unlocked:[{id:'a',title:'첫 기록'}],item:{slot:9,option:4,label:'별 장갑'}};
  const send=(d,source=parent,origin='https://local.test')=>listen({data:d,source,origin});
  const panel=node.children.at(-1);
  send({...data,token:first});send(data,{});send(data,parent,'https://other.test');
  assert.equal(panel.children.length,0);
  send(data);send(data);
  assert.equal(panel.children.length,2);
  assert.equal(panel.hidden,false);
  parent.KidscadeAccount.account.loginId='two';
  send(data);assert.equal(panel.isConnected,false);
  const fresh=api.begin(node);send({type:'kidscade:result-awards-clear'});assert.equal(node.children.at(-1).isConnected,false);
  assert.notEqual(fresh,second);
});

test('expanded award capture accepts three games only at their existing result event',()=>{
  for(const [gameId,event,fields] of [
    ['high_seed_fc_manager','result',{status:'completed',scope:'campaign'}],
    ['math_pi_memory','result',{status:'completed',scope:'session'}],
    ['high_classroom_war_3d','milestone',{name:'wardrobe_goal'}]
  ]){
    let state={unlocked:{}};
    const achievements={loadAchievementState:()=>state,getDefinition:id=>({id,gameId,title:'실제 업적'})};
    const detail={gameId,event,resultViewToken:'test-1',...fields};
    const dispatch=()=>{state={unlocked:{new:{unlockedAt:1}}}};
    const receipt=launcher.captureResultAwards(detail,gameId,dispatch,achievements,null);
    assert.equal(receipt.unlocked.length,1);
    assert.equal(launcher.captureResultAwards(detail,gameId,dispatch,achievements,null),null);
    state={unlocked:{}};
    assert.equal(launcher.captureResultAwards({...detail,resultViewToken:''},gameId,dispatch,achievements,null),null);
  }
});
