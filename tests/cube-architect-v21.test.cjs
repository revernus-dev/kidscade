'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const js=read('games/cube3d/cube-architect.js');
const avatar=read('games/cube3d/cube-architect-avatar.js');
const html=read('games/cube3d/index.html');

test('v21 avatar module and runtime parse',()=>{
  assert.doesNotThrow(()=>new Function(js));
  assert.doesNotThrow(()=>new Function(avatar));
  assert.match(html,/cube-architect-avatar\.js\?v=[a-zA-Z0-9-]+/);
  assert.ok(html.indexOf('cube-architect-avatar.js')<html.indexOf('cube-architect.js'));
});

test('free world uses the shared V4 outfit and pose API',()=>{
  assert.match(avatar,/kidscade_avatar_v4/);
  assert.doesNotMatch(avatar,/kidscade-pixel-avatar-v1/);
  assert.match(avatar,/kidscade-avatar-studio-preview/);
  assert.doesNotMatch(avatar,/kidscade_avatar_equipped/);
  assert.doesNotMatch(avatar,/kidscade-avatar-shop-v2/);
  assert.match(avatar,/CubeArchitectPixelAvatar/);
  assert.match(avatar,/CanvasTexture/);
  assert.match(avatar,/renderPreviewFrame/);
  assert.match(avatar,/KidscadeGameAvatar\?\.code/);
  assert.match(html,/game-avatar-bridge/);
  assert.match(js,/function refreshFreeAvatar/);
  assert.match(js,/freeAvatarRoot\.rotation\.y=yaw/);
});

test('player can switch first and third person without moving the physics camera permanently',()=>{
  assert.match(js,/let freeViewMode='third'/);
  assert.match(js,/function cycleFreeView/);
  assert.match(js,/function thirdPersonCameraPoint/);
  assert.match(js,/function renderFreeScene/);
  assert.match(js,/savedPos=camera\.position\.clone\(\)/);
  assert.match(js,/camera\.position\.copy\(savedPos\)/);
  assert.match(js,/if\(e\.code==='KeyV'\)/);
  assert.match(html,/id="actionView"/);
  assert.match(html,/id="mobileView"/);
});

test('avatar customization is reachable on desktop and touch controls',()=>{
  assert.match(html,/id="actionAvatar"/);
  assert.match(html,/id="mobileAvatar"/);
  assert.match(js,/function openAvatarCustomizer/);
  assert.match(js,/getElementById\('avatar-open-btn'\)/);
  assert.match(js,/avatar-studio\.html/);
  assert.match(js,/tap\('mobileAvatar'/);
});

test('pixel avatar changes frames while moving and remains cosmetic-only',()=>{
  assert.match(avatar,/airborne\?'jump'/);
  assert.match(avatar,/actionMode\|\|/);
  assert.match(avatar,/renderPreviewFrame\?\.\(mode,frameTime,\{combatGear:combatGear\|\|null,elapsed:!!actionMode\}\)/);
  assert.match(avatar,/NearestFilter/);
  assert.match(avatar,/shadow/);
  assert.doesNotMatch(avatar,/damage|attackPower|speedBonus|armorBonus/);
});