const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(ROOT, rel), 'utf8');

test('index_base loads daily state and daily UI after the shared growth state', () => {
  const html = read('index_base.html');
  const growth = html.indexOf('<script src="sprout-power.js"></script>');
  const daily = html.indexOf('<script src="daily-progress.js"></script>');
  const dailyUi = html.indexOf('<script src="daily-ui.js"></script>');
  assert.ok(growth >= 0, 'sprout-power.js script tag is missing');
  assert.ok(daily > growth, 'daily-progress.js must load after sprout-power.js');
  assert.ok(dailyUi > daily, 'daily-ui.js must load after daily-progress.js');
});

test('mission rewards stay disconnected from the lobby', () => {
  const html = read('index_base.html');
  assert.doesNotMatch(html,/renderDailyMissions|updateMissionProgress|updateMission:/);
  assert.doesNotMatch(html, /function\s+getTodayMissionState\s*\(/);
  assert.doesNotMatch(html, /function\s+buildTodayMissionState\s*\(/);
  assert.doesNotMatch(html, /function\s+saveTodayMissionState\s*\(/);
  assert.doesNotMatch(html, /mission\.progress \+= 1/);
});

test('only attendance delegates to KidscadeDailyUI', () => {
  const html = read('index_base.html');
  assert.doesNotMatch(html, /KidscadeDailyUI\.claimDailyReward/);
  assert.match(html, /KidscadeDailyUI\.checkAttendance/);
  assert.doesNotMatch(html, /attendanceRewardPending/);
  assert.doesNotMatch(html, /localStorage\.setItem\('kidscade_attendance'/);
  assert.doesNotMatch(html, /localStorage\.setItem\('kidscade_daily_reward_claimed'/);
});

test('bootstrap cache-busts daily state and UI modules', () => {
  const bootstrap = read('main-bootstrap.js');
  assert.match(bootstrap, /withVersion\('daily-progress\.js'\)/);
  assert.match(bootstrap, /withVersion\('daily-ui\.js'\)/);
});
