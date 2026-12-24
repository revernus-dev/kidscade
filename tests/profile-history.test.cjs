const test = require('node:test');
const assert = require('node:assert/strict');
const profile = require('../profile-history.js');

test('nickname cleanup is safe and capped at 12 characters', () => {
  assert.equal(profile.sanitizeNickname('  새싹   게이머  '), '새싹 게이머');
  assert.equal(profile.sanitizeNickname('<b>용사</b>'), 'b용사/b');
  assert.equal(profile.sanitizeNickname('abcdefghijklmnop'), 'abcdefghijkl');
});

test('sessions shorter than 30 seconds are not recorded', () => {
  const history = profile.recordSessionState(profile.emptyHistory(), {
    id: 'demo',
    category: 'math',
    seconds: 29
  }, new Date(2026, 8, 15, 10, 0).getTime());

  assert.equal(Object.keys(history.games).length, 0);
  assert.equal(history.recent.length, 0);
});

test('valid sessions aggregate play count, time and weekly totals', () => {
  const monday = new Date(2026, 8, 14, 10, 0).getTime();
  let history = profile.emptyHistory();
  history = profile.recordSessionState(history, { id: 'game-a', category: 'math', seconds: 60 }, monday);
  history = profile.recordSessionState(history, { id: 'game-a', category: 'math', seconds: 90 }, monday + 3600000);
  history = profile.recordSessionState(history, { id: 'game-b', category: 'lang', seconds: 30 }, monday + 7200000);

  const summary = profile.summarize(history, { now: monday + 7200000 });
  assert.equal(summary.totalPlays, 3);
  assert.equal(summary.totalSeconds, 180);
  assert.equal(summary.weekPlays, 3);
  assert.equal(summary.weekSeconds, 180);
  assert.equal(summary.uniqueGames, 2);
  assert.equal(summary.topGames[0].id, 'game-a');
  assert.equal(summary.topGames[0].plays, 2);
  assert.deepEqual(summary.recentGameIds, ['game-b', 'game-a']);
});

test('weekly totals roll over without losing cumulative history', () => {
  const firstMonday = new Date(2026, 8, 14, 10, 0).getTime();
  const nextMonday = new Date(2026, 8, 21, 10, 0).getTime();
  let history = profile.emptyHistory();
  history = profile.recordSessionState(history, { id: 'game-a', seconds: 45 }, firstMonday);
  history = profile.recordSessionState(history, { id: 'game-a', seconds: 75 }, nextMonday);

  const current = profile.summarize(history, { now: nextMonday });
  assert.equal(current.totalPlays, 2);
  assert.equal(current.totalSeconds, 120);
  assert.equal(current.weekPlays, 1);
  assert.equal(current.weekSeconds, 75);
});

test('profile normalization creates an anonymous local-only default', () => {
  const now = new Date(2026, 8, 15, 12, 0).getTime();
  const value = profile.normalizeProfile(null, now);
  assert.equal(value.nickname, '새싹 게이머');
  assert.equal(value.version, 1);
  assert.ok(value.createdAt.includes('2026-09-15'));
});

test('duration formatting stays compact for the MY SPACE card', () => {
  assert.equal(profile.formatDuration(0), '0분');
  assert.equal(profile.formatDuration(45), '45초');
  assert.equal(profile.formatDuration(125), '2분');
  assert.equal(profile.formatDuration(3720), '1시간 2분');
});

test('two devices combine same-game plays, retaining shared sessions only once',()=>{
  const date=Date.UTC(2026,10,4,12);
  const add=(h,n,seconds=60)=>profile.recordSessionState(h,{id:'puzzle',eventId:'event-number-'+n,seconds},date+n*1000);
  const before=add(profile.emptyHistory(),0);
  const shared=add(before,1);
  const mine=add(shared,2,90);
  const remote=add(shared,3,120);
  const combined=profile.mergeConcurrentGame('puzzle',before,mine,remote);
  assert.equal(combined.plays,4);
  assert.equal(combined.seconds,330);
  assert.deepEqual(combined.weeks[profile.weekKey(date)],{plays:4,seconds:330});
  assert.deepEqual(add(remote,3,120),remote);
  assert.deepEqual(profile.mergeConcurrentGame('puzzle',before,remote,remote),remote.games.puzzle);
  assert.equal(profile.mergeConcurrentGame('puzzle',before,add(before,2),add(before,2,90)),null);
});

test('identical times are distinct events and missing evidence is never guessed',()=>{
  const add=(h,n)=>profile.recordSessionState(h,{id:'g',eventId:'same-moment-'+n,seconds:45},1700000000000);
  const empty=profile.emptyHistory();
  const first=add(empty,1),second=add(empty,2);
  assert.equal(profile.mergeConcurrentGame('g',empty,first,second).plays,2);
  let many=empty;
  for(let i=1;i<=31;i++)many=add(many,i);
  assert.equal(profile.mergeConcurrentGame('g',empty,many,second),null);
  assert.equal(profile.mergeConcurrentGame('g',empty,{...first,recent:[]},second),null);
});
