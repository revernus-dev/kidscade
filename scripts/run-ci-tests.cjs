#!/usr/bin/env node
'use strict';

const { spawnSync } = require('node:child_process');

const TEST_FILES = [
  "tests/ci-scope.test.cjs",
  "tests/clap-369.test.cjs",
  "tests/avatar-v4.test.cjs",
  "tests/avatar-economy.test.cjs",
  "tests/chibi-account.test.mjs",
  "tests/swipe-spelling.test.cjs",
  "tests/deploy-freshness.test.cjs",
  "tests/another-earth-event-focus.test.mjs",
  "tests/matter-playground.test.cjs",
  "tests/picture-slide.test.mjs",
  "tests/return-nudge.test.cjs",
  "tests/game-rank-tabs.test.cjs",
  "tests/local-intervals.test.cjs",
  "tests/gallery-browser.test.cjs",
  "tests/high-corn-maze.test.cjs",
  "tests/high-corn-maze-browser-audit.cjs",
  "tests/ota-rewrite-reality.test.cjs",
  "tests/ota-story-continuity.test.cjs",
  "tests/ota-maze.test.cjs",
  "tests/probability-dice-survival.test.cjs",
  "tests/probability-dice-browser-audit.cjs",
  "tests/doodle-aquarium.test.cjs",
  "tests/settlement-preview.test.cjs",
  "tests/settlement-preview-ui.test.cjs",
  "tests/settlement-history.test.cjs",
  "tests/settlement-prehistory.test.cjs",
  "tests/settlement-civilization.test.cjs",
  "tests/settlement-bronze.test.cjs",
  "tests/parabola-battle.test.cjs",
  "tests/parabola-battle-flow.test.cjs",
  "tests/lab-water-sort.test.cjs",
  "tests/road-weaver-core.test.mjs",
  "tests/rotary-club-interchanges.test.mjs",
  "tests/rotary-club-traffic-expansion.test.mjs",
  "tests/rotary-club-junction-safety.test.mjs",
  "tests/rotary-club-traffic-rework.test.mjs",
  "tests/rotary-club-qa-loops.test.mjs",
  "tests/rotary-club-ui.test.cjs",
  "tests/daily-english.test.cjs",
  "tests/yi-sun-sin-sim.test.cjs",
  "tests/yi-sun-sin-survival.test.mjs",
  "tests/molecule-workshop.test.cjs",
  "tests/one-life-joseon-fate-v344.test.cjs",
  "tests/one-life-joseon-magistrate-v345.test.cjs",
  "tests/one-life-joseon-social-v346.test.cjs",
  "tests/one-life-goryeo-v343.test.cjs",
  "tests/one-life-collaboration-v341.test.cjs",
  "tests/one-life-diaspora-v340.test.cjs",
  "tests/one-life-paths-v339.test.cjs",
  "tests/one-life-choice-clarity-v1.test.cjs",
  "tests/one-life-household-v342.test.cjs",
  "tests/one-life-random-save-v342.test.cjs",
  "tests/one-life-biography-audit-v24.test.cjs",
  "tests/one-life-biography-prose-v1.test.cjs",
  "tests/one-life-live-prose-v1.test.cjs",
  "tests/one-life-branches.test.cjs",
  "tests/one-life-captivity-border-v23.test.cjs",
  "tests/one-life-calendar-v337.test.cjs",
  "tests/one-life-history-life-v338.test.cjs",
  "tests/one-life-ending-compare-v1.test.cjs",
  "tests/one-life-replay-country-v1.test.cjs",
  "tests/one-life-ending-era-v1.test.cjs",
  "tests/one-life-auto-choice-v1.test.cjs",
  "tests/one-life-historical-auto-play-qa.test.cjs",
  "tests/one-life-life-variety-v1.test.cjs",
  "tests/one-life-editorial-v1.test.cjs",
  "tests/one-life-choice-summary-v1.test.cjs",
  "tests/one-life-lived-scene.test.cjs",
  "tests/one-life-sprite-composer-v1.test.cjs",
  "tests/one-life-historical-sprites-v1.test.cjs",
  "tests/one-life-choice-consequences-v25.test.cjs",
  "tests/one-life-choice-invariants-v27.test.cjs",
  "tests/one-life-colonial-coverage-v21.test.cjs",
  "tests/one-life-concrete-choices-v26.test.cjs",
  "tests/one-life-consequences-v30.test.cjs",
  "tests/one-life-country.test.cjs",
  "tests/one-life-custom-birth-v20.test.cjs",
  "tests/one-life-historical.test.cjs",
  "tests/one-life-integrity-v328.test.cjs",
  "tests/one-life-joseon-branches-v325.test.cjs",
  "tests/one-life-joseon-careers.test.cjs",
  "tests/one-life-joseon-economy.test.cjs",
  "tests/one-life-joseon-policy.test.cjs",
  "tests/one-life-joseon-social.test.cjs",
  "tests/one-life-joseon-v11-late-social.test.cjs",
  "tests/one-life-joseon-v12-regional.test.cjs",
  "tests/one-life-joseon-v13-war-recovery.test.cjs",
  "tests/one-life-joseon-v14-captivity-generations.test.cjs",
  "tests/one-life-joseon-v15-genealogy.test.cjs",
  "tests/one-life-joseon-v16-branches.test.cjs",
  "tests/one-life-joseon-v17-branch-switch.test.cjs",
  "tests/one-life-joseon-v18-sedo-samjeong.test.cjs",
  "tests/one-life-joseon-v19-local-office.test.cjs",
  "tests/one-life-joseon-v2.test.cjs",
  "tests/one-life-joseon-v3.test.cjs",
  "tests/one-life-joseon-v4.test.cjs",
  "tests/one-life-joseon-v5.test.cjs",
  "tests/one-life-joseon-v6.test.cjs",
  "tests/one-life-joseon-v7.test.cjs",
  "tests/one-life-joseon-women-v326.test.cjs",
  "tests/one-life-joseon-women-v327.test.cjs",
  "tests/one-life-joseon.test.cjs",
  "tests/one-life-lineage-v8-village-v9.test.cjs",
  "tests/one-life-narrative-tone.test.cjs",
  "tests/one-life-language-polish-three-passes.test.cjs",
  "tests/one-life-pixel-home-v1.test.cjs",
  "tests/one-life-life-paths-audit-v1.test.cjs",
  "tests/one-life-five-narrative-loops-v1.test.cjs",
  "tests/one-life-death-ui-v2.test.cjs",
  "tests/one-life-full-lives-cross-era-smoke-v1.test.cjs",
  "tests/one-life-narrative-v334.test.cjs",
  "tests/one-life-narrative-v335.test.cjs",
  "tests/one-life-official-stats.test.cjs",
  "tests/one-life-pixel-v331.test.cjs",
  "tests/one-life-screen-flow.test.cjs",
  "tests/one-life-sillok-annals.test.cjs",
  "tests/one-life-travel-v22.test.cjs",
  "tests/one-life-v10.test.cjs",
  "tests/one-life-v12.test.cjs",
  "tests/one-life-v13.test.cjs",
  "tests/one-life-v2.test.cjs",
  "tests/one-life-v6.test.cjs",
  "tests/one-life-v7.test.cjs",
  "tests/one-life-v8.test.cjs",
  "tests/one-life-v9.test.cjs",
  "tests/one-life-voice.test.cjs",
  "tests/one-life-world-events.test.cjs",
  "tests/one-life.test.cjs",
  "tests/openmon-dex.test.cjs",
  "tests/openmon-roster.test.cjs",
  "tests/openmon-expedition.test.cjs",
  "tests/kidsmon-brand.test.cjs",
  "tests/kidsmon-onboarding.test.cjs",
  "tests/kidsmon-turn-battle.test.cjs",
  "tests/kidsmon-weaken-expiry.test.cjs",
  "tests/kidsmon-all-moves-execution.test.cjs",
  "tests/kidsmon-tactics-v3.test.cjs",
  "tests/kidsmon-trainer-three-vs-three.test.cjs",
  "tests/kidsmon-world-habitats.test.cjs",
  "tests/kidsmon-regional-gyms.test.cjs",
  "tests/kidsmon-move-dex.test.cjs",
  "tests/kidsmon-family-signatures.test.cjs",
  "tests/cosmic-growth.test.cjs",
  "tests/interstellar.test.cjs",
  "tests/number-tower-avatar.test.cjs",
  "tests/four-games-avatar-integration.test.cjs",
  "tests/pixel-avatar-studio.test.cjs",
  "tests/avatar-wardrobe.test.cjs",
  "tests/avatar-clothing-studio.test.cjs",
  "tests/school-starter.test.cjs",
  "tests/audio-manager.test.cjs",
  "tests/audio-integration.test.cjs",
  "tests/touch-interaction-guard.test.cjs",
  "tests/game-cover-overrides.test.cjs",
  "tests/game-description-overrides.test.cjs",
  "tests/profile-history.test.cjs",
  "tests/activity-feed.test.cjs",
  "tests/playtime-state.test.cjs",
  "tests/index-base-playtime.test.cjs",
  "tests/retire-lobby-seeds.test.mjs",
  "tests/daily-progress.test.cjs",
  "tests/daily-ui.test.cjs",
  "tests/index-base-daily-progress.test.cjs",
  "tests/achievement-state.test.cjs",
  "tests/game-outcome-profiles.test.cjs",
  "tests/game-result-wiring-batch1.test.cjs",
  "tests/rich-achievements-batch.test.cjs",
  "tests/index-base-achievement.test.cjs",
  "tests/achievement-system.test.cjs",
  "tests/theme-ui.test.cjs",
  "tests/retired-canvas-pets.test.cjs",
  "tests/retired-garden-css.test.cjs",
  "tests/retired-pet-shop.test.cjs",
  "tests/auto-update.test.cjs",
  "tests/auto-update-race.test.cjs",
  "tests/ui-information-architecture.test.cjs",
  "tests/ui-visual-polish.test.cjs",
  "tests/accounts.test.mjs",
  "tests/student-revision.test.mjs",
  "tests/student-recovery.test.cjs",
  "tests/account-ui-observer.test.cjs",
  "tests/teacher-management.test.mjs",
  "tests/class-invites.test.mjs",
  "tests/teacher-classroom-v73.test.mjs",
  "tests/teacher-classroom-v74.test.mjs",
  "tests/teacher-classroom-v76-sound.test.mjs",
  "tests/character-3d-studio.test.mjs",
  "tests/economy.test.mjs",
  "tests/economy-v3.test.mjs",
  "tests/economy-job-capabilities.test.mjs",
  "tests/economy-real-estate.test.mjs",
  "tests/season-shop.test.mjs",
  "tests/platform-integration.test.mjs",
  "tests/sprout-power.test.mjs",
  "tests/game-records.test.mjs",
  "tests/cloud-saves.test.mjs",
  "tests/multiplayer.test.mjs",
  "tests/wordchain.test.mjs",
  "tests/wordchain-realtime-v2.test.mjs",
  "tests/history-live.test.mjs",
  "tests/history-figure-sort.test.mjs",
  "tests/rhythm-dash-v11.test.cjs",
  "tests/alien-pizza-dx2.test.cjs",
  "tests/fraction-smith.test.cjs",
  "tests/market-walk.test.cjs",
  "tests/pass-mafia.test.cjs",
  "tests/seed-futsal.test.cjs",
  "tests/maratang-selfbar.test.cjs",
  "tests/nail-artist-tycoon.test.cjs",
  "tests/world-flag-master-v2.test.cjs",
  "tests/k-travel-world-marble.test.cjs",
  "tests/hanja-card-grade-test.test.cjs",
  "tests/bunsik-kitchen.test.cjs",
  "tests/restaurant-engine.test.cjs",
  "tests/deep-diver-2d.test.cjs",
  "tests/code-breaker-dx.test.cjs",
  "tests/code-quest-v4.test.cjs",
  "tests/code-quest-full-campaign.test.cjs",
"tests/unification-war-v12.test.cjs",
  "tests/police-patrol.test.cjs",
  "tests/driver-license.test.cjs",
  "tests/folklore-night-guard-persistence.test.cjs",
  "tests/haunted-school-exorcist.test.cjs",
  "tests/midnight-diner.test.cjs",
  "tests/midnight-diner-first-course.test.cjs",
  "tests/quarantine-field-topdown.test.cjs",
  "tests/drone-pilot-v3.test.cjs",
  "tests/byeokrando-tutorial.test.cjs",
  "tests/math-tower-defense-3d.test.cjs",
  "tests/spelling-frog-assets.test.cjs",
  "tests/word-blaster.test.cjs",
  "tests/word-siege.test.cjs",
  "tests/cleanup-squad.test.cjs",
  "tests/tidy-king.test.cjs",
  "tests/squid-memory-bridge.test.cjs",
  "tests/squid-survival.test.cjs",
  "tests/squid-survival-mini.test.cjs",
  "tests/squid-survival-design.test.cjs",
  "tests/squid-survival-versus.test.cjs",
  "tests/squid-versus-browser-audit.test.cjs",
  "tests/dalgona-trace.test.cjs",
  "tests/squid-memory-bridge-assets.test.cjs",
  "tests/ecopolis.test.cjs",
  "tests/animal-face-search.test.cjs",
  "tests/mot-chatgetda-kkwaekkori.test.cjs",
  "tests/high-twelve-island.test.cjs",
  "tests/traditional-play-yard.test.cjs",
  "tests/bridge-builder.test.cjs",
  "tests/bridge-builder-interaction.test.cjs",
  "tests/cube-geometry-studio.test.cjs",
  "tests/cube-geometry-visual-quiz.test.cjs",
  "tests/cube-architect-v31.test.cjs",
  "tests/cube-architect-camp.test.cjs",
  "tests/cube-architect-base-life.test.cjs",
  "tests/cube-architect-survival-tutorial.test.cjs",
  "tests/cube-architect-guided-tutorial.test.cjs",
  "tests/cube-architect-mobile-radial.test.cjs",
  "tests/cube-architect-physics.test.cjs",
  "tests/cube-architect-simple-controls.test.cjs",
  "tests/cube-architect-experience.test.cjs",
  "tests/cube-architect-shrine.test.cjs",
  "tests/rule-lab.test.cjs",
  "tests/rule-lab-maze-rework.test.cjs",
  "tests/rule-lab-maze-fog.test.cjs",
  "tests/rule-lab-settings-mode.test.cjs",
  "tests/rule-lab-settings-playthrough.test.cjs",
  "tests/story-builder-spelling.test.cjs",
  "tests/story-builder-flow.test.cjs",
  "tests/server-stats-worker.test.mjs",
  "tests/server-stats-client.test.cjs",
  "tests/stats-rankings.test.cjs",
  "tests/storage.test.cjs",
  "tests/game-classification.test.cjs","tests/catalog-metadata.test.cjs","tests/catalog-discovery.test.cjs","tests/game-sdk.test.cjs","tests/game-frame-shell.test.cjs","tests/game-sdk-adoption.test.cjs","tests/source-owned-integrations.test.cjs",
  "tests/age-navigation.test.cjs",
  "tests/game-launcher.test.cjs",
  "tests/game-exit-navigation.test.cjs",
  "tests/release-smoke.test.cjs",
  "tests/game-filenames.test.cjs",
  "tests/recommendations.test.cjs",
  "tests/home-v2.test.cjs",
  "tests/lobby-recovery.test.cjs",
  "tests/lobby-mobile-review.test.cjs",
  "tests/lobby-dialog-loading.test.cjs",
  "tests/garden.test.cjs",
  "tests/world-v3-hud.test.cjs",
  "tests/zombie-rescue.test.cjs",
  "tests/world-v3-progression.test.cjs",
  "tests/world-v3-homestead.test.cjs",
  "tests/world-v3-starter-loop.test.cjs",
  "tests/world-v3-town.test.cjs",
  "tests/world-v3-survival-pets.test.cjs",
  "tests/seed-world-meta.test.cjs",
  "tests/juice-maker-farm.test.cjs",
  "tests/korean-farm-prototype.test.mjs",
  "tests/korean-farm-simulation.test.mjs",
  "tests/korean-farm-animation-color.test.mjs",
  "tests/korean-farm-action-flow.test.mjs",
  "tests/korean-farm-village-scene.test.mjs",
  "tests/korean-farm-navigation-hud.test.mjs",
  "tests/korean-farm-rice-transplant.test.mjs",
  "tests/korean-farm-manual-work-v2.test.mjs",
  "tests/bumper-roulette-fair-play.test.cjs",
  "tests/main-architecture.test.cjs"
];

