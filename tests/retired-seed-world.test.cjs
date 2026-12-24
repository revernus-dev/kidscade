const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');

test('retired world leaves no boot scripts, rewards or pet save writes', () => {
  const lobby = read('index_base.html');
  const boot = lobby + read('main-bootstrap.js') + read('garden.js');
  assert.doesNotMatch(boot, /seed-house-entry\.js|life-world-integration\.js|seed-world-meta\.js|openKidscadeLifeWorld|recordGardenSession|savePet\(|setItem\(['"]kidscade_pet/);
  assert.match(boot, /avatar-preview-boot-fix\.js/);
  assert.doesNotMatch(lobby, /data-sook-panel="room"|id="shop-modal"|id="pet-widget"/);
  assert.doesNotMatch(lobby,/data-sook-panel|switchSookTab/);
});

test('world release excludes gameplay but restores bookmark return pages', () => {
  const build = read('scripts/build-cloudflare.cjs');
  const source = build.slice(build.indexOf('const EXCLUDED_TOP'), build.indexOf('function copyTrackedFile'));
  const publish = new Function('path', source + '\nreturn shouldPublish;')(path);
  for (const file of ['world-v2/kidscade-world-storage.js', 'world-v3/kidscade-world-v3.js', 'seed-house-entry.js', 'life-world-integration.js', 'seed-world-meta.js']) assert.equal(publish(file), false);
  for (const file of ['life-world.html', 'world-v2/kidscade-world.html', 'world-v3/kidscade-world.html']) {
    assert.equal(publish(file), false);
    assert.ok(build.includes("'" + file + "'"));
  }
  assert.match(build, /http-equiv="refresh" content="0;url=\/"/);
  for (const file of ['avatar-integration.js', 'daily-ui.js', 'achievement-state.js', 'games/click-to-best/index.html']) assert.equal(publish(file), true);
});
