import {slots as wardrobeSlots} from '../worker/earned-wardrobe.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {
 CHIBI_ACCOUNT_CATALOG,CHIBI_ACCOUNT_DEFAULTS,
 sanitizeChibiAccountAvatar,isChibiAccountClothed
} from '../chibi/account-avatar-policy.mjs';
import {sanitizeSyncState,sanitizeStudentSyncState} from '../worker/accounts.mjs';

const ROOT=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');

test('partial and undressed Chibi accounts always gain a full allowed outfit',()=>{
 for(const fit of ['male','female']){
  const a=sanitizeChibiAccountAvatar({bodyFit:fit,parts:{top:'',bottom:null,shoes:'none',hair:'none'}});
  assert.equal(a.parts.top,CHIBI_ACCOUNT_DEFAULTS[fit].top);
  assert.equal(a.parts.bottom,CHIBI_ACCOUNT_DEFAULTS[fit].bottom);
  assert.equal(a.parts.shoes,CHIBI_ACCOUNT_DEFAULTS[fit].shoes);
  assert.equal(a.parts.hair,CHIBI_ACCOUNT_DEFAULTS[fit].hair);
  assert.equal(isChibiAccountClothed(a),true);
 }
 assert.equal(sanitizeChibiAccountAvatar(null),null);
});
test('account sync removes unsupported GLB IDs and rejects opposite-fit clothes',()=>{
 const supplied={bodyFit:'female',parts:{
  hair:'kidscade_male_hair_short',top:'kidscade_male_tshirt',
  bottom:'kidscade_male_shorts',shoes:'https://bad.example/mesh.glb',
  face:'custom_face_unsafe',bag:'chibi_bag_school',
  costume:'armorhelmet',sourceUrl:'https://bad.example/mesh.glb'
 }};
 const state=sanitizeSyncState({chibiAvatar:supplied,seeds:10});
 const avatar=state.chibiAvatar;
 assert.equal(avatar.parts.top,'shirt');
 assert.equal(avatar.parts.bottom,'skirt');
 assert.equal(avatar.parts.shoes,'chibi_shoe_sneakers');
 assert.equal(avatar.parts.hair,'hairone');
 assert.equal(avatar.parts.face,'');
 assert.equal(avatar.parts.bag,'chibi_bag_school');
 assert.equal(avatar.parts.costume,undefined);
 assert.equal(avatar.sourceUrl,undefined);
 assert.equal(state.seeds,undefined);
 assert.equal(isChibiAccountClothed(avatar),true);
});
test('allowed tops and bottoms remain varied for both account body shapes',()=>{
 for(const fit of ['male','female']){
  const catalog=CHIBI_ACCOUNT_CATALOG[fit];
  assert.ok(catalog.top.length>=8);
  assert.ok(catalog.bottom.length>=6);
  const spec=sanitizeChibiAccountAvatar({bodyFit:fit,parts:{
   hair:catalog.hair.at(-1),top:catalog.top.at(-1),bottom:catalog.bottom.at(-1),
   shoes:catalog.shoes.at(-1),hat:catalog.hat.at(-1)
  }});
  assert.equal(spec.parts.top,catalog.top.at(-1));
  assert.equal(spec.parts.bottom,catalog.bottom.at(-1));
  assert.equal(spec.parts.hat,catalog.hat.at(-1));
  assert.ok(isChibiAccountClothed(spec));
 }
});
test('teacher UI uses strict policy while students cannot open personal Chibi',()=>{
 const studio=read('teacher/character-3d-studio.js');
 const html=read('teacher/character-3d-studio.html');
 const account=read('account-client.js');
 const entry=read('app/features/avatar/chibi-account-entry.js');
 const index=read('index_base.html');
 assert.match(studio,/function enforceAccountOutfit\(\)/);
 assert.match(studio,/if\(data\.account\.role!=='teacher'\)/);
 assert.match(entry,/a\?\.role==='teacher'\?a:null/);
 assert.match(studio,/function saveAccountAvatar\(\)/);
 assert.match(studio,/if\(accountStudio&&!input.checked/);
 assert.match(studio,/if\(accountPreview\)/);
 assert.match(html,/id="saveAccountChibi"/);
 assert.match(account,/chibiAvatar: s\?\.getJson/);
 assert.match(account,/s\.setJson\('chibiAvatar', state\.chibiAvatar\)/);
 assert.match(entry,/event\.source!==studio\.frame\.contentWindow/);
 assert.match(entry,/KidscadeAccount\?\.sync/);
 assert.match(entry,/3D 캐릭터 만들기/);
 assert.match(index,/chibi-account-entry\.js/);
 assert.match(index,/id="avatar-plaza-preview"/);
});

test('teacher Chibi access does not expose student buttons or overwrite pixel state',()=>{
  const pixel=read('avatar-studio.html');
  const integration=read('avatar-integration.js');
  const studio=read('teacher/character-3d-studio.html');
  const three=read('teacher/character-3d-studio.js');
  const account=read('app/features/avatar/chibi-account-entry.js');
  const css=read('chibi/account-studio.css');
  const lazyBoot=read('avatar-preview-boot-fix.js');
  assert.doesNotMatch(pixel,/id="switchToChibi"/);
  assert.doesNotMatch(pixel,/character-3d-studio\.html\?mode=account/);
  assert.match(studio,/class="kc3d-mode-nav"/);
  assert.match(studio,/data-kc3d-switch-2d/);
  assert.match(integration,/function changeStudioMode\(mode\)/);
  assert.doesNotMatch(integration,/data-kc-avatar-mode="2d"/);
  assert.match(integration,/data-kc-avatar-mode="3d"/);
  assert.match(integration,/window\.KidscadeAvatarStudio = Object\.freeze/);
  assert.match(integration,/if \(mode === '3d' && !canUseChibi\(\)\) return false/);
  assert.match(integration,/account\?\.role === 'teacher'/);
  assert.match(integration,/data-kc-avatar-mode="3d"[^>]*hidden/);
  assert.match(integration,/kidscade:account-changed', syncChibiAccess/);
  assert.match(integration,/data-kc-avatar-mode="v4"/);
  assert.ok(integration.includes("if (mode === '3d' && !canUseChibi()) mode = 'v4'"));
  assert.doesNotMatch(integration,/snapshotFromStudio|spendAvatarSeeds/);
  assert.match(three,/function prepareAccountStudioLayout\(\)/);
  assert.match(three,/const showTiles=\(accountStudio&&!accountPreview\)\|\|/);
  assert.match(three,/window\.parent\.postMessage\(\{/);
  assert.match(css,/grid-template-columns:minmax\(300px,400px\)/);
  assert.match(css,/#wardrobeParts \.part-tile/);
  assert.match(account,/KidscadeAvatarStudio\?\.open\?\.\('3d'\)/);
  assert.match(account,/event\.source!==studio\.frame\.contentWindow/);
  assert.match(account,/const previous=store\(\)\?\.getJson/);
  assert.match(integration,/frame\.dataset\.kidscadeDeferredSrc=nextSrc/);
  assert.match(lazyBoot,/frame\.getAttribute\('src'\)/);
  assert.match(lazyBoot,/current\.startsWith\('about:blank'\)/);
  assert.ok(pixel.includes('avatar-v4.html?mode=account'));
  assert.doesNotMatch(pixel,/avatar-pixel-studio/);
});

test('student sync preserves archived Chibi but refuses new or replacement Chibi',()=>{
 const archived=sanitizeChibiAccountAvatar({bodyFit:'female'});
 const attempted={bodyFit:'male'};
 assert.equal(sanitizeStudentSyncState({chibiAvatar:attempted,seeds:27},{}).chibiAvatar,null);
 assert.deepEqual(sanitizeStudentSyncState({chibiAvatar:attempted,seeds:27},{chibiAvatar:archived}).chibiAvatar,archived);
 assert.deepEqual(sanitizeStudentSyncState({seeds:27},{chibiAvatar:archived}).chibiAvatar,archived);
 assert.equal(sanitizeStudentSyncState({seeds:27},{chibiAvatar:archived}).seeds,undefined);
 const v4=sanitizeStudentSyncState({avatarV4:'012345678',chibiAvatar:attempted,seeds:27},{chibiAvatar:archived});
 assert.equal(v4.avatarV4,'010000000');
 const wardrobeGoals=wardrobeSlots.filter(([i,j])=>i===j&&i>=2&&i<=8).flatMap(row=>row[2]);
 const earned=sanitizeStudentSyncState({avatarV4:'012345678',chibiAvatar:attempted},{chibiAvatar:archived,wardrobeGoals});
 assert.equal(earned.avatarV4,'012345678');
 assert.deepEqual(earned.chibiAvatar,archived);
 assert.deepEqual(v4.chibiAvatar,archived);
});