const {plan,changes,deploymentChanges} = require('./ci-scope.cjs');
const changed = process.argv.includes('--pr') ? changes()
  : process.argv.includes('--deploy') ? deploymentChanges()
  : process.argv.includes('--v4') && !process.env.CI ? ['avatar-v4.html'] : null;
const scope = plan(changed, TEST_FILES);
console.log('Regression scope:',scope.full?'full':'targeted',scope.files.length,'of',TEST_FILES.length);
if (process.argv.includes('--plan')) {
  const outputs = ['full='+scope.full, 'browser='+Boolean(scope.audits.length),
    ...scope.audits.map(key => key+'=true')];
  console.log('Node tests:', scope.files.length, '/', TEST_FILES.length, outputs.join(' '));
  if (process.env.GITHUB_OUTPUT) require('node:fs').appendFileSync(process.env.GITHUB_OUTPUT,outputs.join('\n')+'\n');
  process.exit(0);
}
const results = [];

function run(label, command, args) {
  console.log('\n============================================================');
  console.log(label);
  console.log('============================================================');
  const result = spawnSync(command, args, {
    stdio: 'inherit',
    env: process.env
  });
  const status = Number.isInteger(result.status) ? result.status : 1;
  results.push({ label, status });
  return status === 0;
}

// These browser and simulation checks have hit the shared worker deadline on
// CI. Run their original assertions serially with a separate time budget.
const ISOLATED_TEST_FILES = [
  'tests/mot-chatgetda-kkwaekkori.test.cjs',
  'tests/high-corn-maze-browser-audit.cjs',
  'tests/seed-futsal.test.cjs'
];
for (const file of ISOLATED_TEST_FILES) {
  if (!TEST_FILES.includes(file)) throw new Error(`Missing required isolated test: ${file}`);
}
const isolated = ISOLATED_TEST_FILES.filter(file => scope.files.includes(file));
const PARALLEL_TEST_FILES = scope.files.filter(file => !ISOLATED_TEST_FILES.includes(file));

if (PARALLEL_TEST_FILES.length) run(
  'Kidscade regression tests',
  process.execPath,
  ['--test', '--test-timeout=120000', '--test-concurrency=4', ...PARALLEL_TEST_FILES]
);

if (isolated.length) run(
  'Browser and simulation regression tests (isolated)',
  process.execPath,
  ['--test', '--test-timeout=240000', '--test-concurrency=1', ...isolated]
);

run(
  'Kidscade storage namespace audit',
  process.execPath,
  ['scripts/storage-audit.cjs', '--strict']
);

run(
  'Kidscade deployment path audit',
  process.execPath,
  ['scripts/deployment-audit.cjs', '--strict']
);

run(
  'Kidscade architecture ratchet',
  process.execPath,
  ['scripts/architecture-ratchet.cjs']
);

const failed = results.filter(result => result.status !== 0);
console.log('\n============================================================');
console.log('CI suite summary');
console.log('============================================================');
for (const result of results) {
  console.log(`- ${result.status === 0 ? 'PASS' : 'FAIL'}  ${result.label}`);
}

if (failed.length) {
  console.error(`\n${failed.length} CI group(s) failed. See the complete logs above; later groups were still executed.`);
  process.exitCode = 1;
} else {
  console.log('\nAll Kidscade CI groups passed.');
}
